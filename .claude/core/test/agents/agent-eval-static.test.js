#!/usr/bin/env node
/**
 * MAIS+ Agent Eval - Iteration 1: Static Analysis
 *
 * Validates frontmatter compliance, section structure, LOC budgets,
 * hierarchy counts, and cross-source consistency for all 34 agents.
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite agent-eval-static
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

// --- Fail counter helpers (globals pass/fail/warn are injected by runner) ---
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
  assertFail('agent-eval-lib.js not found - cannot run static analysis: ' + e.message);
  process.exit(1);
}

// --- Load indexes ---
const AGENTS_DIR      = path.join(PROJECT_ROOT, '.claude', 'agents');
const METADATA_FILE   = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents-metadata.json');
const AGENTS_IDX_FILE = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents.json');
const SKILLS_IDX_FILE = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'skills.json');

const { parseFrontmatter } = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'shared', 'frontmatter-parser'));

let metadata = {};
let agentsIdx = { agents: [] };
let skillsIdx = {};

try { metadata   = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf-8')); } catch (e) { assertWarn('agents-metadata.json not readable: ' + e.message); }
try { agentsIdx  = JSON.parse(fs.readFileSync(AGENTS_IDX_FILE, 'utf-8')); } catch (e) { assertWarn('agents.json not readable: ' + e.message); }
try { skillsIdx  = JSON.parse(fs.readFileSync(SKILLS_IDX_FILE, 'utf-8')); } catch (e) { assertWarn('skills.json not readable: ' + e.message); }

// Build tier map from agents.json (source of truth for tier)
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
    const content = fs.readFileSync(filePath, 'utf-8');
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
// Skill-scoped agents (see SKILL_SCOPED_AGENT_PREFIXES) are outside the tier hierarchy.
const hierarchyAgents = agents.filter((agent) => !lib.isSkillScopedAgent(agent.name));

// ============================================================
// SECTION: Frontmatter Compliance
// ============================================================
section('Frontmatter Compliance');

// Test 1: All 34 agents have parseable frontmatter
{
  const noParse = agents.filter(a => a.fm === null);
  if (noParse.length === 0) {
    assertPass(`All ${agents.length} agents have parseable frontmatter`);
  } else {
    assertFail(`${noParse.length} agents have unparseable frontmatter: ${noParse.map(a => a.file).join(', ')}`);
  }
}

// Test 2: 7 universal required fields present in ALL agents
{
  let fmIssues = 0;
  for (const agent of agents) {
    if (!agent.fm) { fmIssues++; continue; }
    const result = lib.validateFrontmatter(agent.fm, agentTierMap[agent.name] || 'emerald', agent.name);
    if (result.missingUniversal && result.missingUniversal.length > 0) {
      assertWarn(`${agent.file}: missing universal fields: ${result.missingUniversal.join(', ')}`);
      fmIssues++;
    }
  }
  if (fmIssues === 0) assertPass('All agents have the 7 universal required frontmatter fields');
  else assertFail(`${fmIssues} agents missing universal frontmatter fields`);
}

// Test 3: memory field present in challenger/master agents
{
  const tierReqMemory = ['challenger', 'master'];
  let memIssues = 0;
  for (const agent of agents) {
    const tier = agentTierMap[agent.name];
    if (!tier || !tierReqMemory.includes(tier)) continue;
    if (!agent.fm || !agent.fm.memory || agent.fm.memory === '') {
      assertWarn(`${agent.file} [${tier}]: missing memory field`);
      memIssues++;
    }
  }
  if (memIssues === 0) assertPass('All challenger/master agents have memory field');
  else assertFail(`${memIssues} challenger/master agents missing memory field`);
}

// Test 4: Zero extra fields outside ALL_CANONICAL_FM_FIELDS
{
  let extraIssues = 0;
  for (const agent of agents) {
    if (!agent.fm) continue;
    const result = lib.validateFrontmatter(agent.fm, agentTierMap[agent.name] || 'emerald', agent.name);
    if (result.extraFields && result.extraFields.length > 0) {
      assertWarn(`${agent.file}: extra frontmatter fields: ${result.extraFields.join(', ')}`);
      extraIssues++;
    }
  }
  if (extraIssues === 0) assertPass('No extra frontmatter fields found in any agent');
  else assertFail(`${extraIssues} agents have extra (non-canonical) frontmatter fields`);
}

// Test 5: name in frontmatter matches filename (sans .md)
{
  let nameMismatches = 0;
  for (const agent of agents) {
    if (!agent.fm) continue;
    const expectedName = path.basename(agent.file, '.md');
    if (agent.fm.name && agent.fm.name !== expectedName) {
      assertWarn(`${agent.file}: fm.name="${agent.fm.name}" expected "${expectedName}"`);
      nameMismatches++;
    }
  }
  if (nameMismatches === 0) assertPass('All agents: fm.name matches filename');
  else assertFail(`${nameMismatches} agents have fm.name mismatch with filename`);
}

// Test 6: description length between 50 and 2500 chars
{
  let descIssues = 0;
  for (const agent of agents) {
    if (!agent.fm) continue;
    const desc = agent.fm.description || '';
    if (desc.length < 50 || desc.length > 2500) {
      assertWarn(`${agent.file}: description length ${desc.length} (expected 50-2500)`);
      descIssues++;
    }
  }
  if (descIssues === 0) assertPass('All agents have description length within 50-2500 chars');
  else assertFail(`${descIssues} agents have out-of-range description length`);
}

// Test 7: Model correct per tier (from agentTierMap, not fm.tier)
{
  const TIER_MODEL = { challenger: 'opus', master: 'opus', diamond: 'sonnet', emerald: 'haiku' };
  let modelIssues = 0;
  for (const agent of agents) {
    if (!agent.fm) continue;
    const tier = agentTierMap[agent.name];
    if (!tier) continue;
    const expected = TIER_MODEL[tier];
    if (expected && agent.fm.model !== expected) {
      assertWarn(`${agent.file}: model="${agent.fm.model}" expected="${expected}" for tier=${tier}`);
      modelIssues++;
    }
  }
  if (modelIssues === 0) assertPass('All agents have correct model per tier');
  else assertFail(`${modelIssues} agents have incorrect model for their tier`);
}

// Test 8: Color correct per tier
{
  const TIER_COLOR = { challenger: 'red', master: 'purple', diamond: 'blue', emerald: 'green' };
  let colorIssues = 0;
  for (const agent of agents) {
    if (!agent.fm) continue;
    const tier = agentTierMap[agent.name];
    if (!tier) continue;
    const expected = TIER_COLOR[tier];
    if (expected && agent.fm.color !== expected) {
      assertWarn(`${agent.file}: color="${agent.fm.color}" expected="${expected}" for tier=${tier}`);
      colorIssues++;
    }
  }
  if (colorIssues === 0) assertPass('All agents have correct color per tier');
  else assertFail(`${colorIssues} agents have incorrect color for their tier`);
}

// Test 9: background is boolean false for challenger/master/diamond; true for emerald
{
  let bgIssues = 0;
  for (const agent of agents) {
    if (!agent.fm) continue;
    const tier = agentTierMap[agent.name];
    if (!tier) continue;
    const bg = agent.fm.background;
    const expectedBg = (tier === 'emerald');
    // After normalization, background should be boolean
    if (bg !== expectedBg) {
      assertWarn(`${agent.file}: background=${JSON.stringify(bg)} expected=${expectedBg} for tier=${tier}`);
      bgIssues++;
    }
  }
  if (bgIssues === 0) assertPass('All agents have correct background (false=orchestrator, true=emerald)');
  else assertFail(`${bgIssues} agents have incorrect background value`);
}

// Test 10: tools array contains only VALID_TOOLS values
{
  let toolsIssues = 0;
  for (const agent of agents) {
    if (!agent.fm) continue;
    const tools = Array.isArray(agent.fm.tools) ? agent.fm.tools : [];
    const result = lib.validateFrontmatter(agent.fm, agentTierMap[agent.name] || 'emerald', agent.name);
    if (result.invalidTools && result.invalidTools.length > 0) {
      assertWarn(`${agent.file}: invalid tools: ${result.invalidTools.join(', ')}`);
      toolsIssues++;
    }
  }
  if (toolsIssues === 0) assertPass('All agents tools arrays contain only valid tool names');
  else assertFail(`${toolsIssues} agents have invalid tool entries`);
}

// ============================================================
// SECTION: Skills Validation
// ============================================================
section('Skills Validation');

// Test 11: skills array all exist in skills.json
{
  let skillIssues = 0;
  for (const agent of agents) {
    if (!agent.fm) continue;
    const skills = Array.isArray(agent.fm.skills) ? agent.fm.skills : [];
    const result = lib.validateSkills(skills, skillsIdx);
    if (result.invalid && result.invalid.length > 0) {
      assertWarn(`${agent.file}: unknown skills: ${result.invalid.join(', ')}`);
      skillIssues++;
    }
  }
  if (skillIssues === 0) assertPass('All agent skills reference existing entries in skills.json');
  else assertFail(`${skillIssues} agents reference unknown skills`);
}

// ============================================================
// SECTION: Section Structure
// ============================================================
section('Section Structure');

// Test 12: All required ENGLISH sections present per tier
{
  let sectionIssues = 0;
  for (const agent of agents) {
    const tier = agentTierMap[agent.name];
    if (!tier) continue;
    const result = lib.validateSections(agent.body, tier, agent.name);
    if (result.missing && result.missing.length > 0) {
      assertWarn(`${agent.file} [${tier}]: missing sections: ${result.missing.join(', ')}`);
      sectionIssues++;
    }
  }
  if (sectionIssues === 0) assertPass('All agents have required tier sections (English names)');
  else assertFail(`${sectionIssues} agents missing required sections`);
}

// Test 13: mais_researcher uses SECTION_OVERRIDES (no ORCHESTRATION or SPECIALIZATION required)
{
  const researcher = agents.find(a => a.name === 'mais_researcher');
  if (researcher) {
    const result = lib.validateSections(researcher.body, 'researcher', researcher.name);
    // Should pass with override - no ORCHESTRATION or SPECIALIZATION in missing list
    const hasBadMissing = (result.missing || []).some(s => s === 'ORCHESTRATION' || s === 'SPECIALIZATION');
    if (!hasBadMissing) {
      assertPass('mais_researcher: section override applied (no ORCHESTRATION/SPECIALIZATION required)');
    } else {
      assertFail('mais_researcher: ORCHESTRATION or SPECIALIZATION wrongly required despite section override');
    }
  } else {
    assertWarn('mais_researcher not found - skipping override check');
  }
}

// Test 14: No duplicate sections in any agent
{
  let dupIssues = 0;
  for (const agent of agents) {
    const result = lib.validateSections(agent.body, agentTierMap[agent.name] || 'emerald', agent.name);
    if (result.duplicates && result.duplicates.length > 0) {
      assertWarn(`${agent.file}: duplicate sections: ${result.duplicates.join(', ')}`);
      dupIssues++;
    }
  }
  if (dupIssues === 0) assertPass('No duplicate section markers found in any agent');
  else assertFail(`${dupIssues} agents have duplicate sections`);
}

// Test 15: No empty sections (< 3 lines of content) in any agent
{
  let emptyIssues = 0;
  for (const agent of agents) {
    const result = lib.validateSections(agent.body, agentTierMap[agent.name] || 'emerald', agent.name);
    if (result.emptySections && result.emptySections.length > 0) {
      assertWarn(`${agent.file}: empty sections (<3 lines): ${result.emptySections.join(', ')}`);
      emptyIssues++;
    }
  }
  if (emptyIssues === 0) assertPass('No empty sections (<3 lines) found in any agent');
  else assertFail(`${emptyIssues} agents have empty sections`);
}

// Test 16: No Spanish section names found in any agent body (regression check)
{
  const SPANISH_SECTIONS = ['ROL', 'RUTAS', 'ORQUESTACION', 'ESPECIALIZACION', 'VALIDACION',
    'ANTIPATRONES', 'EJECUCION'];
  let spanishIssues = 0;
  for (const agent of agents) {
    const found = SPANISH_SECTIONS.filter(s => {
      const regex = new RegExp(`^#\\s*===\\s*SECTION:\\s*${s}\\s*===`, 'm');
      return regex.test(agent.body);
    });
    if (found.length > 0) {
      assertWarn(`${agent.file}: Spanish section names found: ${found.join(', ')}`);
      spanishIssues++;
    }
  }
  if (spanishIssues === 0) assertPass('No Spanish section names found in any agent (regression OK)');
  else assertFail(`${spanishIssues} agents still have Spanish section names`);
}

// ============================================================
// SECTION: VERSION Content
// ============================================================
section('VERSION Content');

// Test 17: VERSION section contains tier, model for all agents
{
  let versionIssues = 0;
  for (const agent of agents) {
    const tier = agentTierMap[agent.name] || (agent.fm && agent.fm.tier);
    const result = lib.validateVersionSection(agent.body, tier, agent.name, metadata);
    if (!result.valid) {
      assertWarn(`${agent.file}: VERSION section issue: ${result.reason}`);
      versionIssues++;
    }
  }
  if (versionIssues === 0) assertPass('All agents VERSION section contains tier and model');
  else assertFail(`${versionIssues} agents have VERSION section issues`);
}

// ============================================================
// SECTION: LOC Budgets
// ============================================================
section('LOC Budgets');

// Test 18: LOC within budget per agent
{
  let budgetBreaches = 0;
  let budgetWarnings = 0;
  for (const agent of agents) {
    const tier = agentTierMap[agent.name] || (agent.fm && agent.fm.tier) || 'emerald';
    const loc = lib.countBodyLines(agent.body);
    const result = lib.validateLOCBudget(loc, tier);
    if (result.breach) {
      assertWarn(`${agent.file}: LOC=${loc} exceeds budget for tier=${tier}`);
      budgetBreaches++;
    } else if (result.warn) {
      assertWarn(`${agent.file}: LOC=${loc} within 10% tolerance for tier=${tier}`);
      budgetWarnings++;
    }
  }
  if (budgetBreaches === 0) assertPass('All agents LOC within budget (no breaches)');
  else assertFail(`${budgetBreaches} agents exceed their LOC budget`);
}

// Test 19: every hierarchy agent on disk is in agents-metadata.json, and vice versa.
// The expected count comes from the metadata, not from a number written here.
{
  const metadataNames = Object.keys(metadata);
  const expectedHierarchyCount = metadataNames.length;
  const skillScopedCount = agents.length - hierarchyAgents.length;
  const loadedNames = new Set(hierarchyAgents.map((agent) => agent.name));
  const missingFiles = metadataNames.filter((name) => !loadedNames.has(name));
  if (missingFiles.length > 0) {
    assertFail(`Agents in agents-metadata.json without a file: ${missingFiles.join(', ')}`);
  } else if (hierarchyAgents.length === expectedHierarchyCount) {
    assertPass(`Hierarchy agents loaded: ${hierarchyAgents.length} (metadata: ${expectedHierarchyCount}); skill-scoped: ${skillScopedCount}`);
  } else {
    assertFail(`Expected ${expectedHierarchyCount} hierarchy agents (agents-metadata.json), loaded ${hierarchyAgents.length}`);
  }
}

// ============================================================
// SECTION: Hierarchy
// ============================================================
section('Hierarchy');

// Test 20: Exactly 1 Challenger, 7 Masters, 12 Diamonds, 14 Emeralds
{
  const byTier = { challenger: [], master: [], diamond: [], emerald: [] };
  for (const agent of agents) {
    const tier = agentTierMap[agent.name];
    if (tier && byTier[tier]) byTier[tier].push(agent.name);
  }

  if (byTier.challenger.length === 1) assertPass(`Exactly 1 Challenger: ${byTier.challenger[0]}`);
  else assertFail(`Expected 1 Challenger, found ${byTier.challenger.length}: ${byTier.challenger.join(', ')}`);

  if (byTier.master.length === 7) assertPass('Exactly 7 Masters');
  else assertFail(`Expected 7 Masters, found ${byTier.master.length}: ${byTier.master.join(', ')}`);

  if (byTier.diamond.length === 12) assertPass('Exactly 12 Diamonds');
  else assertFail(`Expected 12 Diamonds, found ${byTier.diamond.length}: ${byTier.diamond.join(', ')}`);

  if (byTier.emerald.length === 14) assertPass('Exactly 14 Emeralds');
  else assertFail(`Expected 14 Emeralds, found ${byTier.emerald.length}: ${byTier.emerald.join(', ')}`);
}

// Test 21: Parent-child consistency from agents-metadata.json
{
  let hierarchyIssues = 0;
  for (const agent of hierarchyAgents) {
    const result = lib.validateHierarchy(agent.name, metadata);
    if (!result.parentOk || !result.childrenOk) {
      assertWarn(`${agent.file}: hierarchy issue: ${(result.errors || []).join(', ')}`);
      hierarchyIssues++;
    }
  }
  if (hierarchyIssues === 0) assertPass('Parent-child hierarchy consistent in agents-metadata.json');
  else assertFail(`${hierarchyIssues} agents have hierarchy inconsistencies`);
}

// ============================================================
// SECTION: Cross-Source Consistency
// ============================================================
section('Cross-Source Consistency');

// Test 22: agents-metadata.json and agents.json consistent for all agents
{
  let consistencyIssues = 0;
  for (const agentEntry of (agentsIdx.agents || [])) {
    const name = agentEntry.name;
    if (lib.isSkillScopedAgent(name)) continue;
    const metaEntry = metadata[name];
    if (!metaEntry) {
      assertWarn(`${name}: present in agents.json but missing from agents-metadata.json`);
      consistencyIssues++;
      continue;
    }
    if (agentEntry.tier !== metaEntry.tier) {
      assertWarn(`${name}: tier mismatch agents.json="${agentEntry.tier}" metadata="${metaEntry.tier}"`);
      consistencyIssues++;
    }
    if (agentEntry.domain !== metaEntry.domain) {
      assertWarn(`${name}: domain mismatch agents.json="${agentEntry.domain}" metadata="${metaEntry.domain}"`);
      consistencyIssues++;
    }
  }
  if (consistencyIssues === 0) assertPass('agents-metadata.json and agents.json are consistent (tier/domain match)');
  else assertFail(`${consistencyIssues} agents have cross-source inconsistencies`);
}

// ============================================================
// SECTION: Canonical Field Enforcement
// ============================================================
section('Canonical Field Enforcement');

// Test 23: No agent has extra fields beyond the 8 canonical (direct set check)
{
  const CANONICAL = new Set(['name', 'description', 'model', 'color', 'memory', 'background', 'tools', 'skills']);
  let violations = 0;
  for (const agent of agents) {
    if (!agent.fm) continue;
    const extraFields = Object.keys(agent.fm).filter(k => !CANONICAL.has(k));
    if (extraFields.length > 0) {
      assertFail(`${agent.file}: extra frontmatter fields: ${extraFields.join(', ')}`);
      violations++;
    }
  }
  if (violations === 0) assertPass('All agents use only canonical frontmatter fields (no extras)');
}

// Test 24: All tools listed are from VALID_TOOLS whitelist (direct check)
{
  let violations = 0;
  for (const agent of agents) {
    if (!agent.fm || !Array.isArray(agent.fm.tools)) continue;
    const invalid = agent.fm.tools.filter(t => !lib.VALID_TOOLS.includes(t));
    if (invalid.length > 0) {
      assertFail(`${agent.file}: invalid tools: ${invalid.join(', ')}`);
      violations++;
    }
  }
  if (violations === 0) assertPass('All agents use only whitelisted tools (Read/Edit/Write/Grep/Glob/Bash/WebFetch/WebSearch)');
}

// Test 25: normalizeFrontmatter converts string tools/skills to arrays correctly
{
  try {
    const fm = { name: 'test', tools: 'Read, Edit, Write', skills: 'skill1,skill2', background: 'true' };
    const norm = lib.normalizeFrontmatter(fm);
    if (Array.isArray(norm.tools) && norm.tools.length === 3 &&
        Array.isArray(norm.skills) && norm.skills.length === 2 &&
        norm.background === true) {
      assertPass('normalizeFrontmatter: string tools/skills converted to arrays, background coerced to bool');
    } else {
      assertFail(`normalizeFrontmatter: unexpected result: ${JSON.stringify(norm)}`);
    }
  } catch (e) { assertFail(`normalizeFrontmatter threw: ${e.message}`); }
}

// ============================================================
// Final Result
// ============================================================
if (failCount > 0) {
  fail(`${failCount} static analysis check(s) failed`);
  process.exit(1);
} else {
  pass('All static analysis checks passed');
  process.exit(0);
}
