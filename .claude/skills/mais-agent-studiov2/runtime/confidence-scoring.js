'use strict';

const { CONTRACT, getConfidenceBand } = require('./studio-contract');

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function computeStabilityScore(currentScore, previousScore) {
  if (typeof currentScore !== 'number') {
    return { score: 20, note: 'No phase3 score available' };
  }
  if (typeof previousScore !== 'number') {
    return { score: 60, note: 'No previous baseline available' };
  }
  const delta = Math.abs(currentScore - previousScore);
  return {
    score: clamp(100 - (delta * 4)),
    note: 'Phase3 delta=' + delta
  };
}

function computeGraderDivergenceScore(deltas) {
  if (!Array.isArray(deltas) || deltas.length === 0) {
    return { score: 60, meanDelta: null, note: 'No heuristic-vs-llm comparison available' };
  }
  const meanDelta = deltas.reduce((sum, value) => sum + value, 0) / deltas.length;
  return {
    score: clamp(100 - (meanDelta * 3)),
    meanDelta: Math.round(meanDelta * 10) / 10,
    note: 'Mean heuristic-vs-llm delta=' + meanDelta.toFixed(1)
  };
}

function computeArtifactIntegrityScore({ report, runManifestPresent, suiteManifestPresent }) {
  let score = 100;
  if (!report || !report.agent_name || !Array.isArray(report.tasks)) score -= 35;
  if (!report || !report.confidence) score -= 20;
  if (!runManifestPresent) score -= 20;
  if (!suiteManifestPresent) score -= 10;
  if (!report || !report.contract_version) score -= 15;
  return {
    score: clamp(score),
    note: 'run_manifest=' + Boolean(runManifestPresent) + ' suite_manifest=' + Boolean(suiteManifestPresent)
  };
}

function computeGradingConsistencyScore(taskGradings, validationErrorsCount = 0) {
  if (!Array.isArray(taskGradings) || taskGradings.length === 0) {
    return { score: 45, note: 'No task gradings available' };
  }
  const withEvidence = taskGradings.filter(grading => {
    const evidence = grading.evidence || {};
    return Object.values(evidence).every(value => typeof value === 'string' && value.trim().length >= 10);
  }).length;
  const completeness = (withEvidence / taskGradings.length) * 100;
  const penalty = validationErrorsCount * 12;
  return {
    score: clamp(Math.round(completeness) - penalty),
    note: 'task_evidence=' + withEvidence + '/' + taskGradings.length + ' validation_errors=' + validationErrorsCount
  };
}

function computeConfidence(params) {
  const weights = CONTRACT.scoring.confidence.weights;
  const stability = computeStabilityScore(params.currentScore, params.previousScore);
  const divergence = computeGraderDivergenceScore(params.deltas);
  const artifactIntegrity = computeArtifactIntegrityScore(params);
  const gradingConsistency = computeGradingConsistencyScore(
    params.taskGradings || [],
    params.validationErrorsCount || 0
  );

  const weighted = (
    stability.score * weights.stability +
    divergence.score * weights.grader_divergence +
    artifactIntegrity.score * weights.artifact_integrity +
    gradingConsistency.score * weights.grading_consistency
  );

  const score = Math.round(weighted);
  return {
    score,
    band: getConfidenceBand(score),
    factors: {
      stability,
      grader_divergence: divergence,
      artifact_integrity: artifactIntegrity,
      grading_consistency: gradingConsistency
    }
  };
}

module.exports = {
  computeConfidence,
  computeStabilityScore,
  computeGraderDivergenceScore,
  computeArtifactIntegrityScore,
  computeGradingConsistencyScore
};
