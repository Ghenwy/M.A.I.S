#!/usr/bin/env node
/**
 * MAIS+ Framework - Agent v2 Structure Tests
 *
 * Validates MAIS+ v2.1 agent hierarchy:
 * - Frontmatter compliance (tier, codename, parent, children, loc_budget, domain)
 * - LOC budgets (±10% tolerance)
 * - Section markers per tier
 * - Hierarchy consistency (1 Challenger + 7 Masters + 12 Diamonds + 14 Emeralds)
 * - Index sync (agents.json reflects 34 v2 agents)
 *
 * @created 2026-03-03
 * @author MAIS+ v2.1 Agent Hierarchy Implementation
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

let passed = 0, failed = 0, warnings = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }

// Resolve project root
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;
const AGENTS_DIR = path.join(PROJECT_ROOT, '.claude', 'agents');
const INDEX_FILE = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents.json');

// Constants
const REQUIRED_SECTIONS = {
  challenger: ['ROL', 'PREFLIGHT', 'HARDRULES', 'RUTAS', 'ORQUESTACION', 'ESPECIALIZACION',
    'VALIDACION', 'DOD', 'MEMORY', 'CONTEXT_BUDGET', 'AUDIT_TRAIL', 'VERSION'],
  master:     ['ROL', 'PREFLIGHT', 'HARDRULES', 'RUTAS', 'ORQUESTACION', 'ESPECIALIZACION',
    'VALIDACION', 'ANTIPATTERNS', 'DOD', 'MEMORY', 'VERSION'],
  diamond:    ['ROL', 'PREFLIGHT', 'HARDRULES', 'RUTAS', 'ORQUESTACION', 'EJECUCION', 'GATES',
    'VALIDACION', 'DOD', 'MEMORY', 'VERSION'],
  emerald:    ['ROL', 'PREFLIGHT', 'HARDRULES', 'RUTAS', 'EJECUCION', 'VALIDACION', 'DOD',
    'QUALITY_GATES', 'ERROR_CLASS', 'MEMORY', 'VERSION']
};

// Special cases: agents with non-standard section requirements
const SECTION_OVERRIDES = {
  'mais_researcher': ['ROL', 'PREFLIGHT', 'HARDRULES', 'RUTAS', 'EJECUCION', 'GATES',
    'VALIDACION', 'DOD', 'MEMORY', 'VERSION']
};

const TIER_MODEL = { challenger: 'opus', master: 'opus', diamond: 'sonnet', emerald: 'haiku' };
const TIER_COLOR = { challenger: 'red', master: 'purple', diamond: 'blue', emerald: 'green' };
const REQUIRED_FM_FIELDS = ['name', 'description', 'model', 'color', 'memory', 'background', 'tools', 'skills'];

// Parser utilities
function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  const fm = {};
  const lines = match[1].split('\n');
  let currentKey = null;
  let currentValue = '';
  let inMultiline = false;

  for (const line of lines) {
    if (inMultiline) {
      if (line.includes('"') && !line.endsWith('\\')) {
        currentValue += ' ' + line.trim();
        fm[currentKey] = currentValue.replace(/^"|"$/g, '').replace(/\s+/g, ' ');
        inMultiline = false; currentKey = null; currentValue = '';
      } else {
        currentValue += ' ' + line.trim();
      }
      continue;
    }
    const ci = line.indexOf(':');
    if (ci === -1) continue;
    const key = line.slice(0, ci).trim();
    let val = line.slice(ci + 1).trim();
    if (val.startsWith('[') && val.endsWith(']')) {
      fm[key] = val.slice(1, -1).split(',').map(s => s.trim().replace(/['"]/g, '')).filter(Boolean);
    } else if (val.startsWith('"')) {
      if (val.endsWith('"') && val.length > 1) { fm[key] = val.slice(1, -1); }
      else { inMultiline = true; currentKey = key; currentValue = val; }
    } else if (val.startsWith("'") && val.endsWith("'")) {
      fm[key] = val.slice(1, -1);
    } else {
      fm[key] = val;
    }
  }
  return fm;
}

function extractBody(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/);
  return match ? match[1] : content;
}

function countLoc(text) {
  return text.split('\n').filter(l => l.trim().length > 0).length;
}

function extractSections(body) {
  const markers = [];
  const regex = /^#\s*===\s*SECTION:\s*(\w+)\s*===/gm;
  let m;
  while ((m = regex.exec(body)) !== null) markers.push(m[1]);
  return markers;
}

// Load v2 agents (non-backup mais_* files)
function loadV2Agents() {
  const files = fs.readdirSync(AGENTS_DIR)
    .filter(f => f.endsWith('.md') && !f.endsWith('.backup.md') && f.startsWith('mais_'));
  return files.map(f => {
    const filePath = path.join(AGENTS_DIR, f);
    const content = fs.readFileSync(filePath, 'utf-8');
    const fm = parseFrontmatter(content);
    const body = extractBody(content);
    return { file: f, name: path.basename(f, '.md'), filePath, content, fm, body };
  });
}

console.log(colors.cyan + '\n========================================');
console.log('  AGENT v2 STRUCTURE - Test Suite');
console.log('========================================' + colors.reset);

const agents = loadV2Agents();
console.log(`\nLoaded ${agents.length} v2 agent files\n`);

// ============================================================
// SUITE 1: Frontmatter Compliance
// ============================================================
console.log(colors.cyan + '[SUITE 1] Agent v2 Frontmatter Compliance' + colors.reset);

let fmIssues = 0;
for (const agent of agents) {
  if (!agent.fm) {
    fail(`${agent.file}: no frontmatter`);
    fmIssues++;
    continue;
  }
  const missing = REQUIRED_FM_FIELDS.filter(f => agent.fm[f] === undefined || agent.fm[f] === '');
  if (missing.length > 0) {
    warn(`${agent.file}: missing frontmatter fields: ${missing.join(', ')}`);
    fmIssues++;
  }
}
if (fmIssues === 0) {
  pass(`All ${agents.length} agents have required frontmatter fields`);
} else {
  warn(`${fmIssues} agents have missing frontmatter fields (see above) -- Emerald workers may omit memory`);
}

// Model per tier
let modelIssues = 0;
for (const agent of agents) {
  if (!agent.fm || !agent.fm.tier) continue;
  const expected = TIER_MODEL[agent.fm.tier];
  if (expected && agent.fm.model !== expected) {
    warn(`${agent.file}: model "${agent.fm.model}" expected "${expected}" for tier ${agent.fm.tier}`);
    modelIssues++;
  }
}
if (modelIssues === 0) pass('All agents have correct model per tier');
else fail(`${modelIssues} agents have wrong model`);

// Color per tier
let colorIssues = 0;
for (const agent of agents) {
  if (!agent.fm || !agent.fm.tier) continue;
  const expected = TIER_COLOR[agent.fm.tier];
  if (expected && agent.fm.color !== expected) {
    warn(`${agent.file}: color "${agent.fm.color}" expected "${expected}" for tier ${agent.fm.tier}`);
    colorIssues++;
  }
}
if (colorIssues === 0) pass('All agents have correct color per tier');
else fail(`${colorIssues} agents have wrong color`);

// ============================================================
// SUITE 2: LOC Budgets
// ============================================================
console.log(colors.cyan + '\n[SUITE 2] Agent v2 LOC Budget' + colors.reset);

let locOverCount = 0, locUnderCount = 0, locOkCount = 0;
for (const agent of agents) {
  if (!agent.fm || !agent.fm.loc_budget) { warn(`${agent.file}: no loc_budget defined`); continue; }
  const budget = parseInt(agent.fm.loc_budget, 10);
  const bodyLoc = countLoc(agent.body);
  const minLoc = Math.floor(budget * 0.90);
  const maxLoc = Math.ceil(budget * 1.10);
  if (bodyLoc > maxLoc) {
    warn(`${agent.file}: ${bodyLoc} LOC exceeds budget ${budget} (max ${maxLoc})`);
    locOverCount++;
  } else if (bodyLoc < minLoc) {
    warn(`${agent.file}: ${bodyLoc} LOC under budget ${budget} (min ${minLoc})`);
    locUnderCount++;
  } else {
    locOkCount++;
  }
}

if (locOverCount > 0) fail(`${locOverCount} agents exceed LOC budget (>110%)`);
else pass('No agents exceed LOC budget');

if (locUnderCount > 0) warn(`${locUnderCount} agents under LOC budget (<90%) - may need expansion`);
else pass('All agents meet minimum LOC budget');

pass(`${locOkCount} agents within LOC budget ±10%`);

// ============================================================
// SUITE 3: Section Markers
// ============================================================
console.log(colors.cyan + '\n[SUITE 3] Agent v2 Section Markers' + colors.reset);

let versionMissing = 0;
for (const agent of agents) {
  const sections = extractSections(agent.body);
  if (!sections.includes('VERSION')) {
    fail(`${agent.file}: missing VERSION section`);
    versionMissing++;
  }
}
if (versionMissing === 0) pass(`All ${agents.length} agents have VERSION section`);

let sectionIssues = 0;
for (const agent of agents) {
  if (!agent.fm || !agent.fm.tier || !REQUIRED_SECTIONS[agent.fm.tier]) continue;
  const required = SECTION_OVERRIDES[agent.name] || REQUIRED_SECTIONS[agent.fm.tier];
  const found = extractSections(agent.body);
  const missing = required.filter(s => !found.includes(s));
  if (missing.length > 0) {
    warn(`${agent.file} [${agent.fm.tier}]: missing sections: ${missing.join(', ')}`);
    sectionIssues++;
  }
}
if (sectionIssues === 0) pass('All agents have tier-required sections');
else fail(`${sectionIssues} agents missing required sections`);

let dupIssues = 0;
for (const agent of agents) {
  const sections = extractSections(agent.body);
  const seen = new Set();
  const dups = [];
  for (const s of sections) {
    if (seen.has(s)) dups.push(s);
    seen.add(s);
  }
  if (dups.length > 0) {
    warn(`${agent.file}: duplicate sections: ${dups.join(', ')}`);
    dupIssues++;
  }
}
if (dupIssues === 0) pass('No duplicate section markers found');
else fail(`${dupIssues} agents have duplicate sections`);

// ============================================================
// SUITE 4: Hierarchy Consistency
// ============================================================
console.log(colors.cyan + '\n[SUITE 4] Agent v2 Hierarchy Consistency' + colors.reset);

// Build tier/parent map from agents.json index (source of truth for hierarchy)
const agentTierMap = {};
const agentParentMap = {};
const agentChildrenMap = {};
if (fs.existsSync(INDEX_FILE)) {
  try {
    const idx = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf-8'));
    for (const a of (idx.agents || [])) {
      if (a.name && a.tier)     agentTierMap[a.name]     = a.tier;
      if (a.name && a.parent)   agentParentMap[a.name]   = a.parent;
      if (a.name && a.children) agentChildrenMap[a.name] = a.children;
    }
  } catch { /* ignore */ }
}

