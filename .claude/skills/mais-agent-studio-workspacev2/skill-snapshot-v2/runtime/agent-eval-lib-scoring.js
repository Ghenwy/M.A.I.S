'use strict';

const {
  SCORING_WEIGHTS,
  GRADE_THRESHOLDS,
  CLASSIFICATION_THRESHOLDS
} = require('./agent-eval-lib-config');

function scoreFrontmatter(staticResult) {
  const fm = staticResult.fm || {};
  return fm.valid ? 20 : Math.max(0, 20 - (fm.errors || []).length * 3);
}

function scoreSections(staticResult) {
  const sections = staticResult.sections || {};
  if (sections.valid) {
    return 25;
  }
  return Math.max(0, 25 - (sections.missing || []).length * 2);
}

function scoreLocBudget(staticResult) {
  const loc = staticResult.loc || {};
  if (loc.valid) {
    return 20;
  }
  return loc.withinTolerance ? 10 : 0;
}

function scoreHierarchy(staticResult) {
  const hierarchy = staticResult.hierarchy || {};
  return hierarchy.parentOk && hierarchy.childrenOk ? 15 : 0;
}

function scoreContractPresence(contractResult) {
  const preflight = contractResult.preflight || {};
  const outputFormat = contractResult.outputFormat || {};
  const memoryProtocol = contractResult.memoryProtocol || {};
  let score = 0;
  if (preflight.complete) {
    score += 10;
  }
  if (outputFormat.present) {
    score += 5;
  }
  if (memoryProtocol.present) {
    score += 5;
  }
  return score;
}

function applySpecPenalties(score, staticResult) {
  const sections = staticResult.sections || {};
  const loc = staticResult.loc || {};
  let adjusted = score;
  if (loc.blocked) {
    adjusted = Math.max(0, adjusted - 20);
  }
  if (sections.format === 'legacy') {
    adjusted = Math.max(0, adjusted - 20);
  }
  return adjusted;
}

function computeSpecComplianceScore(staticResult, contractResult) {
  let score = 0;
  score += scoreFrontmatter(staticResult);
  score += scoreSections(staticResult);
  score += scoreLocBudget(staticResult);
  score += scoreHierarchy(staticResult);
  score += scoreContractPresence(contractResult);
  return Math.min(100, Math.max(0, applySpecPenalties(score, staticResult)));
}

function computeContentQualityScore(qualityResult) {
  const description = qualityResult.description || {};
  const specialization = qualityResult.specialization || {};
  const crossrefs = qualityResult.crossrefs || {};
  const antipatterns = qualityResult.antipatterns || {};

  let score = 0;
  score += (description.score || 0) * 0.30;
  score += (specialization.score || 0) * 0.30;
  score += crossrefs.total === 0 ? 20 : ((crossrefs.valid / crossrefs.total) * 20);
  score += (antipatterns.score || 0) * 0.20;
  return Math.min(100, Math.max(0, score));
}

function scorePreflight(contractResult) {
  const preflight = contractResult.preflight || {};
  if (preflight.complete) {
    return 25;
  }
  if (preflight.stepsRequired > 0) {
    return Math.round(((preflight.stepsFound || 0) / preflight.stepsRequired) * 25);
  }
  return 0;
}

function scoreDiamondGates(contractResult) {
  const diamondGates = contractResult.diamondGates || {};
  if (!diamondGates.required) {
    return 10;
  }
  return diamondGates.present ? 20 : 0;
}

function scoreHardRules(contractResult) {
  const hardRules = contractResult.hardRules || {};
  return Math.min(25, (hardRules.referenced || []).length * 5);
}

function scoreHeartbeatAndEscalation(contractResult) {
  const heartbeat = contractResult.heartbeat || {};
  const escalation = contractResult.escalation || {};
  let score = 0;
  if (heartbeat.present) {
    score += 15;
  }
  score += escalation.targetCorrect ? 15 : (escalation.mentions ? 7 : 0);
  return score;
}

function computeTechnicalDepthScore(contractResult) {
  let score = 0;
  score += scorePreflight(contractResult);
  score += scoreDiamondGates(contractResult);
  score += scoreHardRules(contractResult);
  score += scoreHeartbeatAndEscalation(contractResult);
  return Math.min(100, Math.max(0, score));
}

function scoreTools(staticResult) {
  const fm = staticResult.fm || {};
  return Math.max(0, 15 - (fm.errors || []).filter(e => e.startsWith('Invalid tool')).length * 3);
}

function scoreSkills(staticResult) {
  const skills = staticResult.skills || {};
  return skills.valid ? 15 : Math.max(0, 15 - (skills.invalid || []).length * 3);
}

function scoreMemoryAndHeartbeat(staticResult, contractResult) {
  const version = staticResult.version || {};
  const memoryProtocol = contractResult.memoryProtocol || {};
  const heartbeat = contractResult.heartbeat || {};
  const escalation = contractResult.escalation || {};
  let score = 0;
  if (version.valid) {
    score += 10;
  }
  if (memoryProtocol.present) {
    score += 20;
  }
  score += escalation.targetCorrect ? 20 : (escalation.mentions ? 10 : 0);
  score += heartbeat.hasRequiredFields ? 20 : (heartbeat.present ? 10 : 0);
  return score;
}

function computeOperationabilityScore(staticResult, contractResult) {
  let score = 0;
  score += scoreTools(staticResult);
  score += scoreSkills(staticResult);
  score += scoreMemoryAndHeartbeat(staticResult, contractResult);
  return Math.min(100, Math.max(0, score));
}

function computeDimensionScores(staticResult, contractResult, qualityResult) {
  const sc = Math.round(computeSpecComplianceScore(staticResult, contractResult));
  const cq = Math.round(computeContentQualityScore(qualityResult));
  const td = Math.round(computeTechnicalDepthScore(contractResult));
  const op = Math.round(computeOperationabilityScore(staticResult, contractResult));
  const total = Math.round(sc * SCORING_WEIGHTS.sc + cq * SCORING_WEIGHTS.cq + td * SCORING_WEIGHTS.td + op * SCORING_WEIGHTS.op);
  return { sc, cq, td, op, total };
}

function computeGrade(score) {
  if (score >= GRADE_THRESHOLDS['S+']) return 'S+';
  if (score >= GRADE_THRESHOLDS.S) return 'S';
  if (score >= GRADE_THRESHOLDS.A) return 'A';
  if (score >= GRADE_THRESHOLDS.B) return 'B';
  if (score >= GRADE_THRESHOLDS.C) return 'C';
  if (score >= GRADE_THRESHOLDS.D) return 'D';
  return 'CR';
}

function classifyAgent(score) {
  if (score >= CLASSIFICATION_THRESHOLDS.ENTERPRISE) return 'ENTERPRISE';
  if (score >= CLASSIFICATION_THRESHOLDS.PROFESSIONAL) return 'PROFESSIONAL';
  if (score >= 70) return 'AMATEUR';
  return 'CRITICAL';
}

module.exports = {
  computeSpecComplianceScore,
  computeContentQualityScore,
  computeTechnicalDepthScore,
  computeOperationabilityScore,
  computeDimensionScores,
  computeGrade,
  classifyAgent
};
