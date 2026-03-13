'use strict';
// @owner mais_back_one | @module grade-report-bridge | @domain hardening
// Bridge: LLM examiner output -> report pipeline.
// Validates LLM grading, computes composite score, assembles full report.
//
// Primary grading is performed by the LLM examiner via mais-agent-studiov2
// using grading-protocol.md chain-of-thought analysis.
// This bridge connects that LLM output to the existing report pipeline.

const fs = require('fs');
const path = require('path');
const { PHASE3_WEIGHTS, TIER_ACTIVE_DIMENSIONS } = require('./agent-eval-lib');
const { gradeTask, applyAntiInflation, classifyDefects } = require('./agent-grader');
const { aggregateResults, generateReport } = require('./agent-benchmark-runner');
const { REPORTS_DIR, WORKSPACE_DIR } = require('./studio-contract');
const { computeConfidence } = require('./confidence-scoring');
const { applyLearningLoop } = require('./learning-loop');
const { recordWorkspaceBenchmark } = require('./workspace-benchmark-recorder');

// Generic evidence strings that provide no real proof.
const GENERIC_EVIDENCE_PATTERNS = [
  /^\s*looks good\s*$/i,
  /^\s*looks correct\s*$/i,
  /^\s*appears to work\s*$/i,
  /^\s*seems\s*$/i
];

// ─── validateTaskGrading ──────────────────────────────────────────────────────

/**
 * Validate a single task grading object produced by the LLM examiner.
 * Enforces Rule 3: score > 0 requires non-generic evidence.
 *
 * @param {{ taskId: string, scores: object, evidence: object, defects: Array }} taskGrading
 * @param {string} tier - 'emerald' | 'diamond' | 'master' | 'challenger'
 * @returns {{ valid: boolean, errors: string[], normalized: object }}
 */
function validateTaskGrading(taskGrading, tier) {
  const errors = [];
  const activeDims = TIER_ACTIVE_DIMENSIONS[tier] || TIER_ACTIVE_DIMENSIONS.emerald;
  const normalizedScores = {};

  for (const dim of activeDims) {
    const raw = taskGrading.scores ? taskGrading.scores[dim] : undefined;

    if (typeof raw !== 'number') {
      errors.push('Missing numeric score for dimension ' + dim);
      normalizedScores[dim] = 0;
      continue;
    }

    if (raw < 0 || raw > 100) {
      errors.push('Score out of range [0,100] for dimension ' + dim + ': ' + raw);
      normalizedScores[dim] = Math.max(0, Math.min(100, raw));
      continue;
    }

    // Rule 3: non-zero score requires meaningful evidence.
    if (raw > 0) {
      const evidenceText = taskGrading.evidence ? (taskGrading.evidence[dim] || '') : '';
      if (isGenericEvidence(evidenceText)) {
        errors.push('Rule 3 violation for ' + dim + ': score=' + raw + ' but evidence is empty or generic');
        normalizedScores[dim] = 0;
        continue;
      }
    }

    normalizedScores[dim] = raw;
  }

  const normalized = Object.assign({}, taskGrading, { scores: normalizedScores });
  return { valid: errors.length === 0, errors, normalized };
}

/**
 * Return true if evidence string is empty, whitespace-only, or a generic phrase.
 * @param {string} text
 * @returns {boolean}
 */
function isGenericEvidence(text) {
  if (!text || !text.trim()) { return true; }
  return GENERIC_EVIDENCE_PATTERNS.some(re => re.test(text.trim()));
}

// ─── computeTaskScore ─────────────────────────────────────────────────────────

/**
 * Compute weighted task score for the active dimensions of a tier.
 *
 * @param {object} scores - { BF: 88, SD: 92, ... }
 * @param {string} tier
 * @returns {number} - integer 0-100
 */
