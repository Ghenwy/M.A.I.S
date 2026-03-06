#!/usr/bin/env node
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
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { readJson } = require(path.join(__dirname, '../shared/file-utils'));

const VERSION = '10.3.2';
const EXEC_STDIO_PIPE = { stdio: 'pipe' };
const PROJECT_ROOT = process.cwd();
const REQUIRED_PACKAGES = ['@toon-format/toon', 'glob'];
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
  '.claude/Framework/research'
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
    cause: 'Missing Node.js module', fix: 'Run /mais_start to reinstall dependencies' }
];

function buildMemoryTemplates() {
  const ts = new Date().toISOString();
  const fwEntry = { id: 'K-INIT-001', timestamp: ts, details: 'MAIS+ Framework initialized', trigger: 'mais_start_initialization', decision_rule: 'framework_initialized', evidence: { source: 'mais-start.js', version: VERSION } };
  const posEntry = { id: 'P-INIT-001', timestamp: ts, confidence: 0.95, pattern: 'Run /mais_start after cloning repository', result: 'Framework fully initialized and operational' };
  const negEntry = { id: 'N-INIT-001', timestamp: ts, confidence: 0.95, pattern: 'Skipping framework initialization', result: 'Degraded functionality, missing files', avoid: 'Always run /mais_start after clone or update' };
  const mbEntry = { id: 'MB-INIT-001', timestamp: ts, agent: 'mais_start', scope: 'initialization', metrics: { status: 'initialized', source: 'mais-start.js' }, refs: [], refs_missing: false, notes: 'Framework initialized via /mais_start command' };
  return {
    'frameworkMemory.json': { knowledge_base: { version: '1.0', entries: [fwEntry] } },
    'maisMemory.json': { behaviors: { version: '1.0', positive: [posEntry], negative: [negEntry] } },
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
  hooks: { SessionStart: [], SubagentStart: [], TaskCompleted: [], SubagentStop: [], SessionEnd: [] },
  statusLine: { type: 'command', command: 'node .claude/core/scripts/operativa/status-line.js' },
  outputStyle: 'mais-montse', spinnerTipsEnabled: true, alwaysThinkingEnabled: true,
  autoUpdatesChannel: 'stable', minimumVersion: '2.1.0'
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
    console.log(`${prefix[level] || `[${level.toUpperCase()}]`} ${msg}`);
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

  /**
   * PASO 0: Ensure npm dependencies in .claude/core/ (NOT PROJECT_ROOT).
   * Fixes GH-020: never touch host project's package-lock.json.
   */
  ensureNpmDependencies() {
    this.log('step', 'Checking npm dependencies...');
    const pkgJsonPath = path.join(FRAMEWORK_DEPS_DIR, 'package.json');
    const nodeModulesPath = path.join(FRAMEWORK_DEPS_DIR, 'node_modules');

    if (!fs.existsSync(pkgJsonPath)) {
      this.log('create', 'Creating package.json for framework dependencies...');
      try {
        fs.writeFileSync(pkgJsonPath, JSON.stringify({
          name: 'mais-framework-deps', version: '1.0.0', private: true,
          description: 'MAIS+ Framework internal dependencies. Do not edit manually.'
        }, null, 2));
      } catch (error) {
        this.results.npm.failed.push({ pkg: 'package.json', error: error.message });
        this.errors.push(`Failed to create package.json: ${error.message}`);
        this.diagnose(error.message);
        return false;
      }
    }

    const missingPackages = REQUIRED_PACKAGES.filter(pkg =>
      !fs.existsSync(path.join(nodeModulesPath, pkg))
    );

    if (missingPackages.length > 0) {
      this.log('warn', `Missing packages: ${missingPackages.join(', ')} - installing...`);
      const timer = this.showProgress('Installing npm dependencies');
      try {
        execSync(`npm install ${missingPackages.join(' ')}`, {
          encoding: 'utf8', stdio: 'pipe', cwd: FRAMEWORK_DEPS_DIR
        });
        this.clearProgress(timer);
        this.log('ok', 'Framework dependencies installed');
        this.results.npm.installed.push(...missingPackages);
        this.results.checks.passed.push(`npm deps: INSTALLED (${missingPackages.join(', ')})`);
      } catch (error) {
        this.clearProgress(timer);
        this.results.npm.failed.push({ pkg: missingPackages.join(','), error: error.message });
        this.errors.push(`npm install failed: ${error.message}`);
        this.diagnose(error.message);
        return false;
      }
    } else {
      this.results.npm.skipped.push('all (already installed)');
      this.results.checks.passed.push('npm dependencies: OK');
    }

    this.log('ok', `npm: ${this.results.npm.installed.length} installed, ${this.results.npm.skipped.length} skipped`);
    return true;
  }

  /** PASO 0b: WebOS dependencies (conditional on webos/ presence). */
  ensureWebOSDependencies() {
    const webosPath = path.join(PROJECT_ROOT, 'webos');
    if (!fs.existsSync(webosPath)) return;

    this.log('step', 'Checking WebOS dependencies...');
    const nodeMajor = parseInt(process.version.replace('v', '').split('.')[0], 10);
    if (nodeMajor < 18) {
      this.errors.push(`WebOS: Node.js >= 18 required (found ${process.version})`);
    } else {
      this.results.checks.passed.push(`WebOS: Node.js ${process.version} OK`);
    }

    if (process.platform === 'linux') {
      const tools = ['make', 'gcc', 'g++'];
      const missing = tools.filter(t => {
        try { execSync(`which ${t}`, EXEC_STDIO_PIPE); return false; }
        catch { return true; }
      });
      if (missing.length > 0) {
        this.errors.push(`WebOS: build-essential missing (${missing.join(', ')}). Run: sudo apt-get install -y build-essential`);
      } else {
        this.results.checks.passed.push('WebOS: build-essential OK');
      }
    }

    const webosModules = path.join(webosPath, 'node_modules');
    if (!fs.existsSync(webosModules)) {
      this.log('warn', 'webos/node_modules not found - installing...');
      const timer = this.showProgress('Installing WebOS dependencies');
      try {
        execSync('npm install', { encoding: 'utf8', stdio: 'pipe', cwd: webosPath });
        this.clearProgress(timer);
        this.log('ok', 'WebOS npm install completed');
        this.results.checks.passed.push('WebOS: npm install OK');
      } catch (error) {
        this.clearProgress(timer);
        this.errors.push(`WebOS: npm install failed: ${error.message}`);
        this.diagnose(error.message);
      }
    } else {
      this.results.checks.passed.push('WebOS: node_modules OK');
    }
  }

  ensureDirectories() {
    this.log('step', 'Checking directories...');
    for (const dir of REQUIRED_DIRS) {
      const fullPath = path.join(PROJECT_ROOT, dir);
      try {
        if (fs.existsSync(fullPath)) {
          this.results.dirs.existing.push(dir);
        } else {
          fs.mkdirSync(fullPath, { recursive: true });
          this.results.dirs.created.push(dir);
          this.log('create', `Created: ${dir}`);
        }
      } catch (error) {
        this.results.dirs.failed.push({ dir, error: error.message });
        this.log('error', `Failed: ${dir} - ${error.message}`);
        this.diagnose(error.message);
      }
    }
    this.log('ok', `Directories: ${this.results.dirs.created.length} created, ${this.results.dirs.existing.length} existing`);
  }

  _ensureMemoryFile(filePath, filename, template) {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(template, null, 2));
      this.results.files.created.push(filename);
      this.log('create', `Created: ${filename}`);
      return;
    }
    const content = readJson(filePath);
    if (content.knowledge_base || content.behaviors || content.memory_bank) {
      this.results.files.existing.push(filename);
      return;
    }
    const backupPath = `${filePath}.backup.${Date.now()}`;
    fs.copyFileSync(filePath, backupPath);
    fs.writeFileSync(filePath, JSON.stringify(template, null, 2));
    this.results.files.created.push(filename);
    this.log('create', `Recreated (backed up): ${filename}`);
  }

  ensureMemoryFiles() {
    this.log('step', 'Checking memory files...');
    const memoryDir = path.join(CLAUDE_DIR, 'Memory');
    for (const [filename, template] of Object.entries(MEMORY_TEMPLATES)) {
      const filePath = path.join(memoryDir, filename);
      try {
        this._ensureMemoryFile(filePath, filename, template);
      } catch (error) {
        this.results.files.failed.push({ file: filename, error: error.message });
        this.log('error', `Failed: ${filename} - ${error.message}`);
        this.diagnose(error.message);
      }
    }
    this.log('ok', `Memory: ${this.results.files.created.length} created, ${this.results.files.existing.length} existing`);
  }

  ensureSettingsFile() {
    this.log('step', 'Checking settings files...');
    const templatePath = path.join(CLAUDE_DIR, 'settings.template.json');
    const localPath = path.join(CLAUDE_DIR, 'settings.local.json');

    try {
      if (!fs.existsSync(templatePath)) {
        fs.writeFileSync(templatePath, JSON.stringify(SETTINGS_TEMPLATE, null, 2));
        this.log('create', 'Created: settings.template.json');
      }
      if (!fs.existsSync(localPath)) {
        this.log('warn', 'settings.local.json not found - creating from template');
        fs.writeFileSync(localPath, JSON.stringify(SETTINGS_TEMPLATE, null, 2));
        this.log('info', 'Created settings.local.json (credentials are optional if using claude login)');
      } else {
        const local = readJson(localPath);
        if (local.env?.ANTHROPIC_BASE_URL?.includes('__'))
          this.warnings.push('ANTHROPIC_BASE_URL has placeholder (optional -- only needed for enterprise/proxy setups)');
        if (local.env?.ANTHROPIC_AUTH_TOKEN?.includes('__'))
          this.warnings.push('ANTHROPIC_AUTH_TOKEN has placeholder (optional -- only needed for enterprise/proxy setups)');
      }
    } catch (error) {
      this.results.files.failed.push({ file: 'settings', error: error.message });
      this.diagnose(error.message);
    }

    // .gitignore guard for settings.local.json
    const gitignorePath = path.join(PROJECT_ROOT, '.gitignore');
    if (fs.existsSync(gitignorePath)) {
      const content = fs.readFileSync(gitignorePath, 'utf8');
      if (!content.includes('settings.local.json')) {
        fs.appendFileSync(gitignorePath, '\n# MAIS+ secrets\nsettings.local.json\n');
        this.log('ok', '.gitignore: added settings.local.json entry');
      }
    }
  }

  runPreflightChecks() {
    this.log('step', 'Running preflight validation...');

    // Memory health check
    try {
      const mcPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', 'memory-check.js');
      if (fs.existsSync(mcPath)) {
        const mcOutput = execSync(`node "${mcPath}"`, { encoding: 'utf8', stdio: 'pipe' });
        this.log('ok', 'Memory health check completed');
        const statusMatch = mcOutput.match(/Status: (\w+)/i);
        if (statusMatch) {
          const memStatus = statusMatch[1].toUpperCase();
          if (memStatus === 'HEALTHY') this.results.checks.passed.push('Memory: HEALTHY');
          else if (memStatus === 'DEGRADED') this.warnings.push('Memory: DEGRADED');
          else this.errors.push(`Memory: ${memStatus}`);
        }
      }
    } catch (error) {
      this.warnings.push(`Memory check failed: ${error.message}`);
    }

    this.results.checks.passed.push(`Node.js ${process.version}`);

    try {
      const gitVersion = execSync('git --version', { encoding: 'utf8' }).trim();
      this.results.checks.passed.push(gitVersion);
    } catch { this.warnings.push('Git not found (recommended)'); }

    const sotPath = path.join(CLAUDE_DIR, 'CLAUDE.md');
    if (fs.existsSync(sotPath)) {
      this.results.checks.passed.push('SOT CLAUDE.md exists');
    } else {
      this.errors.push('SOT CLAUDE.md missing');
    }

    // Version mismatch check
    const sotVersion = this.getFrameworkVersion();
    if (sotVersion !== VERSION) {
      this.log('warn', `Version mismatch: SOT=${sotVersion}, script=${VERSION}`);
      this.warnings.push(`Version mismatch SOT=${sotVersion} vs script=${VERSION}`);
    }

    const preflightDir = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight');
    for (const script of ['ucp.js', 'mws.js', 'memory-check.js', 'preflight-cert.js']) {
      if (fs.existsSync(path.join(preflightDir, script)))
        this.results.checks.passed.push(`Preflight: ${script}`);
      else this.warnings.push(`Preflight missing: ${script}`);
    }
  }

  runValidationTests() {
    this.log('step', 'Running validation tests...');
    const tests = [
      { name: 'UCP', file: 'ucp.js', args: '--print' },
      { name: 'MWS', file: 'mws.js', args: '--status' },
      { name: 'Memory', file: 'memory-check.js', args: '' }
    ];
    for (const t of tests) {
      try {
        const p = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', t.file);
        if (fs.existsSync(p)) {
          execSync(`node "${p}" ${t.args}`.trim(), { encoding: 'utf8', stdio: 'pipe' });
          this.results.checks.passed.push(`${t.name} validation: PASS`);
        }
      } catch { this.warnings.push(`${t.name} validation: FAILED`); }
    }
  }

  generateStartupCertificate() {
    this.log('step', 'Generating startup certificate...');
    try {
      const certPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', 'preflight-cert.js');
      if (fs.existsSync(certPath)) {
        const result = execSync(
          `node "${certPath}" mais_start --scope "framework-initialization"`,
          { encoding: 'utf8', stdio: 'pipe' }
        );
        const match = result.match(/ID: (CERT-[A-Z0-9-]+)/);
        if (match) {
          this.log('ok', `Certificate: ${match[1]}`);
          this.results.checks.passed.push(`Certificate: ${match[1]}`);
        }
      }
    } catch { this.warnings.push('Certificate generation failed'); }
  }

  calculateHealthScore() {
    const weights = { npm: 15, dirs: 15, memory: 25, settings: 20, preflight: 15, webos: 10 };
    const scores = {};

    scores.npm = fs.existsSync(path.join(FRAMEWORK_DEPS_DIR, 'node_modules')) ? 100 : 0;

    const existing = REQUIRED_DIRS.filter(d => fs.existsSync(path.join(PROJECT_ROOT, d)));
    scores.dirs = Math.round((existing.length / REQUIRED_DIRS.length) * 100);

    let memScore = 0;
    for (const f of ['agentMemory.json', 'frameworkMemory.json', 'maisMemory.json']) {
      const fp = path.join(CLAUDE_DIR, 'Memory', f);
      if (fs.existsSync(fp)) {
        try { JSON.parse(fs.readFileSync(fp, 'utf8')); memScore += 33.3; }
        catch { memScore += 10; }
      }
    }
    scores.memory = Math.min(100, Math.round(memScore));

    const sp = path.join(CLAUDE_DIR, 'settings.local.json');
    if (fs.existsSync(sp)) {
      try {
        const s = JSON.parse(fs.readFileSync(sp, 'utf8'));
        scores.settings = s.secrets ? 100 : 60;
      } catch { scores.settings = 20; }
    } else { scores.settings = 0; }

    scores.preflight = this.errors.length === 0
      ? (this.warnings.length === 0 ? 100 : 70) : 30;
    scores.webos = fs.existsSync(path.join(PROJECT_ROOT, 'webos', 'node_modules')) ? 100 : 0;

    let total = 0;
    for (const [k, w] of Object.entries(weights)) total += (scores[k] / 100) * w;
    return { total: Math.round(total), components: scores };
  }

  printSummary() {
    const c = MaisInitializer.COLORS;
    const health = this.calculateHealthScore();
    const bar = (s) => '#'.repeat(Math.round(s / 10)) + '.'.repeat(10 - Math.round(s / 10));
    const grade = health.total >= 90 ? 'A' : health.total >= 75 ? 'B'
      : health.total >= 50 ? 'C' : 'F';

    console.log(`\n${c.bold}${'='.repeat(50)}${c.reset}`);
    console.log(`${c.bold} MAIS+ Framework Health Card${c.reset}`);
    console.log('='.repeat(50));
    console.log(` Score: ${health.total}/100 (${grade})`);
    console.log('-'.repeat(50));

    const labels = {
      npm: 'NPM Deps   ', dirs: 'Directories ', memory: 'Memory     ',
      settings: 'Settings   ', preflight: 'Preflight  ', webos: 'WebOS      '
    };
    for (const [k, label] of Object.entries(labels)) {
      const s = health.components[k];
      const color = s >= 80 ? c.green : s >= 50 ? c.yellow : c.red;
      console.log(` ${label} [${color}${bar(s)}${c.reset}] ${s}%`);
    }
    console.log('='.repeat(50));

    if (this.errors.length > 0) {
      console.log(`${c.red} Errors: ${this.errors.length}${c.reset}`);
      this.errors.forEach(e => console.log(`   ${c.red}x${c.reset} ${e}`));
    }
    if (this.warnings.length > 0) {
      console.log(`${c.yellow} Warnings: ${this.warnings.length}${c.reset}`);
      this.warnings.forEach(w => console.log(`   ${c.yellow}!${c.reset} ${w}`));
    }

    const exitCode = this.errors.length === 0
      ? (this.warnings.length === 0 ? 0 : 1)
      : (health.total < 50 ? 3 : 2);
    const statusLabel = ['READY', 'DEGRADED', 'BLOCKED', 'FAILED'][exitCode];
    const statusColor = [c.green, c.yellow, c.red, c.red][exitCode];
    console.log(`\n ${statusColor}Status: ${statusLabel} (exit ${exitCode})${c.reset}`);

    // Next steps guidance (especially for first-time users)
    if (exitCode === 0 || exitCode === 1) {
      console.log(`\n${c.dim} Next steps:${c.reset}`);
      console.log(`${c.dim}  1. Open Claude Code CLI and start working${c.reset}`);
      console.log(`${c.dim}  2. Try: /mais_prd_gen to create a project spec${c.reset}`);
      console.log(`${c.dim}  3. Or:  /mais_plan_mode for interactive planning${c.reset}`);
      if (exitCode === 1)
        console.log(`${c.dim}  *  Warnings above are non-blocking, framework is operational${c.reset}`);
      console.log('');
    }

    return { exitCode, health };
  }

  healIssues() {
    const healed = [];
    for (const dir of REQUIRED_DIRS) {
      const fullPath = path.join(PROJECT_ROOT, dir);
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        healed.push(`Created missing dir: ${dir}`);
      }
    }
    for (const [file, template] of Object.entries(MEMORY_TEMPLATES)) {
      const fp = path.join(CLAUDE_DIR, 'Memory', file);
      if (!fs.existsSync(fp)) {
        fs.writeFileSync(fp, JSON.stringify(template, null, 2));
        healed.push(`Restored memory file: ${file}`);
      }
    }
    for (const file of ['agentMemory.json', 'frameworkMemory.json', 'maisMemory.json']) {
      const fp = path.join(CLAUDE_DIR, 'Memory', file);
      if (fs.existsSync(fp)) {
        try { JSON.parse(fs.readFileSync(fp, 'utf8')); }
        catch {
          fs.copyFileSync(fp, fp + '.bak');
          fs.writeFileSync(fp, JSON.stringify(MEMORY_TEMPLATES[file] || {}, null, 2));
          healed.push(`Healed corrupt ${file} (backup: ${file}.bak)`);
        }
      }
    }
    const settingsPath = path.join(CLAUDE_DIR, 'settings.local.json');
    if (!fs.existsSync(settingsPath)) {
      fs.writeFileSync(settingsPath, JSON.stringify(SETTINGS_TEMPLATE, null, 2));
      healed.push('Created settings.local.json from template');
    }
    return healed;
  }

  async repair(component) {
    this.log('step', `Repairing component: ${component}`);
    const valid = ['npm', 'dirs', 'memory', 'settings', 'webos', 'all'];
    if (!valid.includes(component)) {
      this.log('error', `Unknown component: ${component}. Valid: ${valid.join(', ')}`);
      return 2;
    }
    if (component === 'all' || component === 'dirs') this.ensureDirectories();
    if (component === 'all' || component === 'memory') this.ensureMemoryFiles();
    if (component === 'all' || component === 'settings') this.ensureSettingsFile();
    if (component === 'all' || component === 'npm') this.ensureNpmDependencies();
    if (component === 'all' || component === 'webos') this.ensureWebOSDependencies();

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

    console.log('\n  MAIS+ Framework - First Run Wizard\n');

    this.log('step', 'Checking project structure...');
    this.ensureDirectories();
    this.ensureMemoryFiles();

    if (!fs.existsSync(path.join(CLAUDE_DIR, 'settings.local.json'))) {
      this.log('info', 'Creating settings.local.json...');
      this.ensureSettingsFile();
      console.log('  Configure credentials in .claude/settings.local.json when ready.');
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

  async run(mode = 'full') {
    const startTime = Date.now();
    const c = MaisInitializer.COLORS;

    console.log('');
    console.log(`${c.bold}=== MAIS+ FRAMEWORK INITIALIZER v${this.getFrameworkVersion()} ===${c.reset}`);
    console.log(`Mode: ${mode} | Project: ${PROJECT_ROOT}`);
    console.log('');

    const healed = this.healIssues();
    if (healed.length > 0) {
      this.log('info', `Self-healed ${healed.length} issue(s)`);
      healed.forEach(h => this.log('ok', h));
    }

    this.ensureNpmDependencies();
    this.ensureWebOSDependencies();
    this.ensureDirectories();
    this.ensureMemoryFiles();
    this.ensureSettingsFile();
    this.runPreflightChecks();

    if (mode === 'full' || mode === 'fix') {
      this.runValidationTests();
      this.generateStartupCertificate();
    }

    const { exitCode, health } = this.printSummary();
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    this.log('info', `Startup completed in ${elapsed}s`);

    await this._notifyTelegram(health);
    return exitCode;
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
  try { execSync('npm --version', { stdio: 'pipe' }); }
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

  // Auto-detect first run (TTY only)
  const isFirstRun = !fs.existsSync(path.join(CLAUDE_DIR, 'settings.local.json'));
  if (isFirstRun && process.stdin.isTTY) {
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
