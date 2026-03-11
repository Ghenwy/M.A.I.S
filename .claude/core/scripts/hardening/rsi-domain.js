#!/usr/bin/env node
/**
 * RSI Domain Core - Pure Hexagonal Domain Logic
 *
 * ZERO I/O: No require('fs'), no child_process, no path.resolve.
 * Pure functions only. All side effects handled by infrastructure adapters.
 *
 * @version 1.0.0
 * @created 2026-03-10
 */

'use strict';

// --- Error Types ---

class RsiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = 'RsiError';
  }
}

// --- Constants ---

const GRADE_THRESHOLDS = {
  'S+': 95, S: 90, A: 85, B: 80, C: 75, D: 70, CR: 0
};

const URGENCY_MAP = {
  'S+': 'SKIP', S: 'SKIP', A: 'SKIP',
  B: 'QUEUE', C: 'QUEUE',
  D: 'IMMEDIATE', CR: 'IMMEDIATE_ALERT'
};

const DIMENSION_TARGETS = { sc: 90, cq: 85, td: 80, op: 90 };

const VIGIL_PATH_PATTERN = /^\.claude\/agent-memory\/mais_[a-z_]+\/MEMORY\.md$/;

// --- Gap Analysis ---

function computeGapAnalysis(benchmarkEntry, targets) {
  const t = targets || DIMENSION_TARGETS;
  const gaps = [];
  for (const dim of Object.keys(t)) {
    const actual = (benchmarkEntry && benchmarkEntry[dim]) || 0;
    const target = t[dim];
    if (actual < target) {
      gaps.push({
        dimension: dim,
        actual: actual,
        target: target,
        delta: target - actual,
        severity: target - actual > 20 ? 'HIGH' : target - actual > 10 ? 'MEDIUM' : 'LOW'
      });
    }
  }
  return gaps;
}

function rankGapsBySeverity(gapResults) {
  if (!gapResults || !Array.isArray(gapResults)) return [];
  return gapResults.slice().sort((a, b) => b.delta - a.delta);
}

function classifyUrgency(grade) {
  if (!grade || typeof grade !== 'string') return 'IMMEDIATE_ALERT';
  return URGENCY_MAP[grade] || 'IMMEDIATE_ALERT';
}

// --- Bellman Utility ---

function bellmanUpdate(uOld, reward, alpha) {
  const a = typeof alpha === 'number' ? alpha : 0.1;
  return uOld + a * (reward - uOld);
}

function shouldPrune(utility, uses) {
  return utility < 0.3 && uses >= 5;
}

// --- VIGIL Guard ---

function validateVigilPath(relativePath) {
  if (!relativePath || typeof relativePath !== 'string') {
    throw new RsiError('RSI-VIGIL-001', 'Invalid path: path must be a non-empty string');
  }
  if (!VIGIL_PATH_PATTERN.test(relativePath)) {
    throw new RsiError(
      'RSI-VIGIL-001',
      'VIGIL violation: path "' + relativePath + '" is not an allowed agent-memory MEMORY.md path'
    );
  }
}

// --- Patch Generation ---

function generatePatchContent(diagnosisApproved, agentName, timestamp) {
  if (!diagnosisApproved || !agentName) {
    throw new RsiError('RSI-PATCH-001', 'Missing diagnosis or agent name for patch generation');
  }
  const ts = timestamp || new Date().toISOString();
  const gaps = diagnosisApproved.gaps || [];
  const recommendations = diagnosisApproved.recommendations || [];

  let content = '## Adaptive Section (VIGIL -- mutable by RSI)\n\n';
  content += '### Domain Insights\n';
  content += '- RSI cycle applied: ' + ts + '\n';
  content += '- Agent: ' + agentName + '\n';
  if (gaps.length > 0) {
    content += '- Focus areas: ' + gaps.map(function(g) { return g.dimension; }).join(', ') + '\n';
  }
  content += '\n### Cross-References\n';
  for (var i = 0; i < recommendations.length; i++) {
    content += '- ' + recommendations[i] + '\n';
  }
  content += '\n### Technical Depth Notes\n';
  for (var j = 0; j < gaps.length; j++) {
    var g = gaps[j];
    content += '- ' + g.dimension + ': delta=' + g.delta + ' (' + g.severity + ')\n';
  }
  return content;
}

function verifyPatchEffect(preScores, postScores) {
  if (!preScores || !postScores) {
    return { delta: 0, improved: false, regressed: false };
  }
  var preTotal = typeof preScores.total === 'number' ? preScores.total : 0;
  var postTotal = typeof postScores.total === 'number' ? postScores.total : 0;
  var delta = postTotal - preTotal;
  return {
    delta: delta,
    improved: delta > 0,
    regressed: delta < 0
  };
}

// --- Reflection ---

