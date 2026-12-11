#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Framework Initializer - Zero-Friction Setup
 * Initializes all required files, directories, and configurations
 * for MAIS+ Framework to work from first run.
 *
 * Usage:
 *   node mais-start.js                      # Full initialization
 *   node mais-start.js --check              # Check status only
 *   node mais-start.js --fix                # Fix missing items
 *   node mais-start.js --repair <component> # Repair specific component
 *   node mais-start.js --wizard             # Interactive first-run wizard
 *
 * Extracted modules (LOC gate compliance AP-TECH-002):
 *   mais-installer.js         -- npm/dirs/memory/settings/self-heal methods
 *   mais-validator.js         -- preflight checks, health scoring, validation tests
 *   mais-maisrag-checker.js   -- MaisRag detection, validation, install survey
 *   mais-maisrag-installer.js -- MaisRag survey UI and asset installation
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const VERSION = '10.3.2';
const EXEC_STDIO_PIPE = { stdio: 'pipe' };
const PROJECT_ROOT = require(path.join(__dirname, '../shared/project-root')).getProjectRoot();
const CORE_PACKAGES = ['@toon-format/toon', 'glob', 'js-yaml'];
const CLAUDE_DIR = path.join(PROJECT_ROOT, '.claude');
const FRAMEWORK_DEPS_DIR = path.join(CLAUDE_DIR, 'core');

const REQUIRED_DIRS = [
  '.claude/Memory',
  '.claude/Framework/temp/agents',
  '.claude/Framework/temp/scripts',
  '.claude/Framework/temp/logs',
  '.claude/Framework/temp/cache',
  '.claude/Framework/preflight/certificates',
  '.claude/Framework/preflight/escalations',
  '.claude/Framework/agents',
  '.claude/Framework/commands',
  '.claude/Framework/docs',
  '.claude/Framework/research',
  'webos/user-data',
  '.claude/agent-memory',
  '.claude/Framework/cache',
  '.claude/Framework/plans'
];

const DIAGNOSE_PATTERNS = [
  { pattern: /EACCES|permission denied/i, code: 'START-PERM-001',
    cause: 'Insufficient filesystem permissions',
    fix: 'Run: chmod -R u+rw .claude/ or check directory ownership' },
  { pattern: /ENOSPC|no space/i, code: 'START-DISK-001',
    cause: 'Disk space exhausted', fix: 'Free disk space. Check: df -h' },
  { pattern: /ENOENT.*package\.json/i, code: 'START-NPM-001',
    cause: 'Missing package.json in framework deps directory',
    fix: 'Auto-created by ensureNpmDependencies()' },
  { pattern: /npm ERR|ERESOLVE/i, code: 'START-NPM-002',
    cause: 'npm dependency resolution failure',
    fix: 'rm -rf .claude/core/node_modules && node .claude/core/scripts/setup/mais-start.js' },
  { pattern: /SyntaxError.*JSON/i, code: 'START-JSON-001',
    cause: 'Corrupt JSON file in .claude/',
    fix: 'Validate: node -e "JSON.parse(require(\'fs\').readFileSync(\'<path>\',\'utf8\'))"' },
  { pattern: /ECONNREFUSED|ETIMEDOUT/i, code: 'START-NET-001',
    cause: 'Network connectivity issue (npm registry)',
    fix: 'Check internet. Try: npm config set registry https://registry.npmjs.org/' },
  { pattern: /Cannot find module/i, code: 'START-MOD-001',
    cause: 'Missing Node.js module', fix: 'Run /mais_start to reinstall dependencies' },
  { pattern: /START-NPM-003|package\.json missing.*incomplete/i, code: 'START-NPM-003',
    cause: 'package.json absent in .claude/core/ (incomplete copy)',
    fix: 'Restore: git checkout HEAD -- .claude/core/package.json or copy from source' }
];

