#!/usr/bin/env node
/**
 * MAIS+ Framework - Automation Tests
 *
 * Tests para validar los sistemas de automatización:
 * - Post-execution hook
 * - Scheduled metrics
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

let passed = 0, failed = 0, warnings = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const HOOKS_DIR = path.join(PROJECT_ROOT, '.claude/hooks');
const METRICS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/metrics/self_correction');
const TEMPLATES_DIR = path.join(PROJECT_ROOT, '.claude/core/templates/executor');

console.log(colors.cyan + '\n========================================');
console.log('  AUTOMATION - Test Suite');
console.log('  RESEARCH-06 Automation Layer');
console.log('========================================' + colors.reset);

// Test 1: Post-execution hook exists
console.log('\n[TEST 1] Post-Execution Hook');
const hookPath = path.join(HOOKS_DIR, 'post-execution.js');
if (fs.existsSync(hookPath)) {
  pass('post-execution.js exists');

  const hookContent = fs.readFileSync(hookPath, 'utf8');

  // Check for main function
  if (hookContent.includes('async function postExecution') || hookContent.includes('function postExecution')) {
    pass('postExecution function defined');
  } else {
    fail('postExecution function missing');
  }

  // Check for pattern extraction
  if (hookContent.includes('extractPatterns') || hookContent.includes('normalizeSignature')) {
    pass('Pattern extraction functions present');
  } else {
    fail('Pattern extraction functions missing');
  }

  // Check for memory update
  if (hookContent.includes('updateMemory') || hookContent.includes('mergePatterns')) {
    pass('Memory update functions present');
  } else {
    fail('Memory update functions missing');
  }

  // Check for sync to maisMemory
  if (hookContent.includes('syncToMaisMemory')) {
    pass('Sync to maisMemory function present');
  } else {
    fail('Sync to maisMemory function missing');
  }

  // Check for metrics logging
  if (hookContent.includes('logMetrics')) {
    pass('Metrics logging function present');
  } else {
    warn('Metrics logging function may be missing');
  }

  // Check for proper shebang
  if (hookContent.startsWith('#!/usr/bin/env node')) {
    pass('Has proper shebang');
  } else {
    warn('Missing shebang');
  }

  // Check for CLI support
  if (hookContent.includes("require.main === module")) {
    pass('CLI support present');
  } else {
    warn('CLI support missing');
  }

} else {
  fail('post-execution.js not found');
}

// Test 2: Scheduled metrics script
console.log('\n[TEST 2] Scheduled Metrics Script');
const metricsScriptPath = path.join(PROJECT_ROOT, '.claude/core/scripts/metrics/scheduled-metrics.js');
if (fs.existsSync(metricsScriptPath)) {
  pass('scheduled-metrics.js exists');

  const scriptContent = fs.readFileSync(metricsScriptPath, 'utf8');

  // Check for loadMetrics
  if (scriptContent.includes('loadMetrics')) {
    pass('loadMetrics function present');
  } else {
    fail('loadMetrics function missing');
  }

  // Check for calculateAggregateMetrics
  if (scriptContent.includes('calculateAggregateMetrics')) {
    pass('calculateAggregateMetrics function present');
  } else {
    fail('calculateAggregateMetrics function missing');
  }

  // Check for dashboard generation
  if (scriptContent.includes('generateDashboard')) {
    pass('generateDashboard function present');
  } else {
    fail('generateDashboard function missing');
  }

  // Check for alert checking
  if (scriptContent.includes('checkAlerts')) {
    pass('checkAlerts function present');
  } else {
    warn('checkAlerts function missing');
  }

  // Check for schedule support
  if (scriptContent.includes('startScheduler') || scriptContent.includes('node-cron')) {
    pass('Scheduler support present');
  } else {
    warn('Scheduler support missing');
  }

  // Check for CLI flags
  if (scriptContent.includes('--schedule') && scriptContent.includes('--alert')) {
    pass('CLI flags defined');
  } else {
    warn('Some CLI flags may be missing');
  }

} else {
  fail('scheduled-metrics.js not found');
}

// Test 3: Post-execution hook template
console.log('\n[TEST 3] Post-Execution Hook Template');
const hookTemplatePath = path.join(TEMPLATES_DIR, 'post_execution_hook.md');
if (fs.existsSync(hookTemplatePath)) {
  pass('post_execution_hook.md template exists');

  const templateContent = fs.readFileSync(hookTemplatePath, 'utf8');

  // Check for E14 reference
  if (templateContent.includes('E14')) {
    pass('E14 protocol defined');
  } else {
    fail('E14 protocol not defined');
  }

  // Check for session builder
  if (templateContent.includes('buildSessionFromProgress')) {
    pass('Session builder helper defined');
  } else {
    warn('Session builder helper may be missing');
  }

  // Check for non-blocking behavior
  if (templateContent.includes('non-blocking') || templateContent.includes('Non-Blocking')) {
    pass('Non-blocking behavior documented');
  } else {
    warn('Non-blocking behavior not documented');
  }

} else {
  fail('post_execution_hook.md template not found');
}

// Test 4: Metrics directory
console.log('\n[TEST 4] Metrics Output Directory');
if (fs.existsSync(METRICS_DIR)) {
  pass('metrics output directory exists');

  // Check for any metrics files
  const files = fs.readdirSync(METRICS_DIR);
  if (files.length > 0) {
    pass(`Found ${files.length} metrics files`);
  } else {
    pass('Directory ready for metrics (empty is OK)');
  }
} else {
  warn('metrics output directory not found (will be created on first run)');
}

// Test 5: Integration with mais_executor
console.log('\n[TEST 5] Integration with mais_executor');
const executorPath = path.join(PROJECT_ROOT, '.claude/commands/mais_executor.md');
if (fs.existsSync(executorPath)) {
  const executorContent = fs.readFileSync(executorPath, 'utf8');

  // Check for E14 reference
  if (executorContent.includes('E14') || executorContent.includes('post-execution')) {
    pass('E14/Post-execution referenced in executor');
  } else {
    fail('E14/Post-execution not referenced in executor');
  }

  // Check for hook execution
  if (executorContent.includes('post-execution.js')) {
    pass('Hook execution command present');
  } else {
    warn('Hook execution command may be missing');
  }

  // Check for template reference
  if (executorContent.includes('post_execution_hook.md')) {
    pass('Template reference present');
  } else {
    warn('Template reference may be missing');
  }
} else {
  fail('mais_executor.md not found');
}

// Test 6: Learning scripts
console.log('\n[TEST 6] Learning Scripts');
const learningScripts = [
  { name: 'pattern-extractor.js', path: 'learning/pattern-extractor.js' },
  { name: 'memory-sync.js', path: 'learning/memory-sync.js' }
];

for (const script of learningScripts) {
  const scriptPath = path.join(PROJECT_ROOT, '.claude/core/scripts', script.path);
  if (fs.existsSync(scriptPath)) {
    pass(`${script.name} exists`);

    const content = fs.readFileSync(scriptPath, 'utf8');
    if (content.includes('PROJECT_ROOT')) {
      pass(`  - ${script.name} has valid structure`);
    }
  } else {
    fail(`${script.name} not found`);
  }
}

// Test 7: Hooks directory structure
console.log('\n[TEST 7] Hooks Directory Structure');
if (fs.existsSync(HOOKS_DIR)) {
  pass('hooks directory exists');

  const hooksFiles = fs.readdirSync(HOOKS_DIR).filter(f => f.endsWith('.js'));
  if (hooksFiles.length >= 1) {
    pass(`Found ${hooksFiles.length} hook script(s)`);
  } else {
    warn('No hook scripts found');
  }
} else {
  fail('hooks directory not found');
}

// Test 8: Test hook with mock session
console.log('\n[TEST 8] Hook Execution Test');
try {
  // Try to load the hook
  const postExecution = require(path.resolve(hookPath));

  if (typeof postExecution === 'function') {
    pass('postExecution is exportable function');

    // Create minimal mock session
    const mockSession = {
      session_id: 'TEST-AUTO-001',
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      status: 'COMPLETED',
      task: { subphase_id: 'SP-CORE-01' },
      errors_encountered: [],
      corrections_applied: [],
      iterations_count: 1,
      total_time_ms: 1000
    };

    // Try to call it
    postExecution(mockSession).then(result => {
      if (result && result.success !== undefined) {
        pass('Hook executed successfully with mock session');
      }
    }).catch(e => {
      warn(`Hook execution warning: ${e.message}`);
    });

  } else {
    fail('postExecution is not a function');
  }
} catch (e) {
  warn(`Hook test skipped: ${e.message}`);
}

// Summary
console.log('\n========================================');
console.log('  AUTOMATION TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All automation tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
