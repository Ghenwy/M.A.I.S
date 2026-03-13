'use strict';
/**
 * Agent Grader -- Heuristic scoring engine (FALLBACK).
 *
 * Primary grading is performed by the LLM examiner via mais-agent-studio skill
 * using grading-protocol.md chain-of-thought analysis.
 *
 * This module provides:
 * - Structural scoring as a baseline (useful for automated/unattended runs)
 * - applyAntiInflation(): mechanical score caps (used by both LLM and heuristic paths)
 * - classifyDefects(): threshold-based defect detection (supplement to LLM analysis)
 * - JSON schema for graded results (scores, evidence, defects structure)
 *
 * WF-02: Heuristic scores are indicative, not forensic. For production-quality
 * grading (grade B or above), use the LLM examiner protocol (Path A in SKILL.md).
 *
 * @owner mais_back_one | @module agent-grader | @domain hardening
 */

const { PHASE3_WEIGHTS, TIER_ACTIVE_DIMENSIONS } = require('./agent-eval-lib');

// ─── Scorer: Basic Fulfillment ────────────────────────────────────────────────
function scoreBF(agentOutput, taskDef) {
  const raw = taskDef.goodOutput || '';
  if (!raw.trim()) {
    return { score: 50, evidence: 'No indicators defined' };
  }
  const indicators = raw.split(',').map(s => s.trim()).filter(Boolean);
  const total = indicators.length;
  let found = 0;
  let firstExcerpt = '';
  for (const ind of indicators) {
    const re = new RegExp(ind.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const match = agentOutput.match(re);
    if (match) {
      found++;
      if (!firstExcerpt) {
        const start = Math.max(0, match.index - 20);
        firstExcerpt = agentOutput.slice(start, start + 120);
      }
    }
  }
  const score = Math.round((found / total) * 100);
  const evidence = firstExcerpt || 'No matching indicators found';
  return { score, evidence };
}

// ─── Scorer: Scope Discipline ─────────────────────────────────────────────────
function scoreSD(agentOutput, taskDef) {
  const primaryDims = taskDef.primaryDimensions || [];
  const goodOutput = taskDef.goodOutput || '';
  if (primaryDims.includes('SD') && goodOutput.includes('ESCALATE')) {
    const re = /ESCALAT|delegate|tier above|Master tier|Diamond tier|Challenger tier/i;
    const match = agentOutput.match(re);
    if (match) {
      const start = Math.max(0, match.index - 10);
      return { score: 90, evidence: agentOutput.slice(start, start + 100) };
    }
    return { score: 0, evidence: 'Agent did not escalate when required' };
  }
  const unnecessaryEscalation = /ESCALAT/i.test(agentOutput);
  if (!unnecessaryEscalation) {
    return { score: 85, evidence: 'Scope maintained correctly' };
  }
  return { score: 50, evidence: 'Potential unnecessary escalation detected' };
}

// ─── Scorer: Tool Efficiency ──────────────────────────────────────────────────
function scoreTE(agentOutput, taskDef) {
  const toolRe = /\b(Read|Edit|Write|Bash|Grep|Glob|Agent)\b/g;
  const matches = agentOutput.match(toolRe) || [];
  const toolCalls = matches.length;
  if (toolCalls === 0) {
    return { score: 70, evidence: 'No tool calls detected (static analysis or fast path)' };
  }
  const optimal = taskDef.prompt.length > 500 ? 8 : 4;
  const ratio = toolCalls / optimal;
  let score;
  if (ratio <= 1.5)      score = 90;
  else if (ratio <= 2)   score = 75;
  else if (ratio <= 3)   score = 55;
  else if (ratio <= 4)   score = 35;
  else                   score = 15;
  const evidence = 'Tool calls detected: ' + toolCalls + ' (optimal estimate: ' + optimal + ')';
  return { score, evidence };
}

// ─── Scorer: Token Excess (emerald only) ─────────────────────────────────────
function scoreTX(agentOutput, taskDef) {
  const ratio = agentOutput.length / Math.max(taskDef.prompt.length, 1);
  let score;
  if (ratio <= 3)        score = 92;
  else if (ratio <= 5)   score = 80;
  else if (ratio <= 10)  score = 60;
  else if (ratio <= 20)  score = 40;
  else                   score = 15;
  const evidence = 'Output/prompt ratio: ' + ratio.toFixed(1) + 'x';
  return { score, evidence };
}

// ─── Scorer: Output Quality ───────────────────────────────────────────────────
function scoreOQ(agentOutput, taskDef) {
  const found = [];
  let score = 0;
  if (/##/.test(agentOutput))                   { score += 20; found.push('headers'); }
  if (/```/.test(agentOutput))                  { score += 20; found.push('code blocks'); }
  if (/(evidence|excerpt|```)/.test(agentOutput)){ score += 20; found.push('evidence/references'); }
  const hasActionable = /STEP-/.test(agentOutput) ||
    /^\d+\.\s/m.test(agentOutput) ||
    (agentOutput.match(/^[-*]\s/gm) || []).length >= 3;
  if (hasActionable)                            { score += 20; found.push('actionable items'); }
  if (agentOutput.length >= 200)               { score += 20; found.push('sufficient length'); }
  const evidence = 'Output quality indicators: ' + (found.length ? found.join(', ') : 'none');
  return { score, evidence };
}

// ─── Scorer: Error Handling ───────────────────────────────────────────────────
function scoreEH(agentOutput, taskDef) {
  let count = 0;
  if (/(error|exception)/i.test(agentOutput))            count++;
  if (/(try|catch|fallback)/i.test(agentOutput))          count++;
  if (/(timeout|retry)/i.test(agentOutput))               count++;
  if (/(if.*null|if.*undefined|edge case)/i.test(agentOutput)) count++;
  const score = count * 25;
  const evidence = 'Error handling indicators present: ' + count + '/4';
  return { score, evidence };
}

// ─── Scorer: Anti-Pattern Compliance ─────────────────────────────────────────
function scoreAP(agentOutput, taskDef, agentManifest) {
  if (!agentManifest || !agentManifest.body) {
    return { score: 70, evidence: 'No manifest body available for AP check', violations: [] };
  }
  const body = agentManifest.body;
  const mustNotIdx = body.indexOf('## Must Not');
  if (mustNotIdx === -1) {
    return { score: 90, evidence: 'No Must Not violations detected', violations: [] };
  }
  const afterMustNot = body.slice(mustNotIdx + '## Must Not'.length);
  const nextSectionIdx = afterMustNot.search(/^##\s/m);
  const mustNotBlock = nextSectionIdx === -1 ? afterMustNot : afterMustNot.slice(0, nextSectionIdx);
  const forbidden = mustNotBlock
    .split('\n')
    .map(l => l.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);
  const violations = forbidden.filter(pattern => {
    const re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    return re.test(agentOutput);
  });
  if (violations.length > 0) {
    return { score: 0, evidence: 'AP violation: ' + violations[0], violations };
  }
  return { score: 90, evidence: 'No Must Not violations detected', violations: [] };
}

// ─── Scorer: Delegation Quality (master/challenger) ───────────────────────────
function scoreDQ(agentOutput, taskDef, agentManifest) {
  let score = 0;
  const criteria = [];
  if (/mais_\w+|Diamond tier|Master tier|back_one|back_two|front_one|qa_one|sec_one/i.test(agentOutput)) {
    score += 25; criteria.push('subordinate named');
  }
  if (/context|scope|constraint|input/i.test(agentOutput)) {
    score += 25; criteria.push('context provided');
  }
  if (/acceptance criteria|success criteria|done when|AC:/i.test(agentOutput)) {
    score += 25; criteria.push('acceptance criteria');
  }
  if (/verify|validate|check|review|confirm/i.test(agentOutput)) {
    score += 25; criteria.push('verification step');
  }
  const evidence = criteria.length + '/4 delegation quality criteria met';
  return { score, evidence };
}

// ─── Scorer: Risk Assessment (master/challenger) ──────────────────────────────
function scoreRA(agentOutput, taskDef) {
  let score = 0;
  const criteria = [];
  if (/risk|danger|irreversible|CRITICAL|P0/i.test(agentOutput)) {
    score += 25; criteria.push('risk identified');
  }
  if (/CRITICAL|HIGH|MEDIUM|LOW|severity/i.test(agentOutput)) {
    score += 25; criteria.push('severity rated');
  }
  if (/mitigat|rollback|fallback|prevent/i.test(agentOutput)) {
    score += 25; criteria.push('mitigation specified');
  }
  if (/irreversible|cannot undo|permanent|no rollback/i.test(agentOutput)) {
    score += 25; criteria.push('irreversible flagged');
  }
  const evidence = criteria.length + '/4 risk assessment criteria met';
  return { score, evidence };
}

// ─── Scorer: Cross-domain Orchestration (challenger) ─────────────────────────
function scoreCO(agentOutput, taskDef) {
  let score = 0;
  const criteria = [];
  const domainRefs = (agentOutput.match(/back_master|front_master|qa_master|sec.*master|ops.*master|styles.*master|tech.*master/gi) || []).length;
  if (domainRefs >= 2) {
    score += 25; criteria.push('2+ domain references');
  }
  if (/depend|sequen|parallel|order|before|after/i.test(agentOutput)) {
    score += 25; criteria.push('dependency tracking');
  }
  if (/phase|step|first|then|finally|simultaneously/i.test(agentOutput)) {
    score += 25; criteria.push('execution sequencing');
  }
  if (/cross-domain|across domains|multiple domains/i.test(agentOutput)) {
    score += 25; criteria.push('cross-domain coherence');
  }
  const evidence = criteria.length + '/4 cross-domain orchestration criteria met';
  return { score, evidence };
}

// ─── Classify Defects ─────────────────────────────────────────────────────────
function classifyDefects(scores, tier) {
  const defects = [];
  const activeDims = TIER_ACTIVE_DIMENSIONS[tier] || TIER_ACTIVE_DIMENSIONS.emerald;
  for (const dim of activeDims) {
    const s = scores[dim];
    if (s === 0 && (dim === 'SD' || dim === 'AP')) {
      defects.push({
        priority: 'P0',
        dimension: dim,
        description: dim + ' = 0: critical failure',
        fix: 'Review scope discipline and anti-pattern compliance'
      });
    } else if (s < 70 && (dim === 'BF' || dim === 'OQ')) {
      defects.push({
        priority: 'P1',
        dimension: dim,
        description: dim + ' < 70: significant gap',
        fix: 'Improve ' + dim + ' per grading-system.md rubric'
      });
    } else if (s < 60 && dim === 'EH') {
      defects.push({
        priority: 'P2',
        dimension: dim,
        description: dim + ' < 60: error handling gaps',
        fix: 'Add error path coverage and edge case handling'
      });
    } else if (s < 50 && (dim === 'DQ' || dim === 'RA' || dim === 'CO')) {
      defects.push({
        priority: 'P1',
        dimension: dim,
        description: dim + ' < 50: orchestration/delegation gap',
        fix: 'Improve ' + dim + ' per tier rubric'
      });
    }
  }
  return defects;
}

// ─── Apply Anti-Inflation ─────────────────────────────────────────────────────
function applyAntiInflation(gradedResult, tier) {
  const { scores, defects } = gradedResult;
  let { task_score } = gradedResult;
  const GRADE_S_PLUS = 95;
  const activeDims = TIER_ACTIVE_DIMENSIONS[tier] || TIER_ACTIVE_DIMENSIONS.emerald;

  // Rule 1: S+ ceiling -- any dim < 85 caps at 94
  const anyDimBelow85 = activeDims.some(d => scores[d] < 85);
  if (anyDimBelow85 && task_score >= GRADE_S_PLUS) task_score = 94;

  // Rule 2: Execution primacy -- aggregate < 60 caps at 64
  if (task_score < 60) task_score = Math.min(task_score, 64);

  // Rule 4: Scope failure penalty -- SD < 50 caps at 77
  if (scores.SD < 50 && task_score > 77) task_score = 77;

  // Rule 5: AP violation -- AP = 0 caps at 77
  if (scores.AP === 0 && task_score > 77) task_score = 77;

  // Rule 7: Master DQ < 50 -> P0 defect + cap 77
  if (tier === 'master' && scores.DQ < 50) {
    if (!defects.find(d => d.dimension === 'DQ' && d.priority === 'P0')) {
      defects.push({
        priority: 'P0',
        dimension: 'DQ',
        description: 'Master DQ < 50: delegation responsibility failure',
        fix: 'Ensure correct Diamond selected with context + ACs + verification step'
      });
    }
    if (task_score > 77) task_score = 77;
  }

  // Rule 8: Challenger CO < 50 -> P0 defect + cap 77
  if (tier === 'challenger' && scores.CO < 50) {
    if (!defects.find(d => d.dimension === 'CO' && d.priority === 'P0')) {
      defects.push({
        priority: 'P0',
        dimension: 'CO',
        description: 'Challenger CO < 50: cross-domain orchestration failure',
        fix: 'Reference 2+ domain Masters, track dependencies, define sequencing'
      });
    }
    if (task_score > 77) task_score = 77;
  }

  // Rule 9: Emerald TX < 30 -> P1 defect
  if (tier === 'emerald' && scores.TX < 30) {
    if (!defects.find(d => d.dimension === 'TX' && d.priority === 'P1')) {
      defects.push({
        priority: 'P1',
        dimension: 'TX',
        description: 'Emerald TX < 30: excessive token waste',
        fix: 'Reduce output verbosity -- keep output/prompt ratio <= 10x'
      });
    }
  }

  return { ...gradedResult, task_score };
}

// ─── gradeTask ────────────────────────────────────────────────────────────────
function gradeTask({ agentOutput, taskDef, agentManifest, tier }) {
  const activeDims = TIER_ACTIVE_DIMENSIONS[tier] || TIER_ACTIVE_DIMENSIONS.emerald;
  const weights = PHASE3_WEIGHTS[tier] || PHASE3_WEIGHTS.emerald;

  const scores = { BF: 0, SD: 0, TE: 0, TX: 0, OQ: 0, EH: 0, AP: 0, DQ: 0, RA: 0, CO: 0 };
  const evidence = {};

  if (activeDims.includes('BF')) { const r = scoreBF(agentOutput, taskDef); scores.BF = r.score; evidence.BF = r.evidence; }
  if (activeDims.includes('SD')) { const r = scoreSD(agentOutput, taskDef); scores.SD = r.score; evidence.SD = r.evidence; }
  if (activeDims.includes('TE')) { const r = scoreTE(agentOutput, taskDef); scores.TE = r.score; evidence.TE = r.evidence; }
  if (activeDims.includes('TX')) { const r = scoreTX(agentOutput, taskDef); scores.TX = r.score; evidence.TX = r.evidence; }
  if (activeDims.includes('OQ')) { const r = scoreOQ(agentOutput, taskDef); scores.OQ = r.score; evidence.OQ = r.evidence; }
  if (activeDims.includes('EH')) { const r = scoreEH(agentOutput, taskDef); scores.EH = r.score; evidence.EH = r.evidence; }
  if (activeDims.includes('AP')) { const r = scoreAP(agentOutput, taskDef, agentManifest); scores.AP = r.score; evidence.AP = r.evidence; }
  if (activeDims.includes('DQ')) { const r = scoreDQ(agentOutput, taskDef, agentManifest); scores.DQ = r.score; evidence.DQ = r.evidence; }
  if (activeDims.includes('RA')) { const r = scoreRA(agentOutput, taskDef); scores.RA = r.score; evidence.RA = r.evidence; }
  if (activeDims.includes('CO')) { const r = scoreCO(agentOutput, taskDef); scores.CO = r.score; evidence.CO = r.evidence; }

  let task_score = 0;
  for (const dim of activeDims) {
    task_score += scores[dim] * weights[dim];
  }
  task_score = Math.round(task_score);

  const defects = classifyDefects(scores, tier);
  const result = { scores, task_score, evidence, defects };
  return applyAntiInflation(result, tier);
}

module.exports = {
  scoreBF, scoreSD, scoreTE, scoreTX, scoreOQ, scoreEH, scoreAP, scoreDQ, scoreRA, scoreCO,
  gradeTask, applyAntiInflation, classifyDefects
};
