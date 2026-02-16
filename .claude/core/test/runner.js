#!/usr/bin/env node
/**
 * MAIS+ Framework - Master Test Runner
 *
 * Ejecuta todos los tests del framework y genera reporte consolidado.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Colors for terminal
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  dim: '\x1b[2m'
};

function log(color, symbol, message) {
  console.log(`${color}${symbol}${colors.reset} ${message}`);
}

function pass(msg) { log(colors.green, '[PASS]', msg); }
function fail(msg) { log(colors.red, '[FAIL]', msg); }
function info(msg) { log(colors.blue, '[INFO]', msg); }
function warn(msg) { log(colors.yellow, '[WARN]', msg); }
function section(msg) { log(colors.cyan, '\n>>>', msg); }

// Test suites configuration
const TEST_SUITES = {
  cascade: {
    name: 'Cascade v2.0',
    path: 'cascade/cascade.test.js',
    critical: true
  },
  changelog: {
    name: 'Changelog System',
    path: 'changelog/changelog.test.js',
    critical: true
  },
  preflight: {
    name: 'Preflight Scripts',
    path: 'preflight/preflight.test.js',
    critical: true
  },
  memory: {
    name: 'Memory System',
    path: 'memory/memory.test.js',
    critical: true
  },
  operativa: {
    name: 'Operativa Scripts',
    path: 'operativa/operativa.test.js',
    critical: false
  },
  planning: {
    name: 'Planning Tools',
    path: 'planning/planning.test.js',
    critical: false
  },
  setup: {
    name: 'Setup Scripts',
    path: 'setup/setup.test.js',
    critical: false
  },
  agents: {
    name: 'Agents Structure',
    path: 'agents/agents.test.js',
    critical: true
  },
  skills: {
    name: 'Skills Structure',
    path: 'skills/skills.test.js',
    critical: true
  },
  commands: {
    name: 'Commands Structure',
    path: 'commands/commands.test.js',
    critical: true
  },
  toon: {
    name: 'TOON System',
    path: 'toon/toon.test.js',
    critical: false
  },
  integration: {
    name: 'Integration Tests',
    path: 'integration/integration.test.js',
    critical: true
  }
};

/**
 * Run a single test file
 */
function runTestFile(testPath) {
  const fullPath = path.join(__dirname, testPath);

  if (!fs.existsSync(fullPath)) {
    return {
      status: 'skip',
      message: `Test file not found: ${testPath}`,
      passed: 0,
      failed: 0,
      skipped: 1
    };
  }

  try {
    const startTime = Date.now();
    execSync(`node "${fullPath}"`, {
      encoding: 'utf8',
      timeout: 60000,
      cwd: path.dirname(fullPath)
    });
    const duration = Date.now() - startTime;

    return {
      status: 'pass',
      message: `Completed in ${duration}ms`,
      passed: 1,
      failed: 0,
      skipped: 0,
      duration
    };
  } catch (error) {
    // Check if it's a test failure (non-zero exit) vs crash
    if (error.status === 1) {
      return {
        status: 'fail',
        message: error.stdout || error.message,
        passed: 0,
        failed: 1,
        skipped: 0
      };
    }

    return {
      status: 'error',
      message: error.message,
      passed: 0,
      failed: 1,
      skipped: 0
    };
  }
}

/**
 * Run all test suites
 */
function runAllTests(options = {}) {
  const { suite: specificSuite, verbose = false } = options;

  console.log(colors.cyan + '\n' + '='.repeat(60));
  console.log('  MAIS+ FRAMEWORK - TEST SUITE RUNNER');
  console.log('  Version: 1.0.0 | ' + new Date().toISOString().split('T')[0]);
  console.log('='.repeat(60) + colors.reset);

  const results = {
    total: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    suites: {}
  };

  // Run each test suite
  for (const [key, config] of Object.entries(TEST_SUITES)) {
    // Skip if specific suite requested and this isn't it
    if (specificSuite && specificSuite !== key) {
      continue;
    }

    section(`Running: ${config.name}`);
    info(`Path: ${config.path}`);
    info(`Critical: ${config.critical ? 'YES' : 'no'}`);

    const result = runTestFile(config.path);
    results.suites[key] = { ...config, ...result };

    results.total++;
    if (result.status === 'pass') {
      results.passed++;
      pass(`${config.name} - ${result.message}`);
    } else if (result.status === 'skip') {
      results.skipped++;
      warn(`${config.name} - SKIPPED: ${result.message}`);
    } else {
      results.failed++;
      fail(`${config.name} - ${result.message}`);
      if (verbose && result.message) {
        console.log(colors.dim + result.message.slice(0, 500) + colors.reset);
      }
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('  TEST SUMMARY');
  console.log('='.repeat(60));

  console.log(`\n  Total Suites:  ${results.total}`);
  console.log(`  ${colors.green}Passed:        ${results.passed}${colors.reset}`);
  console.log(`  ${colors.red}Failed:        ${results.failed}${colors.reset}`);
  console.log(`  ${colors.yellow}Skipped:       ${results.skipped}${colors.reset}`);

  // Critical tests status
  const criticalFailed = Object.entries(results.suites)
    .filter(([_, s]) => s.critical && s.status !== 'pass')
    .map(([_, s]) => s.name);

  if (criticalFailed.length > 0) {
    console.log(`\n${colors.red}[CRITICAL] Failed critical tests:${colors.reset}`);
    criticalFailed.forEach(name => console.log(`  - ${name}`));
  }

  // Overall status
  const percentage = results.total > 0
    ? Math.round((results.passed / results.total) * 100)
    : 0;

  console.log('\n' + '-'.repeat(60));
  if (results.failed === 0 && results.skipped === 0) {
    log(colors.green, '[SUCCESS]', `All ${results.passed} test suites passed!`);
  } else if (results.failed === 0) {
    log(colors.yellow, '[PARTIAL]', `${results.passed}/${results.total} passed (${percentage}%)`);
    log(colors.yellow, '', `${results.skipped} suite(s) skipped`);
  } else {
    log(colors.red, '[FAILURE]', `${results.failed} test suite(s) failed`);
  }
  console.log('-'.repeat(60));

  return {
    success: results.failed === 0,
    results
  };
}

/**
 * List available test suites
 */
function listSuites() {
  console.log(colors.cyan + '\nAvailable Test Suites:\n' + colors.reset);

  for (const [key, config] of Object.entries(TEST_SUITES)) {
    const criticalBadge = config.critical
      ? colors.red + '[CRITICAL]' + colors.reset
      : '';
    console.log(`  ${colors.green}${key.padEnd(12)}${colors.reset} - ${config.name} ${criticalBadge}`);
  }

  console.log('\nUsage:');
  console.log('  node runner.js              # Run all tests');
  console.log('  node runner.js --suite=name # Run specific suite');
  console.log('  node runner.js --list       # List available suites');
  console.log('  node runner.js --verbose    # Show detailed output');
}

// CLI
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.includes('--list') || args.includes('-l')) {
    listSuites();
    process.exit(0);
  }

  const suiteIndex = args.findIndex(a => a === '--suite' || a === '-s');
  const specificSuite = suiteIndex >= 0 ? args[suiteIndex + 1] : null;
  const verbose = args.includes('--verbose') || args.includes('-v');

  const { success, results } = runAllTests({
    suite: specificSuite,
    verbose
  });

  process.exit(success ? 0 : 1);
}

module.exports = { runAllTests, TEST_SUITES };