function buildMemoryTemplates() {
  const ts = new Date().toISOString();
  const fwEntry = { id: 'K-INIT-001', timestamp: ts, details: 'MAIS+ Framework initialized', trigger: 'mais_start_initialization', decision_rule: 'framework_initialized', evidence: { source: 'mais-start.js', version: VERSION } };
  const posEntry = { id: 'P-INIT-001', timestamp: ts, details: 'Run /mais_start after cloning the repository: the framework ends fully initialized and operational', trigger: 'repository cloned or updated', decision_rule: 'Run /mais_start before any other framework command', evidence: { source: 'mais-start.js', confidence: 0.95 } };
  const negEntry = { id: 'N-INIT-001', timestamp: ts, details: 'Skipping framework initialization leaves degraded functionality and missing files', trigger: 'framework commands used without /mais_start', decision_rule: 'Always run /mais_start after clone or update', evidence: { source: 'mais-start.js', confidence: 0.95 } };
  const maisSections = { framework: { description: 'Framework usage and script patterns', positive: [posEntry], negative: [negEntry] } };
  const mbEntry = { id: 'MB-INIT-001', timestamp: ts, agent: 'mais_start', scope: 'initialization', metrics: { status: 'initialized', source: 'mais-start.js' }, refs: [], refs_missing: false, notes: 'Framework initialized via /mais_start command' };
  return {
    'frameworkMemory.json': { knowledge_base: { version: '1.0', entries: [fwEntry] } },
    'maisMemory.json': { behaviors: { version: '2.0', sections: maisSections } },
    'agentMemory.json': { memory_bank: { version: '1.0', entries: [mbEntry] } }
  };
}
const MEMORY_TEMPLATES = buildMemoryTemplates();

const SETTINGS_TEMPLATE = {
  env: { ANTHROPIC_DEFAULT_HAIKU_MODEL: 'glm-4.6', ANTHROPIC_DEFAULT_SONNET_MODEL: 'glm-4.7',
    ANTHROPIC_DEFAULT_OPUS_MODEL: 'glm-5', ANTHROPIC_DEFAULT_MODEL: 'glm-4.7',
    CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR: '1', DISABLE_NON_ESSENTIAL_MODEL_CALLS: '1',
    CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: '85', USE_BUILTIN_RIPGREP: '1',
    BASH_DEFAULT_TIMEOUT_MS: '60000', BASH_MAX_TIMEOUT_MS: '600000',
    ANTHROPIC_BASE_URL: '__BASE_URL_FROM_ENV__', ANTHROPIC_AUTH_TOKEN: '__AUTH_TOKEN_FROM_ENV__' },
  permissions: { allow: [
    'Bash(node:*)', 'Bash(npx:*)', 'Bash(claude:*)', 'Bash(git:*)', 'Bash(npm:*)', 'Bash(rg:*)',
    'mcp__desktopCommander__*', 'mcp__playwright__*', 'WebSearch' ], defaultMode: 'default' },
  model: 'glm-4.7',
  secrets: {},
  hooks: { SessionStart: [], SubagentStart: [], TaskCompleted: [], SubagentStop: [], SessionEnd: [] },
  statusLine: { type: 'command', command: 'node .claude/core/scripts/operativa/status-line.js' },
  outputStyle: 'mais-montse', spinnerTipsEnabled: true, alwaysThinkingEnabled: true,
  autoUpdatesChannel: 'stable', minimumVersion: '2.1.0'
};

// Dependency bundle for installer/validator mixins
const MIXIN_DEPS = {
  CLAUDE_DIR, PROJECT_ROOT, FRAMEWORK_DEPS_DIR,
  REQUIRED_DIRS, CORE_PACKAGES, MEMORY_TEMPLATES, SETTINGS_TEMPLATE
};

class MaisInitializer {
  static COLORS = {
    reset: '\x1b[0m', green: '\x1b[32m', yellow: '\x1b[33m',
    red: '\x1b[31m', cyan: '\x1b[36m', dim: '\x1b[2m', bold: '\x1b[1m'
  };

