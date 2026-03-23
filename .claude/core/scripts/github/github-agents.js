#!/usr/bin/env node
'use strict';
/**
 * github-agents.js -- Phase 4 autonomous agent CLI.
 * Separate from github-actions.js (which is at LOC limit).
 *
 * Kill switch: MAIS_GITHUB_AGENTS_DISABLED=1 disables ALL autonomous actions.
 * Usage: MAIS_GITHUB_AGENTS_DISABLED=1 node github-agents.js ... (disables all autonomous actions)
 *
 * SEC-TOKEN-001: no token values printed or logged.
 * AP-BACK-004: no empty catch blocks.
 */

const fs = require('fs');
const path = require('path');

const { isKillSwitchActive } = require('./safety-guard');
const { triageCIRun, autoHeal } = require('./ci-intelligence');
const { triageIssue, scoreIssue } = require('./issue-triager');
const { reviewPR, detectDomains, selectAgent, postPRChecklist } = require('./pr-reviewer');
const { computeDORA, computeIssueVelocity } = require('./velocity-calculator');
const { syncIssueToBoard } = require('./board-sync');
const { createWebhookServer } = require('./webhook-server');
const { explainCommit } = require('./memory-recovery');

const AUDIT_PATH = path.resolve(
  __dirname, '..', '..', '..', '..', '.claude', 'Framework', 'temp', 'github-audit.jsonl'
);

// ============================================
// DEFAULTS
// ============================================

const DEFAULT_OWNER = 'Ghenwy';
const DEFAULT_REPO = 'M.A.I.S';
const AUDIT_TAIL_DEFAULT = 20;

// ============================================
// HELPERS
// ============================================

/**
 * Parse --flag or --flag=value style CLI args into a plain object.
 *
 * @param {string[]} argv - process.argv slice
 * @returns {object}
 */
function parseArgs(argv) {
  const result = {};
  for (const arg of argv) {
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        result[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
      } else {
        result[arg.slice(2)] = true;
      }
    }
  }
  return result;
}

/**
 * Print usage text to stdout.
 */
function printUsage() {
  console.log([
    '',
    'github-agents.js -- MAIS+ Phase 4 Autonomous Agent CLI',
    '',
    'KILL SWITCH: Set MAIS_GITHUB_AGENTS_DISABLED=1 to disable all autonomous actions.',
    '',
    'Commands:',
    '  ci-triage <run-id> [--dry-run] [--issue <number>]',
    '    Triage a CI run: fetch logs, match failure pattern, optionally comment on issue.',
    '',
    '  ci-heal <run-id> [--dry-run]',
    '    Auto-heal a CI run (reruns dependency failures with confidence >= 90%).',
    '',
    '  audit-log [--tail <N>]',
    '    Print last N lines of the audit trail (default: 20).',
    '',
    '  review-pr <pr-number> [--dry-run]',
    '    Analyze PR diff, detect code domains, select MAIS+ reviewer agent.',
    '',
    '  issue-triage <issue-number> [--dry-run]',
    '    Score and triage a GitHub issue by priority (P0-P3).',
    '',
    '  velocity [--json]',
    '    Compute DORA metrics and issue velocity for the repo.',
    '',
    '  dora [--json]',
    '    Compute DORA metrics (deployment frequency, lead time, CFR, MTTR).',
    '',
    '  board [--project <number>] [--dry-run]',
    '    Sync open issues to a GitHub Projects V2 board.',
    '',
    '  webhook-start [--port <number>] [--dry-run]',
    '    Start the GitHub webhook receiver server.',
    '',
    '  commit-freq [--json]',
    '    Compute commit frequency grouped by week (last 4 weeks).',
    '',
    '  explain <sha> [--json]',
    '    Explain a commit: type, author, linked issues/PR.',
    '',
    '  pr-checklist <pr-number> [--dry-run] [--json]',
    '    Build and post a dynamic MAIS+ checklist comment on a PR.',
    '',
    'Options:',
    '  --dry-run            Skip write operations, log [DRY-RUN] prefix.',
    '  --issue <number>     Issue number for ci-triage comment.',
    '  --tail <N>           Number of lines to show (audit-log only).',
    '  --json               Output raw JSON.',
    '  --port <number>      Port for webhook-start (default: 9876).',
    '  --project <number>   Project board number for board command.',
    '',
    'Examples:',
    '  node github-agents.js ci-triage 1234567890',
    '  node github-agents.js review-pr 42 --dry-run',
    '  node github-agents.js issue-triage 15',
    '  node github-agents.js velocity --json',
    '  node github-agents.js dora --json',
    '  node github-agents.js commit-freq --json',
    '  node github-agents.js audit-log --tail 50',
    '  node github-agents.js explain HEAD --json',
    '  MAIS_GITHUB_AGENTS_DISABLED=1 node github-agents.js ci-triage 123 --dry-run',
    ''
  ].join('\n'));
}

