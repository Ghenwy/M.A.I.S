'use strict';
// @owner mais_back_one | @module agent-eval-lib-scoring | @domain hardening
// Scores for the static agent evaluation. Three dimensions, 0-100 each:
//   sc (spec compliance)  frontmatter Claude Code accepts, skills that exist, read-only claims backed by tools
//   cq (content quality)  description fit for the always-loaded list, prompt under the token ceiling
//   td (technical depth)  nothing phantom: mechanisms, paths and names the prompt cites exist

const {
  SCORING_WEIGHTS,
  GRADE_THRESHOLDS,
  CLASSIFICATION_THRESHOLDS, BLOCKED_TOTAL_CAP
} = require('./agent-eval-lib-config');

const FRONTMATTER_POINTS = 60;
const FRONTMATTER_ERROR_COST = 15;
const SKILLS_POINTS = 15;
const READ_ONLY_POINTS = 25;
const DESCRIPTION_SHARE = 0.5;
const BUDGET_POINTS = 50;
const BUDGET_OVER_POINTS = 25;
const PHANTOM_POINTS = 40;
const PHANTOM_COST = 20;
const PATH_POINTS = 30;
const NAME_POINTS = 30;

function clamp(score) {
  return Math.min(100, Math.max(0, score));
}

function scoreFrontmatter(staticResult) {
  const fm = staticResult.fm || {};
  if (fm.valid) return FRONTMATTER_POINTS;
  const errorCount = (fm.errors || []).length;
  if (errorCount === 0) return 0;
  return Math.max(0, FRONTMATTER_POINTS - errorCount * FRONTMATTER_ERROR_COST);
}

function scoreSkills(staticResult) {
  const skills = staticResult.skills || {};
  return skills.valid ? SKILLS_POINTS : 0;
}

function scoreReadOnly(consistencyResult) {
  const readOnly = consistencyResult.readOnly || {};
  return readOnly.consistent ? READ_ONLY_POINTS : 0;
}

function computeSpecComplianceScore(staticResult, consistencyResult) {
  const score = scoreFrontmatter(staticResult) + scoreSkills(staticResult) + scoreReadOnly(consistencyResult);
  return clamp(score);
}

function scoreBudget(staticResult) {
  const budget = staticResult.budget || {};
  if (budget.valid) return BUDGET_POINTS;
  if (budget.blocked === false) return BUDGET_OVER_POINTS;
  return 0;
}

function computeContentQualityScore(staticResult, qualityResult) {
  const description = qualityResult.description || {};
  const descriptionScore = (description.score || 0) * DESCRIPTION_SHARE;
  return clamp(descriptionScore + scoreBudget(staticResult));
}

function scoreReferenceShare(reference, points) {
  if (!reference || reference.total === undefined) return 0;
  if (reference.total === 0) return points;
  return (reference.valid / reference.total) * points;
}

function scorePhantoms(consistencyResult) {
  const phantoms = consistencyResult.phantoms;
  if (!phantoms) return 0;
  const cost = (phantoms.found || []).length * PHANTOM_COST;
  return Math.max(0, PHANTOM_POINTS - cost);
}

function computeTechnicalDepthScore(consistencyResult, qualityResult) {
  const pathScore = scoreReferenceShare(qualityResult.paths, PATH_POINTS);
  const nameScore = scoreReferenceShare(qualityResult.names, NAME_POINTS);
  return clamp(scorePhantoms(consistencyResult) + pathScore + nameScore);
}

/**
 * @param {Object} staticResult - { fm, skills, budget }
 * @param {Object} consistencyResult - { readOnly, phantoms }
 * @param {Object} qualityResult - { description, paths, names }
 * @returns {{sc: number, cq: number, td: number, total: number}}
 */
function computeDimensionScores(staticResult, consistencyResult, qualityResult) {
  const sc = Math.round(computeSpecComplianceScore(staticResult, consistencyResult));
  const cq = Math.round(computeContentQualityScore(staticResult, qualityResult));
  const td = Math.round(computeTechnicalDepthScore(consistencyResult, qualityResult));
  const weighted = sc * SCORING_WEIGHTS.sc + cq * SCORING_WEIGHTS.cq + td * SCORING_WEIGHTS.td;
  const rounded = Math.round(weighted);
  const blocked = hasBlockingDefect(staticResult, consistencyResult);
  const total = blocked ? Math.min(rounded, BLOCKED_TOTAL_CAP) : rounded;
  return { sc, cq, td, total };
}

function hasBlockingDefect(staticResult, consistencyResult) {
  const budget = (staticResult && staticResult.budget) || {};
  const readOnly = (consistencyResult && consistencyResult.readOnly) || {};
  const overHardCeiling = budget.blocked === true;
  const falseReadOnlyClaim = readOnly.consistent === false;
  return overHardCeiling || falseReadOnlyClaim;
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
  computeDimensionScores,
  computeGrade,
  classifyAgent
};