  constructor() {
    this.results = {
      npm: { installed: [], skipped: [], failed: [] },
      dirs: { created: [], existing: [], failed: [] },
      files: { created: [], existing: [], failed: [] },
      checks: { passed: [], warnings: [], errors: [] }
    };
    // Mix in installer, validator, cascade checker, and MaisRag checker methods
    require('./mais-installer').applyTo(this, MIXIN_DEPS);
    require('./mais-validator').applyTo(this, MIXIN_DEPS);
    require('./mais-cascade-checker').applyTo(this, MIXIN_DEPS);
    require('./mais-maisrag-checker').applyTo(this, MIXIN_DEPS);
  }

  get errors() { return this.results.checks.errors; }
  get warnings() { return this.results.checks.warnings; }

  log(level, msg) {
    const c = MaisInitializer.COLORS;
    const prefix = {
      ok: `${c.green}[OK]${c.reset}`, warn: `${c.yellow}[WARN]${c.reset}`,
      error: `${c.red}[ERROR]${c.reset}`, info: `${c.cyan}[INFO]${c.reset}`,
      step: `${c.bold}[STEP]${c.reset}`, create: `${c.green}[CREATE]${c.reset}`
    };
    console.log(`  ${prefix[level] || prefix.info} ${msg}`);
  }

  getFrameworkVersion() {
    try {
      const claudeMd = fs.readFileSync(path.join(CLAUDE_DIR, 'CLAUDE.md'), 'utf8');
      const match = claudeMd.match(/Framework\s+v([\d.]+)/);
      return match ? match[1] : VERSION;
    } catch { return VERSION; }
  }

  showProgress(label) {
    const frames = ['|', '/', '-', '\\'];
    let i = 0;
    return setInterval(() => {
      process.stdout.write(`\r  ${frames[i++ % 4]} ${label}...`);
    }, 120);
  }

  clearProgress(timer) {
    clearInterval(timer);
    process.stdout.write('\r' + ' '.repeat(40) + '\r');
  }

  diagnose(errorStr) {
    const match = DIAGNOSE_PATTERNS.find(p => p.pattern.test(errorStr));
    if (match) {
      this.log('error', `DIAGNOSE: ${match.code} -- ${match.cause}`);
      this.log('error', `  Fix: ${match.fix}`);
      return match;
    }
    return null;
  }

  printSummary() {
    const c = MaisInitializer.COLORS;
    const health = this.calculateHealthScore();
    const bar = (s) => '#'.repeat(Math.round(s / 10)) + '.'.repeat(10 - Math.round(s / 10));
    const grade = health.total >= 90 ? 'A' : health.total >= 75 ? 'B'
      : health.total >= 50 ? 'C' : 'F';

    console.log(`\n${c.bold}==================================================${c.reset}`);
    console.log(`  MAIS+ Framework Health Card`);
    console.log(`${c.bold}==================================================${c.reset}`);
    console.log(`  Score: ${c.bold}${health.total}/100 (${grade})${c.reset}`);
    console.log(`--------------------------------------------------`);

    const labels = {
      npm: 'Framework   ', dirs: 'Directories ', memory: 'Memory      ',
      settings: 'Settings    ', preflight: 'Preflight   ', webos: 'WebOS       ',
      claudeCli: 'Claude CLI  ', mcp: 'MCP Servers '
    };
    for (const [k, label] of Object.entries(labels)) {
      const s = health.components[k];
      const col = s >= 80 ? c.green : s >= 50 ? c.yellow : c.red;
      console.log(`  ${label} [${col}${bar(s)}${c.reset}] ${s}%`);
    }

    console.log(`${c.bold}==================================================${c.reset}`);

    if (this.errors.length > 0) {
      this.errors.forEach(e => console.log(`  ${c.red}[ERROR]${c.reset} ${e}`));
    }
    if (this.warnings.length > 0) {
      this.warnings.forEach(w => console.log(`  ${c.yellow}[WARN]${c.reset} ${w}`));
    }

    const exitCode = this.errors.length === 0
      ? (this.warnings.length === 0 ? 0 : 1)
      : (health.total < 50 ? 3 : 2);
    const statusLabel = ['READY', 'DEGRADED', 'BLOCKED', 'FAILED'][exitCode];
    const statusColor = [c.green, c.yellow, c.red, c.red][exitCode];

    console.log(`  Status: ${statusColor}${c.bold}${statusLabel}${c.reset} (exit ${exitCode})`);
    console.log(`${c.bold}==================================================${c.reset}\n`);

    if (exitCode === 0 || exitCode === 1) {
      if (exitCode === 1) {
        console.log(`  ${c.yellow}Framework operational. Review warnings above.${c.reset}\n`);
      }
    }

    return { exitCode, health };
  }