function computeTaskScore(scores, tier) {
  const weights = PHASE3_WEIGHTS[tier] || PHASE3_WEIGHTS.emerald;
  const activeDims = TIER_ACTIVE_DIMENSIONS[tier] || TIER_ACTIVE_DIMENSIONS.emerald;

  let sum = 0;
  for (const dim of activeDims) {
    const w = weights[dim] || 0;
    const s = scores[dim] || 0;
    sum += s * w;
  }

  return Math.round(sum);
}

// ─── buildTaskResultFromLLM ───────────────────────────────────────────────────

/**
 * Build a taskResult object compatible with aggregateResults() from an LLM grading.
 *
 * @param {object} taskGrading - validated LLM grading (normalized shape from validateTaskGrading)
 * @param {object} taskDef - task definition from loadTasks()
 * @param {string} tier
 * @returns {object} taskResult
 */
function buildTaskResultFromLLM(taskGrading, taskDef, tier, agentManifest = {}) {
  const scores = taskGrading.scores || {};
  const task_score = computeTaskScore(scores, tier);
  const defects = classifyDefects(scores, tier);
  const heuristic = gradeTask({
    agentOutput: taskGrading.agentOutput || '',
    taskDef: taskDef || { prompt: '', goodOutput: '', primaryDimensions: [] },
    agentManifest,
    tier
  });

  const gradedResult = {
    scores,
    task_score,
    evidence: taskGrading.evidence || {},
    defects
  };

  const adjusted = applyAntiInflation(gradedResult, tier);

  return {
    taskId: taskGrading.taskId || (taskDef && taskDef.id) || '',
    taskDef: taskDef || null,
    output: taskGrading.agentOutput || '',
    timedOut: false,
    runnabilityGap: false,
    durationMs: taskGrading.durationMs || 0,
    gradedResult: adjusted,
    heuristicScore: heuristic.task_score
  };
}

// ─── computeCompositeScore ────────────────────────────────────────────────────

/**
 * Compute final composite score from the three benchmark phases.
 * If phase 3 is null (skipped), max composite is capped at 50.
 *
 * @param {number} p1 - Phase 1 score (0-100)
 * @param {number} p2 - Phase 2 score (0-100)
 * @param {number|null} p3 - Phase 3 score (0-100) or null if skipped
 * @returns {{ finalScore: number, grade: string, phase3Skipped: boolean }}
 */
function computeCompositeScore(p1, p2, p3) {
  if (p3 === null) {
    const raw = (p1 * 0.30) + (p2 * 0.20);
    const finalScore = Math.min(Math.round(raw), 50);
    return { finalScore, grade: computeGrade(finalScore), phase3Skipped: true };
  }

  const finalScore = Math.round((p1 * 0.30) + (p2 * 0.20) + (p3 * 0.50));
  return { finalScore, grade: computeGrade(finalScore), phase3Skipped: false };
}

// ─── computeGrade ─────────────────────────────────────────────────────────────

/**
 * Map a numeric score to a letter grade per grading-system.md thresholds.
 *
 * @param {number} score
 * @returns {string} 'S+' | 'S' | 'A' | 'B' | 'C' | 'D'
 */
function computeGrade(score) {
  if (score >= 95) { return 'S+'; }
  if (score >= 88) { return 'S'; }
  if (score >= 78) { return 'A'; }
  if (score >= 65) { return 'B'; }
  if (score >= 50) { return 'C'; }
  return 'D';
}

// ─── assembleBenchmarkReport ──────────────────────────────────────────────────

/**
 * Assemble a full benchmark report from LLM grading inputs.
 * Validates each task grading, builds taskResults, aggregates, generates report.
 *
 * @param {object} params
 * @param {string}  params.agentName
 * @param {string}  params.tier
 * @param {string}  params.domain
 * @param {number}  params.phase1Score
 * @param {object}  params.phase1Findings
 * @param {number}  params.phase2Score
 * @param {object}  params.phase2Assessment
 * @param {Array}   params.taskGradings - one per task, from LLM examiner
 * @param {Array}   params.taskDefs - matching task definitions from loadTasks()
 * @param {object}  [params.previousReport] - previous benchmark report for comparison
 * @returns {{ report: object, composite: object, taskResults: Array }}
 */