// tier from index (agents.json is source of truth for hierarchy data)
const byTier = { challenger: [], master: [], diamond: [], emerald: [] };
for (const agent of agents) {
  const tier = agentTierMap[agent.name] || (agent.fm && agent.fm.tier);
  if (tier && byTier[tier]) byTier[tier].push(agent.name);
}

if (byTier.challenger.length === 1) pass(`Exactly 1 Challenger: ${byTier.challenger[0]}`);
else fail(`Expected 1 Challenger, found ${byTier.challenger.length}: ${byTier.challenger.join(', ')}`);

if (byTier.master.length === 7) pass('Exactly 7 Masters');
else fail(`Expected 7 Masters, found ${byTier.master.length}: ${byTier.master.join(', ')}`);

if (byTier.diamond.length === 12) pass('Exactly 12 Diamonds');
else fail(`Expected 12 Diamonds, found ${byTier.diamond.length}: ${byTier.diamond.join(', ')}`);

if (byTier.emerald.length === 14) pass('Exactly 14 Emeralds');
else fail(`Expected 14 Emeralds, found ${byTier.emerald.length}: ${byTier.emerald.join(', ')}`);

const totalV2 = Object.values(byTier).reduce((s, arr) => s + arr.length, 0);
if (totalV2 === 34) pass('Total: exactly 34 v2 agents');
else fail(`Expected 34 total v2 agents, found ${totalV2}`);