  async repair(component) {
    this.log('step', `Repairing component: ${component}`);
    const valid = ['npm', 'dirs', 'memory', 'settings', 'webos', 'cascade', 'hooks', 'root-files', 'all'];
    if (!valid.includes(component)) {
      this.log('error', `Unknown component: ${component}. Valid: ${valid.join(', ')}`);
      return 2;
    }
    if (component === 'all' || component === 'root-files') this.ensureRootFiles();
    if (component === 'all' || component === 'dirs') this.ensureDirectories();
    if (component === 'all' || component === 'memory') this.ensureMemoryFiles();
    if (component === 'all' || component === 'settings') this.ensureSettingsFile();
    if (component === 'all' || component === 'npm') this.ensureAllDependencies();
    if (component === 'all' || component === 'webos') this.ensureWebOSDependencies();
    if (component === 'all' || component === 'cascade') {
      this.checkCascadeCLAUDEFiles();
      this.checkCascadeIntegrity();
      this.regenerateCascadeArtifacts();
    }
    if (component === 'all' || component === 'hooks') {
      this.checkSettingsHooksDrift();
      this.reconcileHooks();
    }

    const healed = this.healIssues();
    healed.forEach(h => this.log('ok', h));
    const health = this.calculateHealthScore();
    this.log('info', `Post-repair health: ${health.total}/100`);
    return health.total >= 75 ? 0 : 1;
  }

  async runWizard() {
    const readline = require('readline');
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const ask = (q) => new Promise(r => rl.question(q, r));

    this.log('step', 'Checking project structure...');
    this.ensureDirectories();
    this.ensureMemoryFiles();

    if (!fs.existsSync(path.join(CLAUDE_DIR, 'settings.local.json'))) {
      this.log('info', 'Creating settings.local.json...');
      this.ensureSettingsFile();
    }

    this.log('step', 'Installing framework dependencies...');
    this.ensureNpmDependencies();

    const webosAnswer = await ask('  Install WebOS dependencies? (y/N): ');
    if (webosAnswer.toLowerCase() === 'y') this.ensureWebOSDependencies();

    const health = this.calculateHealthScore();
    this.log('info', `Setup complete. Health: ${health.total}/100`);
    rl.close();
    return 0;
  }

  async _notifyTelegram(health) {
    try {
      const configPath = path.join(__dirname, '..', 'notifications', 'notification-config.js');
      if (!fs.existsSync(configPath)) return;
      const { loadConfig, isConfigured } = require(configPath);
      if (!isConfigured()) return;
      const config = loadConfig();
      const { TelegramAdapter } = require(
        path.join(__dirname, '..', 'notifications', 'telegram-adapter.js')
      );
      const adapter = new TelegramAdapter(config);
      const grade = health.total >= 90 ? 'A' : health.total >= 75 ? 'B'
        : health.total >= 50 ? 'C' : 'F';
      const status = this.errors.length === 0 ? 'READY' : 'DEGRADED';
      await adapter.send(
        `<b>MAIS+ Init Complete</b>\nHealth: ${health.total}/100 (${grade})\nStatus: ${status}\nWarnings: ${this.warnings.length} | Errors: ${this.errors.length}`
      );
      this.log('ok', 'Telegram notification sent');
    } catch {
      // Silent -- notification is non-critical
    }
  }