function assembleBenchmarkReport({
  agentName, tier, domain,
  phase1Score, phase1Findings,
  phase2Score, phase2Assessment,
  taskGradings, taskDefs,
  previousReport
}) {
  const taskResults = [];
  let validationErrorsCount = 0;

  for (let i = 0; i < taskGradings.length; i++) {
    const grading = taskGradings[i];
    const taskDef = taskDefs[i] || null;

    const validation = validateTaskGrading(grading, tier);
    const normalizedGrading = validation.normalized;
    validationErrorsCount += validation.errors.length;

    const taskResult = buildTaskResultFromLLM(normalizedGrading, taskDef, tier, {});
    taskResults.push(taskResult);
  }

  const phase3Result = aggregateResults(taskResults);
  const composite = computeCompositeScore(phase1Score, phase2Score, phase3Result.score);

  const report = generateReport({
    agentName,
    tier,
    domain,
    phase3Result: Object.assign({}, phase3Result, { taskResults }),
    previousReport
  });

  report.phase1_score = phase1Score;
  report.phase2_score = phase2Score;
  report.final_score  = composite.finalScore;
  report.grade        = composite.grade;
  const deltas = taskResults
    .filter(taskResult => typeof taskResult.heuristicScore === 'number' && taskResult.gradedResult)
    .map(taskResult => Math.abs(taskResult.heuristicScore - taskResult.gradedResult.task_score));
  report.confidence = computeConfidence({
    currentScore: phase3Result.score,
    previousScore: previousReport && previousReport.phase3 ? previousReport.phase3.score : null,
    deltas,
    taskGradings,
    validationErrorsCount,
    report,
    runManifestPresent: false,
    suiteManifestPresent: fs.existsSync(path.join(WORKSPACE_DIR, 'suite_manifest.json'))
  });
  report.stability = report.confidence.factors.stability;
  report.grader_divergence = report.confidence.factors.grader_divergence;
  const learning = applyLearningLoop({ report, workspaceDir: WORKSPACE_DIR });
  report.learning_events = learning.learningEvents;
  if (report.filename) {
    fs.writeFileSync(path.join(REPORTS_DIR, report.filename), JSON.stringify(report, null, 2), 'utf8');
  }

  return { report, composite, taskResults };
}

// ─── extractTaskGradingFromText ───────────────────────────────────────────────

/**
 * Parse LLM output text and extract task grading objects.
 * Handles JSON in markdown code fences, bare JSON objects, and common
 * LLM formatting variants (trailing commas, minor whitespace issues).
 *
 * @param {string} rawText - full LLM output from a benchmark grading session
 * @returns {Array<object>} - array of raw taskGrading objects (unvalidated)
 */
function extractTaskGradingFromText(rawText) {
  if (!rawText || typeof rawText !== 'string') { return []; }

  const results = [];

  // Strategy 1: JSON code fences (```json ... ``` or ``` ... ```)
  const fencePattern = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/g;
  let match;
  while ((match = fencePattern.exec(rawText)) !== null) {
    const parsed = tryParseJson(match[1]);
    if (parsed && parsed.taskId && parsed.scores) { results.push(parsed); }
  }

  // Strategy 2: bare JSON objects with taskId key (fallback when no fences)
  if (results.length === 0) {
    const barePattern = /(\{[^{}]*"taskId"[^{}]*(?:\{[^{}]*\}[^{}]*)?\})/g;
    while ((match = barePattern.exec(rawText)) !== null) {
      const parsed = tryParseJson(match[1]);
      if (parsed && parsed.taskId && parsed.scores) { results.push(parsed); }
    }
  }

  return results;
}

/**
 * Attempt to parse a JSON string, applying light fixes for common LLM issues.
 * @param {string} raw
 * @returns {object|null}
 */
