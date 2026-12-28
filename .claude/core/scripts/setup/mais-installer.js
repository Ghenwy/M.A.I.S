#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Installer - npm, directory, memory, settings, and self-heal methods.
 * Extracted from mais-start.js to comply with LOC gate (AP-TECH-002).
 *
 * Usage: mixed-in as methods onto MaisInitializer via applyTo(instance).
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { readJson } = require(path.join(__dirname, '../shared/file-utils'));
const { unwrapVersionedDocument } = require(path.join(__dirname, '../shared/versioned-persistence'));
const { getFrameworkVersion } = require(path.join(__dirname, '../shared/framework-version'));

const EXEC_STDIO_PIPE = { stdio: 'pipe' };

// The first call may download the pinned pnpm: 185 s measured on a loaded Windows PC.
const PNPM_VERSION_TIMEOUT_MS = 300000;
const PINNED_PNPM_PATTERN = /^pnpm@(\d+\.\d+\.\d+)/;

/** Version in the root package.json `packageManager` field, or null when pnpm is not pinned. */
function readPinnedPnpm(projectRoot) {
  const manifest = readJson(path.join(projectRoot, 'package.json'));
  const declared = String(manifest?.packageManager || '');
  const match = PINNED_PNPM_PATTERN.exec(declared);
  return match ? match[1] : null;
}

function matchesMajor(version, pinned) {
  if (!pinned) return true;
  const [actualMajor] = version.split('.');
  const [pinnedMajor] = pinned.split('.');
  return actualMajor === pinnedMajor;
}

/**
 * Apply installer methods onto a MaisInitializer instance.
 */
