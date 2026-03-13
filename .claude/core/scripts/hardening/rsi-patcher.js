#!/usr/bin/env node
/**
 * RSI Patcher - VIGIL-Guarded Infrastructure Adapter
 *
 * Reads diagnosis, generates patches via domain, writes ONLY to
 * agent-memory MEMORY.md files. NEVER modifies .claude/agents .md files.
 *
 * AP-RSI-004 enforced: dual VIGIL guard (domain + fs check).
 *
 * CLI: --agent mais_X [--dry-run]
 *
 * @version 1.0.0
 * @created 2026-03-10
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { readVersionedJsonFile } = require('../shared/versioned-persistence');

// --- Project root ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

const domain = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-domain'));

const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval');
const DIAGNOSIS_PATH = path.join(REPORTS_DIR, 'rsi-diagnosis.json');
const PATCHES_PATH = path.join(REPORTS_DIR, 'rsi-patches.json');
const AGENT_MEMORY_DIR = path.join(PROJECT_ROOT, '.claude', 'agent-memory');

// --- Helpers ---

function readJson(filePath, fallback) {
  try {
    return readVersionedJsonFile(filePath, fallback);
  } catch (e) {
    return fallback !== undefined ? fallback : null;
  }
}

function writeJson(filePath, data) {
  var dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function nowIso() {
  return new Date().toISOString();
}

// --- VIGIL Guard (dual) ---

function vigilGuard(agentName) {
  var relativePath = '.claude/agent-memory/' + agentName + '/MEMORY.md';

  // Guard 1: domain-level validation
  domain.validateVigilPath(relativePath);

  // Guard 2: filesystem existence check
  var absolutePath = path.join(PROJECT_ROOT, relativePath);
  var dir = path.dirname(absolutePath);
  if (!fs.existsSync(dir)) {
    throw new domain.RsiError('RSI-VIGIL-002', 'Agent memory directory does not exist: ' + dir);
  }

  return { relativePath: relativePath, absolutePath: absolutePath };
}

// --- Core logic ---

function generatePatch(diagnosis, dryRun) {
  var agentName = diagnosis.agent;
  var paths = vigilGuard(agentName);

  var patchContent = domain.generatePatchContent(
    { gaps: diagnosis.gaps, recommendations: (diagnosis.reflection && diagnosis.reflection.recommendations) || [] },
    agentName,
    nowIso()
  );

  var currentContent = '';
  if (fs.existsSync(paths.absolutePath)) {
    currentContent = fs.readFileSync(paths.absolutePath, 'utf8');
  }

  // Preserve all non-adaptive content; replace only the adaptive section (C-001 fix)
  var ADAPTIVE_HEADER = '## Adaptive Section (VIGIL';
  var lines = currentContent.split('\n');
  var adaptiveStart = -1;
  for (var li = 0; li < lines.length; li++) {
    if (lines[li].indexOf(ADAPTIVE_HEADER) === 0) { adaptiveStart = li; break; }
  }

  var newContent;
  if (adaptiveStart === -1) {
    // No adaptive section yet -- append it after existing content
    newContent = currentContent.trimEnd() + '\n\n' + patchContent;
    if (currentContent.trim() === '') {
      // Empty file -- use default header + patch
      var defaultHeader = '# Agent Memory -- ' + agentName + '\n\n';
      var hm = currentContent.match(/^# Agent Memory[^\n]*\n\n?/);
      if (hm) { defaultHeader = hm[0]; }
      newContent = defaultHeader + patchContent;
    }
  } else {
    // Find next H2 after adaptive section to preserve content below it
    var afterAdaptive = lines.slice(adaptiveStart + 1);
    var nextSectionIdx = -1;
    for (var ai = 0; ai < afterAdaptive.length; ai++) {
      if (afterAdaptive[ai].indexOf('## ') === 0 &&
          afterAdaptive[ai].indexOf(ADAPTIVE_HEADER) !== 0) {
        nextSectionIdx = ai;
        break;
      }
    }
    var before = lines.slice(0, adaptiveStart).join('\n');
    var after = nextSectionIdx === -1 ? '' : '\n' + afterAdaptive.slice(nextSectionIdx).join('\n');
    newContent = before.trimEnd() + '\n\n' + patchContent + after;
  }

  var patchRecord = {
    agent: agentName,
    path: paths.relativePath,
    dryRun: !!dryRun,
    patchSize: patchContent.length,
    timestamp: nowIso()
  };

  if (!dryRun) {
    fs.writeFileSync(paths.absolutePath, newContent, 'utf8');
    patchRecord.applied = true;
  } else {
    patchRecord.applied = false;
    patchRecord.preview = patchContent.substring(0, 200);
  }

  return patchRecord;
}

function runPatcher(options) {
  var diagnosis = readJson(DIAGNOSIS_PATH, null);
  if (!diagnosis || !diagnosis.diagnoses) {
    return { error: 'RSI-PATCH-002', message: 'rsi-diagnosis.json not found or empty' };
  }

  var targetAgent = options.agent || null;
  var dryRun = options.dryRun || false;

  var candidates = diagnosis.diagnoses;
  if (targetAgent) {
    candidates = candidates.filter(function(d) { return d.agent === targetAgent; });
    if (candidates.length === 0) {
      return { error: 'RSI-PATCH-003', message: 'Agent not found in diagnosis: ' + targetAgent };
    }
  }

  var patches = [];
  var errors = [];

  for (var i = 0; i < candidates.length; i++) {
    try {
      var patch = generatePatch(candidates[i], dryRun);
      patches.push(patch);
    } catch (e) {
      errors.push({ agent: candidates[i].agent, error: e.code || 'UNKNOWN', message: e.message });
    }
  }

  var result = {
    generated: nowIso(),
    dryRun: dryRun,
    total_patches: patches.length,
    total_errors: errors.length,
    patches: patches,
    errors: errors
  };

  writeJson(PATCHES_PATH, result);
  return result;
}

// --- CLI ---

if (require.main === module) {
  var args = process.argv.slice(2);
  var agentIdx = args.indexOf('--agent');
  var agent = agentIdx >= 0 ? args[agentIdx + 1] : null;
  var dryRun = args.indexOf('--dry-run') >= 0;

  var result = runPatcher({ agent: agent, dryRun: dryRun });
  console.log(JSON.stringify(result, null, 2));

  if (result.error) process.exit(1);
}

module.exports = { runPatcher, generatePatch, vigilGuard };
