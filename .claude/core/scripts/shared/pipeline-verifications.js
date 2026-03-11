#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Verifications v1.0
 * V1-V3: Build, Test, and Lint verification steps
 *
 * Provides build, test, and lint verification for multiple tech stacks.
 * Implements V1 (Build), V2 (Test), V3 (Lint) protocols from verify.md.
 *
 * @module pipeline-verifications
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('./file-utils');
const { executeCommand } = require('./pipeline-command-executor');
const {
  parseJestOutput,
  parseCargoOutput,
  parsePytestOutput,
  parseGoTestOutput,
  parseMavenOutput,
  parseGradleOutput,
  parseDotnetOutput
} = require('./pipeline-test-parsers');
const { hasFile } = require('./pipeline-stack-detector');

/**
 * Build commands per stack
 */
const BUILD_COMMANDS = {
  'nodejs': {
    commands: [
      { cmd: 'npm run build', detect: (pkg) => pkg.scripts?.build },
      { cmd: 'npm run compile', detect: (pkg) => pkg.scripts?.compile },
      { cmd: 'npx tsc --noEmit', detect: () => fs.existsSync('tsconfig.json') },
    ],
    skip: 'No build step required for JavaScript'
  },
  'rust': {
    commands: [{ cmd: 'cargo build 2>&1', detect: () => true }],
    skip: null
  },
  'python': {
    commands: [
      { cmd: 'python -m py_compile . 2>&1', detect: () => true }
    ],
    skip: 'Python does not require compilation'
  },
  'go': {
    commands: [{ cmd: 'go build ./... 2>&1', detect: () => true }],
    skip: null
  },
  'java-maven': {
    commands: [{ cmd: 'mvn compile -q 2>&1', detect: () => true }],
    skip: null
  },
  'java-gradle': {
    commands: [{ cmd: 'gradle compileJava -q 2>&1', detect: () => true }],
    skip: null
  },
  'dotnet': {
    commands: [{ cmd: 'dotnet build 2>&1', detect: () => true }],
    skip: null
  },
  'php': {
    commands: [{ cmd: 'php -l $(find . -name "*.php") 2>&1', detect: () => true }],
    skip: 'PHP does not require compilation'
  }
};

/**
 * Test commands per stack
 */
const TEST_COMMANDS = {
  'nodejs': {
    commands: [
      { cmd: 'npm test --passWithNoTests --silent 2>&1', detect: (pkg) => pkg.scripts?.test }
    ],
    skip: 'No test script configured',
    parse: parseJestOutput
  },
  'rust': {
    commands: [{ cmd: 'cargo test --no-run 2>&1', detect: () => true }],
    skip: null,
    parse: parseCargoOutput
  },
  'python': {
    commands: [
      { cmd: 'python -m pytest --collect-only -q 2>&1', detect: () => hasFile(['pytest.ini', 'setup.cfg', 'pyproject.toml']) },
      { cmd: 'python -m unittest discover -v 2>&1', detect: () => true }
    ],
    skip: null,
    parse: parsePytestOutput
  },
  'go': {
    commands: [{ cmd: 'go test ./... -v 2>&1', detect: () => true }],
    skip: null,
    parse: parseGoTestOutput
  },
  'java-maven': {
    commands: [{ cmd: 'mvn test -q 2>&1', detect: () => true }],
    skip: null,
    parse: parseMavenOutput
  },
  'java-gradle': {
    commands: [{ cmd: 'gradle test -q 2>&1', detect: () => true }],
    skip: null,
    parse: parseGradleOutput
  },
  'dotnet': {
    commands: [{ cmd: 'dotnet test 2>&1', detect: () => true }],
    skip: null,
    parse: parseDotnetOutput
  }
};

/**
 * Lint commands per stack
 */
const LINT_COMMANDS = {
  'nodejs': {
    commands: [
      { cmd: 'npm run lint 2>&1', detect: (pkg) => pkg.scripts?.lint },
      { cmd: 'npx eslint . --max-warnings 0 2>&1', detect: () => hasFile(['.eslintrc.*', 'eslint.config.*']) }
    ],
    skip: 'No lint configuration'
  },
  'rust': {
    commands: [{ cmd: 'cargo clippy -- -D warnings 2>&1', detect: () => true }],
    skip: null
  },
  'python': {
    commands: [
      { cmd: 'python -m flake8 . 2>&1', detect: () => hasFile(['.flake8', 'setup.cfg']) }
    ],
    skip: 'No flake8 configuration'
  },
  'go': {
    commands: [{ cmd: 'go vet ./... 2>&1', detect: () => true }],
    skip: null
  }
};

/**
 * V1: Run build check
 *
 * @param {string} stack - Detected stack identifier
 * @param {string} targetPath - Directory to verify
 * @returns {Object} Build result {passed, command, exitCode, output, wasSkipped}
 */
