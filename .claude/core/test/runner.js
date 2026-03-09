#!/usr/bin/env node
/**
 * MAIS+ Framework - Master Test Runner
 *
 * Ejecuta todos los tests del framework y genera reporte consolidado.
 * v2.2: Soporte para reportes HTML visuales
 * v2.5: Added self-correction test suite (RESEARCH-06)
 * v2.6: Added learning-scripts and hooks-integration test suites
 * v2.8: Added coverage threshold enforcement (90% minimum)
 * v2.9: Consolidated low-quality tests into structure-validator (agents, skills, commands, operativa, setup, planning)
 * v2.10: Added plan_creator scripts test suite
 * v2.11: Added ATDD cycle tracker test suite
 * v2.12: Added executor scripts test suite (plan-resolver, progress-init, snapshot-creator, plan-marker)
 * v2.13: Added fixer scripts test suite (analysis-resolver, fix-id-generator, findings-filter, fix-metrics)
 * v2.14: Added analyst scripts test suite (target-resolver, analysis-id-generator, findings-aggregator, health-scorer)
 * v2.15: Added dev_team scripts test suite (pipeline-init, state, verify, convergence, resume, artifacts, finalize)
 * v2.16: Added hardening scripts test suite (framework-health, drift-detector, usage-audit, hook-health, release-gate)
 * v2.17: Added githubActions test suite -- Phase 1 foundation hardening (34 suites)
 * v2.18: Added githubFeatures test suite -- Phase 2 CLI expansion (35 suites)
 * v2.19: Added githubIntelligence test suite -- Phase 4 agents + safety guards (36 suites)
 * v2.20: Added githubAgentsCli test suite -- Phase 4 CLI wiring (37 suites)
 * v2.21: Added planMode test suite -- Foundation G-6 + G-2 (38 suites)
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.21.0
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Project root detection
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude', 'Memory');

/**
 * Initialize memory files from templates if they don't exist
 * This ensures CI environments have valid memory files for tests
 */
function ensureMemoryFiles() {
  const memoryFiles = [
    { name: 'agentMemory.json', template: 'agentMemory.template.json' },
    { name: 'maisMemory.json', template: 'maisMemory.template.json' },
    { name: 'frameworkMemory.json', template: 'frameworkMemory.template.json' },
    // LD files (Long-term memory) - needed for FIFO compaction tests
    { name: 'agentMemoryLD.json', template: 'agentMemoryLD.template.json' },
    { name: 'frameworkMemoryLD.json', template: 'frameworkMemoryLD.template.json' }
  ];

  // Ensure Memory directory exists
  if (!fs.existsSync(MEMORY_DIR)) {
    fs.mkdirSync(MEMORY_DIR, { recursive: true });
  }

  for (const file of memoryFiles) {
    const targetPath = path.join(MEMORY_DIR, file.name);
    const templatePath = path.join(MEMORY_DIR, file.template);

    // If target doesn't exist but template does, copy it
    if (!fs.existsSync(targetPath) && fs.existsSync(templatePath)) {
      try {
        fs.copyFileSync(templatePath, targetPath);
        // Only log in verbose mode or CI
        if (process.env.CI || process.env.MAIS_VERBOSE) {
          console.log(`[INIT] Created ${file.name} from template`);
        }
      } catch (e) {
        // Ignore errors - tests will handle missing files appropriately
      }
    }
  }
}

// Initialize memory files before running tests
ensureMemoryFiles();

// Import HTML report generator
let generateHTMLReport, parseTestOutput;
try {
  const reportGen = require('./report-generator');
  generateHTMLReport = reportGen.generateHTMLReport;
  parseTestOutput = reportGen.parseTestOutput;
} catch (e) {
  // Fallback if generator not available
  generateHTMLReport = () => null;
  parseTestOutput = () => ({ passedTests: 0, failedTests: 0, warnings: 0, testCount: 0 });
}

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

// Coverage threshold configuration
const MIN_COVERAGE_THRESHOLD = 90; // Minimum 90% tests must pass

