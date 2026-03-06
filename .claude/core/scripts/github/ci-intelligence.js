'use strict';
/**
 * CI Intelligence -- Phase 4 failure pattern matching and triage.
 * Analyses CI run logs, matches known patterns, and (when safety allows)
 * posts diagnostic comments and attempts auto-heal reruns.
 *
 * Kill switch: checked at the top of every async public function.
 * AP-BACK-002: all outbound calls inherit 15s timeout from github-client.
 * AP-BACK-004: no empty catch blocks.
 * SEC-TOKEN-001: no token values logged.
 */

const { githubRequest } = require('./github-client');
const { getJobLogs, rerunWorkflow } = require('./github-workflows');
const { addComment, labelIssue } = require('./github-issues');
const safetyGuard = require('./safety-guard');
const PATTERNS = require('./ci-patterns.json');

// ============================================
// PURE FUNCTIONS
// ============================================

/**
 * Match log text against all known CI failure patterns.
 * Returns the highest-confidence match or null if none match.
 * Pure function -- no I/O.
 *
 * @param {string} logText - Raw CI log text to analyse
 * @returns {{ patternId: string, type: string, confidence: number, suggestion: string } | null}
 */
function matchPattern(logText) {
  if (!logText || typeof logText !== 'string') return null;

  let best = null;

  for (const p of PATTERNS) {
    let regex;
    try {
      regex = new RegExp(p.pattern, 'i');
    } catch (_) {
      continue; // skip malformed patterns -- should not happen with validated JSON
    }

    if (regex.test(logText)) {
      if (!best || p.confidence > best.confidence) {
        best = {
          patternId: p.id,
          type: p.type,
          confidence: p.confidence,
          suggestion: p.suggestion,
          severity: p.severity
        };
      }
    }
  }

  return best;
}

/**
 * Compute an adjusted confidence score based on match count and log length.
 * Longer logs with multiple matches earn higher confidence.
 * Pure function -- no I/O.
 *
 * @param {Array<object>} matches - Array of pattern match objects (each has .confidence)
 * @param {number} logLength - Character length of the analysed log
 * @returns {number} Adjusted confidence score (0-100)
 */
function computeConfidence(matches, logLength) {
  if (!Array.isArray(matches) || matches.length === 0) return 0;

  // Base: average confidence across all matches
  const avg = matches.reduce((sum, m) => sum + (m.confidence || 0), 0) / matches.length;

  // Bonus for multiple corroborating matches
  const multiMatchBonus = Math.min((matches.length - 1) * 3, 10);

  // Penalty for very short logs (less reliable signal)
  const shortLogPenalty = logLength < 200 ? 15 : 0;

  const adjusted = Math.min(100, Math.max(0, avg + multiMatchBonus - shortLogPenalty));
  return Math.round(adjusted);
}

// ============================================
// ASYNC PUBLIC FUNCTIONS
// ============================================

/**
 * Triage a CI workflow run: fetch logs, match pattern, safety check,
 * optionally comment on a related issue.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} runId
 * @param {object} [opts]
 * @param {boolean} [opts.dryRun] - Skip all write operations when true
 * @param {string|number} [opts.issueNumber] - Issue to comment on if safety allows
 * @param {string} [opts.deliveryId] - Webhook delivery ID for dedup
 * @param {string[]} [opts.prLabels] - Labels on the associated PR
 * @param {boolean} [opts.hitl] - Force human-in-the-loop mode
 * @returns {Promise<{
 *   patternId: string|null,
 *   type: string|null,
 *   confidence: number,
 *   suggestion: string|null,
 *   severity: string|null,
 *   action: string,
 *   safetyCheck: { allowed: boolean, reason: string }
 * }>}
 */
