#!/usr/bin/env node
/**
 * MAIS+ Framework - mais-start.js Test Suite
 * Regression tests for GH-020 + feature validation for 20-feature upgrade.
 *
 * @created 2026-03-04
 * @updated 2026-03-05
 * @version 2.0.0
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const MAIS_START_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-start.js');

let passed = 0;
let failed = 0;






// -------------------------------------------------------
// TEST 1: mais-start.js exists
// -------------------------------------------------------

if (fs.existsSync(MAIS_START_PATH)) {
  pass('mais-start.js exists at expected path');
} else {
  fail(`mais-start.js not found at ${MAIS_START_PATH}`);
}

// -------------------------------------------------------
// TEST 2: Source code reads -- GH-020 regression
// -------------------------------------------------------

// The installer steps were moved out of mais-start.js into mais-installer.js, which mixes
// them into the initializer. Source checks read both files.
const MAIS_INSTALLER_PATH = path.join(path.dirname(MAIS_START_PATH), 'mais-installer.js');
const startSource = fs.readFileSync(MAIS_START_PATH, 'utf8');
const installerSource = fs.readFileSync(MAIS_INSTALLER_PATH, 'utf8');
const source = `${startSource}\n${installerSource}`;

// 2a: FRAMEWORK_DEPS_DIR must be defined
if (source.includes('FRAMEWORK_DEPS_DIR')) {
  pass('FRAMEWORK_DEPS_DIR constant is defined');
} else {
  fail('FRAMEWORK_DEPS_DIR constant missing -- framework deps directory not isolated');
}

// 2b: ensureNpmDependencies must NOT use cwd: PROJECT_ROOT
const ensureNpmBlock = installerSource.match(/function ensureNpmDependencies\(\)\s*\{[\s\S]*?^\s{2}\};/m);
if (ensureNpmBlock) {
  const block = ensureNpmBlock[0];

  if (!block.includes('cwd: PROJECT_ROOT')) {
    pass('ensureNpmDependencies does NOT use cwd: PROJECT_ROOT');
  } else {
    fail('ensureNpmDependencies still uses cwd: PROJECT_ROOT -- GH-020 not fixed');
  }

  if (block.includes('cwd: FRAMEWORK_DEPS_DIR')) {
    pass('ensureNpmDependencies uses cwd: FRAMEWORK_DEPS_DIR');
  } else {
    fail('ensureNpmDependencies does not use FRAMEWORK_DEPS_DIR as cwd');
  }

  // The install runs inside FRAMEWORK_DEPS_DIR against its committed package.json, so a
  // plain `npm install` there is correct. What must never happen is an install with a
  // package name appended, which would rewrite that package.json.
  const installWithPackagePattern = /execSync\(\s*[`'"]npm install\s+[^-\s]/;
  if (!installWithPackagePattern.test(block)) {
    pass('ensureNpmDependencies installs from the committed package.json only');
  } else {
    fail('ensureNpmDependencies installs named packages -- it would rewrite package.json');
  }

  if (block.includes('mais-framework-deps') || block.includes('package.json')) {
    pass('ensureNpmDependencies handles missing package.json');
  } else {
    fail('ensureNpmDependencies does not handle missing package.json');
  }
} else {
  fail('Could not extract ensureNpmDependencies method body');
}

// 2c: REQUIRED_PACKAGES must include framework deps
if (source.includes("'@toon-format/toon'") && source.includes("'glob'")) {
  pass('REQUIRED_PACKAGES includes @toon-format/toon and glob');
} else {
  fail('REQUIRED_PACKAGES missing expected framework dependencies');
}

// -------------------------------------------------------
// TEST 3: FRAMEWORK_DEPS_DIR points to .claude/core/
// -------------------------------------------------------


const depsDirMatch = source.match(/FRAMEWORK_DEPS_DIR\s*=\s*path\.join\(([^)]+)\)/);
if (depsDirMatch) {
  const args = depsDirMatch[1];
  if (args.includes('CLAUDE_DIR') && args.includes("'core'")) {
    pass('FRAMEWORK_DEPS_DIR resolves to .claude/core/');
  } else {
    fail(`FRAMEWORK_DEPS_DIR target unexpected: ${args}`);
  }
} else {
  fail('Could not parse FRAMEWORK_DEPS_DIR path.join definition');
}

// -------------------------------------------------------
// TEST 4: .gitignore includes framework deps artifacts
// -------------------------------------------------------

const gitignorePath = path.join(PROJECT_ROOT, '.gitignore');
if (fs.existsSync(gitignorePath)) {
  const gitignore = fs.readFileSync(gitignorePath, 'utf8');

  // .claude/core/package.json is committed source (the installer fails with START-NPM-003
  // when it is missing), so .gitignore must not exclude it. Only node_modules is ignored.
  const gitignoreLines = gitignore.split(/\r?\n/).map(line => line.trim());
  if (!gitignoreLines.includes('.claude/core/package.json')) {
    pass('.gitignore does not exclude .claude/core/package.json');
  } else {
    fail('.gitignore excludes .claude/core/package.json, which the installer requires');
  }

  if (gitignoreLines.some(line => line === 'node_modules' || line === 'node_modules/')) {
    pass('.gitignore excludes node_modules');
  } else {
    fail('.gitignore does not exclude node_modules');
  }
} else {
  fail('.gitignore not found');
}

// -------------------------------------------------------
// TEST 5: REQUIRED_DIRS count >= 11
// -------------------------------------------------------


const dirsMatch = source.match(/const REQUIRED_DIRS\s*=\s*\[([\s\S]*?)\];/);
if (dirsMatch) {
  const dirEntries = dirsMatch[1].match(/'/g);
  const count = dirEntries ? dirEntries.length / 2 : 0;
  if (count >= 11) {
    pass(`REQUIRED_DIRS has ${count} entries (>= 11)`);
  } else {
    fail(`REQUIRED_DIRS has only ${count} entries (expected >= 11)`);
  }
} else {
  fail('Could not parse REQUIRED_DIRS array');
}

// -------------------------------------------------------
// TEST 6: No hardcoded v9.9.1 in source
// -------------------------------------------------------
if (!source.includes("'9.9.1'") && !source.includes('"9.9.1"')) {
  pass('No hardcoded v9.9.1 version string');
} else {
  fail('Hardcoded v9.9.1 still present -- should use VERSION constant');
}

// -------------------------------------------------------
// TEST 7: getFrameworkVersion method exists
// -------------------------------------------------------
if (source.includes('getFrameworkVersion()')) {
  pass('getFrameworkVersion() method exists');
} else {
  fail('getFrameworkVersion() method missing');
}

// -------------------------------------------------------
// TEST 8: calculateHealthScore method exists
// -------------------------------------------------------

if (source.includes('calculateHealthScore()')) {
  pass('calculateHealthScore() method exists');
} else {
  fail('calculateHealthScore() method missing');
}

// -------------------------------------------------------
// TEST 9: DIAGNOSE_PATTERNS array exists with >= 5 patterns
// -------------------------------------------------------

const diagnoseMatch = source.match(/const DIAGNOSE_PATTERNS\s*=\s*\[([\s\S]*?)\];/);
if (diagnoseMatch) {
  const patternCount = (diagnoseMatch[1].match(/pattern:/g) || []).length;
  if (patternCount >= 5) {
    pass(`DIAGNOSE_PATTERNS has ${patternCount} patterns (>= 5)`);
  } else {
    fail(`DIAGNOSE_PATTERNS has only ${patternCount} patterns (expected >= 5)`);
  }
} else {
  fail('DIAGNOSE_PATTERNS array not found');
}

// -------------------------------------------------------
// TEST 10: COLORS static property exists (colored output)
// -------------------------------------------------------

if (source.includes('static COLORS')) {
  pass('COLORS static property exists for colored output');
} else {
  fail('COLORS static property missing');
}

// -------------------------------------------------------
// TEST 11: --repair flag handled in main()
// -------------------------------------------------------
if (source.includes("'--repair'")) {
  pass('--repair flag is handled');
} else {
  fail('--repair flag not found in source');
}

// -------------------------------------------------------
// TEST 12: --wizard flag handled in main()
// -------------------------------------------------------
if (source.includes("'--wizard'")) {
  pass('--wizard flag is handled');
} else {
  fail('--wizard flag not found in source');
}

// -------------------------------------------------------
// TEST 13: .gitignore guard in ensureSettingsFile
// -------------------------------------------------------

if (source.includes('settings.local.json') && source.includes('.gitignore')) {
  pass('.gitignore guard for settings.local.json present');
} else {
  fail('.gitignore guard for settings.local.json missing');
}

// -------------------------------------------------------
// TEST 14: VERSION constant defined (not hardcoded in templates)
// -------------------------------------------------------
const versionMatch = source.match(/const VERSION\s*=\s*'([\d.]+)'/);
if (versionMatch) {
  pass(`VERSION constant defined: ${versionMatch[1]}`);
} else {
  fail('VERSION constant not defined');
}

// -------------------------------------------------------
// TEST 15: healIssues method exists (self-healing)
// -------------------------------------------------------

if (source.includes('healIssues()')) {
  pass('healIssues() method exists');
} else {
  fail('healIssues() method missing');
}

// -------------------------------------------------------
// TEST 16: showProgress method exists (progress bar)
// -------------------------------------------------------
if (source.includes('showProgress(')) {
  pass('showProgress() method exists for progress indicator');
} else {
  fail('showProgress() method missing');
}

// -------------------------------------------------------
// TEST 17: Telegram notification method exists
// -------------------------------------------------------
if (source.includes('_notifyTelegram(')) {
  pass('_notifyTelegram() method exists');
} else {
  fail('_notifyTelegram() method missing');
}

// -------------------------------------------------------
// TEST 18: Exit code taxonomy (0-3)
// -------------------------------------------------------

if (source.includes('READY') && source.includes('DEGRADED') &&
    source.includes('BLOCKED') && source.includes('FAILED')) {
  pass('Exit code taxonomy: READY/DEGRADED/BLOCKED/FAILED present');
} else {
  fail('Exit code taxonomy incomplete');
}

// -------------------------------------------------------
// TEST 19: mais-cascade-checker.js mixin file exists
// -------------------------------------------------------
const CHECKER_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-cascade-checker.js');
if (fs.existsSync(CHECKER_PATH)) {
  pass('mais-cascade-checker.js mixin exists');
} else {
  fail(`mais-cascade-checker.js not found at ${CHECKER_PATH}`);
}

// -------------------------------------------------------
// TEST 20: mais-cascade-checker.js exports applyTo
// -------------------------------------------------------
if (fs.existsSync(CHECKER_PATH)) {
  const checkerSrc = fs.readFileSync(CHECKER_PATH, 'utf8');
  if (checkerSrc.includes('module.exports') && checkerSrc.includes('applyTo')) {
    pass('mais-cascade-checker.js exports applyTo');
  } else {
    fail('mais-cascade-checker.js missing module.exports or applyTo');
  }
}

// -------------------------------------------------------
// TEST 21: mais-start.js wires cascade checker + new methods
// -------------------------------------------------------
if (source.includes('mais-cascade-checker') &&
    source.includes('checkCascadeCLAUDEFiles') &&
    source.includes('checkSettingsHooksDrift')) {
  pass('mais-start.js wires mais-cascade-checker and calls new methods');
} else {
  fail('mais-start.js missing mais-cascade-checker wiring or method calls');
}

// -------------------------------------------------------
// TEST 22: mais-validator.js health score has >= 11 components
// -------------------------------------------------------
const VALIDATOR_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-validator.js');
if (fs.existsSync(VALIDATOR_PATH)) {
  const validatorSrc = fs.readFileSync(VALIDATOR_PATH, 'utf8');
  const weightsMatch = validatorSrc.match(/const weights\s*=\s*\{([^}]+)\}/);
  if (weightsMatch) {
    const componentCount = (weightsMatch[1].match(/\w+:/g) || []).length;
    if (componentCount >= 11) {
      pass(`mais-validator.js health score has ${componentCount} components (>= 11)`);
    } else {
      fail(`mais-validator.js has only ${componentCount} components (expected >= 11)`);
    }
  } else {
    fail('Could not parse weights object in mais-validator.js');
  }
} else {
  fail('mais-validator.js not found');
}

// -------------------------------------------------------
// TEST 23: mais-project-analyzer.js exists with correct exports
// -------------------------------------------------------
const ANALYZER_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-project-analyzer.js');
if (fs.existsSync(ANALYZER_PATH)) {
  const analyzerSrc = fs.readFileSync(ANALYZER_PATH, 'utf8');
  const hasAllExports = analyzerSrc.includes('analyzeProjectStructure') &&
                        analyzerSrc.includes('suggestCLAUDEPlacements') &&
                        analyzerSrc.includes('scaffoldCLAUDEFile') &&
                        analyzerSrc.includes('module.exports');
  if (hasAllExports) {
    pass('mais-project-analyzer.js has all 3 exports');
  } else {
    fail('mais-project-analyzer.js missing one or more required exports');
  }
} else {
  fail(`mais-project-analyzer.js not found at ${ANALYZER_PATH}`);
}

// -------------------------------------------------------
// TEST 24: repair() valid components include cascade + hooks
// -------------------------------------------------------
const repairValidMatch = source.match(/valid\s*=\s*\[([^\]]+)\]/);
if (repairValidMatch) {
  const validArray = repairValidMatch[1];
  if (validArray.includes("'cascade'") && validArray.includes("'hooks'")) {
    pass("repair() valid components include 'cascade' and 'hooks'");
  } else {
    fail(`repair() valid array missing cascade or hooks: ${validArray}`);
  }
} else {
  fail('Could not parse repair() valid components array');
}

// -------------------------------------------------------
// TEST 25: --check is read-only (inspectInstallState writes nothing)
// -------------------------------------------------------
const os = require('os');
const { spawnSync } = require('child_process');
const INSTALLER_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-installer.js');

function buildFakeInitializer(tmpRoot) {
  const fake = {
    warnings: [],
    errors: [],
    results: {
      npm: { installed: [], skipped: [], failed: [] },
      dirs: { created: [], existing: [], failed: [] },
      files: { created: [], existing: [], failed: [] },
      checks: { passed: [], failed: [] }
    },
    log() { return undefined; }
  };
  const deps = {
    CLAUDE_DIR: path.join(tmpRoot, '.claude'),
    PROJECT_ROOT: tmpRoot,
    FRAMEWORK_DEPS_DIR: path.join(tmpRoot, '.claude', 'core'),
    REQUIRED_DIRS: ['.claude/Memory', '.claude/Framework/temp'],
    CORE_PACKAGES: ['js-yaml'],
    MEMORY_TEMPLATES: { 'frameworkMemory.json': { knowledge_base: {} } },
    SETTINGS_TEMPLATE: {}
  };
  require(INSTALLER_PATH).applyTo(fake, deps);
  return fake;
}

function listTree(dir) {
  const entries = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    entries.push(`${full}:${stat.size}`);
    if (stat.isDirectory()) {
      entries.push(...listTree(full));
    }
  }
  return entries;
}

const emptyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-check-empty-'));
try {
  const fakeEmpty = buildFakeInitializer(emptyRoot);
  fakeEmpty.inspectInstallState();
  const createdEntries = listTree(emptyRoot);
  if (createdEntries.length === 0) {
    pass('inspectInstallState creates nothing in an empty project');
  } else {
    fail(`inspectInstallState wrote to disk: ${createdEntries.join(', ')}`);
  }
  const reportsDir = fakeEmpty.warnings.some(w => w.includes('Directory missing: .claude/Memory'));
  const reportsMemory = fakeEmpty.warnings.some(w => w.includes('Memory file missing: frameworkMemory.json'));
  const reportsSettings = fakeEmpty.warnings.some(w => w.includes('settings.local.json missing'));
  const reportsDeps = fakeEmpty.warnings.some(w => w.includes('Dependencies not installed: js-yaml'));
  if (reportsDir && reportsMemory && reportsSettings && reportsDeps) {
    pass('inspectInstallState reports missing dirs, memory, settings and dependencies');
  } else {
    fail(`inspectInstallState missed a finding: ${JSON.stringify(fakeEmpty.warnings)}`);
  }
} finally {
  fs.rmSync(emptyRoot, { recursive: true, force: true });
}

// -------------------------------------------------------
// TEST 26: --check reports a corrupt memory file and leaves it untouched
// -------------------------------------------------------
const corruptRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-check-corrupt-'));
try {
  const memoryDir = path.join(corruptRoot, '.claude', 'Memory');
  fs.mkdirSync(memoryDir, { recursive: true });
  const corruptFile = path.join(memoryDir, 'frameworkMemory.json');
  const corruptContent = '{ not json';
  fs.writeFileSync(corruptFile, corruptContent);
  const treeBefore = listTree(corruptRoot).join('|');
  const fakeCorrupt = buildFakeInitializer(corruptRoot);
  fakeCorrupt.inspectInstallState();
  const treeAfter = listTree(corruptRoot).join('|');
  const contentAfter = fs.readFileSync(corruptFile, 'utf8');
  const reported = fakeCorrupt.errors.some(e => e.includes('not valid JSON: frameworkMemory.json'));
  if (reported && treeBefore === treeAfter && contentAfter === corruptContent) {
    pass('inspectInstallState reports a corrupt memory file without rewriting it or adding a backup');
  } else {
    fail(`corrupt memory handling wrong: reported=${reported} errors=${JSON.stringify(fakeCorrupt.errors)}`);
  }
} finally {
  fs.rmSync(corruptRoot, { recursive: true, force: true });
}

// -------------------------------------------------------
// TEST 26b: --check reports a memory file with the wrong structure and missing WebOS deps
// -------------------------------------------------------
const structureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-check-structure-'));
try {
  const structureMemoryDir = path.join(structureRoot, '.claude', 'Memory');
  fs.mkdirSync(structureMemoryDir, { recursive: true });
  const emptyObjectFile = path.join(structureMemoryDir, 'frameworkMemory.json');
  fs.writeFileSync(emptyObjectFile, '{}');
  const webosDir = path.join(structureRoot, 'webos');
  fs.mkdirSync(webosDir);
  fs.writeFileSync(path.join(webosDir, 'package.json'), '{}');
  const structureBefore = listTree(structureRoot).join('|');
  const fakeStructure = buildFakeInitializer(structureRoot);
  fakeStructure.inspectInstallState();
  const structureAfter = listTree(structureRoot).join('|');
  const structureReported = fakeStructure.errors.some(e => e.includes('no knowledge_base, behaviors or memory_bank root: frameworkMemory.json'));
  const notCountedAsHealthy = !fakeStructure.results.files.existing.includes('frameworkMemory.json');
  const webosReported = fakeStructure.warnings.some(w => w.includes('webos/node_modules missing'));
  if (structureReported && notCountedAsHealthy && webosReported && structureBefore === structureAfter) {
    pass('inspectInstallState reports a structurally invalid memory file and missing WebOS dependencies, writing nothing');
  } else {
    fail(`structure/webos inspection wrong: structure=${structureReported} healthy=${!notCountedAsHealthy} webos=${webosReported}`);
  }
} finally {
  fs.rmSync(structureRoot, { recursive: true, force: true });
}

// -------------------------------------------------------
// TEST 26b: --check accepts a memory file stored in the versioned envelope
// -------------------------------------------------------
const envelopeRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-check-envelope-'));
try {
  const envelopeMemoryDir = path.join(envelopeRoot, '.claude', 'Memory');
  fs.mkdirSync(envelopeMemoryDir, { recursive: true });
  const envelopeDocument = {
    schema: 'framework-memory.v1',
    version: '1.0.0',
    data: { knowledge_base: { entries: [] } }
  };
  const envelopeText = JSON.stringify(envelopeDocument);
  fs.writeFileSync(path.join(envelopeMemoryDir, 'frameworkMemory.json'), envelopeText);
  const fakeEnvelope = buildFakeInitializer(envelopeRoot);
  fakeEnvelope.inspectInstallState();
  const flaggedEnvelope = fakeEnvelope.errors.some(e => e.includes('frameworkMemory.json'));
  const countedExisting = fakeEnvelope.results.files.existing.includes('frameworkMemory.json');
  if (!flaggedEnvelope && countedExisting) {
    pass('inspectInstallState accepts a memory file wrapped in the versioned envelope');
  } else {
    fail(`enveloped memory file reported as broken: ${JSON.stringify(fakeEnvelope.errors)}`);
  }
} finally {
  fs.rmSync(envelopeRoot, { recursive: true, force: true });
}

// -------------------------------------------------------
// TEST 27: run('check') routes to the read-only path
// -------------------------------------------------------
const runBlock = source.match(/async run\(mode\) \{[\s\S]*?\n  \}\n/);
if (runBlock) {
  const runSrc = runBlock[0];
  const gated = runSrc.includes("this.readOnly = mode === 'check'") &&
                runSrc.includes('this.inspectInstallState()') &&
                runSrc.includes('this._installAndHeal()');
  const noDirectEnsure = !/this\.(ensure\w+|healIssues)\(/.test(runSrc);
  const telegramGated = /if \(!this\.readOnly\) \{\s*await this\._notifyTelegram/.test(runSrc);
  if (gated && noDirectEnsure && telegramGated) {
    pass("run('check') inspects only: no ensure*/heal calls and no Telegram notification");
  } else {
    fail(`run() is not read-only in check mode: gated=${gated} noDirectEnsure=${noDirectEnsure} telegramGated=${telegramGated}`);
  }
} else {
  fail('Could not locate run(mode) in mais-start.js');
}

