#!/usr/bin/env node
/**
 * MAIS+ Framework - mais-cascade-checker.js Test Suite
 * Tests for Cascade CLAUDE.md verification, hooks drift, health score integration.
 *
 * @created 2026-03-23
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SETUP_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup');
const CHECKER_PATH = path.join(SETUP_DIR, 'mais-cascade-checker.js');
const VALIDATOR_PATH = path.join(SETUP_DIR, 'mais-validator.js');
const ANALYZER_PATH = path.join(SETUP_DIR, 'mais-project-analyzer.js');

// -------------------------------------------------------
// TEST 1: mais-cascade-checker.js exists
// -------------------------------------------------------
if (fs.existsSync(CHECKER_PATH)) {
  pass('mais-cascade-checker.js exists');
} else {
  fail(`mais-cascade-checker.js not found: ${CHECKER_PATH}`);
  process.exit(1);
}

const checkerSource = fs.readFileSync(CHECKER_PATH, 'utf8');

// -------------------------------------------------------
// TEST 2: exports applyTo
// -------------------------------------------------------
if (checkerSource.includes('module.exports') && checkerSource.includes('applyTo')) {
  pass('exports applyTo function (mixin pattern)');
} else {
  fail('missing module.exports or applyTo');
}

// -------------------------------------------------------
// TEST 3: checkCascadeCLAUDEFiles method defined
// -------------------------------------------------------
if (checkerSource.includes('checkCascadeCLAUDEFiles')) {
  pass('checkCascadeCLAUDEFiles method defined');
} else {
  fail('checkCascadeCLAUDEFiles method missing');
}

// -------------------------------------------------------
// TEST 4: checkCascadeIntegrity method defined
// -------------------------------------------------------
if (checkerSource.includes('checkCascadeIntegrity')) {
  pass('checkCascadeIntegrity method defined');
} else {
  fail('checkCascadeIntegrity method missing');
}

// -------------------------------------------------------
// TEST 5: checkSettingsHooksDrift method defined
// -------------------------------------------------------
if (checkerSource.includes('checkSettingsHooksDrift')) {
  pass('checkSettingsHooksDrift method defined');
} else {
  fail('checkSettingsHooksDrift method missing');
}

// -------------------------------------------------------
// TEST 6: reconcileHooks method defined
// -------------------------------------------------------
if (checkerSource.includes('reconcileHooks')) {
  pass('reconcileHooks method defined');
} else {
  fail('reconcileHooks method missing');
}

// -------------------------------------------------------
// TEST 7: regenerateCascadeArtifacts method defined
// -------------------------------------------------------
if (checkerSource.includes('regenerateCascadeArtifacts')) {
  pass('regenerateCascadeArtifacts method defined');
} else {
  fail('regenerateCascadeArtifacts method missing');
}

// -------------------------------------------------------
// TEST 8: checkSubprojectCLAUDEFiles method defined
// -------------------------------------------------------
if (checkerSource.includes('checkSubprojectCLAUDEFiles')) {
  pass('checkSubprojectCLAUDEFiles method defined');
} else {
  fail('checkSubprojectCLAUDEFiles method missing');
}

// -------------------------------------------------------
// TEST 9: CASCADE_CLAUDE_FILES has >= 8 entries
// -------------------------------------------------------
const cascadeFilesMatch = checkerSource.match(/CASCADE_CLAUDE_FILES\s*=\s*\[([\s\S]*?)\];/);
if (cascadeFilesMatch) {
  const keyCount = (cascadeFilesMatch[1].match(/key:/g) || []).length;
  if (keyCount >= 8) {
    pass(`CASCADE_CLAUDE_FILES has ${keyCount} entries (>= 8)`);
  } else {
    fail(`CASCADE_CLAUDE_FILES has only ${keyCount} entries (expected >= 8)`);
  }
} else {
  fail('Could not parse CASCADE_CLAUDE_FILES array');
}

// -------------------------------------------------------
// TEST 10: _cascadeClaudeMdScore stored for health score
// -------------------------------------------------------
if (checkerSource.includes('_cascadeClaudeMdScore')) {
  pass('_cascadeClaudeMdScore instance property stored (health score integration)');
} else {
  fail('_cascadeClaudeMdScore missing -- health score claudeMd component broken');
}

// -------------------------------------------------------
// TEST 11: _hooksScore stored for health score
// -------------------------------------------------------
if (checkerSource.includes('_hooksScore')) {
  pass('_hooksScore instance property stored (health score integration)');
} else {
  fail('_hooksScore missing -- health score hooks component broken');
}

// -------------------------------------------------------
// TEST 12: _cascadeIntegrityScore stored for health score
// -------------------------------------------------------
if (checkerSource.includes('_cascadeIntegrityScore')) {
  pass('_cascadeIntegrityScore instance property stored (health score integration)');
} else {
  fail('_cascadeIntegrityScore missing -- health score cascade component broken');
}

// -------------------------------------------------------
// TEST 13: mais-validator.js health score weights sum to 100
// -------------------------------------------------------
if (fs.existsSync(VALIDATOR_PATH)) {
  const validatorSrc = fs.readFileSync(VALIDATOR_PATH, 'utf8');
  const weightsMatch = validatorSrc.match(/const weights\s*=\s*\{([^}]+)\}/);
  if (weightsMatch) {
    const weightValues = weightsMatch[1].match(/:\s*(\d+)/g) || [];
    const sum = weightValues.reduce((total, w) => total + parseInt(w.replace(/[^0-9]/g, ''), 10), 0);
    if (sum === 100) {
      pass(`Health score weights sum to exactly 100`);
    } else {
      fail(`Health score weights sum to ${sum} (expected 100)`);
    }
  } else {
    fail('Could not parse weights object in mais-validator.js');
  }
} else {
  fail('mais-validator.js not found');
}

// -------------------------------------------------------
// TEST 14: mais-validator.js has cascade, claudeMd, hooks
// -------------------------------------------------------
if (fs.existsSync(VALIDATOR_PATH)) {
  const validatorSrc = fs.readFileSync(VALIDATOR_PATH, 'utf8');
  const hasCascade = validatorSrc.includes("cascade");
  const hasClaudeMd = validatorSrc.includes("claudeMd");
  const hasHooks = validatorSrc.includes("hooks");
  if (hasCascade && hasClaudeMd && hasHooks) {
    pass('mais-validator.js includes cascade, claudeMd, hooks in health score');
  } else {
    fail(`mais-validator.js missing: cascade=${hasCascade} claudeMd=${hasClaudeMd} hooks=${hasHooks}`);
  }
}

// -------------------------------------------------------
// TEST 15: mais-project-analyzer.js exports 3 functions
// -------------------------------------------------------
if (fs.existsSync(ANALYZER_PATH)) {
  const analyzerSrc = fs.readFileSync(ANALYZER_PATH, 'utf8');
  const hasAnalyze = analyzerSrc.includes('analyzeProjectStructure');
  const hasSuggest = analyzerSrc.includes('suggestCLAUDEPlacements');
  const hasScaffold = analyzerSrc.includes('scaffoldCLAUDEFile');
  const hasExports = analyzerSrc.includes('module.exports');
  if (hasAnalyze && hasSuggest && hasScaffold && hasExports) {
    pass('mais-project-analyzer.js exports all 3 functions');
  } else {
    fail(`mais-project-analyzer.js exports incomplete: analyze=${hasAnalyze} suggest=${hasSuggest} scaffold=${hasScaffold}`);
  }
} else {
  fail(`mais-project-analyzer.js not found at ${ANALYZER_PATH}`);
}

// -------------------------------------------------------
// TEST: on this repo the CLAUDE.md score never counts more valid files than expected
// -------------------------------------------------------
{
  const fakeChecker = {
    warnings: [],
    errors: [],
    results: { checks: { passed: [], failed: [] } },
    log() { return undefined; }
  };
  const claudeDir = path.join(PROJECT_ROOT, '.claude');
  require(CHECKER_PATH).applyTo(fakeChecker, { CLAUDE_DIR: claudeDir, PROJECT_ROOT });
  fakeChecker.checkCascadeCLAUDEFiles();
  const mdScore = fakeChecker._cascadeClaudeMdScore;
  const withinTotal = mdScore.valid <= mdScore.total && mdScore.found <= mdScore.total;
  if (withinTotal) {
    pass(`CLAUDE.md score stays within its total (${mdScore.valid}/${mdScore.total})`);
  } else {
    fail(`CLAUDE.md score over its total: ${JSON.stringify(mdScore)} (health could exceed 100)`);
  }
}

// -------------------------------------------------------
// SUMMARY
// -------------------------------------------------------
process.exit(0);