  async run(mode) {
    mode = mode || 'full';
    const startTime = Date.now();

    // --check is read-only: it reports what is missing and writes nothing.
    this.readOnly = mode === 'check';
    if (this.readOnly) {
      this.inspectInstallState();
    } else {
      this._installAndHeal();
    }
    this.checkCascadeCLAUDEFiles();
    this.checkCascadeIntegrity();
    this.checkSettingsHooksDrift();
    this.checkSubprojectCLAUDEFiles();
    await this.checkMaisRag();
    if (mode === 'full' || mode === 'fix') {
      this.reconcileHooks();
      this.regenerateCascadeArtifacts();
    }
    this.runPreflightChecks();

    if (mode === 'full' || mode === 'fix') {
      this.runValidationTests();
      this.generateStartupCertificate();
    }

    const { exitCode, health } = this.printSummary();
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    this.log('info', `Startup completed in ${elapsed}s`);

    this._printPostInitNotices();
    if (!this.readOnly) {
      await this._notifyTelegram(health);
    }
    return exitCode;
  }

  _installAndHeal() {
    const healed = this.healIssues();
    if (healed.length > 0) {
      this.log('info', `Self-healed ${healed.length} issue(s)`);
      healed.forEach(h => this.log('ok', h));
    }
    this.ensureRootFiles();
    this.ensureAllDependencies();
    this.ensureDirectories();
    this.ensureMemoryFiles();
    this.ensureSettingsFile();
  }

  _printPostInitNotices() {
    const c = MaisInitializer.COLORS;
    const passed = this.results.checks.passed || [];
    const mcpAutoInstalled = passed.some(p => p.includes('auto-installed'));

    const ragRegistered = this._checkRagRegistered();
    const hasNotices = mcpAutoInstalled || ragRegistered;

    if (!hasNotices) { return; }

    console.log(`${c.bold}==================================================${c.reset}`);
    console.log(`  NOTICES -- Read before continuing`);
    console.log(`${c.bold}==================================================${c.reset}`);

    if (mcpAutoInstalled) {
      console.log(`  ${c.yellow}[RESTART REQUIRED]${c.reset} MCP server installed.`);
      console.log(`    Restart Claude Code to activate mcp__mais__* tools.`);
      console.log(`    Without restart: mais_rag_query and other tools will NOT appear.`);
    }

    if (ragRegistered) {
      console.log(`  ${c.cyan}[RAG]${c.reset} RAG index registered (mais-rag-docs).`);
      console.log(`    After restart: mcp__mais__mais_rag_query fires automatically`);
      console.log(`    for project-specific queries (RAG-FIRST protocol active).`);
    }

    if (mcpAutoInstalled) {
      console.log(`  ${c.cyan}[MCP DISCOVERY]${c.reset} Wrapper installed at ~/.mais/mcp/server.js`);
      console.log(`    Works from any project if repo is under ~/projects/.`);
      console.log(`    Outside ~/projects/: set MAIS_PROJECT_ROOT=/path before install.`);
      console.log(`    Docs: .claude/core/software/MaisMcp/README.md`);
    }

    console.log(`${c.bold}==================================================${c.reset}\n`);
  }

  _checkRagRegistered() {
    try {
      const settingsPath = path.join(PROJECT_ROOT, 'settings.local.json');
      const fallbackPath = path.join(PROJECT_ROOT, '.claude', 'settings.local.json');
      const targetPath = fs.existsSync(settingsPath) ? settingsPath : fallbackPath;
      const raw = fs.readFileSync(targetPath, 'utf8');
      const settings = JSON.parse(raw);
      const regs = settings.mais_rag && settings.mais_rag.registrations;
      return Array.isArray(regs) && regs.length > 0;
    } catch { return false; }
  }
}