// -------------------------------------------------------
// TEST 28: MaisRag check lists exactly the missing assets and copies nothing
// -------------------------------------------------------
const maisragChecker = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-maisrag-checker.js'));
const ragClaudeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-rag-check-'));
try {
  const emptyReport = maisragChecker.findMissingAssets(ragClaudeDir);
  const ragScriptsDir = path.join(ragClaudeDir, 'skills', 'mais-rag', 'scripts');
  fs.mkdirSync(path.join(ragClaudeDir, 'agents'), { recursive: true });
  fs.mkdirSync(path.join(ragScriptsDir, 'node_modules', 'zod'), { recursive: true });
  fs.mkdirSync(path.join(ragScriptsDir, 'node_modules', 'js-yaml'), { recursive: true });
  const ragAgents = ['analyst'];
  for (const agent of ragAgents) {
    fs.writeFileSync(path.join(ragClaudeDir, 'agents', `mais_rag_${agent}.md`), 'x');
  }
  const ragScripts = [
    'build.js', 'health-scanner.js', 'intent-router.js', 'registry.js',
    'schemas.js', 'staleness.js', 'validate-findings.js', 'yaml-io.js'
  ];
  for (const script of ragScripts) {
    fs.writeFileSync(path.join(ragScriptsDir, script), 'x');
  }
  fs.writeFileSync(path.join(ragClaudeDir, 'skills', 'mais-rag', 'SKILL.md'), 'x');
  const completeReport = maisragChecker.findMissingAssets(ragClaudeDir);
  fs.rmSync(path.join(ragScriptsDir, 'build.js'));
  const oneMissingReport = maisragChecker.findMissingAssets(ragClaudeDir);

  const emptyCount = ragAgents.length + 1 + ragScripts.length + 2;
  const oneMissingIsBuild = oneMissingReport.length === 1 && oneMissingReport[0].includes('build.js');
  if (emptyReport.length === emptyCount && completeReport.length === 0 && oneMissingIsBuild) {
    pass('MaisRag check: empty tree lists every asset, complete tree lists none, one removed script is named');
  } else {
    fail(`MaisRag check wrong: empty=${emptyReport.length}/${emptyCount} complete=${completeReport.length} oneMissing=${JSON.stringify(oneMissingReport)}`);
  }
} finally {
  fs.rmSync(ragClaudeDir, { recursive: true, force: true });
}