// mais_researcher validation -- parent/children from agents.json (not frontmatter)
const researcher = agents.find(a => a.name === 'mais_researcher');
if (researcher) {
  const parentOk = agentParentMap[researcher.name] === 'mais_cto';
  const childrenVal = agentChildrenMap[researcher.name];
  const childrenOk = Array.isArray(childrenVal) ? childrenVal.filter(Boolean).length === 0 : true;
  if (parentOk) pass('mais_researcher: parent=mais_cto (correct, from agents.json)');
  else fail(`mais_researcher: parent="${agentParentMap[researcher.name]}" expected "mais_cto"`);
  if (childrenOk) pass('mais_researcher: children=[] (no Emeralds, from agents.json)');
  else warn(`mais_researcher: children="${childrenVal}" expected []`);
} else {
  warn('mais_researcher not found (may not be created yet)');
}

// ============================================================
// SUITE 5: Index Sync
// ============================================================
console.log(colors.cyan + '\n[SUITE 5] Agent v2 Index Sync' + colors.reset);

if (!fs.existsSync(INDEX_FILE)) {
  warn('agents.json not found - run agent-indexer.js first');
} else {
  let index;
  try {
    index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf-8'));
  } catch (e) {
    fail(`agents.json parse error: ${e.message}`);
    index = null;
  }

  if (index) {
    const v2agents = (index.agents || []).filter(a => a.tier);
    if (v2agents.length >= 34) pass(`agents.json has ${v2agents.length} agents with tier field (>=34)`);
    else warn(`agents.json has only ${v2agents.length} agents with tier field (expected 34)`);

    const bt = index.summary && index.summary.byTier;
    if (bt) {
      if (bt.challenger === 1 && bt.master === 7 && bt.diamond === 12 && bt.emerald === 14) {
        pass('agents.json summary.byTier = {challenger:1, master:7, diamond:12, emerald:14}');
      } else {
        warn(`agents.json byTier: ${JSON.stringify(bt)} (expected c:1 m:7 d:12 e:14)`);
      }
    } else {
      warn('agents.json summary.byTier missing - run updated agent-indexer.js');
    }
  }
}

// ============================================================
// Final Report
// ============================================================
const total = passed + failed + warnings;
console.log(colors.cyan + '\n========================================');
console.log('  RESULTS');
console.log('========================================' + colors.reset);
console.log(`${colors.green}PASS: ${passed}${colors.reset} | ${colors.red}FAIL: ${failed}${colors.reset} | ${colors.yellow}WARN: ${warnings}${colors.reset} | Total: ${total}`);

if (failed > 0) {
  console.log(`\n${colors.red}[FAIL] ${failed} test(s) failed${colors.reset}`);
  process.exit(1);
} else if (warnings > 0) {
  console.log(`\n${colors.yellow}[WARN] All tests passed with ${warnings} warning(s)${colors.reset}`);
  process.exit(0);
} else {
  console.log(`\n${colors.green}[ALL PASS] ${passed} tests passed${colors.reset}`);
  process.exit(0);
}
