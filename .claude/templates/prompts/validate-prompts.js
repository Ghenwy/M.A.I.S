#!/usr/bin/env node
/**
 * validate-prompts.js — MAIS+ Prompts Library Validator
 * Zero npm deps. Checks index integrity, file existence, counts, orphans.
 * Usage: node validate-prompts.js [--enrich]
 * Exit 0 = all pass | Exit 1 = any fail
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const INDEX_PATH = path.join(ROOT, 'prompts-index.json');
const README_PATH = path.join(ROOT, 'README.md');
const ENRICH = process.argv.includes('--enrich');

let failures = 0;
let warnings = 0;

function pass(msg) { console.log(`  [PASS] ${msg}`); }
function fail(msg) { failures++; console.error(`  [FAIL] ${msg}`); }
function warn(msg) { warnings++; console.log(`  [WARN] ${msg}`); }

// --- Load index ---
let index;
try {
  index = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  pass('prompts-index.json is valid JSON');
} catch (e) {
  fail(`prompts-index.json parse error: ${e.message}`);
  process.exit(1);
}

// --- Check total_prompts matches entries ---
if (index.total_prompts === index.prompts.length) {
  pass(`total_prompts (${index.total_prompts}) matches entries count (${index.prompts.length})`);
} else {
  fail(`total_prompts (${index.total_prompts}) != entries count (${index.prompts.length})`);
}

// --- Check domain counts ---
for (const domain of index.domains) {
  const actual = index.prompts.filter(p => p.domain === domain.id).length;
  if (actual === domain.count) {
    pass(`Domain "${domain.id}" count correct: ${actual}`);
  } else {
    fail(`Domain "${domain.id}" declared ${domain.count} but has ${actual} entries`);
  }
}

// --- Check file existence per entry ---
let missingFiles = 0;
for (const p of index.prompts) {
  const fullPath = path.join(ROOT, p.file);
  if (!fs.existsSync(fullPath)) {
    fail(`File missing for "${p.id}": ${p.file}`);
    missingFiles++;
  }
}
if (missingFiles === 0) pass(`All ${index.prompts.length} prompt files exist`);

// --- Check unique IDs ---
const ids = index.prompts.map(p => p.id);
const uniqueIds = new Set(ids);
if (uniqueIds.size === ids.length) {
  pass(`All ${ids.length} IDs are unique`);
} else {
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  fail(`Duplicate IDs found: ${[...new Set(dupes)].join(', ')}`);
}

// --- Check tags present ---
const noTags = index.prompts.filter(p => !p.tags || p.tags.length === 0);
if (noTags.length === 0) {
  pass('All entries have tags');
} else {
  fail(`${noTags.length} entries missing tags: ${noTags.map(p => p.id).join(', ')}`);
}

// --- Check for orphan .md files in generation/ ---
function findMdFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findMdFiles(full));
    } else if (entry.name.endsWith('.md') && !entry.name.startsWith('_') && entry.name !== 'README.md') {
      results.push(path.relative(ROOT, full));
    }
  }
  return results;
}

const indexedFiles = new Set(index.prompts.map(p => p.file));
const genFiles = findMdFiles(path.join(ROOT, 'generation'));
const orphanGen = genFiles.filter(f => !indexedFiles.has(f));
if (orphanGen.length === 0) {
  pass('No orphan .md files in generation/');
} else {
  warn(`Orphan files in generation/: ${orphanGen.join(', ')}`);
}

// --- Check operational orphans ---
function findPromptMd(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const promptFile = path.join(full, 'prompt.md');
      if (fs.existsSync(promptFile)) {
        results.push(path.relative(ROOT, promptFile));
      }
      results.push(...findPromptMd(full));
    }
  }
  return results;
}

const opFiles = findPromptMd(path.join(ROOT, 'operational'));
const orphanOp = opFiles.filter(f => !indexedFiles.has(f));
if (orphanOp.length === 0) {
  pass('No orphan prompt.md files in operational/');
} else {
  warn(`Orphan files in operational/: ${orphanOp.join(', ')}`);
}

// --- README count check ---
try {
  const readme = fs.readFileSync(README_PATH, 'utf8');
  const match = readme.match(/\*{0,2}(\d+)\s*\*{0,2}\s*prompts\*{0,2}\s+en\s+2\s+dominios/);
  if (match) {
    const readmeCount = parseInt(match[1], 10);
    if (readmeCount === index.total_prompts) {
      pass(`README count (${readmeCount}) matches index`);
    } else {
      fail(`README says ${readmeCount} prompts but index has ${index.total_prompts}`);
    }
  } else {
    warn('Could not parse prompt count from README header');
  }
} catch (e) {
  warn(`Cannot read README.md: ${e.message}`);
}

// --- Enrich mode: calculate quality_score, loc, complexity ---
if (ENRICH) {
  console.log('\n--- ENRICH MODE ---');
  let enriched = 0;
  const today = new Date().toISOString().slice(0, 10);

  for (const p of index.prompts) {
    const fullPath = path.join(ROOT, p.file);
    if (!fs.existsSync(fullPath)) continue;

    const content = fs.readFileSync(fullPath, 'utf8');
    const lines = content.split('\n');
    const loc = lines.length;

    // Complexity based on LOC
    let complexity;
    if (loc <= 50) complexity = 'simple';
    else if (loc <= 150) complexity = 'standard';
    else if (loc <= 300) complexity = 'complex';
    else complexity = 'enterprise';

    // Quality score (0-100) based on structure presence
    let score = 0;
    if (content.includes('## ') || content.includes('### ')) score += 15;
    if (content.includes('CONFIG') || content.includes('MISSION')) score += 15;
    if (content.includes('TASK') || content.includes('INSTRUCTIONS')) score += 15;
    if (content.includes('DONE') || content.includes('TESTS') || content.includes('DEFINITION OF DONE')) score += 15;
    if (content.includes('CONSTRAINTS') || content.includes('STANDARDS')) score += 10;
    if (p.tags && p.tags.length >= 2) score += 10;
    if (content.includes('OUTPUT') || content.includes('METRICS')) score += 10;
    if (content.includes('ORCHESTRATION') || content.includes('PERSONA')) score += 5;
    if (content.includes('ANTI-TRIVIALITY') || content.includes('SELECTION')) score += 5;
    score = Math.min(score, 100);

    p.quality_score = score;
    p.loc = loc;
    p.last_updated = today;
    p.complexity = complexity;
    enriched++;
  }

  index.schema_version = '2.0.0';
  fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 2) + '\n');
  pass(`Enriched ${enriched} entries with quality_score/loc/complexity/last_updated`);
  pass('schema_version set to 2.0.0');

  // Verify all entries have metadata
  const noScore = index.prompts.filter(p => p.quality_score === undefined);
  if (noScore.length === 0) {
    pass('All entries have quality_score');
  } else {
    fail(`${noScore.length} entries missing quality_score`);
  }
}

// --- Summary ---
console.log(`\n=== SUMMARY ===`);
console.log(`Total prompts: ${index.total_prompts}`);
console.log(`Failures: ${failures} | Warnings: ${warnings}`);
if (failures > 0) {
  console.error('VALIDATION FAILED');
  process.exit(1);
} else {
  console.log('ALL CHECKS PASSED');
  process.exit(0);
}