// ============================================
// COMMAND HANDLERS
// ============================================

/**
 * Handle: ci-triage <run-id> [--dry-run] [--issue <number>]
 *
 * @param {string[]} positional - Remaining positional args after command
 * @param {object} flags - Parsed flag map
 */
async function cmdCiTriage(positional, flags) {
  const runId = positional[0];
  if (!runId) {
    console.error('[ERROR] ci-triage requires a <run-id> argument.');
    process.exit(1);
  }

  const opts = {
    dryRun: flags['dry-run'] === true || flags['dryRun'] === true,
    issueNumber: flags.issue || null
  };

  const result = await triageCIRun(DEFAULT_OWNER, DEFAULT_REPO, runId, opts);
  console.log(JSON.stringify(result, null, 2));
}

/**
 * Handle: ci-heal <run-id> [--dry-run]
 *
 * @param {string[]} positional - Remaining positional args after command
 * @param {object} flags - Parsed flag map
 */
async function cmdCiHeal(positional, flags) {
  const runId = positional[0];
  if (!runId) {
    console.error('[ERROR] ci-heal requires a <run-id> argument.');
    process.exit(1);
  }

  const opts = {
    dryRun: flags['dry-run'] === true || flags['dryRun'] === true
  };

  const result = await autoHeal(DEFAULT_OWNER, DEFAULT_REPO, runId, opts);
  console.log(JSON.stringify(result, null, 2));
}

/**
 * Handle: audit-log [--tail N]
 *
 * @param {object} flags - Parsed flag map
 */
function cmdAuditLog(flags) {
  const tailN = parseInt(flags.tail || AUDIT_TAIL_DEFAULT, 10);

  if (!fs.existsSync(AUDIT_PATH)) {
    logger.info('[INFO] No audit log found at:', AUDIT_PATH);
    return;
  }

  let raw;
  try {
    raw = fs.readFileSync(AUDIT_PATH, 'utf8');
  } catch (e) {
    console.error('[ERROR] Failed to read audit log:', e.message);
    process.exit(1);
  }

  const lines = raw.split('\n').filter(l => l.trim() !== '');
  const tail = lines.slice(-tailN);

  console.log(`[audit-log] Showing last ${tail.length} of ${lines.length} entries:`);
  tail.forEach(line => {
    try {
      const entry = JSON.parse(line);
      console.log(JSON.stringify(entry, null, 2));
    } catch (_) {
      console.log(line);
    }
  });
}

// ============================================
// DOMAIN COMMAND HANDLERS
// ============================================

/**
 * Handle: review-pr <pr-number> [--dry-run]
 *
 * @param {string[]} positional
 * @param {object} flags
 */
async function cmdReviewPR(positional, flags) {
  const prNumber = positional[0];
  if (!prNumber) {
    console.error('[ERROR] review-pr requires a <pr-number> argument.');
    process.exit(1);
  }
  const opts = { dryRun: flags['dry-run'] === true };
  const result = await reviewPR(DEFAULT_OWNER, DEFAULT_REPO, prNumber, opts);
  console.log(JSON.stringify(result, null, 2));
}