// Test suites configuration
// v2.20: 37 suites
// - structure: Fusion of agents, skills, commands, operativa, setup, planning (low-quality tests)
// - Removed: prompt-enhancer (useless single-assertion test)
const TEST_SUITES = {
  critical: {
    name: 'Critical Scripts',
    path: 'critical/critical-scripts.test.js',
    critical: true
  },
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
  context: {
    name: 'Context Scripts',
    path: 'context/context.test.js',
    critical: true
  },
  structure: {
    name: 'Structure Validator',
    path: 'structure/structure-validator.test.js',
    critical: true  // v2.9 - Consolidated: agents, skills, commands, operativa, setup, planning
  },
  toon: {
    name: 'TOON System',
    path: 'toon/toon.test.js',
    critical: true
  },
  scripts: {
    name: 'CLI Scripts',
    path: 'scripts/scripts.test.js',
    critical: true
  },
  integration: {
    name: 'Integration Tests',
    path: 'integration/integration.test.js',
    critical: true
  },
  scope: {
    name: 'Scope Matrix v2.0',
    path: 'scope/scope.test.js',
    critical: true
  },
  dashboard: {
    name: 'Dashboard System',
    path: 'dashboard/dashboard.test.js',
    critical: true
  },
  pipeline: {
    name: 'Pipeline Command',
    path: 'pipeline/pipeline.test.js',
    critical: true
  },
  selfcorrection: {
    name: 'Self-Correction System',
    path: 'selfcorrection/selfcorrection.test.js',
    critical: true
  },
  automation: {
    name: 'Automation Tests',
    path: 'selfcorrection/automation.test.js',
    critical: true
  },
  learning: {
    name: 'Learning Scripts',
    path: 'selfcorrection/learning-scripts.test.js',
    critical: true
  },
  hooks: {
    name: 'Hooks Integration',
    path: 'selfcorrection/hooks-integration.test.js',
    critical: true
  },
  skillsIndexer: {
    name: 'Skills Indexer',
    path: 'build/skills-indexer.test.js',
    critical: true
  },
  agentV2Structure: {
    name: 'Agent v2 Structure',
    path: 'agents/agent-v2-structure.test.js',
    critical: true
  },
  prdGen: {
    name: 'PRD Gen Scripts',
    path: 'prd_gen/prd-gen-scripts.test.js',
    critical: true
  },
  planCreator: {
    name: 'Plan Creator Scripts',
    path: 'plan_creator/plan-creator-scripts.test.js',
    critical: true
  },
  atddTracker: {
    name: 'ATDD Cycle Tracker',
    path: 'plan_creator_atdd/atdd-cycle-tracker.test.js',
    critical: true
  },
  executorScripts: {
    name: 'Executor Scripts',
    path: 'executor/executor-scripts.test.js',
    critical: true
  },
  fixerScripts: {
    name: 'Fixer Scripts',
    path: 'fixer/fixer-scripts.test.js',
    critical: true
  },
  analystScripts: {
    name: 'Analyst Scripts',
    path: 'analyst/analyst-scripts.test.js',
    critical: true
  },
  devTeamScripts: {
    name: 'Dev Team Scripts',
    path: 'dev_team/dev-team-scripts.test.js',
    critical: true
  },
  hardeningScripts: {
    name: 'Hardening Scripts',
    path: 'hardening/hardening-scripts.test.js',
    critical: true
  },
  notificationConfig: {
    name: 'Notification Config',
    path: 'notifications/notification-config.test.js',
    critical: true
  },
  telegramAdapter: {
    name: 'Telegram Adapter',
    path: 'notifications/telegram-adapter.test.js',
    critical: true
  },
  botIpc: {
    name: 'Bot IPC',
    path: 'notifications/bot-ipc.test.js',
    critical: true
  },
  botSecurity: {
    name: 'Bot Security',
    path: 'notifications/bot-security.test.js',
    critical: true
  },
  notificationsContracts: {
    name: 'Notifications Contracts',
    path: 'notifications/notifications-contracts.test.js',
    critical: true
  },
  maisStart: {
    name: 'MAIS Start (GH-020)',
    path: 'setup/mais-start.test.js',
    critical: true
  },
  githubIntelligence: {
    name: 'GitHub Intelligence (Phase 4)',
    path: 'github/github-intelligence.test.js',
    critical: true
  },
  githubFeatures: {
    name: 'GitHub Features (Phase 2)',
    path: 'github/github-features.test.js',
    critical: true
  },
  githubActions: {
    name: 'GitHub Actions (Phase 1)',
    path: 'github/github-actions.test.js',
    critical: true
  },
  githubAgentsCli: {
    name: 'GitHub Agents CLI (Phase 4)',
    path: 'github/github-agents-cli.test.js',
    critical: true
  },
  planMode: {
    name: 'Plan Mode (Foundation G-6 + G-2)',
    path: 'plan-mode/plan-mode.test.js',
    critical: true
  }
};

/**
 * Run a single test file and capture output
 */
function runTestFile(testPath) {
  const fullPath = path.join(__dirname, testPath);

  if (!fs.existsSync(fullPath)) {
    return {
      status: 'skip',
      message: `Test file not found: ${testPath}`,
      passed: 0,
      failed: 0,
      skipped: 1,
      output: ''
    };
  }

  try {
    const startTime = Date.now();
    const output = execSync(`node "${fullPath}"`, {
      encoding: 'utf8',
      timeout: 60000,
      cwd: path.dirname(fullPath)
    });
    const duration = Date.now() - startTime;

    // Parse test counts from output
    const testCounts = parseTestOutput(output);

    return {
      status: 'pass',
      message: `Completed in ${duration}ms`,
      passed: 1,
      failed: 0,
      skipped: 0,
      duration,
      output,
      ...testCounts
    };
  } catch (error) {
    const duration = error.duration || 0;
    const output = error.stdout || error.stderr || '';

    // Parse test counts from error output (tests may have run before failing)
    const testCounts = parseTestOutput(output);

    // Check if it's a test failure (non-zero exit) vs crash
    if (error.status === 1) {
      return {
        status: 'fail',
        message: error.stdout || error.message,
        passed: 0,
        failed: 1,
        skipped: 0,
        duration,
        output,
        ...testCounts
      };
    }

    return {
      status: 'error',
      message: error.message,
      passed: 0,
      failed: 1,
      skipped: 0,
      duration,
      output,
      ...testCounts
    };
  }
}

