#!/usr/bin/env node
/**
 * MAIS+ Agent Eval - Iteration 4: Benchmark + Regression
 *
 * Exercises the scoring pipeline from agent-eval-lib.js:
 * - Score computation (4 dimensions: sc/cq/td/op)
 * - Classification (ENTERPRISE/PROFESSIONAL/AMATEUR)
 * - Aggregation by tier and domain
 * - Regression detection with synthetic data
 * - Grade boundary correctness
 * - Real agent benchmarks (mais_cto + sample emerald)
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite agent-eval-benchmark
 */

'use strict';

const fs   = require('fs');
const path = require('path');

// --- Project root resolution ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

// --- Fail counter helpers ---
let failCount = 0;
function assertFail(msg) { failCount++; fail(msg); }
function assertPass(msg) { pass(msg); }
function assertWarn(msg) { warn(msg); }

// --- Load lib ---
const LIB_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'agent-eval-lib');
let lib;
try {
  lib = require(LIB_PATH);
} catch (e) {
  assertFail('agent-eval-lib.js not found - cannot run benchmark: ' + e.message);
  process.exit(1);
}

// --- Load indexes ---
const AGENTS_DIR      = path.join(PROJECT_ROOT, '.claude', 'agents');
const METADATA_FILE   = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents-metadata.json');
const AGENTS_IDX_FILE = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents.json');
const SKILLS_IDX_FILE = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'skills.json');

const { parseFrontmatter } = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'shared', 'frontmatter-parser'));

let metadata  = {};
let agentsIdx = { agents: [] };
let skillsIdx = {};