// -------------------------------------------------------
// TEST: a fresh settings.local.json is a copy of settings.template.json
// -------------------------------------------------------
const settingsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-settings-'));
try {
  const claudeDir = path.join(settingsRoot, '.claude');
  fs.mkdirSync(claudeDir, { recursive: true });
  const template = { env: { ANTHROPIC_MODEL: 'claude-sonnet-4-6' }, hooks: { SessionStart: [] } };
  const templateText = JSON.stringify(template, null, 2);
  fs.writeFileSync(path.join(claudeDir, 'settings.template.json'), templateText);
  const fakeSettings = buildFakeInitializer(settingsRoot);
  fakeSettings.ensureSettingsFile();
  const localPath = path.join(claudeDir, 'settings.local.json');
  const localText = fs.readFileSync(localPath, 'utf8');
  const local = JSON.parse(localText);
  const copiesTemplate = JSON.stringify(local) === JSON.stringify(template);
  if (copiesTemplate) {
    pass('ensureSettingsFile copies settings.template.json into a new settings.local.json');
  } else {
    fail(`ensureSettingsFile wrote something else: ${localText}`);
  }
} finally {
  fs.rmSync(settingsRoot, { recursive: true, force: true });
}

// -------------------------------------------------------
// TEST: the committed template pins no model id and no third-party provider
// -------------------------------------------------------
const templatePath = path.join(PROJECT_ROOT, '.claude', 'settings.template.json');
const committedTemplate = JSON.parse(fs.readFileSync(templatePath, 'utf8'));
const templateEnvKeys = Object.keys(committedTemplate.env);
const forbiddenEnvKeys = templateEnvKeys.filter(key => key.startsWith('ANTHROPIC_') || key === 'ENABLE_TOOL_SEARCH');
const mentionsGlm = /glm|z\.ai/i.test(JSON.stringify(committedTemplate));
if (forbiddenEnvKeys.length === 0 && !mentionsGlm) {
  pass('settings.template.json pins no model, provider or tool search mode');
} else {
  fail(`settings.template.json: env=${forbiddenEnvKeys.join(',')} glm=${mentionsGlm}`);
}