async function main() {
  // Gate: Node.js >= 18 (fail fast with human-friendly message)
  const nodeMajor = parseInt(process.version.replace('v', '').split('.')[0], 10);
  if (nodeMajor < 18) {
    console.error(`\n  [ERROR] Node.js >= 18 required (found ${process.version}). Install: https://nodejs.org\n`);
    process.exit(3);
  }
  // Gate: npm available
  try { execSync('npm --version', { stdio: 'pipe', timeout: 30000 }); }
  catch { console.error('\n  [ERROR] npm not found. Install Node.js (includes npm): https://nodejs.org\n'); process.exit(3); }

  const args = process.argv.slice(2);

  if (args.includes('--help')) {
    console.log(`
MAIS+ Framework Initializer - Zero-Friction Setup

Usage:
  node mais-start.js                      Full initialization
  node mais-start.js --check              Check status only
  node mais-start.js --fix                Fix missing items + validation
  node mais-start.js --repair <component> Repair: npm|dirs|memory|settings|webos|all
  node mais-start.js --wizard             Interactive first-run wizard
  node mais-start.js --rag                                        MaisRag check/install (interactive, TTY)
  node mais-start.js --rag --rag-output <dir> --source <p1,p2>   MaisRag install non-TTY (dir = output directory for YAML)
  node mais-start.js --rag --output <dir>                        (deprecated alias for --rag-output)

Run after cloning or updating MAIS+ Framework.
`);
    process.exit(0);
  }

  const initializer = new MaisInitializer();

  const repairIdx = args.indexOf('--repair');
  if (repairIdx !== -1) {
    const component = args[repairIdx + 1] || 'all';
    const code = await initializer.repair(component);
    process.exit(code);
  }

  if (args.includes('--wizard')) {
    const code = await initializer.runWizard();
    process.exit(code);
  }

  if (args.includes('--rag')) {
    const { parseCliArgs } = require(path.join(__dirname, '..', 'shared', 'arg-parser'));
    const ragParsed = parseCliArgs([
      { flag: '--rag-output', type: 'string', default: '' },
      { flag: '--output',     type: 'string', default: '' },   // deprecated alias
      { flag: '--source',     type: 'string', default: '' },
    ], args);

    // --rag-output takes precedence; --output is a deprecated alias with warning
    const rawOutputPath = ragParsed['rag-output'] || ragParsed.output || '';
    if (!ragParsed['rag-output'] && ragParsed.output) {
      console.log('  \x1b[33m[WARN]\x1b[0m --output is deprecated for --rag. Use --rag-output <directory> instead.');
    }

    // Validate: must be a directory path, not a file (e.g. .json is forbidden)
    if (rawOutputPath && path.extname(rawOutputPath)) {
      console.error(`  \x1b[31m[ERROR]\x1b[0m --rag-output must be a directory, not a file: "${rawOutputPath}"`);
      console.error('  Example: node mais-start.js --rag --rag-output MaisRag --source .claude,webos/src');
      process.exit(2);
    }

    const ragOptions = { forceInteractive: true };
    if (rawOutputPath) {
      ragOptions.outputPath = rawOutputPath;
    }
    if (ragParsed.source) {
      ragOptions.sourcePaths = ragParsed.source.split(',').map(p => p.trim()).filter(Boolean);
    }

    await initializer.checkMaisRag(ragOptions);
    const ragScore = initializer._maisragScore !== undefined ? initializer._maisragScore : 100;
    const ragLabel = ragScore >= 100 ? 'HEALTHY' : ragScore >= 70 ? 'PARTIAL' : 'NOT INSTALLED';
    console.log(`\n  MaisRag: ${ragLabel} (${ragScore}/100)\n`);
    process.exit(ragScore >= 70 ? 0 : 1);
  }

  // Auto-detect first run (TTY only)
  const isFirstRun = !fs.existsSync(path.join(CLAUDE_DIR, 'settings.local.json'));
  if (isFirstRun && process.stdin.isTTY && !args.includes('--check')) {
    initializer.log('info', 'First run detected. Launching wizard...');
    const code = await initializer.runWizard();
    process.exit(code);
  }

  const mode = args.includes('--check') ? 'check' :
               args.includes('--fix') ? 'fix' : 'full';
  const exitCode = await initializer.run(mode);
  process.exit(exitCode);
}

main();
