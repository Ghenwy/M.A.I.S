#!/usr/bin/env node
/**
 * MAIS+ RSI Patcher Tests
 *
 * Exercises rsi-patcher.js VIGIL-guarded infrastructure adapter.
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite rsiPatcher
 */

'use strict';

const fs   = require('fs');
const path = require('path');
const { createCounters } = require('../test-utils');

// --- Project root resolution ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

let failCount = 0;
const { pass, fail, warn, info, section } = createCounters();
function assertFail(msg) { failCount++; fail(msg); }
function assertPass(msg) { pass(msg); }

const patcherPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-patcher');
let patcher;
try {
  patcher = require(patcherPath);
} catch (e) {
  assertFail('Cannot load rsi-patcher.js: ' + e.message);
  process.exit(1);
}

const domain = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-domain'));

// ============================================================
section('Module Loading');

// Test 1: Module exports required functions
{
  const fns = ['runPatcher', 'generatePatch', 'vigilGuard'];
  const missing = fns.filter(function(f) { return typeof patcher[f] !== 'function'; });
  if (missing.length === 0) assertPass('All required functions exported');
  else assertFail('Missing exports: ' + missing.join(', '));
}

// ============================================================
section('VIGIL Guard');

// Setup: ensure test agent-memory dir exists for CI (directory is gitignored)
var testMemDir = path.join(PROJECT_ROOT, '.claude', 'agent-memory', 'mais_cto');
var createdTestDir = false;
if (!fs.existsSync(testMemDir)) {
  fs.mkdirSync(testMemDir, { recursive: true });
  createdTestDir = true;
}

// Test 2: vigilGuard accepts valid agent name
{
  try {
    var result = patcher.vigilGuard('mais_cto');
    if (result.relativePath && result.absolutePath) {
      assertPass('vigilGuard accepts mais_cto');
    } else {
      assertFail('vigilGuard returned incomplete paths');
    }
  } catch (e) {
    assertFail('vigilGuard should not throw for mais_cto: ' + e.message);
  }
}

// Test 3: vigilGuard rejects invalid agent names that would target agents dir
{
  try {
    // Construct a path that would try to escape to .claude/agents/
    patcher.vigilGuard('../../agents/mais_cto');
    assertFail('Should have thrown for path traversal');
  } catch (e) {
    if (e.code === 'RSI-VIGIL-001') assertPass('vigilGuard rejects path traversal with RSI-VIGIL-001');
    else assertFail('Wrong error code: ' + e.code);
  }
}

// Test 4: Domain-level VIGIL rejects agents paths
{
  try {
    domain.validateVigilPath('.claude/agents/mais_cto.md');
    assertFail('Domain VIGIL should reject agents path');
  } catch (e) {
    if (e.code === 'RSI-VIGIL-001') assertPass('Domain VIGIL rejects .claude/agents paths');
    else assertFail('Wrong error code from domain: ' + e.code);
  }
}

// ============================================================
section('Patch Generation');

// Test 5: generatePatch with dry-run does not write file
{
  var diagnosis = {
    agent: 'mais_cto',
    grade: 'B',
    total: 82,
    gaps: [{ dimension: 'td', delta: 10, severity: 'LOW' }],
    reflection: { recommendations: ['improve technical depth'] }
  };
  var memPath = path.join(PROJECT_ROOT, '.claude', 'agent-memory', 'mais_cto', 'MEMORY.md');
  var contentBefore = fs.existsSync(memPath) ? fs.readFileSync(memPath, 'utf8') : '';

  var result = patcher.generatePatch(diagnosis, true);
  var contentAfter = fs.existsSync(memPath) ? fs.readFileSync(memPath, 'utf8') : '';

  if (result.dryRun === true && result.applied === false && contentBefore === contentAfter) {
    assertPass('generatePatch dry-run does not modify file');
  } else {
    assertFail('generatePatch dry-run modified the file or incorrect flags');
  }
}

// Test 6: generatePatch returns patch record with required fields
{
  var diagnosis = {
    agent: 'mais_cto',
    grade: 'B',
    total: 82,
    gaps: [],
    reflection: { recommendations: [] }
  };
  var result = patcher.generatePatch(diagnosis, true);
  if (result.agent && result.path && result.timestamp && typeof result.patchSize === 'number') {
    assertPass('generatePatch returns complete patch record');
  } else {
    assertFail('generatePatch record missing fields');
  }
}

// Test 7: generatePatch preview in dry-run includes content snippet
{
  var diagnosis = {
    agent: 'mais_cto',
    grade: 'C',
    gaps: [{ dimension: 'sc', delta: 20, severity: 'MEDIUM' }],
    reflection: { recommendations: ['focus on structure'] }
  };
  var result = patcher.generatePatch(diagnosis, true);
  if (result.preview && result.preview.length > 0) {
    assertPass('dry-run includes content preview');
  } else {
    assertFail('dry-run missing content preview');
  }
}

// ============================================================
section('Patcher Execution');

// Test 8: runPatcher with unknown agent returns error
{
  var result = patcher.runPatcher({ agent: 'mais_nonexistent', dryRun: true });
  if (result.error === 'RSI-PATCH-003') {
    assertPass('runPatcher returns RSI-PATCH-003 for unknown agent');
  } else if (result.error === 'RSI-PATCH-002') {
    assertPass('runPatcher returns RSI-PATCH-002 (no diagnosis file - acceptable)');
  } else {
    assertFail('Expected RSI-PATCH-002 or RSI-PATCH-003, got: ' + JSON.stringify(result.error));
  }
}

// Test 9: runPatcher dry-run returns correct structure
{
  var result = patcher.runPatcher({ dryRun: true });
  if (result && !result.error && typeof result.total_patches === 'number') {
    assertPass('runPatcher dry-run returns correct structure (patches: ' + result.total_patches + ')');
  } else if (result && result.error === 'RSI-PATCH-002') {
    assertPass('runPatcher no diagnosis available (expected if diagnostician not run recently)');
  } else {
    assertFail('runPatcher returned unexpected result');
  }
}

// Test 10: AP-RSI-004 enforcement - patcher never targets agents dir
{
  var agentsMdPath = path.join(PROJECT_ROOT, '.claude', 'agents', 'mais_cto.md');
  var contentBefore = fs.existsSync(agentsMdPath) ? fs.readFileSync(agentsMdPath, 'utf8') : '';

  // Run patcher for a real agent
  patcher.runPatcher({ dryRun: true });

  var contentAfter = fs.existsSync(agentsMdPath) ? fs.readFileSync(agentsMdPath, 'utf8') : '';
  if (contentBefore === contentAfter) {
    assertPass('AP-RSI-004: agents/*.md files untouched by patcher');
  } else {
    assertFail('AP-RSI-004 VIOLATION: agents/*.md was modified!');
  }
}

// Cleanup: remove test dir if we created it
if (createdTestDir && fs.existsSync(testMemDir)) {
  try { fs.rmSync(testMemDir, { recursive: true, force: true }); } catch (e) { /* best-effort test cleanup */ }
}

// --- Final ---
if (failCount > 0) process.exit(1);
