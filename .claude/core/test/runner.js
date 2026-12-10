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
 * v2.22: Added 16 orphan tests (hardening x8, plan-mode x7, pipeline x1) (54 suites)
 * v2.23: Added 4 agent-eval suites (static, contracts, quality, benchmark) (58 suites)
 * v2.24: Added 6 RSI suites (domain, diagnostician, patcher, pruner, loop, eval-pipeline) + GROUP_PRESETS (64 suites)
 * v2.25: Added agentBenchmarkRunner suite -- Phase 3 benchmark runner (65 suites)
 * v2.26: Added tierDetection, agentGrader, benchmarkIntegration suites + benchmark-v2 GROUP_PRESET (68 suites)
 * v2.27: Added gradeReportBridge suite -- LLM grading bridge (69 suites)
 * v2.28: Added gate contracts suite -- fail-closed hardening coverage (70 suites)
 * v2.29: Added agentStudioDashboard suite + mais-agent-studio GROUP_PRESET (71 suites)
 * v2.30: Added outputFilter suite -- 54 tests: unit, smoke, integration, functional, E2E (72 suites)
 * v2.31: Added maisCascadeChecker suite -- cascade CLAUDE.md + hooks drift + health score 11 components (73 suites)
 * v2.32: Paquete 0.1 (deuda/0.1-0.3): suites permisosReglas y permisosPlantilla (77 suites)
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.30.0
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync, execFileSync } = require('child_process');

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
// v2.22: 54 suites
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
  'memory-flow': {
    name: 'Memory Write Flow',
    path: 'memory/memory-flow.test.js',
    critical: true
  },
  'memory-readers': {
    name: 'Memory Readers',
    path: 'memory/memory-readers.test.js',
    critical: true
  },
  'memory-hooks': {
    name: 'Memory Hooks',
    path: 'memory/memory-hooks.test.js',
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
  cliJsonOutput: {
    name: 'CLI JSON Output Contract',
    path: 'scripts/cli-json-output.test.js',
    critical: true
  },
  contextWeight: {
    name: 'Context Weight (mais_token_audit skill)',
    path: 'scripts/context-weight.test.js',
    critical: false
  },
  outputFilter: {
    name: 'Output Filter Engine',
    path: 'scripts/output-filter.test.js',
    critical: true,
    // The suite aborts by design (SEC-ERR06-03) unless it runs with no network and a
    // clean environment, so the runner launches it the way its own header documents.
    isolated: true
  },
  // Paquete 0.1 (deuda/0.1-0.3): contrato estático de reglas de permisos (lista r7, sin claude).
  permisosReglas: {
    name: 'Permisos 0.1 · contrato de reglas (lista r7)',
    path: 'scripts/permisos-reglas.test.js',
    critical: true
  },
  // Paquete 0.1: contrato de .claude/settings.template.json frente a la lista aprobada r7.
  permisosPlantilla: {
    name: 'Permisos 0.1 · contrato de la plantilla',
    path: 'scripts/permisos-plantilla.test.js',
    critical: true
  },
  integration: {
    name: 'Integration Tests',
    path: 'integration/integration.test.js',
    critical: true
  },
  projectRootSafety: {
    name: 'Project Root Safety',
    path: 'suites/project-root-safety.js',
    critical: true
  },
  runnerStrict: {
    name: 'Runner Strictness',
    path: 'suites/runner-strict.js',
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
    critical: true,
    timeoutMs: 120000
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
    critical: true,
    timeoutMs: 480000
  },
  hardeningStdoutContract: {
    name: 'Hardening: Stdout JSON Contract',
    path: 'hardening/stdout-json-contract.test.js',
    critical: true
  },
  hardeningGateContracts: {
    name: 'Hardening Gate Contracts',
    path: 'hardening/gate-contracts.test.js',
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
  notificationsTemplates: {
    name: 'Notifications Templates',
    path: 'notifications/templates.test.js',
    critical: true
  },
  maisStart: {
    name: 'MAIS Start (GH-020)',
    path: 'setup/mais-start.test.js',
    critical: true
  },
  maisCascadeChecker: {
    name: 'MAIS Cascade Checker',
    path: 'setup/mais-cascade-checker.test.js',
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
  gitlabActions: {
    name: 'GitLab Helper (configurable, read-only)',
    path: 'gitlab/gitlab-actions.test.js',
    critical: true
  },
  remoteSync: {
    name: 'Remote Sync (no shell)',
    path: 'ops/remote-sync.test.js',
    critical: true
  },
  hardening_audit_scheduler: {
    name: 'Hardening: Audit Scheduler',
    path: 'hardening/audit-scheduler.test.js',
    critical: true
  },
  hardening_claudeignore: {
    name: 'Hardening: Claudeignore Generator',
    path: 'hardening/claudeignore-generator.test.js',
    critical: true
  },
  hardening_file_age: {
    name: 'Hardening: File Age Analyzer',
    path: 'hardening/file-age-analyzer.test.js',
    critical: true
  },
  hardening_parallel_scanner: {
    name: 'Hardening: Parallel Scanner',
    path: 'hardening/parallel-scanner.test.js',
    critical: true
  },
  hardening_session_archival: {
    name: 'Hardening: Session Archival',
    path: 'hardening/session-archival.test.js',
    critical: true
  },
  hardening_token_audit: {
    name: 'Hardening: Token Audit',
    path: 'hardening/token-audit.test.js',
    critical: true
  },
  hardening_trends_store: {
    name: 'Hardening: Trends Store',
    path: 'hardening/trends-store.test.js',
    critical: true
  },
  hardening_trends_store_native_binding: {
    name: 'Hardening: Trends Store Native Binding',
    path: 'hardening/trends-store-native-binding.test.js',
    critical: true
  },
  hardening_trends_api_init: {
    name: 'Hardening: Trends API Init',
    path: 'hardening/trends-api-init.test.js',
    critical: true
  },
  pipeline_verify_loop: {
    name: 'Pipeline: Verify Loop',
    path: 'pipeline/verify-loop.test.js',
    critical: true
  },
  agentEvalStatic: {
    name: 'Agent Eval: Static Analysis',
    path: 'agents/agent-eval-static.test.js',
    critical: true
  },
  agentEvalContracts: {
    name: 'Agent Eval: Contract Compliance',
    path: 'agents/agent-eval-contracts.test.js',
    critical: true
  },
  agentEvalQuality: {
    name: 'Agent Eval: Content Quality',
    path: 'agents/agent-eval-quality.test.js',
    critical: true
  },
  agentEvalBenchmark: {
    name: 'Agent Eval: Benchmark',
    path: 'agents/agent-eval-benchmark.test.js',
    critical: true
  },
  rsiDomain: {
    name: 'RSI Domain: Pure Logic',
    path: 'agents/rsi-domain.test.js',
    critical: true
  },
  rsiDiagnostician: {
    name: 'RSI Diagnostician',
    path: 'agents/rsi-diagnostician.test.js',
    critical: true
  },
  rsiPatcher: {
    name: 'RSI Patcher',
    path: 'agents/rsi-patcher.test.js',
    critical: true
  },
  rsiMemoryPruner: {
    name: 'RSI Memory Pruner',
    path: 'agents/rsi-memory-pruner.test.js',
    critical: true
  },
  rsiLoop: {
    name: 'RSI Loop Orchestrator',
    path: 'agents/rsi-loop.test.js',
    critical: true
  },
  rsiEvalPipeline: {
    name: 'RSI Eval Pipeline',
    path: 'agents/rsi-eval-pipeline.test.js',
    critical: true
  },
  agentBenchmarkRunner: {
    name: 'Agent Benchmark Runner',
    path: 'hardening/agent-benchmark-runner.test.js',
    critical: true
  },
  tierDetection: {
    name: 'Tier Detection',
    path: 'hardening/tier-detection.test.js',
    critical: true
  },
  agentGrader: {
    name: 'Agent Grader',
    path: 'hardening/agent-grader.test.js',
    critical: true
  },
  benchmarkIntegration: {
    name: 'Benchmark Integration',
    path: 'hardening/benchmark-integration.test.js',
    critical: true
  },
  gradeReportBridge: {
    name: 'Grade Report Bridge',
    path: 'hardening/grade-report-bridge.test.js',
    critical: true
  },
  agentStudioDashboard: {
    name: 'Agent Studio Dashboard',
    path: 'mais-agent-studio/dashboard-gen.test.js',
    critical: false
  }
};

/**
 * Run a single test file and capture output
 */
/**
 * Launch a test file inside an empty network namespace with a minimal environment:
 * unshare -rn -- env -i PATH=... HOME=<empty temp dir> node --require helpers file.
 * No shell is involved. If unshare is missing or not permitted the call throws and
 * the suite is reported as failed, never skipped.
 */
function runIsolatedTestFile(fullPath, helpersPath, timeoutMs) {
  const nodeDir = path.dirname(process.execPath);
  const minimalPath = `${nodeDir}:/usr/bin:/bin`;
  const tempPrefix = path.join(os.tmpdir(), 'mais-isolated-home-');
  const emptyHome = fs.mkdtempSync(tempPrefix);
  fs.chmodSync(emptyHome, 0o700);
  const args = [
    '-rn', '--',
    'env', '-i', `PATH=${minimalPath}`, `HOME=${emptyHome}`,
    process.execPath, '--require', helpersPath, fullPath
  ];
  try {
    return execFileSync('unshare', args, {
      encoding: 'utf8',
      timeout: timeoutMs,
      cwd: path.dirname(fullPath)
    });
  } finally {
    fs.rmSync(emptyHome, { recursive: true, force: true });
  }
}

function runTestFile(testPath, timeoutMs = 60000, options = {}) {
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
    const helpersPath = path.join(__dirname, 'test-helpers.js');
    const output = options.isolated
      ? runIsolatedTestFile(fullPath, helpersPath, timeoutMs)
      : execSync(`node --require "${helpersPath}" "${fullPath}"`, {
        encoding: 'utf8',
        timeout: timeoutMs,
        cwd: path.dirname(fullPath)
      });
    const duration = Date.now() - startTime;

    // Parse test counts from output
    const testCounts = parseTestOutput(output);

    // A file that prints [FAIL] but exits 0 is a failed suite, not a passed one.
    const hiddenFailures = testCounts.failedTests;
    if (hiddenFailures > 0) {
      const outputLines = output.split('\n');
      const failedLines = outputLines.filter(line => line.includes('[FAIL]'));
      const failedDetail = failedLines.join('\n');
      return {
        status: 'fail',
        message: `${hiddenFailures} check(s) reported [FAIL] although the test file exited 0\n${failedDetail}`,
        passed: 0,
        failed: 1,
        skipped: 0,
        duration,
        output,
        ...testCounts
      };
    }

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
const GROUP_PRESETS = {
  'framework-health': Object.keys(TEST_SUITES).filter(key => key !== 'hardeningScripts'),
  'agent-eval': ['agentEvalStatic', 'agentEvalContracts', 'agentEvalQuality', 'agentEvalBenchmark', 'tierDetection', 'agentGrader', 'agentBenchmarkRunner', 'benchmarkIntegration'],
  'benchmark-v2': ['tierDetection', 'agentGrader', 'agentBenchmarkRunner', 'benchmarkIntegration', 'gradeReportBridge'],
  'rsi-scripts': ['rsiDomain', 'rsiDiagnostician', 'rsiPatcher', 'rsiMemoryPruner', 'rsiLoop', 'rsiEvalPipeline'],
  'agent-lab': ['agentEvalStatic', 'agentEvalContracts', 'agentEvalQuality', 'agentEvalBenchmark', 'rsiDomain', 'rsiDiagnostician', 'rsiPatcher', 'rsiMemoryPruner', 'rsiLoop', 'rsiEvalPipeline'],
  'agent-lab-e2e': { command: 'npx playwright test', cwd: path.resolve(PROJECT_ROOT, 'agent-lab'), type: 'playwright' },
  'mais-agent-studio': ['agentStudioDashboard']
};

function runAllTests(options = {}) {
  const {
    suite: specificSuite,
    suitesFilter = null,
    verbose = false,
    html = false,
    coverageThreshold = MIN_COVERAGE_THRESHOLD
  } = options;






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
    if (specificSuite && specificSuite !== key) continue;
    // Skip if group filter active and this suite not in the group
    if (suitesFilter && !suitesFilter.includes(key)) continue;

    section(`Running: ${config.name}`);
    info(`Path: ${config.path}`);
    info(`Critical: ${config.critical ? 'YES' : 'no'}`);

    const runOptions = { isolated: config.isolated === true };
    const result = runTestFile(config.path, config.timeoutMs || 60000, runOptions);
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

      }
    }
  }

  // Calculate totals
  const totalTests = Object.values(results.suites).reduce((sum, s) => sum + (s.testCount || 0), 0);
  const totalPassed = Object.values(results.suites).reduce((sum, s) => sum + (s.passedTests || 0), 0);
  const totalFailed = Object.values(results.suites).reduce((sum, s) => sum + (s.failedTests || 0), 0);
  const totalWarnings = Object.values(results.suites).reduce((sum, s) => sum + (s.warnings || 0), 0);

  // Summary









  if (totalTests > 0) {



    if (totalWarnings > 0) {

    }
  }

  // Critical tests status
  const criticalFailed = Object.entries(results.suites)
    .filter(([_, s]) => s.critical && s.status !== 'pass')
    .map(([_, s]) => s.name);

  if (criticalFailed.length > 0) {


  }

  // Overall status
  const percentage = results.total > 0
    ? Math.round((results.passed / results.total) * 100)
    : 0;
  const testPercentage = totalTests > 0
    ? Math.round((totalPassed / totalTests) * 100)
    : 0;



  // Coverage threshold check
  const coveragePassed = coverageThreshold <= 0 || testPercentage >= coverageThreshold;

  if (results.failed === 0 && results.skipped === 0 && coveragePassed) {
    log(colors.green, '[SUCCESS]', `All ${results.passed} test suites passed!`);
    if (totalTests > 0) {
      const thresholdLabel = coverageThreshold > 0 ? ` - Coverage threshold: OK (>= ${coverageThreshold}%)` : '';
      log(colors.green, '', `${totalPassed}/${totalTests} tests passed (${testPercentage}%)${thresholdLabel}`);
    }
  } else if (results.failed === 0 && !coveragePassed && totalTests > 0) {
    log(colors.red, '[COVERAGE FAILURE]', `Test coverage ${testPercentage}% below threshold ${coverageThreshold}%`);
    log(colors.red, '', `${totalPassed}/${totalTests} tests passed - Need ${Math.ceil(totalTests * coverageThreshold / 100)} to pass`);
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


  for (const [key, config] of Object.entries(TEST_SUITES)) {
    const criticalBadge = config.critical
      ? colors.red + '[CRITICAL]' + colors.reset
      : '';

  }








}

// CLI
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.includes('--list') || args.includes('-l')) {
    listSuites();
    process.exit(0);
  }

  // Both "--suite name" and "--suite=name" are accepted. The docs use the second form,
  // which used to be ignored silently and ran every suite.
  const suiteIndex = args.findIndex(a => a === '--suite' || a === '-s');
  const suiteAssignment = args.find(a => a.startsWith('--suite='));
  const suiteFromAssignment = suiteAssignment ? suiteAssignment.slice('--suite='.length) : null;
  const suiteFromPair = suiteIndex >= 0 ? args[suiteIndex + 1] : null;
  const specificSuite = suiteFromAssignment || suiteFromPair;
  const verbose = args.includes('--verbose') || args.includes('-v');
  const html = args.includes('--html') || args.includes('--all') || args.includes('-a');

  const groupIdx = args.findIndex(a => a.startsWith('--group='));
  const groupFilter = groupIdx >= 0 ? args[groupIdx].split('=')[1] : null;
  const groupPreset = groupFilter ? GROUP_PRESETS[groupFilter] : null;
  const coverageThreshold = groupFilter === 'framework-health' ? 0 : MIN_COVERAGE_THRESHOLD;

  // Handle external command groups (e.g. playwright)
  if (groupPreset && typeof groupPreset === 'object' && !Array.isArray(groupPreset) && groupPreset.command) {
    try {
      execSync(groupPreset.command, { cwd: groupPreset.cwd, stdio: 'inherit', timeout: 120000 });
      process.exit(0);
    } catch (e) {
      process.exit(e.status || 1);
    }
  }

  const suitesFilter = groupPreset && Array.isArray(groupPreset) ? groupPreset : null;

  const { success, results } = runAllTests({
    suite: specificSuite,
    suitesFilter,
    verbose,
    html,
    coverageThreshold
  });

  process.exit(success ? 0 : 1);
}

module.exports = { runAllTests, runTestFile, TEST_SUITES };
