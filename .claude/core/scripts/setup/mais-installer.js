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

const EXEC_STDIO_PIPE = { stdio: 'pipe' };

/**
 * Apply installer methods onto a MaisInitializer instance.
 */
function applyTo(instance, {
  CLAUDE_DIR, PROJECT_ROOT, FRAMEWORK_DEPS_DIR,
  REQUIRED_DIRS, CORE_PACKAGES, MEMORY_TEMPLATES, SETTINGS_TEMPLATE
}) {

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
      fs.writeFileSync(settingsPath, JSON.stringify(SETTINGS_TEMPLATE, null, 2));
      healed.push('Created settings.local.json from template');
    }
    return healed;
  };
}

module.exports = { applyTo };