function checkBuild(stack, targetPath) {
  const config = BUILD_COMMANDS[stack];
  if (!config) {
    return { passed: true, command: null, output: 'Unknown stack - build skipped', wasSkipped: true };
  }

  // Read package.json for nodejs
  let pkg = {};
  if (stack === 'nodejs') {
    const pkgPath = path.join(targetPath, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        pkg = readJson(pkgPath);
      } catch (e) { console.warn('[WARN][pipeline-verifications]', e.message || String(e)); }
    }
  }

  // Find applicable command
  for (const cmdConfig of config.commands) {
    const cwd = stack === 'nodejs' ? targetPath : targetPath;
    const originalCwd = process.cwd();

    try {
      process.chdir(cwd);

      if (cmdConfig.detect(pkg)) {
        const result = executeCommand(cmdConfig.cmd, cwd, 120000);
        return {
          passed: result.exitCode === 0,
          command: cmdConfig.cmd,
          exitCode: result.exitCode,
          output: (result.stdout + result.stderr).substring(0, 2000),
          wasSkipped: false
        };
      }
    } finally {
      process.chdir(originalCwd);
    }
  }

  // No command matched - skip
  return {
    passed: true,
    command: null,
    output: config.skip || 'No build command found',
    wasSkipped: true
  };
}

/**
 * V2: Run test check
 *
 * @param {string} stack - Detected stack identifier
 * @param {string} targetPath - Directory to verify
 * @returns {Object} Test result {passed, command, exitCode, output, wasSkipped, total, passed_count, failed_count}
 */
function checkTests(stack, targetPath) {
  const config = TEST_COMMANDS[stack];
  if (!config) {
    return { passed: true, command: null, output: 'Unknown stack - tests skipped', wasSkipped: true };
  }

  // Read package.json for nodejs
  let pkg = {};
  if (stack === 'nodejs') {
    const pkgPath = path.join(targetPath, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        pkg = readJson(pkgPath);
      } catch (e) { console.warn('[WARN][pipeline-verifications]', e.message || String(e)); }
    }
  }

  const originalCwd = process.cwd();

  // Find applicable command
  for (const cmdConfig of config.commands) {
    try {
      process.chdir(targetPath);

      if (cmdConfig.detect(pkg)) {
        const result = executeCommand(cmdConfig.cmd, targetPath, 120000);
        const combinedOutput = (result.stdout + result.stderr);
        const parsed = config.parse ? config.parse(combinedOutput) : {};

        return {
          passed: result.exitCode === 0,
          command: cmdConfig.cmd,
          exitCode: result.exitCode,
          output: combinedOutput.substring(0, 2000),
          wasSkipped: false,
          total: parsed.total,
          passed_count: parsed.passed,
          failed_count: parsed.failed
        };
      }
    } finally {
      process.chdir(originalCwd);
    }
  }

  // No command matched - skip
  return {
    passed: true,
    command: null,
    output: config.skip || 'No test command found',
    wasSkipped: true,
    total: null,
    passed_count: null,
    failed_count: null
  };
}

/**
 * V3: Run lint check (non-blocking)
 *
 * @param {string} stack - Detected stack identifier
 * @param {string} targetPath - Directory to verify
 * @returns {Object} Lint result {passed, command, exitCode, output, wasSkipped}
 */
function checkLint(stack, targetPath) {
  const config = LINT_COMMANDS[stack];
  if (!config) {
    return { passed: true, command: null, output: 'No lint configuration', wasSkipped: true };
  }

  // Read package.json for nodejs
  let pkg = {};
  if (stack === 'nodejs') {
    const pkgPath = path.join(targetPath, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        pkg = readJson(pkgPath);
      } catch (e) { console.warn('[WARN][pipeline-verifications]', e.message || String(e)); }
    }
  }

  const originalCwd = process.cwd();

  // Find applicable command
  for (const cmdConfig of config.commands) {
    try {
      process.chdir(targetPath);

      if (cmdConfig.detect(pkg)) {
        const result = executeCommand(cmdConfig.cmd, targetPath, 60000);
        return {
          passed: result.exitCode === 0,
          command: cmdConfig.cmd,
          exitCode: result.exitCode,
          output: (result.stdout + result.stderr).substring(0, 1000),
          wasSkipped: false
        };
      }
    } finally {
      process.chdir(originalCwd);
    }
  }

  // No command matched - skip
  return {
    passed: true,
    command: null,
    output: config.skip || 'No lint command found',
    wasSkipped: true
  };
}

module.exports = {
  checkBuild,
  checkTests,
  checkLint,
  BUILD_COMMANDS,
  TEST_COMMANDS,
  LINT_COMMANDS
};