function generateReflection(diagnosis, agentMeta) {
  if (!diagnosis) {
    throw new RsiError('RSI-REFLECT-001', 'Missing diagnosis for reflection');
  }
  var gaps = diagnosis.gaps || [];
  var grade = diagnosis.grade || 'CR';
  var name = (agentMeta && agentMeta.name) || 'unknown';
  var recommendations = [];

  for (var i = 0; i < gaps.length; i++) {
    var g = gaps[i];
    if (g.severity === 'HIGH') {
      recommendations.push('CRITICAL: Improve ' + g.dimension + ' by ' + g.delta + ' points');
    } else if (g.severity === 'MEDIUM') {
      recommendations.push('IMPORTANT: Address ' + g.dimension + ' gap of ' + g.delta + ' points');
    } else {
      recommendations.push('MINOR: Fine-tune ' + g.dimension + ' (' + g.delta + ' points below target)');
    }
  }

  return {
    agent: name,
    grade: grade,
    urgency: classifyUrgency(grade),
    gaps: gaps,
    recommendations: recommendations,
    timestamp: new Date().toISOString()
  };
}

function generateJudgement(reflection, acceptanceCriteria) {
  if (!reflection) {
    return { verdict: 'FAIL', reason: 'No reflection provided' };
  }
  var criteria = acceptanceCriteria || { maxHighGaps: 0, maxTotalGaps: 3 };
  var highGaps = (reflection.gaps || []).filter(function(g) { return g.severity === 'HIGH'; });
  var totalGaps = (reflection.gaps || []).length;

  var passed = true;
  var reasons = [];

  if (highGaps.length > (criteria.maxHighGaps || 0)) {
    passed = false;
    reasons.push('HIGH gaps: ' + highGaps.length + ' (max ' + criteria.maxHighGaps + ')');
  }
  if (totalGaps > (criteria.maxTotalGaps || 3)) {
    passed = false;
    reasons.push('Total gaps: ' + totalGaps + ' (max ' + criteria.maxTotalGaps + ')');
  }

  return {
    verdict: passed ? 'PASS' : 'FAIL',
    reason: reasons.length > 0 ? reasons.join('; ') : 'All criteria met',
    highGaps: highGaps.length,
    totalGaps: totalGaps,
    criteria: criteria
  };
}

// --- AP-RSI-009: Coherence Check ---

// Named constant for AP-RSI-009 guard identifier
var AP_RSI_009 = 'AP-RSI-009';

/**
 * validateCoherence - AP-RSI-009 coherence check
 *
 * Verifies cross-dimension consistency before judging or patching.
 * Catches contradictory gap signals (e.g., op above target while all
 * other dimensions are failing) and missing/unparseable agent memory.
 *
 * @param {string} agentName - Agent identifier
 * @param {object|null} memoryData - Parsed agent memory object (or null if missing)
 * @param {object|null} metricsData - Benchmark/scores object for this agent (or null)
 * @returns {{ pass: boolean, issues: string[] }}
 */
function validateCoherence(agentName, memoryData, metricsData) {
  var issues = [];

  // Check 1: agent memory must exist and be parseable
  if (!memoryData) {
    issues.push(AP_RSI_009 + ': Agent memory missing or unparseable for ' + agentName);
  }

  // Check 2: metricsData must be present
  if (!metricsData) {
    issues.push(AP_RSI_009 + ': No benchmark metrics found for ' + agentName);
  }

  if (metricsData && typeof metricsData === 'object') {
    var dims = Object.keys(DIMENSION_TARGETS);
    var belowCount = 0;
    var aboveCount = 0;

    for (var i = 0; i < dims.length; i++) {
      var dim = dims[i];
      var actual = typeof metricsData[dim] === 'number' ? metricsData[dim] : null;
      if (actual === null) continue;
      if (actual < DIMENSION_TARGETS[dim]) {
        belowCount++;
      } else {
        aboveCount++;
      }
    }

    // Check 3: contradictory signals -- one dimension above target while majority failing
    if (aboveCount === 1 && belowCount >= 3) {
      issues.push(
        AP_RSI_009 + ': Contradictory gap signals for ' + agentName +
        ' -- 1 dimension above target while ' + belowCount + ' are failing'
      );
    }

    // Check 4: adaptive section reference consistency
    if (memoryData && typeof memoryData === 'object' && memoryData.lastRsiCycle) {
      var lastAgent = memoryData.lastAgent;
      if (lastAgent && lastAgent !== agentName) {
        issues.push(
          AP_RSI_009 + ': Adaptive section agent mismatch -- memory references "' +
          lastAgent + '" but current agent is "' + agentName + '"'
        );
      }
    }
  }

  return { pass: issues.length === 0, issues: issues };
}

// --- Exports ---

module.exports = {
  RsiError,
  GRADE_THRESHOLDS,
  URGENCY_MAP,
  DIMENSION_TARGETS,
  VIGIL_PATH_PATTERN,
  AP_RSI_009,
  computeGapAnalysis,
  rankGapsBySeverity,
  classifyUrgency,
  bellmanUpdate,
  shouldPrune,
  validateVigilPath,
  generatePatchContent,
  verifyPatchEffect,
  generateReflection,
  generateJudgement,
  validateCoherence
};