/**
 * Run all test suites
 */
function runAllTests(options = {}) {
  const { suite: specificSuite, verbose = false, html = false } = options;

  console.log(colors.cyan + '\n' + '='.repeat(60));
  console.log('  MAIS+ FRAMEWORK - TEST SUITE RUNNER');
  console.log('  Version: 2.20.0 | ' + new Date().toISOString().split('T')[0]);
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
      const testInfo = result.testCount > 0 ? ` (${result.passedTests}/${result.testCount} tests)` : '';
      pass(`${config.name} - ${result.message}${testInfo}`);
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

  // Calculate totals
  const totalTests = Object.values(results.suites).reduce((sum, s) => sum + (s.testCount || 0), 0);
  const totalPassed = Object.values(results.suites).reduce((sum, s) => sum + (s.passedTests || 0), 0);
  const totalFailed = Object.values(results.suites).reduce((sum, s) => sum + (s.failedTests || 0), 0);
  const totalWarnings = Object.values(results.suites).reduce((sum, s) => sum + (s.warnings || 0), 0);

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('  TEST SUMMARY');
  console.log('='.repeat(60));

  console.log(`\n  Total Suites:  ${results.total}`);
  console.log(`  ${colors.green}Passed:        ${results.passed}${colors.reset}`);
  console.log(`  ${colors.red}Failed:        ${results.failed}${colors.reset}`);
  console.log(`  ${colors.yellow}Skipped:       ${results.skipped}${colors.reset}`);

  if (totalTests > 0) {
    console.log(`\n  Total Tests:   ${totalTests}`);
    console.log(`  ${colors.green}Tests Passed:  ${totalPassed}${colors.reset}`);
    console.log(`  ${colors.red}Tests Failed:  ${totalFailed}${colors.reset}`);
    if (totalWarnings > 0) {
      console.log(`  ${colors.yellow}Warnings:      ${totalWarnings}${colors.reset}`);
    }
  }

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
  const testPercentage = totalTests > 0
    ? Math.round((totalPassed / totalTests) * 100)
    : 0;

  console.log('\n' + '-'.repeat(60));

  // Coverage threshold check
  const coveragePassed = testPercentage >= MIN_COVERAGE_THRESHOLD;

  if (results.failed === 0 && results.skipped === 0 && coveragePassed) {
    log(colors.green, '[SUCCESS]', `All ${results.passed} test suites passed!`);
    if (totalTests > 0) {
      log(colors.green, '', `${totalPassed}/${totalTests} tests passed (${testPercentage}%) - Coverage threshold: OK`);
    }
  } else if (results.failed === 0 && !coveragePassed && totalTests > 0) {
    log(colors.red, '[COVERAGE FAILURE]', `Test coverage ${testPercentage}% below threshold ${MIN_COVERAGE_THRESHOLD}%`);
    log(colors.red, '', `${totalPassed}/${totalTests} tests passed - Need ${Math.ceil(totalTests * MIN_COVERAGE_THRESHOLD / 100)} to pass`);
  } else if (results.failed === 0) {
    log(colors.yellow, '[PARTIAL]', `${results.passed}/${results.total} passed (${percentage}%)`);
    log(colors.yellow, '', `${results.skipped} suite(s) skipped`);
  } else {
    log(colors.red, '[FAILURE]', `${results.failed} test suite(s) failed`);
  }

  // Generate HTML report
  const { getProjectRoot } = require('../scripts/shared/project-root');
  const reportPath = path.join(getProjectRoot(), '.claude', 'Framework', 'temp', 'test-report.html');
  if (html || process.env.MAIS_HTML_REPORT) {
    try {
      const dir = path.dirname(reportPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      generateHTMLReport(results, reportPath);
      log(colors.magenta, '[HTML]', `Report generated: ${reportPath}`);
    } catch (e) {
      warn(`Failed to generate HTML report: ${e.message}`);
    }
  }

  console.log('-'.repeat(60));

  return {
    success: results.failed === 0 && (totalTests === 0 || coveragePassed),
    coveragePassed,
    coveragePercentage: testPercentage,
    results,
    reportPath: fs.existsSync(reportPath) ? reportPath : null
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
  console.log('  node runner.js --html       # Generate HTML report');
  console.log('  node runner.js --all        # Run all + HTML report');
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
  const html = args.includes('--html') || args.includes('--all') || args.includes('-a');

  const { success, results } = runAllTests({
    suite: specificSuite,
    verbose,
    html
  });

  process.exit(success ? 0 : 1);
}

module.exports = { runAllTests, TEST_SUITES };