async function triageCIRun(owner, repo, runId, opts) {
  if (!opts) opts = {};

  // Kill switch check
  if (safetyGuard.isKillSwitchActive()) {
    return {
      patternId: null,
      type: null,
      confidence: 0,
      suggestion: null,
      severity: null,
      action: 'blocked',
      safetyCheck: { allowed: false, reason: 'Kill switch active: MAIS_GITHUB_AGENTS_DISABLED=1' }
    };
  }

  const dryPrefix = opts.dryRun ? '[DRY-RUN] ' : '';
  let logText = '';
  let match = null;
  let confidence = 0;

  try {
    // Fetch job list to get first job ID
    const jobsResult = await githubRequest(
      `/repos/${owner}/${repo}/actions/runs/${runId}/jobs`
    );
    const jobs = (jobsResult.data && jobsResult.data.jobs) || [];

    if (jobs.length > 0) {
      logText = await getJobLogs(owner, repo, jobs[0].id);
    }
  } catch (e) {
    console.error(`[ci-intelligence] ${dryPrefix}Failed to fetch logs for run ${runId}:`, e.message);
    logText = '';
  }

  match = matchPattern(logText);
  confidence = match ? computeConfidence([match], logText.length) : 0;

  const safetyCheck = safetyGuard.checkAllSafety({
    deliveryId: opts.deliveryId,
    prLabels: opts.prLabels,
    confidence: confidence,
    hitl: opts.hitl
  });

  let action = 'analysed';

  // Post comment if safety allows and issue number is provided
  if (safetyCheck.allowed && opts.issueNumber && !opts.dryRun) {
    try {
      const commentBody = match
        ? `**[MAIS+ CI Intelligence]** Pattern detected: \`${match.patternId}\` (${match.type})\n\n`
          + `Suggestion: ${match.suggestion}\n\nSeverity: ${match.severity} | Confidence: ${confidence}%`
        : `**[MAIS+ CI Intelligence]** No known failure pattern matched for run #${runId}.`;

      await addComment(owner, repo, opts.issueNumber, commentBody);
      action = 'commented';
    } catch (e) {
      console.error(`[ci-intelligence] ${dryPrefix}Failed to post comment:`, e.message);
      action = 'comment-failed';
    }
  } else if (opts.dryRun && safetyCheck.allowed && opts.issueNumber) {
    console.log(`${dryPrefix}Would post comment to issue #${opts.issueNumber}`);
    action = 'dry-run-comment';
  }

  // Audit every triage call
  safetyGuard.auditLog('ci-triage', {
    owner,
    repo,
    runId,
    patternId: match ? match.patternId : null,
    confidence,
    action,
    dryRun: opts.dryRun || false,
    safetyAllowed: safetyCheck.allowed
  });

  return {
    patternId: match ? match.patternId : null,
    type: match ? match.type : null,
    confidence,
    suggestion: match ? match.suggestion : null,
    severity: match ? match.severity : null,
    action,
    safetyCheck
  };
}

/**
 * Attempt auto-heal for a CI run.
 * Triggers a rerun for dependency-type failures with sufficient confidence.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} runId
 * @param {object} [opts]
 * @param {boolean} [opts.dryRun] - Skip the actual rerun when true
 * @param {string} [opts.deliveryId] - Webhook delivery ID for dedup
 * @param {string[]} [opts.prLabels] - Labels on associated PR
 * @param {boolean} [opts.hitl] - Force human-in-the-loop mode
 * @returns {Promise<{ healed: boolean, action: string, reason: string }>}
 */
async function autoHeal(owner, repo, runId, opts) {
  if (!opts) opts = {};

  // Kill switch check
  if (safetyGuard.isKillSwitchActive()) {
    return {
      healed: false,
      action: 'blocked',
      reason: 'Kill switch active: MAIS_GITHUB_AGENTS_DISABLED=1'
    };
  }

  const dryPrefix = opts.dryRun ? '[DRY-RUN] ' : '';

  // Run a triage first to get pattern data
  const triage = await triageCIRun(owner, repo, runId, {
    dryRun: opts.dryRun,
    deliveryId: opts.deliveryId,
    prLabels: opts.prLabels,
    hitl: opts.hitl
  });

  const canHeal = triage.type === 'dependency'
    && triage.confidence >= 90
    && triage.safetyCheck.allowed;

  let healed = false;
  let action = 'no-action';
  let reason = '';

  if (!triage.safetyCheck.allowed) {
    reason = triage.safetyCheck.reason;
    action = 'blocked';
  } else if (!canHeal) {
    reason = `Pattern type '${triage.type}' with confidence ${triage.confidence}% does not qualify for auto-heal`;
    action = 'skipped';
  } else if (opts.dryRun) {
    console.log(`${dryPrefix}Would rerun workflow run ${runId} (dependency failure, confidence: ${triage.confidence}%)`);
    healed = false;
    action = 'dry-run-rerun';
    reason = 'Dry run mode -- no actual rerun triggered';
  } else {
    try {
      await rerunWorkflow(owner, repo, runId);
      healed = true;
      action = 'rerun-triggered';
      reason = `Auto-healed dependency failure (pattern: ${triage.patternId}, confidence: ${triage.confidence}%)`;
    } catch (e) {
      healed = false;
      action = 'rerun-failed';
      reason = `Rerun failed: ${e.message}`;
      console.error(`[ci-intelligence] ${dryPrefix}Rerun failed for run ${runId}:`, e.message);
    }
  }

  // Audit the heal attempt
  safetyGuard.auditLog('auto-heal', {
    owner,
    repo,
    runId,
    healed,
    action,
    reason,
    dryRun: opts.dryRun || false,
    patternId: triage.patternId,
    confidence: triage.confidence
  });

  return { healed, action, reason };
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  matchPattern,
  computeConfidence,
  triageCIRun,
  autoHeal
};