/**
 * Handle: issue-triage <issue-number> [--dry-run]
 *
 * @param {string[]} positional
 * @param {object} flags
 */
async function cmdIssueTriage(positional, flags) {
  const issueNumber = positional[0];
  if (!issueNumber) {
    console.error('[ERROR] issue-triage requires an <issue-number> argument.');
    process.exit(1);
  }
  const dryRun = flags['dry-run'] === true;
  const issueStub = { title: `Issue #${issueNumber}`, body: '' };
  const triage = triageIssue(issueStub);
  const score = scoreIssue(issueStub);
  const result = { issueNumber, triage, score, dryRun };
  if (!dryRun) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('[DRY-RUN]', JSON.stringify(result, null, 2));
  }
}

/**
 * Handle: velocity [--json]
 *
 * @param {object} flags
 */
async function cmdVelocity(flags) {
  const result = await computeIssueVelocity(DEFAULT_OWNER, DEFAULT_REPO);
  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('[velocity] Weeks:', JSON.stringify(result.weeks));
    console.log('[velocity] Avg resolution days:', result.avgResolutionDays);
  }
}

/**
 * Handle: dora [--json]
 *
 * @param {object} flags
 */
async function cmdDora(flags) {
  const result = await computeDORA(DEFAULT_OWNER, DEFAULT_REPO);
  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('[dora] Grade:', result.grade);
    console.log('[dora] Deploy Frequency:', result.deploymentFrequency, 'releases/30d');
    console.log('[dora] Lead Time:', result.leadTime, 'days');
    console.log('[dora] Change Failure Rate:', result.changeFailureRate);
    console.log('[dora] MTTR:', result.mttr, 'hours');
  }
}

/**
 * Handle: board [--project <number>] [--dry-run]
 *
 * @param {object} flags
 */
async function cmdBoard(flags) {
  const projectNumber = parseInt(flags.project || '1', 10);
  const dryRun = flags['dry-run'] === true;
  if (dryRun) {
    console.log('[DRY-RUN] board sync -- project:', projectNumber);
    return;
  }
  const result = await syncIssueToBoard(DEFAULT_OWNER, null, projectNumber);
  console.log(JSON.stringify(result, null, 2));
}

/**
 * Handle: webhook-start [--port <number>] [--dry-run]
 *
 * @param {object} flags
 */
function cmdWebhookStart(flags) {
  const port = parseInt(flags.port || '9876', 10);
  const dryRun = flags['dry-run'] === true;
  if (dryRun) {
    console.log(`[DRY-RUN] Would start webhook server on port ${port}`);
    return;
  }
  const srv = createWebhookServer({ port });
  srv.start();
  console.log(`[webhook-start] Listening on port ${port}. Ctrl-C to stop.`);
}

/**
 * Handle: commit-freq [--json]
 *
 * @param {object} flags
 */
async function cmdCommitFreq(flags) {
  // Lazy import to keep module load lightweight
  let computeCommitFrequency;
  try {
    ({ computeCommitFrequency } = require('./velocity-calculator'));
const logger = require('../../utils/logger');
  } catch (_) {
    console.error('[ERROR] computeCommitFrequency not available yet.');
    process.exit(1);
  }
  if (typeof computeCommitFrequency !== 'function') {
    console.error('[ERROR] computeCommitFrequency not exported from velocity-calculator.js.');
    process.exit(1);
  }
  const result = await computeCommitFrequency(DEFAULT_OWNER, DEFAULT_REPO);
  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('[commit-freq] Avg/week (last 4):', result.avgPerWeek);
    console.log('[commit-freq] Total last 4 weeks:', result.totalLast4Weeks);
  }
}

/**
 * Handle: pr-checklist <pr-number> [--dry-run] [--json]
 *
 * @param {string[]} positional
 * @param {object} flags
 */