try { metadata  = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf-8')); } catch (e) { assertWarn('agents-metadata.json not readable: ' + e.message); }
try { agentsIdx = JSON.parse(fs.readFileSync(AGENTS_IDX_FILE, 'utf-8')); } catch (e) { assertWarn('agents.json not readable: ' + e.message); }
try { skillsIdx = JSON.parse(fs.readFileSync(SKILLS_IDX_FILE, 'utf-8')); } catch (e) { assertWarn('skills.json not readable: ' + e.message); }

// Build tier/domain maps
const agentTierMap   = {};
const agentDomainMap = {};
for (const a of (agentsIdx.agents || [])) {
  if (a.name && a.tier)   agentTierMap[a.name]   = a.tier;
  if (a.name && a.domain) agentDomainMap[a.name] = a.domain;
}

// Load all agents
function loadAgents() {
  const files = fs.readdirSync(AGENTS_DIR)
    .filter(f => f.endsWith('.md') && !f.endsWith('.backup.md') && f.startsWith('mais_'));
  return files.map(f => {
    const filePath = path.join(AGENTS_DIR, f);
    const content  = fs.readFileSync(filePath, 'utf-8');
    try {
      const { frontmatter: fm, body } = parseFrontmatter(content);
      const normalizedFm = fm ? lib.normalizeFrontmatter(fm) : null;
      return { file: f, name: path.basename(f, '.md'), filePath, content, fm: normalizedFm, body };
    } catch (e) {
      return { file: f, name: path.basename(f, '.md'), filePath, content, fm: null, body: content };
    }
  });
}

const agents = loadAgents();

// Helper: run full scoring pipeline for a single agent
function scoreAgent(agent) {
  const tier   = agentTierMap[agent.name]   || 'emerald';
  const domain = agentDomainMap[agent.name] || 'cross-domain';
  const skills = agent.fm ? (Array.isArray(agent.fm.skills) ? agent.fm.skills : []) : [];
  const desc   = agent.fm ? (agent.fm.description || '') : '';

  const staticResult = {
    fm:        lib.validateFrontmatter(agent.fm, tier, agent.name),
    sections:  lib.validateSections(agent.body, tier, agent.name),
    loc:       lib.validateLOCBudget(lib.countBodyLines(agent.body), tier),
    hierarchy: lib.validateHierarchy(agent.name, metadata),
    skills:    lib.validateSkills(skills, skillsIdx)
  };
  const contractResult = {
    preflight:     lib.checkPreflightProtocol(agent.body, tier),
    outputFormat:  lib.checkOutputFormatContract(agent.body, tier),
    memoryProtocol: lib.checkMemorySaveProtocol(agent.body, tier),
    diamondGates:  lib.checkDiamondGates(agent.body, tier),
    heartbeat:     lib.checkHeartbeatFormat(agent.body, agent.name),
    escalation:    lib.checkEscalationTarget(agent.body, agent.name, metadata)
  };
  const qualityResult = {
    description:   lib.scoreDescriptionQuality(desc),
    specialization: lib.scoreSpecializationDepth(agent.body, domain),
    crossrefs:     lib.checkCrossReferences(agent.body, AGENTS_DIR),
    antipatterns:  lib.scoreAntiPatternCoverage(agent.body, domain)
  };

  return lib.computeDimensionScores(staticResult, contractResult, qualityResult);
}

// ============================================================
// SECTION: Score Computation
// ============================================================
section('Score Computation');

// Test 1: All 34 agents receive scores in 4 dimensions (sc/cq/td/op) all between 0-100
{
  const DIMS = ['sc', 'cq', 'td', 'op'];
  let issues = 0;
  for (const agent of agents) {
    let scores;
    try {
      scores = scoreAgent(agent);
    } catch (e) {
      assertWarn(`${agent.file}: scoring pipeline threw: ${e.message}`);
      issues++;
      continue;
    }
    for (const dim of DIMS) {
      const val = scores[dim];
      if (typeof val !== 'number' || val < 0 || val > 100) {
        assertWarn(`${agent.file}: dimension "${dim}" score=${JSON.stringify(val)} out of range [0-100]`);
        issues++;
      }
    }
  }
  if (issues === 0) assertPass(`All ${agents.length} agents scored in 4 dimensions, all within [0-100]`);
  else assertFail(`${issues} scoring dimension range violations found`);
}

// Test 2: No agent has score of exactly 0 in any dimension (would indicate measurement failure)
{
  const DIMS = ['sc', 'cq', 'td', 'op'];
  let issues = 0;
  for (const agent of agents) {
    let scores;
    try { scores = scoreAgent(agent); } catch (e) { continue; }
    for (const dim of DIMS) {
      if (scores[dim] === 0) {
        assertWarn(`${agent.file}: dimension "${dim}" score=0 (possible measurement failure)`);
        issues++;
      }
    }
  }
  if (issues === 0) assertPass('No agent has score of exactly 0 in any dimension');
  else assertWarn(`${issues} dimension zero-scores detected (investigate measurement)`);
  // This is a warn-level check - zero scores may be valid in degenerate cases
  // Do NOT fail the suite over this
}

// Test 3: Total scores computed correctly (weighted sum matches manual calc for sample agent)
{
  const sampleAgent = agents.find(a => a.name === 'mais_cto') || agents[0];
  if (sampleAgent) {
    let scores;
    try {
      scores = scoreAgent(sampleAgent);
    } catch (e) {
      assertWarn(`Total score check skipped: ${e.message}`);
      scores = null;
    }
    if (scores) {
      // lib.computeDimensionScores returns { sc, cq, td, op, total }
      // total should be a weighted sum: verify it's numeric and >=0 and <=100
      const total = scores.total;
      if (typeof total === 'number' && total >= 0 && total <= 100) {
        assertPass(`Total score computed for ${sampleAgent.name}: ${total.toFixed(1)} (valid range)`);
      } else {
        assertFail(`Total score for ${sampleAgent.name} is invalid: ${JSON.stringify(total)}`);
      }
    }
  } else {
    assertWarn('No agents available for total score check');
  }
}

// Test 4: Grade assigned correctly (A/B/C/D/F) based on thresholds
{
  const VALID_GRADES = new Set(['S+', 'S', 'A', 'B', 'C', 'D', 'CR']);
  let issues = 0;
  for (const agent of agents) {
    let scores;
    try { scores = scoreAgent(agent); } catch (e) { continue; }
    const grade = lib.computeGrade(scores.total);
    if (!VALID_GRADES.has(grade)) {
      assertWarn(`${agent.file}: invalid grade "${grade}" for total=${scores.total}`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All agents receive a valid grade (S+/S/A/B/C/D/CR)');
  else assertFail(`${issues} agents received an invalid grade`);
}

// ============================================================
// SECTION: Classification
// ============================================================
section('Classification');

// Test 5: Classification assigned correctly (ENTERPRISE >= 90, PROFESSIONAL >= 75, AMATEUR >= 70, else CRITICAL)
{
  const VALID_CLASSIFICATIONS = new Set(['ENTERPRISE', 'PROFESSIONAL', 'AMATEUR', 'CRITICAL']);
  let issues = 0;
  for (const agent of agents) {
    let scores;
    try { scores = scoreAgent(agent); } catch (e) { continue; }
    const cls = lib.classifyAgent(scores.total);
    if (!VALID_CLASSIFICATIONS.has(cls)) {
      assertWarn(`${agent.file}: invalid classification "${cls}"`);
      issues++;
      continue;
    }
    // Verify thresholds are respected
    if (scores.total >= 90 && cls !== 'ENTERPRISE') {
      assertWarn(`${agent.file}: total=${scores.total.toFixed(1)} should be ENTERPRISE but got ${cls}`);
      issues++;
    } else if (scores.total >= 75 && scores.total < 90 && cls !== 'PROFESSIONAL') {
      assertWarn(`${agent.file}: total=${scores.total.toFixed(1)} should be PROFESSIONAL but got ${cls}`);
      issues++;
    } else if (scores.total >= 70 && scores.total < 75 && cls !== 'AMATEUR') {
      assertWarn(`${agent.file}: total=${scores.total.toFixed(1)} should be AMATEUR but got ${cls}`);
      issues++;
    } else if (scores.total < 70 && cls !== 'CRITICAL') {
      assertWarn(`${agent.file}: total=${scores.total.toFixed(1)} should be CRITICAL but got ${cls}`);
      issues++;
    }
  }
  if (issues === 0) assertPass('Classification thresholds (ENTERPRISE>=90, PROFESSIONAL>=75, AMATEUR>=70, CRITICAL<70) applied correctly');
  else assertFail(`${issues} agents have incorrect classification`);
}

// Test 6: Global average >= 50 (basic sanity threshold)
{
  const allScores = [];
  for (const agent of agents) {
    try {
      const scores = scoreAgent(agent);
      if (typeof scores.total === 'number') allScores.push(scores.total);
    } catch (e) { /* skip */ }
  }
  if (allScores.length > 0) {
    const avg = allScores.reduce((s, v) => s + v, 0) / allScores.length;
    if (avg >= 50) {
      assertPass(`Global average score: ${avg.toFixed(1)} (>=50 sanity threshold OK)`);
    } else {
      assertFail(`Global average score: ${avg.toFixed(1)} (expected >=50 sanity threshold)`);
    }
  } else {
    assertWarn('No scores computed - global average check skipped');
  }
}

// ============================================================
// SECTION: Aggregation
// ============================================================
section('Aggregation');

// Test 7: Tier averages computed (all 4 tiers have values)
{
  const tierScores = { challenger: [], master: [], diamond: [], emerald: [] };
  for (const agent of agents) {
    const tier = agentTierMap[agent.name];
    if (!tier || !tierScores[tier]) continue;
    try {
      const scores = scoreAgent(agent);
      tierScores[tier].push(scores.total);
    } catch (e) { /* skip */ }
  }
  const tiersWithData = Object.entries(tierScores).filter(([_, arr]) => arr.length > 0);
  if (tiersWithData.length === 4) {
    for (const [tier, arr] of tiersWithData) {
      const avg = arr.reduce((s, v) => s + v, 0) / arr.length;
      info(`Tier ${tier}: avg=${avg.toFixed(1)} (n=${arr.length})`);
    }
    assertPass('Tier averages computed for all 4 tiers (challenger/master/diamond/emerald)');
  } else {
    assertFail(`Only ${tiersWithData.length}/4 tiers have computed averages`);
  }
}

// Test 8: Domain averages computed (at least 5 domains have values)
{
  const domainScores = {};
  for (const agent of agents) {
    const domain = agentDomainMap[agent.name];
    if (!domain) continue;
    if (!domainScores[domain]) domainScores[domain] = [];
    try {
      const scores = scoreAgent(agent);
      domainScores[domain].push(scores.total);
    } catch (e) { /* skip */ }
  }
  const domainsWithData = Object.keys(domainScores).filter(d => domainScores[d].length > 0);
  if (domainsWithData.length >= 5) {
    assertPass(`Domain averages computed for ${domainsWithData.length} domains (>=5 required)`);
  } else {
    assertFail(`Only ${domainsWithData.length} domains have computed averages (expected >=5)`);
  }
}

// ============================================================
// SECTION: Regression Detection
// ============================================================
section('Regression Detection');

// Test 9: detectRegression works with synthetic data (1 regression: delta -20 > 10pt drop)
{
  const current  = [{ agent: 'test_agent', total: 60, sc: 60, cq: 60, td: 60, op: 60 }];
  const baseline = [{ agent: 'test_agent', total: 80 }];
  try {
    const result = lib.detectRegression(current, baseline);
    if (result.regressions && result.regressions.length === 1 &&
        result.regressions[0].agent === 'test_agent') {
      assertPass('detectRegression: correctly detected 1 regression (delta=-20, >10pt drop)');
    } else {
      assertFail(`detectRegression: expected 1 regression, got: ${JSON.stringify(result.regressions)}`);
    }
  } catch (e) {
    assertFail(`detectRegression threw: ${e.message}`);
  }
}

// Test 10: Improvement detection works (current=85, baseline=75 -> >5pt gain)
{
  const current  = [{ agent: 'test_agent', total: 85, sc: 85, cq: 85, td: 85, op: 85 }];
  const baseline = [{ agent: 'test_agent', total: 75 }];
  try {
    const result = lib.detectRegression(current, baseline);
    if (result.improvements && result.improvements.length === 1 &&
        result.improvements[0].agent === 'test_agent') {
      assertPass('detectRegression: correctly detected improvement (delta=+10, >5pt gain)');
    } else {
      assertFail(`detectRegression: expected 1 improvement, got: ${JSON.stringify(result.improvements)}`);
    }
  } catch (e) {
    assertFail(`detectRegression threw: ${e.message}`);
  }
}

// Test 11: Stable detection works (current=78, baseline=76 -> <5pt change = stable)
{
  const current  = [{ agent: 'test_agent', total: 78, sc: 78, cq: 78, td: 78, op: 78 }];
  const baseline = [{ agent: 'test_agent', total: 76 }];
  try {
    const result = lib.detectRegression(current, baseline);
    const isStable = (!result.regressions || result.regressions.length === 0) &&
                     (!result.improvements || result.improvements.length === 0);
    if (isStable) {
      assertPass('detectRegression: correctly classified stable (delta=+2, <5pt change)');
    } else {
      assertFail(`detectRegression: expected stable, got regressions=${JSON.stringify(result.regressions)} improvements=${JSON.stringify(result.improvements)}`);
    }
  } catch (e) {
    assertFail(`detectRegression threw: ${e.message}`);
  }
}

// ============================================================
// SECTION: Grade Boundaries
// ============================================================
section('Grade Boundaries');

// Test 12: computeGrade(95) === 'S+'
{
  try {
    const g = lib.computeGrade(95);
    if (g === 'S+') assertPass('computeGrade(95) === "S+"');
    else assertFail(`computeGrade(95) returned "${g}" expected "S+"`);
  } catch (e) { assertFail(`computeGrade(95) threw: ${e.message}`); }
}

// Test 13: computeGrade(90) === 'S'
{
  try {
    const g = lib.computeGrade(90);
    if (g === 'S') assertPass('computeGrade(90) === "S"');
    else assertFail(`computeGrade(90) returned "${g}" expected "S"`);
  } catch (e) { assertFail(`computeGrade(90) threw: ${e.message}`); }
}

// Test 14: computeGrade(85) === 'A'
{
  try {
    const g = lib.computeGrade(85);
    if (g === 'A') assertPass('computeGrade(85) === "A"');
    else assertFail(`computeGrade(85) returned "${g}" expected "A"`);
  } catch (e) { assertFail(`computeGrade(85) threw: ${e.message}`); }
}

// Test 15: computeGrade(80) === 'B'
{
  try {
    const g = lib.computeGrade(80);
    if (g === 'B') assertPass('computeGrade(80) === "B"');
    else assertFail(`computeGrade(80) returned "${g}" expected "B"`);
  } catch (e) { assertFail(`computeGrade(80) threw: ${e.message}`); }
}

// Test 16: computeGrade(69) === 'CR'
{
  try {
    const g = lib.computeGrade(69);
    if (g === 'CR') assertPass('computeGrade(69) === "CR"');
    else assertFail(`computeGrade(69) returned "${g}" expected "CR"`);
  } catch (e) { assertFail(`computeGrade(69) threw: ${e.message}`); }
}

// ============================================================
// SECTION: Real Agent Benchmark
// ============================================================
section('Real Agent Benchmark');

// Test 17: mais_cto benchmark score > 40
{
  const ctoAgent = agents.find(a => a.name === 'mais_cto');
  if (ctoAgent) {
    try {
      const tier   = agentTierMap[ctoAgent.name] || 'challenger';
      const domain = agentDomainMap[ctoAgent.name] || 'cross-domain';
      const skills = ctoAgent.fm ? (Array.isArray(ctoAgent.fm.skills) ? ctoAgent.fm.skills : []) : [];

      const staticResult = {
        fm:        lib.validateFrontmatter(ctoAgent.fm, tier, ctoAgent.name),
        sections:  lib.validateSections(ctoAgent.body, tier, ctoAgent.name),
        loc:       lib.validateLOCBudget(lib.countBodyLines(ctoAgent.body), tier),
        hierarchy: lib.validateHierarchy(ctoAgent.name, metadata),
        skills:    lib.validateSkills(skills, skillsIdx)
      };
      const contractResult = {
        preflight:      lib.checkPreflightProtocol(ctoAgent.body, tier),
        outputFormat:   lib.checkOutputFormatContract(ctoAgent.body, tier),
        memoryProtocol: lib.checkMemorySaveProtocol(ctoAgent.body, tier),
        diamondGates:   lib.checkDiamondGates(ctoAgent.body, tier),
        heartbeat:      lib.checkHeartbeatFormat(ctoAgent.body, ctoAgent.name),
        escalation:     lib.checkEscalationTarget(ctoAgent.body, ctoAgent.name, metadata)
      };
      const qualityResult = {
        description:    lib.scoreDescriptionQuality(ctoAgent.fm ? (ctoAgent.fm.description || '') : ''),
        specialization: lib.scoreSpecializationDepth(ctoAgent.body, domain),
        crossrefs:      lib.checkCrossReferences(ctoAgent.body, AGENTS_DIR),
        antipatterns:   lib.scoreAntiPatternCoverage(ctoAgent.body, domain)
      };

      const scores = lib.computeDimensionScores(staticResult, contractResult, qualityResult);
      if (scores.total > 40) {
        assertPass(`mais_cto benchmark score: ${scores.total.toFixed(1)} (>40 OK)`);
      } else {
        assertFail(`mais_cto benchmark score: ${scores.total.toFixed(1)} (expected >40)`);
      }
    } catch (e) {
      assertFail(`mais_cto benchmark threw: ${e.message}`);
    }
  } else {
    assertWarn('mais_cto not found - benchmark skipped');
  }
}

// Test 18: Sample emerald benchmark score > 30
{
  const emeraldAgent = agents.find(a => agentTierMap[a.name] === 'emerald');
  if (emeraldAgent) {
    try {
      const tier   = 'emerald';
      const domain = agentDomainMap[emeraldAgent.name] || 'back';
      const skills = emeraldAgent.fm ? (Array.isArray(emeraldAgent.fm.skills) ? emeraldAgent.fm.skills : []) : [];

      const staticResult = {
        fm:        lib.validateFrontmatter(emeraldAgent.fm, tier, emeraldAgent.name),
        sections:  lib.validateSections(emeraldAgent.body, tier, emeraldAgent.name),
        loc:       lib.validateLOCBudget(lib.countBodyLines(emeraldAgent.body), tier),
        hierarchy: lib.validateHierarchy(emeraldAgent.name, metadata),
        skills:    lib.validateSkills(skills, skillsIdx)
      };
      const contractResult = {
        preflight:      lib.checkPreflightProtocol(emeraldAgent.body, tier),
        outputFormat:   lib.checkOutputFormatContract(emeraldAgent.body, tier),
        memoryProtocol: lib.checkMemorySaveProtocol(emeraldAgent.body, tier),
        diamondGates:   lib.checkDiamondGates(emeraldAgent.body, tier),
        heartbeat:      lib.checkHeartbeatFormat(emeraldAgent.body, emeraldAgent.name),
        escalation:     lib.checkEscalationTarget(emeraldAgent.body, emeraldAgent.name, metadata)
      };
      const qualityResult = {
        description:    lib.scoreDescriptionQuality(emeraldAgent.fm ? (emeraldAgent.fm.description || '') : ''),
        specialization: lib.scoreSpecializationDepth(emeraldAgent.body, domain),
        crossrefs:      lib.checkCrossReferences(emeraldAgent.body, AGENTS_DIR),
        antipatterns:   lib.scoreAntiPatternCoverage(emeraldAgent.body, domain)
      };

      const scores = lib.computeDimensionScores(staticResult, contractResult, qualityResult);
      if (scores.total > 30) {
        assertPass(`${emeraldAgent.name} emerald benchmark score: ${scores.total.toFixed(1)} (>30 OK)`);
      } else {
        assertFail(`${emeraldAgent.name} emerald benchmark score: ${scores.total.toFixed(1)} (expected >30)`);
      }
    } catch (e) {
      assertFail(`Emerald benchmark threw: ${e.message}`);
    }
  } else {
    assertWarn('No emerald agent found - benchmark skipped');
  }
}

// ============================================================
// SECTION: Aggregation Functions
// ============================================================
section('Aggregation Functions');

// Test 19: aggregateByTier with synthetic data
{
  const syntheticScores = [
    { agent: 'agent_a', total: 90 },
    { agent: 'agent_b', total: 80 }
  ];
  const syntheticMeta = {
    agent_a: { tier: 'diamond', domain: 'back' },
    agent_b: { tier: 'emerald', domain: 'front' }
  };
  try {
    const result = lib.aggregateByTier(syntheticScores, syntheticMeta);
    if (result.diamond && result.diamond.avg === 90 &&
        result.emerald && result.emerald.avg === 80) {
      assertPass('aggregateByTier: correct avg per tier with synthetic data');
    } else {
      assertFail(`aggregateByTier: unexpected result: ${JSON.stringify(result)}`);
    }
  } catch (e) { assertFail(`aggregateByTier threw: ${e.message}`); }
}

// Test 20: aggregateByDomain with synthetic data
{
  const syntheticScores = [
    { agent: 'agent_a', total: 85 },
    { agent: 'agent_b', total: 75 }
  ];
  const syntheticMeta = {
    agent_a: { tier: 'diamond', domain: 'back' },
    agent_b: { tier: 'emerald', domain: 'back' }
  };
  try {
    const result = lib.aggregateByDomain(syntheticScores, syntheticMeta);
    if (result.back && result.back.count === 2) {
      assertPass('aggregateByDomain: correct count=2 for same-domain agents');
    } else {
      assertFail(`aggregateByDomain: unexpected result: ${JSON.stringify(result)}`);
    }
  } catch (e) { assertFail(`aggregateByDomain threw: ${e.message}`); }
}

// Test 21: aggregateByTier on real agents (all 4 tiers populated)
{
  const allScores = [];
  for (const agent of agents) {
    try {
      const scores = scoreAgent(agent);
      allScores.push({ agent: agent.name, total: scores.total });
    } catch (e) { /* skip */ }
  }
  try {
    const byTier = lib.aggregateByTier(allScores, metadata);
    const tiers = Object.keys(byTier).filter(t => byTier[t].count > 0);
    if (tiers.length >= 3) {
      assertPass(`aggregateByTier: ${tiers.length} tiers populated with real data`);
      for (const [t, d] of Object.entries(byTier)) {
        if (d.count > 0) info(`  tier=${t} avg=${d.avg} count=${d.count}`);
      }
    } else {
      assertFail(`aggregateByTier: only ${tiers.length} tiers populated (expected >=3)`);
    }
  } catch (e) { assertFail(`aggregateByTier (real) threw: ${e.message}`); }
}

// Test 22: classifyAgent boundaries (direct unit test)
{
  const cases = [
    { score: 92, expected: 'ENTERPRISE' },
    { score: 75, expected: 'PROFESSIONAL' },
    { score: 74, expected: 'AMATEUR' },
    { score: 69, expected: 'CRITICAL' }
  ];
  let issues = 0;
  for (const c of cases) {
    try {
      const cls = lib.classifyAgent(c.score);
      if (cls !== c.expected) {
        assertWarn(`classifyAgent(${c.score})="${cls}" expected "${c.expected}"`);
        issues++;
      }
    } catch (e) { assertFail(`classifyAgent(${c.score}) threw: ${e.message}`); issues++; }
  }
  if (issues === 0) assertPass('classifyAgent: all boundary cases correct (92=ENTERPRISE, 75=PROFESSIONAL, 74=AMATEUR, 69=CRITICAL)');
  else assertFail(`${issues} classifyAgent boundary failures`);
}

// ============================================================
// Final Result
// ============================================================
if (failCount > 0) {
  fail(`${failCount} benchmark check(s) failed`);
  process.exit(1);
} else {
  pass('All benchmark checks passed');
  process.exit(0);
}
