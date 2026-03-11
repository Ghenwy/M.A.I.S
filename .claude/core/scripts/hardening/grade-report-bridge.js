'use strict';
// @owner mais_back_one | @module grade-report-bridge | @domain hardening
// Bridge: LLM examiner output -> report pipeline.
// Validates LLM grading, computes composite score, assembles full report.
//
// Primary grading is performed by the LLM examiner via mais-agent-studio skill
// using grading-protocol.md chain-of-thought analysis.
// This bridge connects that LLM output to the existing report pipeline.

const { PHASE3_WEIGHTS, TIER_ACTIVE_DIMENSIONS } = require('./agent-eval-lib');
const { applyAntiInflation, classifyDefects } = require('./agent-grader');
const { aggregateResults, generateReport } = require('./agent-benchmark-runner');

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
function buildTaskResultFromLLM(taskGrading, taskDef, tier) {
  const scores = taskGrading.scores || {};
  const task_score = computeTaskScore(scores, tier);
  const defects = classifyDefects(scores, tier);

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
    gradedResult: adjusted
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

  for (let i = 0; i < taskGradings.length; i++) {
    const grading = taskGradings[i];
    const taskDef = taskDefs[i] || null;

    const validation = validateTaskGrading(grading, tier);
    const normalizedGrading = validation.normalized;

    const taskResult = buildTaskResultFromLLM(normalizedGrading, taskDef, tier);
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

  return { report, composite, taskResults };
}

// ─── Exports ──────────────────────────────────────────────────────────────────

module.exports = {
  validateTaskGrading,
  computeTaskScore,
  buildTaskResultFromLLM,
  computeCompositeScore,
  computeGrade,
  assembleBenchmarkReport
};