async function cmdPRChecklist(positional, flags) {
  const prNumber = positional[0];
  if (!prNumber) {
    console.error('[ERROR] pr-checklist requires a <pr-number> argument.');
    process.exit(1);
  }
  const opts = { dryRun: flags['dry-run'] === true };
  const result = await postPRChecklist(DEFAULT_OWNER, DEFAULT_REPO, prNumber, opts);
  if (result.blocked) { console.log('[BLOCKED] Kill switch active.'); return; }
  if (flags.json) { console.log(JSON.stringify(result, null, 2)); return; }
  console.log('[pr-checklist] PR #' + result.prNumber + ' | Domains: ' + (result.domains.join(', ') || 'general'));
  if (result.dryRun) { console.log('[DRY-RUN] Checklist (not posted):\n' + result.checklist); }
  else { logger.info('[OK] Checklist posted as comment.'); }
}

/**
 * Handle: explain <sha> [--json]
 *
 * @param {string[]} positional
 * @param {object} flags
 */
async function cmdExplain(positional, flags) {
  const sha = positional[0];
  if (!sha) { console.error('Usage: github-agents.js explain <sha>'); process.exit(1); }
  const result = await explainCommit(DEFAULT_OWNER, DEFAULT_REPO, sha);
  if (flags.json) { console.log(JSON.stringify(result, null, 2)); return; }
  console.log(`[${result.shortSha}] ${result.type}: ${result.message}`);
  console.log(`Author: ${result.author} | Date: ${result.date}`);
  console.log(`Files: ${result.filesCount}`);
  if (result.linkedIssues.length) console.log(`Issues: ${result.linkedIssues.map(i => '#' + i).join(', ')}`);
  if (result.linkedPR) console.log(`PR: #${result.linkedPR.number} ${result.linkedPR.title}`);
}

// ============================================
// MAIN ENTRY POINT
// ============================================

async function main() {
  // Kill switch check at CLI level
  if (isKillSwitchActive()) {
    console.log('[BLOCKED] MAIS_GITHUB_AGENTS_DISABLED=1 is set. All autonomous actions disabled.');
    process.exit(0);
  }

  const argv = process.argv.slice(2);
  const command = argv[0];

  if (!command || command === '--help' || command === '-h') {
    printUsage();
    process.exit(0);
  }

  // Separate positional args from flags
  const positional = argv.slice(1).filter(a => !a.startsWith('--'));
  const flagArgs = argv.slice(1).filter(a => a.startsWith('--'));
  const flags = parseArgs(flagArgs);

  // Resolve --issue <number> (space-separated form)
  const issueIdx = argv.indexOf('--issue');
  if (issueIdx !== -1 && argv[issueIdx + 1] && !argv[issueIdx + 1].startsWith('--')) {
    flags.issue = argv[issueIdx + 1];
  }

  switch (command) {
    case 'ci-triage':
      await cmdCiTriage(positional, flags);
      break;

    case 'ci-heal':
      await cmdCiHeal(positional, flags);
      break;

    case 'audit-log':
      cmdAuditLog(flags);
      break;

    case 'review-pr':
      await cmdReviewPR(positional, flags);
      break;

    case 'issue-triage':
      await cmdIssueTriage(positional, flags);
      break;

    case 'velocity':
      await cmdVelocity(flags);
      break;

    case 'dora':
      await cmdDora(flags);
      break;

    case 'board':
      await cmdBoard(flags);
      break;

    case 'webhook-start':
      cmdWebhookStart(flags);
      break;

    case 'commit-freq':
      await cmdCommitFreq(flags);
      break;

    case 'explain':
      await cmdExplain(positional, flags);
      break;

    case 'pr-checklist':
      await cmdPRChecklist(positional, flags);
      break;

    default:
      logger.error(`[ERROR] Unknown command: ${command}`);
      printUsage();
      process.exit(1);
  }
}

main().catch(err => {
  console.error('[FATAL]', err.message);
  process.exit(1);
});
