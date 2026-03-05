#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Agent Section Validator v1.0
 * Validates v2 agent section markers and LOC budgets.
 *
 * Usage: node agent-section-validator.js [--agent mais_cto] [--verbose]
 * Exit:  0 = all pass | 1 = validation failures
 */

const fs = require('fs');
const path = require('path');

const AGENTS_DIR = path.join(__dirname, '..', '..', '..', 'agents');
const METADATA_FILE = path.join(__dirname, '..', '..', 'index', 'agents-metadata.json');
const TIER_LOC_BUDGET = { challenger: 200, master: 180, diamond: 160, emerald: 130 };

// Load static metadata (tier, codename, parent, children, domain)
let agentsMetadata = {};
try {
  agentsMetadata = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf8'));
} catch (e) {
  console.warn('[WARN] agents-metadata.json not found, tier validation disabled');
}

// Required sections per tier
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
// mais_researcher: Diamond without ORQUESTACION (sole researcher, no dispatch capacity)
const SECTION_OVERRIDES = {
  'mais_researcher': ['ROL', 'PREFLIGHT', 'HARDRULES', 'RUTAS', 'EJECUCION', 'GATES',
    'VALIDACION', 'DOD', 'MEMORY', 'VERSION']
};

// Required frontmatter fields for v2 (official Claude Code fields only)
// Removed: tier, codename, parent, children, loc_budget, domain — sourced from agents-metadata.json
const REQUIRED_FRONTMATTER = ['name', 'description', 'model', 'color', 'tools'];

// Expected model per tier
const TIER_MODEL = { challenger: 'opus', master: 'opus', diamond: 'sonnet', emerald: 'haiku' };

// Expected color per tier
const TIER_COLOR = { challenger: 'red', master: 'purple', diamond: 'blue', emerald: 'green' };

// Parse frontmatter block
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
        inMultiline = false;
        currentKey = null;
        currentValue = '';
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
      if (val.endsWith('"') && val.length > 1) {
        fm[key] = val.slice(1, -1);
      } else {
        inMultiline = true;
        currentKey = key;
        currentValue = val;
      }
    } else if (val.startsWith("'") && val.endsWith("'")) {
      fm[key] = val.slice(1, -1);
    } else {
      fm[key] = val;
    }
  }
  return fm;
}

// Extract body (after frontmatter)
function extractBody(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/);
  return match ? match[1] : content;
}

// Count non-blank lines
function countLoc(text) {
  return text.split('\n').filter(l => l.trim().length > 0).length;
}

// Extract section names from body
function extractSections(body) {
  const markers = [];
  const regex = /^#\s*===\s*SECTION:\s*(\w+)\s*===/gm;
  let m;
  while ((m = regex.exec(body)) !== null) {
    markers.push(m[1]);
  }
  return markers;
}

// Validate a single agent file
function validateAgent(filePath, verbose) {
  const filename = path.basename(filePath);
  const content = fs.readFileSync(filePath, 'utf-8');
  const fm = parseFrontmatter(content);
  const issues = [];

  if (!fm) {
    issues.push('MISSING_FRONTMATTER: no valid frontmatter found');
    return { file: filename, pass: false, issues };
  }

  // Check required frontmatter fields
  for (const field of REQUIRED_FRONTMATTER) {
    if (fm[field] === undefined || fm[field] === null || fm[field] === '') {
      issues.push(`MISSING_FIELD: frontmatter.${field}`);
    }
  }

  // Resolve tier from agents-metadata.json (not from frontmatter)
  const agentName = path.basename(filePath, '.md');
  const meta = agentsMetadata[agentName] || {};
  const tier = meta.tier || null;
  if (!tier || !REQUIRED_SECTIONS[tier]) {
    issues.push(`INVALID_TIER: "${tier}" not in metadata for ${agentName}`);
    return { file: filename, pass: false, issues };
  }

  // Check model against tier
  if (TIER_MODEL[tier] && fm.model !== TIER_MODEL[tier]) {
    issues.push(`WRONG_MODEL: expected "${TIER_MODEL[tier]}" for ${tier}, got "${fm.model}"`);
  }

  // Check color against tier
  if (TIER_COLOR[tier] && fm.color !== TIER_COLOR[tier]) {
    issues.push(`WRONG_COLOR: expected "${TIER_COLOR[tier]}" for ${tier}, got "${fm.color}"`);
  }

  // Check sections
  const body = extractBody(content);
  const foundSections = extractSections(body);
  // Use agent-specific override if available, else tier default
  const requiredSections = SECTION_OVERRIDES[agentName] || REQUIRED_SECTIONS[tier];

  for (const sec of requiredSections) {
    if (!foundSections.includes(sec)) {
      issues.push(`MISSING_SECTION: # === SECTION: ${sec} === not found`);
    }
  }

  // Check duplicate sections
  const seen = new Set();
  for (const sec of foundSections) {
    if (seen.has(sec)) {
      issues.push(`DUPLICATE_SECTION: ${sec} appears more than once`);
    }
    seen.add(sec);
  }

  // Check LOC budget — sourced from TIER_LOC_BUDGET spec (not frontmatter)
  const locBudget = TIER_LOC_BUDGET[tier] || null;
  if (locBudget) {
    const bodyLoc = countLoc(body);
    const maxLoc = Math.ceil(locBudget * 1.10);
    if (bodyLoc > maxLoc) {
      issues.push(`LOC_OVER_BUDGET: ${bodyLoc} LOC (tier budget ${locBudget}, max ${maxLoc})`);
    } else if (verbose) {
      console.log(`    LOC: ${bodyLoc}/${locBudget} (max ${maxLoc}) OK`);
    }
  }

  return { file: filename, pass: issues.length === 0, issues, tier, loc: locBudget };
}

// Main
function main() {
  const args = process.argv.slice(2);
  const verbose = args.includes('--verbose');
  const agentFilter = args.includes('--agent') ? args[args.indexOf('--agent') + 1] : null;

  console.log('MAIS+ Agent Section Validator v1.0');
  console.log('===================================');

  const allFiles = fs.readdirSync(AGENTS_DIR)
    .filter(f => f.endsWith('.md') && !f.endsWith('.backup.md') && f.startsWith('mais_'))
    .map(f => path.join(AGENTS_DIR, f));

  const targetFiles = agentFilter
    ? allFiles.filter(f => path.basename(f, '.md') === agentFilter)
    : allFiles;

  if (targetFiles.length === 0) {
    console.log(`No agents found${agentFilter ? ` matching "${agentFilter}"` : ''}`);
    process.exit(1);
  }

  let pass = 0;
  let fail = 0;
  const failures = [];

  for (const filePath of targetFiles) {
    const result = validateAgent(filePath, verbose);
    if (result.pass) {
      pass++;
      if (verbose) console.log(`[PASS] ${result.file} (${result.tier})`);
    } else {
      fail++;
      failures.push(result);
      console.log(`[FAIL] ${result.file} (${result.tier || 'unknown'})`);
      for (const issue of result.issues) {
        console.log(`  - ${issue}`);
      }
    }
  }

  console.log('\n-----------------------------------');
  console.log(`Results: ${pass}/${pass + fail} agents valid`);
  if (fail > 0) {
    console.log(`\nFailed agents (${fail}):`);
    for (const f of failures) {
      console.log(`  ${f.file}: ${f.issues.length} issue(s)`);
    }
  } else {
    console.log('ALL PASS');
  }

  process.exit(fail > 0 ? 1 : 0);
}

main();