function tryParseJson(raw) {
  try { return JSON.parse(raw); } catch (_) { /* fall through */ }
  // Fix: trailing commas before } or ]
  try { return JSON.parse(raw.replace(/,(\s*[}\]])/g, '$1')); } catch (_) { /* fall through */ }
  return null;
}

// ─── Exports ──────────────────────────────────────────────────────────────────

module.exports = {
  validateTaskGrading,
  computeTaskScore,
  buildTaskResultFromLLM,
  computeCompositeScore,
  computeGrade,
  assembleBenchmarkReport,
  extractTaskGradingFromText
};

// ─── CLI Entry Point ──────────────────────────────────────────────────────────

/* istanbul ignore next */
if (require.main === module) {
  const argv = process.argv.slice(2);

  function getArg(flag) {
    const idx = argv.indexOf(flag);
    return idx >= 0 ? argv[idx + 1] : null;
  }

  const mode = argv[0];

  if (mode === '--assemble') {
    const agentName    = getArg('--agent');
    const tier         = getArg('--tier');
    const domain       = getArg('--domain');
    const p1Raw        = getArg('--p1');
    const p2Raw        = getArg('--p2');
    const gradingsPath = getArg('--task-gradings');
    const outputDir    = getArg('--output') || '.';

    if (!agentName || !tier || !domain || !p1Raw || !p2Raw || !gradingsPath) {
      console.error('Usage: node grade-report-bridge.js --assemble --agent NAME --tier TIER');
      console.error('         --domain DOMAIN --p1 N --p2 N --task-gradings PATH [--output DIR]');
      process.exit(1);
    }

    const phase1Score = parseFloat(p1Raw);
    const phase2Score = parseFloat(p2Raw);

    let taskGradings;
    try {
      const raw = fs.readFileSync(gradingsPath, 'utf8');
      const parsed = JSON.parse(raw);
      taskGradings = Array.isArray(parsed) ? parsed : [parsed];
    } catch (e) {
      console.error('[ERROR] Cannot read task gradings from ' + gradingsPath + ': ' + e.message);
      process.exit(1);
    }

    const taskDefs = taskGradings.map(g => ({ id: g.taskId || '', tier, domain }));

    const { report, composite } = assembleBenchmarkReport({
      agentName, tier, domain,
      phase1Score, phase1Findings: {},
      phase2Score, phase2Assessment: {},
      taskGradings, taskDefs,
      previousReport: null
    });

    const ts       = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outFile  = path.join(outputDir, agentName + '-' + ts + '.json');

    try {
      fs.mkdirSync(outputDir, { recursive: true });
      fs.writeFileSync(outFile, JSON.stringify(report, null, 2), 'utf8');
      const workspaceRecord = process.env.MAIS_V2_RECORD_WORKSPACE === '0'
        ? null
        : recordWorkspaceBenchmark({ report, workspaceDir: WORKSPACE_DIR, mode: 'benchmark', evalName: 'assembled benchmark' });
      console.log('[OK] Report written: ' + outFile);
      console.log('[OK] Grade: ' + composite.grade + ' (' + composite.finalScore + '/100)');
      if (workspaceRecord) {
        console.log('[OK] Workspace iteration recorded: ' + workspaceRecord.benchmarkPath);
      }
    } catch (e) {
      console.error('[ERROR] Cannot write report: ' + e.message);
      process.exit(1);
    }
  } else {
    console.log('grade-report-bridge.js -- LLM grading bridge for mais-agent-studiov2');
    console.log('');
    console.log('Modes:');
    console.log('  --assemble   Assemble full benchmark report from LLM task gradings JSON');
    console.log('');
    console.log('Example:');
    console.log('  node grade-report-bridge.js --assemble \\');
    console.log('    --agent mais_back_worker_one --tier emerald --domain back \\');
    console.log('    --p1 92 --p2 78 \\');
    console.log('    --task-gradings /tmp/gradings.json \\');
    console.log('    --output .claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/');
  }
}