// -------------------------------------------------------
// TEST: mcp-setup registers playwright for the user, once, and nothing else
// -------------------------------------------------------
if (process.platform !== 'win32') {
  const mcpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-mcp-setup-'));
  try {
    const binDir = path.join(mcpHome, 'bin');
    const callLog = path.join(mcpHome, 'calls.log');
    const fakeClaude = path.join(binDir, 'claude');
    const configPath = path.join(mcpHome, '.claude.json');
    fs.mkdirSync(binDir);
    fs.writeFileSync(callLog, '');
    fs.writeFileSync(fakeClaude, `#!/bin/sh\necho "$@" >> "${callLog}"\n`, { mode: 0o755 });
    const setupPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mcp-setup.js');
    const env = { ...process.env, HOME: mcpHome, PATH: `${binDir}${path.delimiter}${process.env.PATH}` };
    const runSetup = () => spawnSync(process.execPath, [setupPath, '--install'], { env, encoding: 'utf8', timeout: 60000 });
    const readAdds = () => fs.readFileSync(callLog, 'utf8').split('\n').filter(line => line.startsWith('mcp add'));

    runSetup();
    const firstAdds = readAdds();
    const expectedAdd = 'mcp add --scope user --transport stdio playwright -- npx -y @playwright/mcp@latest';
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    config.mcpServers.playwright = { command: 'custom' };
    fs.writeFileSync(configPath, JSON.stringify(config));
    runSetup();
    const afterSecond = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const addedOnce = firstAdds.length === 1 && firstAdds[0] === expectedAdd && readAdds().length === 1;
    const keptCustom = afterSecond.mcpServers.playwright.command === 'custom';
    if (addedOnce && keptCustom && config.mcpServers.mais) {
      pass('mcp-setup adds playwright at user scope and keeps an existing entry');
    } else {
      fail(`mcp-setup registration wrong: ${JSON.stringify(readAdds())} custom=${keptCustom}`);
    }
  } finally {
    fs.rmSync(mcpHome, { recursive: true, force: true });
  }
}