function applyTo(instance, {
  CLAUDE_DIR, PROJECT_ROOT, FRAMEWORK_DEPS_DIR,
  REQUIRED_DIRS, CORE_PACKAGES, MEMORY_TEMPLATES, SETTINGS_TEMPLATE
}) {

  /**
   * Writes a new settings.local.json from the committed settings.template.json,
   * so a fresh clone gets the same hooks, models and permissions the repo documents.
   * SETTINGS_TEMPLATE is only the fallback when the template file is missing.
   */
  function createLocalSettings(localPath) {
    const templatePath = path.join(CLAUDE_DIR, 'settings.template.json');
    const hasTemplateFile = fs.existsSync(templatePath);
    const settings = hasTemplateFile ? readJson(templatePath) : SETTINGS_TEMPLATE;
    const content = JSON.stringify(settings, null, 2);
    fs.writeFileSync(localPath, content);
  }

  instance.ensureNpmDependencies = function ensureNpmDependencies() {
    this.log('step', 'Checking npm dependencies...');
    const pkgJsonPath = path.join(FRAMEWORK_DEPS_DIR, 'package.json');
    const nodeModulesPath = path.join(FRAMEWORK_DEPS_DIR, 'node_modules');

    // Gate: package.json must exist (committed source). Missing = incomplete copy.
    if (!fs.existsSync(pkgJsonPath)) {
      this.results.npm.failed.push({ pkg: 'package.json', error: 'missing' });
      this.errors.push(
        'START-NPM-003: package.json missing in .claude/core/ -- incomplete copy. ' +
        'Ensure .claude/core/package.json was included in the copy.'
      );
      return false;
    }

    const missingPackages = CORE_PACKAGES.filter(pkg =>
      !fs.existsSync(path.join(nodeModulesPath, pkg))
    );

    if (!fs.existsSync(nodeModulesPath) || missingPackages.length > 0) {
      const reason = !fs.existsSync(nodeModulesPath) ? 'node_modules absent' : `missing: ${missingPackages.join(', ')}`;
      this.log('warn', `npm install required (${reason})`);
      const timer = this.showProgress('Installing npm dependencies');
      try {
        execSync('npm install --no-audit --no-fund', {
          encoding: 'utf8', stdio: 'pipe', cwd: FRAMEWORK_DEPS_DIR, timeout: 120000
        });
        this.clearProgress(timer);
        this.log('ok', 'Framework dependencies installed');

        // Verify core packages are present after install
        const stillMissing = CORE_PACKAGES.filter(pkg =>
          !fs.existsSync(path.join(nodeModulesPath, pkg))
        );
        if (stillMissing.length > 0) {
          this.results.npm.failed.push({ pkg: stillMissing.join(','), error: 'post-install missing' });
          this.errors.push(`npm install succeeded but packages missing: ${stillMissing.join(', ')}`);
          return false;
        }
        this.results.npm.installed.push(...CORE_PACKAGES);
        this.results.checks.passed.push(`npm deps: INSTALLED (${CORE_PACKAGES.join(', ')})`);
      } catch (error) {
        this.clearProgress(timer);
        this.results.npm.failed.push({ pkg: CORE_PACKAGES.join(','), error: error.message });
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
  };

  instance.ensureWebOSDependencies = function ensureWebOSDependencies() {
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
        try { execSync(`which ${t}`, { ...EXEC_STDIO_PIPE, timeout: 30000 }); return false; }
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
        execSync('npm install', { encoding: 'utf8', stdio: 'pipe', cwd: webosPath, timeout: 60000 });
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
  };

  instance.ensureDirectories = function ensureDirectories() {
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
  };

  instance._ensureMemoryFile = function _ensureMemoryFile(filePath, filename, template) {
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
  };

  instance.ensureMemoryFiles = function ensureMemoryFiles() {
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
  };

  instance.ensureSettingsFile = function ensureSettingsFile() {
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
        createLocalSettings(localPath);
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
  };

  instance.healIssues = function healIssues() {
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
      createLocalSettings(settingsPath);
      healed.push('Created settings.local.json from settings.template.json');
    }
    return healed;
  };

  /**
   * Read-only counterpart of healIssues + ensure*: reports what an install
   * would create or repair, and writes nothing. Used by --check.
   */
  instance._inspectMemoryFile = function _inspectMemoryFile(filename) {
    const filePath = path.join(CLAUDE_DIR, 'Memory', filename);
    if (!fs.existsSync(filePath)) {
      this.warnings.push(`Memory file missing: ${filename} (run /mais_start to create it)`);
      return;
    }
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      // Memory writers store the payload inside a versioned envelope ({schema, version, data}).
      const content = unwrapVersionedDocument(parsed);
      const hasMemoryRoot = Boolean(content && (content.knowledge_base || content.behaviors || content.memory_bank));
      if (!hasMemoryRoot) {
        this.errors.push(`Memory file has no knowledge_base, behaviors or memory_bank root: ${filename} (run /mais_start to recreate it; the current file is backed up)`);
        return;
      }
      this.results.files.existing.push(filename);
    } catch (error) {
      this.errors.push(`Memory file is not valid JSON: ${filename} (${error.message})`);
    }
  };

  instance._inspectWebOSDependencies = function _inspectWebOSDependencies() {
    const webosPath = path.join(PROJECT_ROOT, 'webos');
    if (!fs.existsSync(path.join(webosPath, 'package.json'))) {
      return;
    }
    if (fs.existsSync(path.join(webosPath, 'node_modules'))) {
      this.results.checks.passed.push('WebOS: node_modules OK');
      return;
    }
    this.warnings.push('WebOS dependencies not installed: webos/node_modules missing (run /mais_start to install)');
  };

  instance._inspectDependencies = function _inspectDependencies() {
    const nodeModulesPath = path.join(FRAMEWORK_DEPS_DIR, 'node_modules');
    const rootModulesPath = path.join(PROJECT_ROOT, 'node_modules');
    const missingPackages = CORE_PACKAGES.filter(pkg => {
      const inCore = fs.existsSync(path.join(nodeModulesPath, pkg));
      const inRoot = fs.existsSync(path.join(rootModulesPath, pkg));
      return !inCore && !inRoot;
    });
    if (missingPackages.length > 0) {
      this.warnings.push(`Dependencies not installed: ${missingPackages.join(', ')} (run /mais_start to install)`);
      return;
    }
    this.results.npm.skipped.push('all (already installed)');
    this.results.checks.passed.push('npm dependencies: OK');
  };

  instance.inspectInstallState = function inspectInstallState() {
    this.log('step', 'Inspecting installation (read-only)...');
    for (const rootFile of ['package.json', '.claudeignore', '.gitignore', 'CLAUDE.md']) {
      if (fs.existsSync(path.join(PROJECT_ROOT, rootFile))) {
        this.results.checks.passed.push(`${rootFile}: OK`);
      } else {
        this.warnings.push(`Root file missing: ${rootFile} (run /mais_start to create it)`);
      }
    }
    this._inspectDependencies();
    this._inspectWebOSDependencies();
    for (const dir of REQUIRED_DIRS) {
      if (fs.existsSync(path.join(PROJECT_ROOT, dir))) {
        this.results.dirs.existing.push(dir);
      } else {
        this.warnings.push(`Directory missing: ${dir} (run /mais_start to create it)`);
      }
    }
    for (const filename of Object.keys(MEMORY_TEMPLATES)) {
      this._inspectMemoryFile(filename);
    }
    for (const settingsFile of ['settings.template.json', 'settings.local.json']) {
      if (!fs.existsSync(path.join(CLAUDE_DIR, settingsFile))) {
        this.warnings.push(`${settingsFile} missing (run /mais_start to create it)`);
      }
    }
    const gitignorePath = path.join(PROJECT_ROOT, '.gitignore');
    if (fs.existsSync(gitignorePath)) {
      const content = fs.readFileSync(gitignorePath, 'utf8');
      if (!content.includes('settings.local.json')) {
        this.errors.push('.gitignore does not exclude settings.local.json (secrets could be committed)');
      }
    }
  };

  /**
   * Find a pnpm that can read this project's lockfile, without touching the user's global tools.
   * A global pnpm is used when it runs here with the pinned major version; otherwise the pinned
   * version runs through npx, which only fills npm's cache.
   * @returns {{name: string, version: string|null, command: string}}
   */
  instance.detectPackageManager = function detectPackageManager() {
    const pinned = readPinnedPnpm(PROJECT_ROOT);
    const candidates = ['pnpm', `npx --yes pnpm@${pinned || 'latest'}`];
    for (const command of candidates) {
      const version = this.readPnpmVersion(command);
      if (version && matchesMajor(version, pinned)) {
        return { name: 'pnpm', version, command };
      }
      this.log('info', `${command}: ${version ? `v${version}, the project pins ${pinned}` : 'not usable here'}`);
    }
    this.warnings.push('pnpm unavailable -- using npm per-directory installs');
    return { name: 'npm', version: null, command: 'npm' };
  };

  instance.readPnpmVersion = function readPnpmVersion(command) {
    try {
      const output = execSync(`${command} --version`, {
        encoding: 'utf8', stdio: 'pipe', cwd: PROJECT_ROOT, timeout: PNPM_VERSION_TIMEOUT_MS
      });
      return output.trim();
    } catch {
      // Expected when pnpm is missing or its launcher is broken: the caller tries the next candidate.
      return null;
    }
  };

  instance.ensureRootPackageJson = function ensureRootPackageJson() {
    const pkgPath = path.join(PROJECT_ROOT, 'package.json');
    if (fs.existsSync(pkgPath)) {
      this.results.checks.passed.push('root package.json: OK');
      return;
    }
    const rawName = path.basename(PROJECT_ROOT).toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const pkgName = rawName || 'mais-project';
    const scripts = {
      'mais:health': 'node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict'
    };
    const webosExists = fs.existsSync(path.join(PROJECT_ROOT, 'webos', 'package.json'));
    if (webosExists) {
      scripts.dev = 'cd webos && npm run dev';
      scripts.build = 'cd webos && npm run build';
      scripts.test = 'cd webos && npm test';
    }
    const pkgContent = {
      name: pkgName,
      version: '1.0.0',
      private: true,
      scripts: scripts
    };
    const pkgJson = JSON.stringify(pkgContent, null, 2) + '\n';
    fs.writeFileSync(pkgPath, pkgJson);
    this.log('create', 'Created: package.json');
    this.results.files.created.push('package.json');
  };

  instance.ensurePnpmWorkspace = function ensurePnpmWorkspace() {
    const wsPath = path.join(PROJECT_ROOT, 'pnpm-workspace.yaml');
    if (fs.existsSync(wsPath)) {
      this.results.checks.passed.push('pnpm-workspace.yaml: OK');
      return;
    }
    const packages = [];
    const webosExists = fs.existsSync(path.join(PROJECT_ROOT, 'webos', 'package.json'));
    if (webosExists) {
      packages.push("  - 'webos'");
    }
    const coreExists = fs.existsSync(path.join(PROJECT_ROOT, '.claude', 'core', 'package.json'));
    if (coreExists) {
      packages.push("  - '.claude/core'");
    }
    const yamlContent = 'packages:\n' + packages.join('\n') + '\n';
    fs.writeFileSync(wsPath, yamlContent);
    this.log('create', 'Created: pnpm-workspace.yaml');
    this.results.files.created.push('pnpm-workspace.yaml');
  };

  instance.ensureRootClaudeIgnore = function ensureRootClaudeIgnore() {
    const ignorePath = path.join(PROJECT_ROOT, '.claudeignore');
    if (fs.existsSync(ignorePath)) {
      this.results.checks.passed.push('.claudeignore: OK');
      return;
    }
    const lines = [
      '# MAIS+ Framework -- Claude Code Ignore',
      '# Excludes generated/transient content. Never excludes source files.',
      '',
      '# Dependencies (installed, not source)',
      'node_modules/',
      '.claude/core/node_modules/',
      '',
      '# Build outputs (fully regenerable)',
      'dist/',
      'build/',
      'coverage/',
      'webos/dist/',
      'webos/coverage/',
      '*.tsbuildinfo',
      '',
      '# Framework generated files',
      '.claude/Framework/cache/',
      '.claude/Framework/metrics/',
      '.claude/Framework/logs/',
      '.claude/Framework/temp/',
      '.claude/Framework/preflight/',
      '',
      '# TOON files (auto-generated from JSON)',
      '*.toon',
      '',
      '# Lock files (regenerable from package.json)',
      'package-lock.json',
      'pnpm-lock.yaml',
      'yarn.lock',
      '',
      '# Logs',
      '*.log',
      '',
      '# OS / IDE',
      '.DS_Store',
      'Thumbs.db',
      '.vscode/',
      '.idea/',
      '',
      '# Test artifacts',
      'test-results/',
      'webos/test-results/',
      'webos/e2e/screenshots/',
      '',
      '# NEVER EXCLUDE (framework source):',
      '# .claude/agents/ .claude/commands/ .claude/skills/',
      '# .claude/core/ (except node_modules) .claude/rules/ .claude/templates/',
      '# CLAUDE.md (all)'
    ];
    const fileContent = lines.join('\n') + '\n';
    fs.writeFileSync(ignorePath, fileContent);
    this.log('create', 'Created: .claudeignore');
    this.results.files.created.push('.claudeignore');
  };

  instance.ensureRootGitIgnore = function ensureRootGitIgnore() {
    const gitPath = path.join(PROJECT_ROOT, '.gitignore');
    const SECURITY_ENTRIES = ['settings.local.json', '.env', 'node_modules/'];
    if (!fs.existsSync(gitPath)) {
      const lines = [
        '# MAIS+ Framework -- Git Ignore',
        '',
        '# Secrets (NEVER commit)',
        'settings.local.json',
        '.env',
        '.env.*',
        '!.env.example',
        '',
        '# Dependencies',
        'node_modules/',
        '',
        '# Build outputs',
        'dist/',
        'build/',
        'coverage/',
        '*.tsbuildinfo',
        '',
        '# Logs',
        '*.log',
        '.claude/logs/',
        '',
        '# OS / IDE',
        '.DS_Store',
        'Thumbs.db',
        '.vscode/',
        '.idea/',
        '',
        '# Test artifacts',
        'test-results/',
        'webos/test-results/',
        'webos/e2e/screenshots/',
        '',
        '# Framework temp',
        '.claude/Framework/temp/',
        '.claude/Framework/cache/'
      ];
      const fileContent = lines.join('\n') + '\n';
      fs.writeFileSync(gitPath, fileContent);
      this.log('create', 'Created: .gitignore');
      this.results.files.created.push('.gitignore');
      return;
    }
    const content = fs.readFileSync(gitPath, 'utf8');
    const missing = SECURITY_ENTRIES.filter(function(e) {
      return !content.includes(e);
    });
    if (missing.length > 0) {
      const addition = '\n# MAIS+ security additions\n' + missing.join('\n') + '\n';
      fs.appendFileSync(gitPath, addition);
      this.log('ok', '.gitignore: added missing security entries');
    } else {
      this.results.checks.passed.push('.gitignore: OK');
    }
  };

  instance.ensureRootClaudeMd = function ensureRootClaudeMd() {
    const mdPath = path.join(PROJECT_ROOT, 'CLAUDE.md');
    if (fs.existsSync(mdPath)) {
      this.results.checks.passed.push('CLAUDE.md: OK');
      return;
    }
    const frameworkVersion = getFrameworkVersion(PROJECT_ROOT);
    const lines = [
      '# CLAUDE.md -- Main Rules (MANDATORY)',
      '',
      '**Source of Truth**: `.claude/CLAUDE.md` (primary reference for MAIS+ Framework operations)',
      '',
      '## Critical Rules',
      '',
      '**Developments & Implementations**: ALL code implementations MUST follow `.claude/rules/develop_basics.md`.',
      '',
      '**One Action Per Line (Vertical Code)**: Never pack multiple logical steps into a single line.',
      '',
      '## Claude Cascade -- Priority Order',
      '',
      '| Component | Path |',
      '|-----------|------|',
      '| **SOT** | `.claude/CLAUDE.md` |',
      '| Agents | `.claude/agents/CLAUDE.md` |',
      '| Commands | `.claude/commands/CLAUDE.md` |',
      '| Core | `.claude/core/CLAUDE.md` |',
      '| Rules | `.claude/rules/rules.md` |',
      '',
      '## Workflow Anchors',
      '',
      '- **Subagent dispatch**: Non-trivial tasks (+3 steps) MUST use Agent tool with specialist subagent.',
      '- **Git ops**: commits and pushes via `/mais-git-sync`; PRs and issues via `/mais-github-actions`. NEVER raw git.',
      '- **Done criteria**: Evidence required (command + cwd + output).',
      '',
      `*MAIS+ Framework v${frameworkVersion}*`
    ];
    const fileContent = lines.join('\n') + '\n';
    fs.writeFileSync(mdPath, fileContent);
    this.log('create', 'Created: CLAUDE.md');
    this.results.files.created.push('CLAUDE.md');
  };

  instance.ensureRootFiles = function ensureRootFiles() {
    this.log('step', 'Checking root project files...');
    this.ensureRootPackageJson();
    this.ensureRootClaudeIgnore();
    this.ensureRootGitIgnore();
    this.ensureRootClaudeMd();
  };

  instance.ensureAllDependencies = function ensureAllDependencies() {
    this.log('step', 'Resolving package manager...');
    const pm = this.detectPackageManager();
    const pmMsg = pm.name === 'pnpm'
      ? ('pnpm v' + pm.version + ' -- workspace mode')
      : 'npm -- per-directory mode';
    this.log('info', pmMsg);

    if (pm.name === 'pnpm') {
      this.ensurePnpmWorkspace();
      const timer = this.showProgress('pnpm install (all workspaces)');
      try {
        execSync(`${pm.command} install --frozen-lockfile=false`, {
          encoding: 'utf8', stdio: 'pipe', cwd: PROJECT_ROOT, timeout: 180000
        });
        this.clearProgress(timer);
        this.log('ok', 'pnpm: all workspace packages installed');
        this.results.npm.installed.push('workspace(pnpm)');
        this.results.checks.passed.push('pnpm workspace install: OK');
      } catch (err) {
        this.clearProgress(timer);
        this.results.npm.failed.push({ pkg: 'workspace', error: err.message });
        this.errors.push('pnpm install failed: ' + err.message.substring(0, 100));
        this.diagnose(err.message);
      }
    } else {
      this.ensureNpmDependencies();
      this.ensureWebOSDependencies();
    }
  };
}

module.exports = { applyTo };
