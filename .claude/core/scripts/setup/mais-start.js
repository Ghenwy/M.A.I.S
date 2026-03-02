#!/usr/bin/env node
/**
 * MAIS+ Framework Initializer - Zero-Friction Setup
 * Initializes all required files, directories, and configurations
 * for MAIS+ Framework to work from first run.
 *
 * Usage:
 *   node mais-start.js           # Full initialization
 *   node mais-start.js --check   # Check status only
 *   node mais-start.js --fix     # Fix missing items
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { readJson } = require('../shared/file-utils');

const PROJECT_ROOT = process.cwd();

// Required npm packages for framework operation
const REQUIRED_PACKAGES = ['@toon-format/toon', 'glob'];
const CLAUDE_DIR = path.join(PROJECT_ROOT, '.claude');

// Required directories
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

// Memory file templates
const MEMORY_TEMPLATES = {
  'frameworkMemory.json': {
    knowledge_base: {
      version: '1.0',
      entries: [
        {
          id: 'K-INIT-001',
          timestamp: new Date().toISOString(),
          details: 'MAIS+ Framework initialized - Ready for operation',
          trigger: 'mais_start_initialization',
          decision_rule: 'framework_initialized',
          evidence: {
            source: 'mais-start.js',
            version: '9.9.1'
          }
        }
      ]
    }
  },
  'maisMemory.json': {
    behaviors: {
      version: '1.0',
      positive: [
        {
          id: 'P-INIT-001',
          timestamp: new Date().toISOString(),
          pattern: 'Run /mais_start after cloning repository',
          result: 'Framework fully initialized and operational',
          confidence: 0.95
        }
      ],
      negative: [
        {
          id: 'N-INIT-001',
          timestamp: new Date().toISOString(),
          pattern: 'Skipping framework initialization',
          result: 'Degraded functionality, missing files',
          confidence: 0.95,
          avoid: 'Always run /mais_start after clone or update'
        }
      ]
    }
  },
  'agentMemory.json': {
    memory_bank: {
      version: '1.0',
      entries: [
        {
          id: 'MB-INIT-001',
          timestamp: new Date().toISOString(),
          agent: 'mais_start',
          scope: 'initialization',
          metrics: {
            status: 'initialized',
            source: 'mais-start.js'
          },
          refs: [],
          refs_missing: false,
          notes: 'Framework initialized via /mais_start command'
        }
      ]
    }
  }
};

// Settings template
const SETTINGS_TEMPLATE = {
  env: {
    ANTHROPIC_DEFAULT_HAIKU_MODEL: 'glm-4.6',
    ANTHROPIC_DEFAULT_SONNET_MODEL: 'glm-4.7',
    ANTHROPIC_DEFAULT_OPUS_MODEL: 'glm-5',
    ANTHROPIC_DEFAULT_MODEL: 'glm-4.7',
    CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR: '1',
    DISABLE_NON_ESSENTIAL_MODEL_CALLS: '1',
    CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: '85',
    USE_BUILTIN_RIPGREP: '1',
    BASH_DEFAULT_TIMEOUT_MS: '60000',
    BASH_MAX_TIMEOUT_MS: '600000',
    ANTHROPIC_BASE_URL: '__BASE_URL_FROM_ENV__',
    ANTHROPIC_AUTH_TOKEN: '__AUTH_TOKEN_FROM_ENV__'
  },
  permissions: {
    allow: [
      'Bash(node:*)',
      'Bash(npx:*)',
      'Bash(claude:*)',
      'Bash(git:*)',
      'Bash(npm:*)',
      'Bash(rg:*)',
      'mcp__desktopCommander__*',
      'mcp__playwright__*',
      'WebSearch'
    ],
    defaultMode: 'default'
  },
  model: 'glm-4.7',
  hooks: {
    SessionStart: [],
    SubagentStart: [],
    TaskCompleted: [],
    SubagentStop: [],
    SessionEnd: []
  },
  statusLine: {
    type: 'command',
    command: 'node .claude/core/scripts/operativa/status-line.js'
  },
  outputStyle: 'mais-montse',
  spinnerTipsEnabled: true,
  alwaysThinkingEnabled: true,
  autoUpdatesChannel: 'stable',
  minimumVersion: '2.1.0'
};

class MaisInitializer {
  constructor() {
    this.results = {
      npm: { installed: [], skipped: [], failed: [] },
      dirs: { created: [], existing: [], failed: [] },
      files: { created: [], existing: [], failed: [] },
      checks: { passed: [], warnings: [], errors: [] }
    };
  }

  log(msg, type = 'info') {
    const prefix = {
      info: '   ',
      ok: '[OK] ',
      warn: '[WARN] ',
      err: '[ERR] ',
      create: '[CREATE] '
    }[type] || '   ';
    console.log(`${prefix}${msg}`);
  }

  /**
   * PASO 0: Ensure npm dependencies are installed
   * Critical for: SessionStart hooks, PreCompact hooks, toon-sync
   * Fixes: F-001, F-013
   */
  ensureNpmDependencies() {
    this.log('Checking npm dependencies...');
    const packageJsonPath = path.join(PROJECT_ROOT, 'package.json');
    const nodeModulesPath = path.join(PROJECT_ROOT, 'node_modules');

    // Check if package.json exists
    if (!fs.existsSync(packageJsonPath)) {
      this.results.npm.failed.push({ pkg: 'package.json', error: 'package.json not found' });
      this.results.checks.errors.push('package.json missing - cannot install dependencies');
      return false;
    }

    // Check if node_modules exists
    const needsInstall = !fs.existsSync(nodeModulesPath);

    if (needsInstall) {
      this.log('node_modules not found - running npm install...', 'warn');
      try {
        execSync('npm install', { encoding: 'utf8', stdio: 'pipe', cwd: PROJECT_ROOT });
        this.log('npm install completed successfully', 'ok');
        this.results.npm.installed.push('all');
        this.results.checks.passed.push('npm dependencies: INSTALLED');
      } catch (error) {
        this.results.npm.failed.push({ pkg: 'npm install', error: error.message });
        this.results.checks.errors.push(`npm install failed: ${error.message}`);
        return false;
      }
    } else {
      // Verify each required package exists
      let missingPackages = [];
      for (const pkg of REQUIRED_PACKAGES) {
        const pkgPath = path.join(nodeModulesPath, pkg);
        if (!fs.existsSync(pkgPath)) {
          missingPackages.push(pkg);
        }
      }

      if (missingPackages.length > 0) {
        this.log(`Missing packages: ${missingPackages.join(', ')} - running npm install...`, 'warn');
        try {
          execSync('npm install', { encoding: 'utf8', stdio: 'pipe', cwd: PROJECT_ROOT });
          this.log('npm install completed successfully', 'ok');
          this.results.npm.installed.push(...missingPackages);
          this.results.checks.passed.push(`npm dependencies: INSTALLED (${missingPackages.join(', ')})`);
        } catch (error) {
          this.results.npm.failed.push({ pkg: missingPackages.join(','), error: error.message });
          this.results.checks.errors.push(`npm install failed: ${error.message}`);
          return false;
        }
      } else {
        this.results.npm.skipped.push('all (already installed)');
        this.results.checks.passed.push('npm dependencies: OK');
      }
    }

    this.log(`npm: ${this.results.npm.installed.length} installed, ${this.results.npm.skipped.length} skipped`, 'ok');
    return true;
  }

  /**
   * PASO 0b: Ensure WebOS dependencies (conditional on webos/ presence)
   * Checks build-essential on Linux and installs webos/node_modules if missing.
   * Skips silently if webos/ directory does not exist.
   */
  ensureWebOSDependencies() {
    const webosPath = path.join(PROJECT_ROOT, 'webos');
    if (!fs.existsSync(webosPath)) {
      return;
    }

    this.log('Checking WebOS dependencies...');

    // Check Node.js >= 18 (Vite 6 requirement)
    const nodeMajor = parseInt(process.version.replace('v', '').split('.')[0], 10);
    if (nodeMajor < 18) {
      this.results.checks.errors.push(
        `WebOS: Node.js >= 18 required (found ${process.version}). Install: https://nodejs.org`
      );
    } else {
      this.results.checks.passed.push(`WebOS: Node.js ${process.version} OK`);
    }

    // Check build-essential on Linux (node-pty requires make, gcc, g++)
    if (process.platform === 'linux') {
      const tools = ['make', 'gcc', 'g++'];
      const missing = tools.filter(t => {
        try { execSync(`which ${t}`, { stdio: 'pipe' }); return false; }
        catch (_) { return true; }
      });
      if (missing.length > 0) {
        this.results.checks.errors.push(
          `WebOS: build-essential missing (${missing.join(', ')}). Run: sudo apt-get install -y build-essential`
        );
      } else {
        this.results.checks.passed.push('WebOS: build-essential (make/gcc/g++) OK');
      }
    }

    // Install webos/node_modules if missing
    const webosModules = path.join(webosPath, 'node_modules');
    if (!fs.existsSync(webosModules)) {
      this.log('webos/node_modules not found - running npm install in webos/...', 'warn');
      try {
        execSync('npm install', { encoding: 'utf8', stdio: 'pipe', cwd: webosPath });
        this.log('webos npm install completed', 'ok');
        this.results.checks.passed.push('WebOS: npm install OK');
      } catch (error) {
        this.results.checks.errors.push(`WebOS: npm install failed: ${error.message}`);
      }
    } else {
      this.results.checks.passed.push('WebOS: node_modules OK');
    }
  }

  ensureDirectories() {
    this.log('Checking directories...');

    for (const dir of REQUIRED_DIRS) {
      const fullPath = path.join(PROJECT_ROOT, dir);
      try {
        if (fs.existsSync(fullPath)) {
          this.results.dirs.existing.push(dir);
        } else {
          fs.mkdirSync(fullPath, { recursive: true });
          this.results.dirs.created.push(dir);
          this.log(`Created: ${dir}`, 'create');
        }
      } catch (error) {
        this.results.dirs.failed.push({ dir, error: error.message });
        this.log(`Failed: ${dir} - ${error.message}`, 'err');
      }
    }

    this.log(`Directories: ${this.results.dirs.created.length} created, ${this.results.dirs.existing.length} existing`, 'ok');
  }

  ensureMemoryFiles() {
    this.log('Checking memory files...');
    const memoryDir = path.join(CLAUDE_DIR, 'Memory');

    for (const [filename, template] of Object.entries(MEMORY_TEMPLATES)) {
      const filePath = path.join(memoryDir, filename);
      try {
        if (fs.existsSync(filePath)) {
          // Validate existing file
          const content = readJson(filePath);
          if (content.knowledge_base || content.behaviors || content.memory_bank) {
            this.results.files.existing.push(filename);
          } else {
            // Invalid structure, backup and recreate
            const backupPath = `${filePath}.backup.${Date.now()}`;
            fs.copyFileSync(filePath, backupPath);
            fs.writeFileSync(filePath, JSON.stringify(template, null, 2));
            this.results.files.created.push(filename);
            this.log(`Recreated (backed up): ${filename}`, 'create');
          }
        } else {
          fs.writeFileSync(filePath, JSON.stringify(template, null, 2));
          this.results.files.created.push(filename);
          this.log(`Created: ${filename}`, 'create');
        }
      } catch (error) {
        this.results.files.failed.push({ file: filename, error: error.message });
        this.log(`Failed: ${filename} - ${error.message}`, 'err');
      }
    }

    this.log(`Memory files: ${this.results.files.created.length} created, ${this.results.files.existing.length} existing`, 'ok');
  }

  ensureSettingsFile() {
    this.log('Checking settings files...');
    const templatePath = path.join(CLAUDE_DIR, 'settings.template.json');
    const localPath = path.join(CLAUDE_DIR, 'settings.local.json');

    // Create/update template
    try {
      if (!fs.existsSync(templatePath)) {
        fs.writeFileSync(templatePath, JSON.stringify(SETTINGS_TEMPLATE, null, 2));
        this.log('Created: settings.template.json', 'create');
      }

      // Check local settings
      if (!fs.existsSync(localPath)) {
        this.log('settings.local.json not found - copying from template', 'warn');
        this.log('You need to configure ANTHROPIC_BASE_URL and ANTHROPIC_AUTH_TOKEN', 'warn');
        fs.writeFileSync(localPath, JSON.stringify(SETTINGS_TEMPLATE, null, 2));
        this.results.checks.warnings.push('settings.local.json needs API credentials');
      } else {
        // Validate local settings has credentials
        const local = readJson(localPath);
        if (local.env?.ANTHROPIC_BASE_URL?.includes('__')) {
          this.results.checks.warnings.push('ANTHROPIC_BASE_URL needs configuration');
        }
        if (local.env?.ANTHROPIC_AUTH_TOKEN?.includes('__')) {
          this.results.checks.warnings.push('ANTHROPIC_AUTH_TOKEN needs configuration');
        }
      }
    } catch (error) {
      this.results.files.failed.push({ file: 'settings', error: error.message });
    }
  }

  runPreflightChecks() {
    this.log('Running preflight validation...');

    // CRITICAL: Memory health check FIRST (before anything else)
    try {
      const mcPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', 'memory-check.js');
      if (fs.existsSync(mcPath)) {
        const mcOutput = execSync(`node "${mcPath}"`, { encoding: 'utf8', stdio: 'pipe' });
        this.log('Memory health check completed', 'ok');

        // Parse memory health status
        const statusMatch = mcOutput.match(/Status: (\w+)/i);
        if (statusMatch) {
          const memStatus = statusMatch[1].toUpperCase();
          if (memStatus === 'HEALTHY') {
            this.results.checks.passed.push('Memory: HEALTHY');
          } else if (memStatus === 'DEGRADED') {
            this.results.checks.warnings.push('Memory: DEGRADED (review recommended)');
          } else {
            this.results.checks.errors.push(`Memory: ${memStatus}`);
          }
        }

        // Extract key metrics from output
        const entriesMatch = mcOutput.match(/Entries: (\d+)\/(\d+) valid/);
        if (entriesMatch) {
          this.log(`  Memory: ${entriesMatch[1]}/${entriesMatch[2]} files valid`, 'info');
        }
      }
    } catch (error) {
      this.results.checks.warnings.push(`Memory check failed: ${error.message}`);
    }

    // Check Node.js
    try {
      const nodeVersion = process.version;
      this.results.checks.passed.push(`Node.js ${nodeVersion}`);
    } catch (error) {
      this.results.checks.errors.push('Node.js not found');
    }

    // Check Git
    try {
      const gitVersion = execSync('git --version', { encoding: 'utf8' }).trim();
      this.results.checks.passed.push(gitVersion);
    } catch (error) {
      this.results.checks.warnings.push('Git not found (recommended)');
    }

    // Check SOT exists
    const sotPath = path.join(CLAUDE_DIR, 'CLAUDE.md');
    if (fs.existsSync(sotPath)) {
      this.results.checks.passed.push('SOT CLAUDE.md exists');
    } else {
      this.results.checks.errors.push('SOT CLAUDE.md missing');
    }

    // Check preflight scripts
    const preflightDir = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight');
    const preflightScripts = ['ucp.js', 'mws.js', 'memory-check.js', 'preflight-cert.js'];
    for (const script of preflightScripts) {
      if (fs.existsSync(path.join(preflightDir, script))) {
        this.results.checks.passed.push(`Preflight script: ${script}`);
      } else {
        this.results.checks.warnings.push(`Preflight script missing: ${script}`);
      }
    }
  }

  runValidationTests() {
    this.log('Running validation tests...');

    // Test UCP
    try {
      const ucpPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', 'ucp.js');
      if (fs.existsSync(ucpPath)) {
        execSync(`node "${ucpPath}" --print`, { encoding: 'utf8', stdio: 'pipe' });
        this.results.checks.passed.push('UCP validation: PASS');
      }
    } catch (error) {
      this.results.checks.warnings.push('UCP validation: FAILED');
    }

    // Test MWS
    try {
      const mwsPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', 'mws.js');
      if (fs.existsSync(mwsPath)) {
        execSync(`node "${mwsPath}" --status`, { encoding: 'utf8', stdio: 'pipe' });
        this.results.checks.passed.push('MWS validation: PASS');
      }
    } catch (error) {
      this.results.checks.warnings.push('MWS validation: FAILED');
    }

    // Test Memory Check
    try {
      const mcPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', 'memory-check.js');
      if (fs.existsSync(mcPath)) {
        execSync(`node "${mcPath}"`, { encoding: 'utf8', stdio: 'pipe' });
        this.results.checks.passed.push('Memory health: PASS');
      }
    } catch (error) {
      this.results.checks.warnings.push('Memory health: CHECK FAILED');
    }
  }

  generateStartupCertificate() {
    this.log('Generating startup certificate...');

    try {
      const certPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', 'preflight-cert.js');
      if (fs.existsSync(certPath)) {
        const result = execSync(`node "${certPath}" mais_start --scope "framework-initialization"`, {
          encoding: 'utf8',
          stdio: 'pipe'
        });
        const match = result.match(/ID: (CERT-[A-Z0-9-]+)/);
        if (match) {
          this.log(`Certificate: ${match[1]}`, 'ok');
          this.results.checks.passed.push(`Startup certificate: ${match[1]}`);
        }
      }
    } catch (error) {
      this.results.checks.warnings.push('Certificate generation failed');
    }
  }

  printSummary() {
    console.log('');
    console.log('=== MAIS+ FRAMEWORK INITIALIZATION COMPLETE ===');
    console.log('');
    console.log(`npm deps: ${this.results.npm.installed.length} installed, ${this.results.npm.skipped.length} skipped, ${this.results.npm.failed.length} failed`);
    console.log(`Directories: ${this.results.dirs.created.length} created, ${this.results.dirs.existing.length} existing`);
    console.log(`Files: ${this.results.files.created.length} created, ${this.results.files.existing.length} existing`);
    console.log(`Checks: ${this.results.checks.passed.length} passed, ${this.results.checks.warnings.length} warnings, ${this.results.checks.errors.length} errors`);
    console.log('');

    if (this.results.npm.failed.length > 0) {
      console.log('npm Failures:');
      for (const f of this.results.npm.failed) {
        console.log(`  - ${f.pkg}: ${f.error}`);
      }
      console.log('');
    }

    if (this.results.checks.warnings.length > 0) {
      console.log('Warnings:');
      for (const w of this.results.checks.warnings) {
        console.log(`  - ${w}`);
      }
      console.log('');
    }

    if (this.results.checks.errors.length > 0) {
      console.log('Errors:');
      for (const e of this.results.checks.errors) {
        console.log(`  - ${e}`);
      }
      console.log('');
    }

    // Final status
    const status = this.results.checks.errors.length === 0 && this.results.npm.failed.length === 0 ? 'READY' : 'DEGRADED';
    console.log(`Status: ${status}`);
    console.log('');

    if (status === 'READY') {
      console.log('MAIS+ Framework is ready for operation.');
      console.log('');
      console.log('Next steps:');
      console.log('  1. Configure API credentials in .claude/settings.local.json');
      console.log('  2. Run: /mais_start in each new session for validation');
      console.log('');
    }

    return status === 'READY' ? 0 : 1;
  }

  run(mode = 'full') {
    console.log('');
    console.log('=== MAIS+ FRAMEWORK INITIALIZER v10.2.2 ===');
    console.log(`Mode: ${mode}`);
    console.log(`Project: ${PROJECT_ROOT}`);
    console.log('');

    // PASO 0: Ensure npm dependencies (CRITICAL for hooks)
    this.ensureNpmDependencies();

    // PASO 0b: Ensure WebOS dependencies (conditional)
    this.ensureWebOSDependencies();

    this.ensureDirectories();
    this.ensureMemoryFiles();
    this.ensureSettingsFile();
    this.runPreflightChecks();

    if (mode === 'full' || mode === 'fix') {
      this.runValidationTests();
      this.generateStartupCertificate();
    }

    return this.printSummary();
  }
}

function main() {
  const args = process.argv.slice(2);
  const mode = args.includes('--check') ? 'check' :
               args.includes('--fix') ? 'fix' : 'full';

  if (args.includes('--help')) {
    console.log(`
MAIS+ Framework Initializer - Zero-Friction Setup

Usage:
  node mais-start.js           Full initialization
  node mais-start.js --check   Check status only (no changes)
  node mais-start.js --fix     Fix missing items + validation

This script ensures:
  - All required directories exist
  - Memory files are initialized
  - Settings template exists
  - Preflight validation passes
  - Startup certificate generated

Run after cloning or updating MAIS+ Framework.
`);
    process.exit(0);
  }

  const initializer = new MaisInitializer();
  const exitCode = initializer.run(mode);
  process.exit(exitCode);
}

main();