// -------------------------------------------------------
// TEST: the in-code fallback sets no provider, model or credential
// -------------------------------------------------------
const startSourceText = fs.readFileSync(
  path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-start.js'), 'utf8');
const fallbackStart = startSourceText.indexOf('const SETTINGS_TEMPLATE = {');
const fallbackEnd = startSourceText.indexOf('};', fallbackStart);
const fallbackText = startSourceText.slice(fallbackStart, fallbackEnd);
const fallbackOverrides = /ANTHROPIC_|glm-|\bmodel\s*:/.test(fallbackText);
if (fallbackStart >= 0 && !fallbackOverrides) {
  pass('SETTINGS_TEMPLATE fallback has no ANTHROPIC_* env, glm models or model key');
} else {
  fail('SETTINGS_TEMPLATE fallback overrides the provider, model or credentials');
}

// -------------------------------------------------------
// TEST: a missing, broken or older pnpm never triggers a global install
// -------------------------------------------------------
if (process.platform === 'win32') {
  // The fakes below are POSIX shell scripts.
  pass('pnpm detection test skipped on Windows');
} else {
  const { applyTo } = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-installer.js'));
  const pnpmRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-pnpm-'));
  const originalPath = process.env.PATH;
  try {
    const callLog = path.join(pnpmRoot, 'calls.log');
    const writeFake = (name, body) => {
      const script = `#!/bin/sh\necho "${name} $*" >> "${callLog}"\n${body}\n`;
      fs.writeFileSync(path.join(pnpmRoot, name), script, { mode: 0o755 });
    };
    fs.writeFileSync(path.join(pnpmRoot, 'package.json'), JSON.stringify({ packageManager: 'pnpm@12.23.0' }));
    writeFake('npm', 'exit 0');
    process.env.PATH = `${pnpmRoot}${path.delimiter}${originalPath}`;

    const detect = (pnpmBody, npxBody) => {
      writeFake('pnpm', pnpmBody);
      writeFake('npx', npxBody);
      const installer = { warnings: [], log() {} };
      applyTo(installer, { PROJECT_ROOT: pnpmRoot, CLAUDE_DIR: pnpmRoot });
      return installer.detectPackageManager().command;
    };
    const commands = {
      matching: detect('echo 12.5.0', 'exit 1'),
      broken: detect('exit 1', 'echo 12.23.0'),
      older: detect('echo 10.33.2', 'echo 12.23.0'),
      none: detect('exit 1', 'exit 1')
    };
    const expected = {
      matching: 'pnpm',
      broken: 'npx --yes pnpm@12.23.0',
      older: 'npx --yes pnpm@12.23.0',
      none: 'npm'
    };
    const calls = fs.readFileSync(callLog, 'utf8');
    const sameCommands = JSON.stringify(commands) === JSON.stringify(expected);
    if (sameCommands && !calls.includes('npm install')) {
      pass('pnpm detection falls back to the pinned version through npx, never to a global install');
    } else {
      fail(`pnpm detection wrong: ${JSON.stringify(commands)} calls=${JSON.stringify(calls)}`);
    }
  } finally {
    process.env.PATH = originalPath;
    fs.rmSync(pnpmRoot, { recursive: true, force: true });
  }
}

// -------------------------------------------------------
// SUMMARY
// -------------------------------------------------------

process.exit(failed > 0 ? 1 : 0);
