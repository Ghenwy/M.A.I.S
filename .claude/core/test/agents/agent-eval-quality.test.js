#!/usr/bin/env node
/**
 * MAIS+ Agent Eval - Iteration 3: Content Quality
 *
 * Validates description quality, Spanish regression checks, domain specialization,
 * cross-references, anti-pattern coverage, codename consistency, evidence protocol,
 * and VERSION content for all 34 agents.
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite agent-eval-quality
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
  assertFail('agent-eval-lib.js not found - cannot run quality analysis: ' + e.message);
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

// Build tier map and domain map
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

function extractVersionContent(body) {
  const content = lib.getSectionContent(body, 'VERSION');
  return content.length > 0 ? content.join('\n') : null;
}

// ============================================================
// SECTION: Description Quality
// ============================================================
section('Description Quality');

// Test 1: All descriptions contain "MUST BE USED" trigger conditions
{
  let issues = 0;
  for (const agent of agents) {
    const desc = (agent.fm && agent.fm.description) || '';
    if (!desc.includes('MUST BE USED')) {
      assertWarn(`${agent.file}: description missing "MUST BE USED" trigger conditions`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All agents descriptions contain "MUST BE USED" trigger conditions');
  else assertFail(`${issues} agents missing "MUST BE USED" in description`);
}

// Test 2: All descriptions contain "Do NOT use for"
{
  let issues = 0;
  for (const agent of agents) {
    const desc = (agent.fm && agent.fm.description) || '';
    if (!desc.includes('Do NOT use for') && !desc.includes('Do not use for')) {
      assertWarn(`${agent.file}: description missing "Do NOT use for" exclusion clause`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All agents descriptions contain "Do NOT use for" exclusion clause');
  else assertFail(`${issues} agents missing "Do NOT use for" in description`);
}

// Test 3: All descriptions contain CAPABILITIES or DELEGATE Always
{
  let issues = 0;
  for (const agent of agents) {
    // Skill-scoped agents are dispatched explicitly by their skill, never auto-delegated.
    if (lib.isSkillScopedAgent(agent.name)) continue;
    const desc = (agent.fm && agent.fm.description) || '';
    const hasCapabilities = desc.includes('CAPABILITIES') || desc.includes('DELEGATE Always') ||
                            desc.includes('DELEGATE always');
    if (!hasCapabilities) {
      assertWarn(`${agent.file}: description missing CAPABILITIES or DELEGATE Always`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All agents descriptions contain CAPABILITIES or DELEGATE Always');
  else assertFail(`${issues} agents missing CAPABILITIES or DELEGATE Always in description`);
}

// ============================================================
// SECTION: Spanish Regression Check
// ============================================================
section('Spanish Regression Check');

// Test 4: No agent body contains Spanish section headers
{
  const SPANISH_SECTION_NAMES = [
    'ROL', 'RUTAS', 'ORQUESTACION', 'ESPECIALIZACION', 'VALIDACION',
    'ANTIPATRONES', 'EJECUCION', 'CONTEXTO', 'MEMORIA'
  ];
  let issues = 0;
  for (const agent of agents) {
    const found = SPANISH_SECTION_NAMES.filter(s => {
      const regex = new RegExp(`^#\\s*===\\s*SECTION:\\s*${s}\\s*===`, 'm');
      return regex.test(agent.body);
    });
    if (found.length > 0) {
      assertWarn(`${agent.file}: Spanish section names present: ${found.join(', ')}`);
      issues++;
    }
  }
  if (issues === 0) assertPass('No Spanish section headers found in any agent body (regression OK)');
  else assertFail(`${issues} agents still use Spanish section headers`);
}

// ============================================================
// SECTION: Domain Specialization
// ============================================================
section('Domain Specialization');

// Test 5: All agents have domain keyword density score >= 30
{
  let issues = 0;
  for (const agent of agents) {
    // Skill-scoped agents have no domain in the hierarchy, so there are no keywords to score.
    if (lib.isSkillScopedAgent(agent.name)) continue;
    const domain = agentDomainMap[agent.name] || 'cross-domain';
    const specResult = lib.scoreSpecializationDepth(agent.body, domain);
    if (specResult.score < 30) {
      assertWarn(`${agent.file}: specialization score=${specResult.score} (expected >=30) for domain=${domain}`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All agents have domain keyword density score >=30');
  else assertFail(`${issues} agents have insufficient domain specialization score`);
}

// ============================================================
// SECTION: Cross References
// ============================================================
section('Cross References');

// Test 6: All agent references in bodies point to existing agent files
{
  let issues = 0;
  for (const agent of agents) {
    const result = lib.checkCrossReferences(agent.body, AGENTS_DIR);
    if (result.broken && result.broken.length > 0) {
      assertWarn(`${agent.file}: broken agent references: ${result.broken.join(', ')}`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All agent cross-references point to existing agent files');
  else assertFail(`${issues} agents have broken cross-references`);
}

// ============================================================
// SECTION: Anti-Pattern Coverage
// ============================================================
section('Anti-Pattern Coverage');

// Test 7: Back-domain agents reference at least 2 AP-BACK-* codes (any variant)
{
  const backAgents = agents.filter(a => agentDomainMap[a.name] === 'back');
  let issues = 0;
  for (const agent of backAgents) {
    // Match any AP-BACK-* variant (AP-BACK-001, AP-BACK-DB-001, etc.)
    const codes = new Set((agent.body.match(/AP-BACK-[\w-]+/g) || []));
    if (codes.size < 2) {
      assertWarn(`${agent.file}: only ${codes.size} AP-BACK-* code(s) referenced (expected >=2)`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All back-domain agents reference >=2 AP-BACK-* anti-pattern codes');
  else assertFail(`${issues} back-domain agents have insufficient anti-pattern coverage`);
}

// Test 8: Front-domain agents reference at least 1 AP-FRONT-* code (any variant)
{
  const frontAgents = agents.filter(a => agentDomainMap[a.name] === 'front');
  let issues = 0;
  for (const agent of frontAgents) {
    const codes = new Set((agent.body.match(/AP-FRONT-[\w-]+/g) || []));
    if (codes.size < 1) {
      assertWarn(`${agent.file}: no AP-FRONT-* code referenced (expected >=1)`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All front-domain agents reference >=1 AP-FRONT-* anti-pattern code');
  else assertFail(`${issues} front-domain agents missing anti-pattern coverage`);
}

// Test 9: QA-domain agents reference at least 1 AP-QA-* code (any variant)
{
  const qaAgents = agents.filter(a => agentDomainMap[a.name] === 'qa');
  let issues = 0;
  for (const agent of qaAgents) {
    const codes = new Set((agent.body.match(/AP-QA-[\w-]+/g) || []));
    if (codes.size < 1) {
      assertWarn(`${agent.file}: no AP-QA-* code referenced (expected >=1)`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All QA-domain agents reference >=1 AP-QA-* anti-pattern code');
  else assertFail(`${issues} QA-domain agents missing anti-pattern coverage`);
}

// ============================================================
// SECTION: Codename Consistency
// ============================================================
section('Codename Consistency');

// Test 10: Codename in VERSION section matches agents-metadata.json codename (legacy format only)
{
  let issues = 0;
  for (const agent of agents) {
    if (lib.detectFormat(agent.body) === 'new') continue;
    const metaEntry = metadata[agent.name];
    if (!metaEntry || !metaEntry.codename) {
      // Not all agents may have codenames in metadata - warn and skip
      continue;
    }
    const expectedCodename = metaEntry.codename;
    // Search for codename in VERSION section content
    const versionContent = extractVersionContent(agent.body);
    if (!versionContent) {
      assertWarn(`${agent.file}: VERSION section missing for codename check`);
      issues++;
      continue;
    }
    if (!versionContent.includes(expectedCodename)) {
      assertWarn(`${agent.file}: codename "${expectedCodename}" not found in VERSION section`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All agent codenames in VERSION section match agents-metadata.json');
  else assertFail(`${issues} agents have codename mismatch between VERSION section and metadata`);
}

// ============================================================
// SECTION: Evidence Protocol
// ============================================================
section('Evidence Protocol');

// Test 11: Challenger and master agents mention evidence protocol keywords
{
  const topTier = agents.filter(a => {
    const tier = agentTierMap[a.name];
    return tier === 'challenger' || tier === 'master';
  });
  let issues = 0;
  for (const agent of topTier) {
    const bodyLower = agent.body.toLowerCase();
    const hasCommand = bodyLower.includes('command');
    const hasCwd     = bodyLower.includes('cwd');
    const hasOutput  = bodyLower.includes('output');
    if (!hasCommand || !hasCwd || !hasOutput) {
      assertWarn(`${agent.file}: evidence protocol keywords incomplete (command=${hasCommand}, cwd=${hasCwd}, output=${hasOutput})`);
      issues++;
    }
  }
  if (issues === 0) assertPass('Challenger and master agents mention evidence protocol (command+cwd+output)');
  else assertFail(`${issues} challenger/master agents missing evidence protocol keywords`);
}

// ============================================================
// SECTION: VERSION Content
// ============================================================
section('VERSION Content');

// Test 12: All VERSION sections have codename + model info
{
  let issues = 0;
  for (const agent of agents) {
    const tier = agentTierMap[agent.name] || (agent.fm && agent.fm.tier);
    const result = lib.validateVersionSection(agent.body, tier, agent.name, metadata);
    if (!result.valid) {
      assertWarn(`${agent.file}: VERSION section missing tier or agent name (hasTier=${result.hasTier}, hasAgentName=${result.hasAgentName})`);
      issues++;
    }
  }
  if (issues === 0) assertPass('All agents VERSION sections have codename and model info');
  else assertFail(`${issues} agents have VERSION section missing codename or model`);
}

// ============================================================
// Final Result
// ============================================================
if (failCount > 0) {
  fail(`${failCount} content quality check(s) failed`);
  process.exit(1);
} else {
  pass('All content quality checks passed');
  process.exit(0);
}
