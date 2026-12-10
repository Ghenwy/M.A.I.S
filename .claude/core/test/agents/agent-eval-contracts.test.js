#!/usr/bin/env node
/**
 * MAIS+ Agent Eval - Iteration 2: Contract Compliance
 *
 * Validates preflight protocol depth, output format contracts, memory protocol,
 * error classification, diamond gates, lint gates, peer review, and escalation
 * paths for all 34 agents.
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite agent-eval-contracts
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
  assertFail('agent-eval-lib.js not found - cannot run contract analysis: ' + e.message);
  process.exit(1);
}

// --- Load indexes ---
const AGENTS_DIR      = path.join(PROJECT_ROOT, '.claude', 'agents');
const METADATA_FILE   = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents-metadata.json');
const AGENTS_IDX_FILE = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents.json');

const { parseFrontmatter } = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'shared', 'frontmatter-parser'));

let metadata  = {};
let agentsIdx = { agents: [] };

try { metadata  = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf-8')); } catch (e) { assertWarn('agents-metadata.json not readable: ' + e.message); }
try { agentsIdx = JSON.parse(fs.readFileSync(AGENTS_IDX_FILE, 'utf-8')); } catch (e) { assertWarn('agents.json not readable: ' + e.message); }

// Build tier map from agents.json
const agentTierMap = {};
for (const a of (agentsIdx.agents || [])) {
  if (a.name && a.tier) agentTierMap[a.name] = a.tier;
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

// Helpers to filter agents by tier
function agentsByTier(tier) { return agents.filter(a => agentTierMap[a.name] === tier); }

function extractSectionBlock(body, legacyName, newName) {
  void newName;
  return lib.getSectionContent(body, legacyName).join('\n').trim();
}

// ============================================================
// SECTION: Preflight Protocol
// ============================================================
section('Preflight Protocol');

// Test 1: Challenger agents have 6+ preflight steps (FULL protocol)
{
  const challengers = agentsByTier('challenger');
  let issues = 0;
  for (const agent of challengers) {
    const result = lib.checkPreflightProtocol(agent.body, 'challenger');
    if (!result.complete || result.stepsFound < 6) {
      assertWarn(`${agent.file}: challenger preflight steps=${result.stepsFound} (expected >=6)`);
      issues++;
    }
  }
  if (issues === 0) assertPass(`Challenger agents have >=6 preflight steps (FULL protocol)`);
  else assertFail(`${issues} challenger agents have insufficient preflight steps`);
}

// Test 2: Master agents have 5+ preflight steps
{
  const masters = agentsByTier('master');
  let issues = 0;
  for (const agent of masters) {
    const result = lib.checkPreflightProtocol(agent.body, 'master');
    if (!result.complete || result.stepsFound < 5) {
      assertWarn(`${agent.file}: master preflight steps=${result.stepsFound} (expected >=5)`);
      issues++;
    }
  }
  if (issues === 0) assertPass(`Master agents have >=5 preflight steps`);
  else assertFail(`${issues} master agents have insufficient preflight steps`);
}

// Test 3: Diamond agents have 4+ preflight steps (STANDARD)
{
  const diamonds = agentsByTier('diamond');
  let issues = 0;
  for (const agent of diamonds) {
    const result = lib.checkPreflightProtocol(agent.body, 'diamond');
    if (!result.complete || result.stepsFound < 4) {
      assertWarn(`${agent.file}: diamond preflight steps=${result.stepsFound} (expected >=4)`);
      issues++;
    }
  }
  if (issues === 0) assertPass(`Diamond agents have >=4 preflight steps (STANDARD)`);
  else assertFail(`${issues} diamond agents have insufficient preflight steps`);
}

// Test 4: Emerald agents have 3+ preflight steps (MINIMAL)
{
  const emeralds = agentsByTier('emerald');
  let issues = 0;
  for (const agent of emeralds) {
    const result = lib.checkPreflightProtocol(agent.body, 'emerald');
    if (!result.complete || result.stepsFound < 3) {
      assertWarn(`${agent.file}: emerald preflight steps=${result.stepsFound} (expected >=3)`);
      issues++;
    }
  }
  if (issues === 0) assertPass(`Emerald agents have >=3 preflight steps (MINIMAL)`);
  else assertFail(`${issues} emerald agents have insufficient preflight steps`);
}

// ============================================================
// SECTION: Output Format Contracts
// ============================================================
section('Output Format Contracts');

// Test 5: Challenger mentions "session_id" in body
{
  const challengers = agentsByTier('challenger');
  let issues = 0;
  for (const agent of challengers) {
    const result = lib.checkOutputFormatContract(agent.body, 'challenger');
    if (!result.present) {
      assertWarn(`${agent.file}: challenger missing session_id in body`);
      issues++;
    }
  }
  if (issues === 0) assertPass('Challenger agents mention session_id in body');
  else assertFail(`${issues} challenger agents missing session_id`);
}

// Test 6: Masters mention domain-specific health field
{
  const masters = agentsByTier('master');
  let issues = 0;
  for (const agent of masters) {
    const result = lib.checkOutputFormatContract(agent.body, 'master');
    if (!result.present) {
      assertWarn(`${agent.file}: master missing domain health field in body`);
      issues++;
    }
  }
  if (issues === 0) assertPass('Master agents mention domain health field');
  else assertFail(`${issues} master agents missing domain health field`);
}

// Test 7: Diamonds mention gates in body (legacy format only)
{
  const diamonds = agentsByTier('diamond');
  let issues = 0;
  for (const agent of diamonds) {
    if (lib.detectFormat(agent.body) === 'new') continue;
    const result = lib.checkOutputFormatContract(agent.body, 'diamond');
    if (!result.present) {
      assertWarn(`${agent.file}: diamond missing gates reference in body`);
      issues++;
    }
  }
  if (issues === 0) assertPass('Diamond agents mention gates in body');
  else assertFail(`${issues} diamond agents missing gates reference`);
}

// Test 8: Emeralds mention "error_type" in body (from ERROR_CLASS section)
{
  const emeralds = agentsByTier('emerald');
  let issues = 0;
  for (const agent of emeralds) {
    const result = lib.checkOutputFormatContract(agent.body, 'emerald');
    if (!result.present) {
      assertWarn(`${agent.file}: emerald missing error_type in body`);
      issues++;
    }
  }
  if (issues === 0) assertPass('Emerald agents mention error_type in body');
  else assertFail(`${issues} emerald agents missing error_type`);
}

// ============================================================
// SECTION: Memory Protocol
// ============================================================
section('Memory Protocol');

// Test 9: Memory save protocol present in all agents (legacy format only)
{
  let issues = 0;
  for (const agent of agents) {
    if (lib.detectFormat(agent.body) === 'new') continue;
    const tier = agentTierMap[agent.name] || 'emerald';
    const result = lib.checkMemorySaveProtocol(agent.body, tier);
    if (!result.present) {
      assertWarn(`${agent.file}: memory save protocol missing or insufficient`);
      issues++;
    }
  }
  if (issues === 0) assertPass('Memory save protocol present in all agents');
  else assertFail(`${issues} agents missing memory save protocol`);
}

// Test 10: MEMORY section exists and has content > 3 lines (legacy format only)
{
  let issues = 0;
  for (const agent of agents) {
    if (lib.detectFormat(agent.body) === 'new') continue;
    const memContent = extractSectionBlock(agent.body, 'MEMORY', 'Memory Behavior');
    if (!memContent) {
      assertWarn(`${agent.file}: MEMORY section missing`);
      issues++;
      continue;
    }
    const lineCount = memContent.split('\n').filter(l => l.trim().length > 0).length;
    if (lineCount < 3) {
      assertWarn(`${agent.file}: MEMORY section has only ${lineCount} non-empty lines (<3)`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All agents MEMORY section exists and has >3 lines of content');
  else assertFail(`${issues} agents have missing or empty MEMORY section`);
}

// ============================================================
// SECTION: Error Classification
// ============================================================
section('Error Classification');

// Test 11: All emerald agents have ERROR_CLASS section with 5 types
{
  const emeralds = agentsByTier('emerald');
  const REQUIRED_ERROR_TYPES = ['SYNTAX', 'LOGIC', 'SCOPE', 'AMBIGUITY', 'UNKNOWN'];
  let issues = 0;
  for (const agent of emeralds) {
    const errorContent = extractSectionBlock(agent.body, 'ERROR_CLASS', 'Error Classification');
    if (!errorContent) {
      assertWarn(`${agent.file}: ERROR_CLASS section missing`);
      issues++;
      continue;
    }
    const missingTypes = REQUIRED_ERROR_TYPES.filter(t => !errorContent.includes(t));
    if (missingTypes.length > 0) {
      assertWarn(`${agent.file}: ERROR_CLASS missing types: ${missingTypes.join(', ')}`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All emerald agents have ERROR_CLASS section with 5 required types');
  else assertFail(`${issues} emerald agents have ERROR_CLASS issues`);
}

// ============================================================
// SECTION: Diamond Gates
// ============================================================
section('Diamond Gates');

// Test 12: All diamond agents have GATES section with stage references (legacy format only)
{
  const diamonds = agentsByTier('diamond');
  let issues = 0;
  for (const agent of diamonds) {
    if (lib.detectFormat(agent.body) === 'new') continue;
    const result = lib.checkDiamondGates(agent.body, 'diamond');
    if (!result.present) {
      assertWarn(`${agent.file}: GATES section missing/incomplete: stages=${(result.stages || []).join(', ')}`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All diamond agents have GATES section with stage references');
  else assertFail(`${issues} diamond agents have GATES section issues`);
}

// ============================================================
// SECTION: Lint Gates
// ============================================================
section('Lint Gates');

// Test 13: Diamond and emerald agents mention lint gate (legacy format only)
{
  const diamondsAndEmeralds = [
    ...agentsByTier('diamond'),
    ...agentsByTier('emerald')
  ];
  let issues = 0;
  for (const agent of diamondsAndEmeralds) {
    if (lib.detectFormat(agent.body) === 'new') continue;
    const tier = agentTierMap[agent.name];
    const bodyLower = agent.body.toLowerCase();
    const hasLint = bodyLower.includes('lint') || bodyLower.includes('eslint');
    if (!hasLint) {
      assertWarn(`${agent.file} [${tier}]: no lint gate mention found`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All diamond and emerald agents mention lint gate');
  else assertFail(`${issues} diamond/emerald agents missing lint gate mention`);
}

// ============================================================
// SECTION: Peer Review Roles
// ============================================================
section('Peer Review Roles');

// Test 14: _worker_two agents mention peer review of _worker_one output
{
  const workerTwoAgents = agents.filter(a => a.name.endsWith('_worker_two'));
  let issues = 0;
  for (const agent of workerTwoAgents) {
    const bodyLower = agent.body.toLowerCase();
    const hasPeerReview = bodyLower.includes('peer review') || bodyLower.includes('review') ||
                          bodyLower.includes('worker_one') || bodyLower.includes('_one output');
    if (!hasPeerReview) {
      assertWarn(`${agent.file}: worker_two agent missing peer review reference`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All _worker_two agents mention peer review of _worker_one output');
  else assertFail(`${issues} _worker_two agents missing peer review reference`);
}

// ============================================================
// SECTION: Escalation Paths
// ============================================================
section('Escalation Paths');

// Test 15: All non-challenger agents mention their parent in body
{
  let issues = 0;
  for (const agent of agents) {
    const tier = agentTierMap[agent.name];
    if (tier === 'challenger') continue;
    if (lib.isSkillScopedAgent(agent.name)) continue;
    const result = lib.checkEscalationTarget(agent.body, agent.name, metadata);
    if (!result.mentions) {
      assertWarn(`${agent.file}: escalation parent reference missing: ${(result.errors || []).join(', ')}`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All non-challenger agents reference their parent (escalation path)');
  else assertFail(`${issues} agents missing escalation parent reference`);
}

// Test 16: Evidence protocol mentioned in body of challenger/master agents
{
  const topTierAgents = [
    ...agentsByTier('challenger'),
    ...agentsByTier('master')
  ];
  let issues = 0;
  for (const agent of topTierAgents) {
    const bodyLower = agent.body.toLowerCase();
    // Evidence protocol: must mention command/cwd/output
    const hasCommand = bodyLower.includes('command');
    const hasCwd     = bodyLower.includes('cwd');
    const hasOutput  = bodyLower.includes('output');
    if (!hasCommand || !hasCwd || !hasOutput) {
      assertWarn(`${agent.file}: evidence protocol incomplete (command=${hasCommand}, cwd=${hasCwd}, output=${hasOutput})`);
      issues++;
    }
  }
  if (issues === 0) assertPass('Challenger/master agents mention evidence protocol (command+cwd+output)');
  else assertFail(`${issues} challenger/master agents missing evidence protocol keywords`);
}

// ============================================================
// SECTION: Hard Rules and Heartbeat
// ============================================================
section('Hard Rules and Heartbeat');

// Build domain map for hard rules check
const agentDomainMap = {};
for (const a of (agentsIdx.agents || [])) {
  if (a.name && a.domain) agentDomainMap[a.name] = a.domain;
}

// Test 17: checkHardRulesDomain runs without error for all agents
{
  let issues = 0;
  for (const agent of agents) {
    const domain = agentDomainMap[agent.name] || 'back';
    try {
      const result = lib.checkHardRulesDomain(agent.body, domain);
      if (typeof result !== 'object' || result === null) {
        assertWarn(`${agent.file}: checkHardRulesDomain returned non-object`);
        issues++;
      }
    } catch (e) {
      assertWarn(`${agent.file}: checkHardRulesDomain threw: ${e.message}`);
      issues++;
    }
  }
  if (issues === 0) assertPass(`checkHardRulesDomain: no errors for all ${agents.length} agents`);
  else assertFail(`${issues} agents caused errors in checkHardRulesDomain`);
}

// Test 18: checkHeartbeatFormat runs without error for all agents
{
  let issues = 0;
  for (const agent of agents) {
    try {
      const result = lib.checkHeartbeatFormat(agent.body, agent.name);
      if (typeof result !== 'object' || result === null) {
        assertWarn(`${agent.file}: checkHeartbeatFormat returned non-object`);
        issues++;
      }
    } catch (e) {
      assertWarn(`${agent.file}: checkHeartbeatFormat threw: ${e.message}`);
      issues++;
    }
  }
  if (issues === 0) assertPass(`checkHeartbeatFormat: no errors for all ${agents.length} agents`);
  else assertFail(`${issues} agents caused errors in checkHeartbeatFormat`);
}

// ============================================================
// Final Result
// ============================================================
if (failCount > 0) {
  fail(`${failCount} contract compliance check(s) failed`);
  process.exit(1);
} else {
  pass('All contract compliance checks passed');
  process.exit(0);
}
