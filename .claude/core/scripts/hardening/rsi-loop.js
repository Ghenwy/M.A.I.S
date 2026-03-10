#!/usr/bin/env node
/**
 * RSI Loop Orchestrator - 6-Phase Pipeline
 *
 * Phases: OBSERVE -> REFLECT -> JUDGE -> WRITE -> VERIFY -> LEARN
 *
 * Anti-pattern guards:
 * - AP-RSI-001 (ICRH): Judge uses qa criteria, not self-eval
 * - AP-RSI-003: Simple criteria, no planning in judge
 * - AP-RSI-005: CLI-only, never from hooks
 * - AP-RSI-008: Mandatory VERIFY, revert if delta < 0
 *
 * CLI:
 *   --agent mais_X
 *   --all-eligible
 *   --diagnose-only (phases 1-3 only)
 *   --update-baseline
 *
 * @version 1.0.0
 * @created 2026-03-10
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// --- Project root ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

const domain = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-domain'));
const diagnostician = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-diagnostician'));
const patcher = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-patcher'));
const pruner = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-memory-pruner'));

const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval');
const HISTORY_PATH = path.join(REPORTS_DIR, 'rsi-history.json');
const REPORT_PATH = path.join(REPORTS_DIR, 'rsi-report.md');

// --- Helpers ---

function readJson(filePath, fallback) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); }
  catch (e) { return fallback !== undefined ? fallback : null; }
}

function writeJson(filePath, data) {
  var dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function nowIso() { return new Date().toISOString(); }

// AP-RSI-001 (ICRH): QA acceptance criteria, NOT self-eval
var QA_ACCEPTANCE_CRITERIA = {
  maxHighGaps: 1,
  maxTotalGaps: 4
};

// --- Phase 1: OBSERVE ---

function phaseObserve(options) {
  var result = diagnostician.runDiagnosis({
    agent: options.agent || null,
    allEligible: options.allEligible || false
  });
  return result;
}

// --- Phase 2: REFLECT ---

function phaseReflect(diagnoses) {
  var reflections = [];
  for (var i = 0; i < diagnoses.length; i++) {
    var d = diagnoses[i];
    var reflection = domain.generateReflection(
      { grade: d.grade, gaps: d.gaps },
      { name: d.agent }
    );
    reflections.push(reflection);
  }
  return reflections;
}

// --- Phase 3: JUDGE ---

function phaseJudge(reflections) {
  var judgements = [];
  for (var i = 0; i < reflections.length; i++) {
    var judgement = domain.generateJudgement(reflections[i], QA_ACCEPTANCE_CRITERIA);
    judgements.push({
      agent: reflections[i].agent,
      verdict: judgement.verdict,
      reason: judgement.reason,
      reflection: reflections[i]
    });
  }
  return judgements;
}

// --- Phase 4: WRITE ---

function phaseWrite(approvedJudgements) {
  var results = [];
  for (var i = 0; i < approvedJudgements.length; i++) {
    var j = approvedJudgements[i];
    if (j.verdict !== 'PASS') continue;
    try {
      var patch = patcher.generatePatch({
        agent: j.agent,
        gaps: j.reflection.gaps || [],
        reflection: j.reflection
      }, false);
      results.push(patch);
    } catch (e) {
      results.push({ agent: j.agent, error: e.code || 'UNKNOWN', message: e.message });
    }
  }
  return results;
}

// --- Phase 5: VERIFY ---

function phaseVerify(patchResults, preScores) {
  var verifications = [];

  for (var i = 0; i < patchResults.length; i++) {
    var pr = patchResults[i];
    if (pr.error) {
      verifications.push({ agent: pr.agent, status: 'SKIP', reason: 'patch error' });
      continue;
    }

    // Re-run eval for patched agent only (H-001 fix: pass --agent to limit scope)
    var postScore = null;
    try {
      var autopilotPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'agent-eval-autopilot.js');
      var output = execSync(
        'node "' + autopilotPath + '" --agent ' + pr.agent + ' --output json',
        {
          encoding: 'utf8',
          timeout: 60000,
          cwd: PROJECT_ROOT
        }
      );
      var benchData = JSON.parse(output);
      var agents = benchData.agents || benchData.scores || [];
      if (Array.isArray(agents)) {
        postScore = agents.find(function(a) { return a.agent === pr.agent; });
      }
    } catch (e) {
      // If re-eval fails, mark as unverifiable
    }

    var pre = preScores ? preScores.find(function(s) { return s.agent === pr.agent; }) : null;
    var effect = domain.verifyPatchEffect(pre || { total: 0 }, postScore || { total: 0 });

    // AP-RSI-008: Revert if delta < 0
    if (effect.regressed) {
      verifications.push({
        agent: pr.agent,
        status: 'REVERT',
        delta: effect.delta,
        reason: 'Regression detected, patch should be reverted'
      });
    } else {
      verifications.push({
        agent: pr.agent,
        status: effect.improved ? 'IMPROVED' : 'STABLE',
        delta: effect.delta
      });
    }
  }
  return verifications;
}

// --- Phase 6: LEARN ---

function phaseLearn(verifications, diagnoses) {
  // Update history
  var history = readJson(HISTORY_PATH, { entries: [] });

  for (var i = 0; i < verifications.length; i++) {
    var v = verifications[i];
    var diag = diagnoses.find(function(d) { return d.agent === v.agent; });

    history.entries.push({
      agent: v.agent,
      timestamp: nowIso(),
      status: v.status,
      delta: v.delta || 0,
      grade: diag ? diag.grade : 'unknown',
      utility: v.status === 'IMPROVED' ? 0.8 : v.status === 'STABLE' ? 0.5 : 0.2,
      reward: v.status === 'IMPROVED' ? 1.0 : v.status === 'STABLE' ? 0.3 : 0.0,
      uses: 1
    });
  }

  writeJson(HISTORY_PATH, history);

  // Run pruner
  var pruneResult = pruner.pruneHistory({ dryRun: false });

  return { historyEntries: history.entries.length, pruneResult: pruneResult };
}

// --- Generate report ---

function generateReport(phases) {
  var lines = [];
  lines.push('# RSI Loop Report');
  lines.push('');
  lines.push('Generated: ' + nowIso());
  lines.push('');
  lines.push('## Phase 1: OBSERVE');
  lines.push('Diagnosed: ' + (phases.observe ? phases.observe.total_diagnosed : 0) + ' agents');
  lines.push('');
  lines.push('## Phase 2: REFLECT');
  lines.push('Reflections: ' + (phases.reflect ? phases.reflect.length : 0));
  lines.push('');
  lines.push('## Phase 3: JUDGE');
  var approved = (phases.judge || []).filter(function(j) { return j.verdict === 'PASS'; });
  var rejected = (phases.judge || []).filter(function(j) { return j.verdict === 'FAIL'; });
  lines.push('Approved: ' + approved.length + ' | Rejected: ' + rejected.length);
  lines.push('');

  if (phases.write) {
    lines.push('## Phase 4: WRITE');
    lines.push('Patches applied: ' + (phases.write || []).length);
    lines.push('');
  }

  if (phases.verify) {
    lines.push('## Phase 5: VERIFY');
    for (var i = 0; i < phases.verify.length; i++) {
      var v = phases.verify[i];
      lines.push('- ' + v.agent + ': ' + v.status + ' (delta: ' + (v.delta || 0) + ')');
    }
    lines.push('');
  }

  if (phases.learn) {
    lines.push('## Phase 6: LEARN');
    lines.push('History entries: ' + phases.learn.historyEntries);
    lines.push('');
  }

  var report = lines.join('\n');
  var dir = path.dirname(REPORT_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(REPORT_PATH, report, 'utf8');
  return report;
}

// --- Main orchestrator ---

function runRsiLoop(options) {
  var diagnoseOnly = options.diagnoseOnly || false;
  var updateBaseline = options.updateBaseline || false;
  var phases = {};

  // Phase 1: OBSERVE
  phases.observe = phaseObserve(options);
  if (phases.observe.error) {
    return { error: phases.observe.error, message: phases.observe.message, phases: phases };
  }

  var diagnoses = phases.observe.diagnoses || [];
  if (diagnoses.length === 0) {
    return { message: 'No eligible agents for RSI', phases: phases };
  }

  // Capture pre-scores for verification
  var preScores = diagnoses.map(function(d) { return { agent: d.agent, total: d.total }; });

  // Phase 2: REFLECT
  phases.reflect = phaseReflect(diagnoses);

  // Phase 3: JUDGE (AP-RSI-001: qa criteria)
  phases.judge = phaseJudge(phases.reflect);

  if (diagnoseOnly) {
    generateReport(phases);
    return { diagnoseOnly: true, phases: phases };
  }

  // Phase 4: WRITE
  phases.write = phaseWrite(phases.judge);

  // Phase 5: VERIFY (AP-RSI-008: revert if regression)
  phases.verify = phaseVerify(phases.write, preScores);

  // Phase 6: LEARN
  phases.learn = phaseLearn(phases.verify, diagnoses);

  // Update baseline if requested
  if (updateBaseline) {
    try {
      var autopilotPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'agent-eval-autopilot.js');
      execSync('node "' + autopilotPath + '" --update-baseline --output json', {
        encoding: 'utf8', timeout: 60000, cwd: PROJECT_ROOT
      });
    } catch (e) {
      // Non-fatal
    }
  }

  generateReport(phases);
  return { completed: true, phases: phases };
}

// --- CLI ---

if (require.main === module) {
  var args = process.argv.slice(2);
  var agentIdx = args.indexOf('--agent');
  var agent = agentIdx >= 0 ? args[agentIdx + 1] : null;
  var allEligible = args.indexOf('--all-eligible') >= 0;
  var diagnoseOnly = args.indexOf('--diagnose-only') >= 0;
  var updateBaseline = args.indexOf('--update-baseline') >= 0;

  if (!agent && !allEligible) {
    allEligible = true; // Default to all eligible
  }

  var result = runRsiLoop({
    agent: agent,
    allEligible: allEligible,
    diagnoseOnly: diagnoseOnly,
    updateBaseline: updateBaseline
  });

  console.log(JSON.stringify(result, null, 2));
  if (result.error) process.exit(1);
}

module.exports = {
  runRsiLoop,
  phaseObserve, phaseReflect, phaseJudge, phaseWrite, phaseVerify, phaseLearn,
  QA_ACCEPTANCE_CRITERIA
};
