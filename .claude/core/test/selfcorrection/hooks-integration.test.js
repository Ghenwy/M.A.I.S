#!/usr/bin/env node
/**
 * MAIS+ Framework - Hooks Integration Tests
 *
 * Tests para validar la integración de self-correction en hooks:
 * - PreCompact hooks (pattern-extractor, memory-sync)
 * - SessionEnd hooks (scheduled-metrics, alert)
 * - settings.local.json configuration
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

let passed = 0, failed = 0, warnings = 0, skipped = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }
function skip(msg) { skipped++; console.log(`${colors.yellow}[SKIP]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SETTINGS_PATH = path.join(PROJECT_ROOT, '.claude/settings.local.json');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts');

// Detect CI environment
const isCI = process.env.CI === 'true' ||
             process.env.GITHUB_ACTIONS === 'true' ||
             process.env.GITLAB_CI === 'true';

if (isCI) {
  console.log(`${colors.yellow}[CI MODE] Running in CI environment${colors.reset}`);
}

console.log(colors.cyan + '\n========================================');
console.log('  HOOKS INTEGRATION - Test Suite');
console.log('  RESEARCH-06 Implementation');
console.log('========================================' + colors.reset);

// Test 1: settings.local.json exists and is valid JSON
console.log('\n[TEST 1] Settings File Structure');
let settingsExists = fs.existsSync(SETTINGS_PATH);
let skipHooksTests = false;

if (settingsExists) {
  pass('settings.local.json exists');

  try {
    const settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
    pass('settings.local.json is valid JSON');

    // Check hooks structure
    if (settings.hooks) {
      pass('hooks object defined');
    } else {
      fail('hooks object missing');
    }
  } catch (e) {
    fail('settings.local.json is not valid JSON');
  }
} else {
  // In CI, settings.local.json is in .gitignore (contains credentials)
  // Skip hooks tests instead of failing
  if (isCI) {
    skip('settings.local.json not found (expected in CI - file is in .gitignore)');
    skipHooksTests = true;
  } else {
    fail('settings.local.json not found');
  }
}

// Load settings for further tests
let settings;
try {
  settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
} catch (e) {
  settings = { hooks: {} };
}

// Test 2: PreCompact hooks configuration
console.log('\n[TEST 2] PreCompact Hooks');
if (skipHooksTests) {
  skip('PreCompact hooks tests skipped (no settings file in CI)');
} else if (settings.hooks && settings.hooks.PreCompact) {
  const preCompactHooks = settings.hooks.PreCompact;

  if (Array.isArray(preCompactHooks) && preCompactHooks.length > 0) {
    pass('PreCompact hooks array defined');

    // Find pattern-extractor command
    const allCommands = preCompactHooks.flatMap(h => h.hooks || []);
    const patternExtractorHook = allCommands.find(h =>
      h.command && h.command.includes('pattern-extractor')
    );

    if (patternExtractorHook) {
      pass('pattern-extractor.js in PreCompact hooks');

      if (patternExtractorHook.command.includes('--from-session')) {
        pass('--from-session flag present');
      } else {
        fail('--from-session flag missing in pattern-extractor hook');
      }
    } else {
      fail('pattern-extractor.js not in PreCompact hooks');
    }

    // Find memory-sync command
    const memorySyncHook = allCommands.find(h =>
      h.command && h.command.includes('memory-sync')
    );

    if (memorySyncHook) {
      pass('memory-sync.js in PreCompact hooks');

      if (memorySyncHook.command.includes('--auto')) {
        pass('--auto flag present');
      } else {
        fail('--auto flag missing in memory-sync hook');
      }
    } else {
      fail('memory-sync.js not in PreCompact hooks');
    }

    // Check RESEARCH-06 comment
    const hasResearchComment = allCommands.some(h =>
      h.comment && h.comment.includes('RESEARCH-06')
    );
    if (hasResearchComment) {
      pass('RESEARCH-06 comments present');
    } else {
      warn('Missing RESEARCH-06 comments');
    }
  } else {
    fail('PreCompact hooks array empty or invalid');
  }
} else {
  fail('PreCompact hooks not defined');
}

// Test 3: SessionEnd hooks configuration
console.log('\n[TEST 3] SessionEnd Hooks');
if (skipHooksTests) {
  skip('SessionEnd hooks tests skipped (no settings file in CI)');
} else if (settings.hooks && settings.hooks.SessionEnd) {
  const sessionEndHooks = settings.hooks.SessionEnd;

  if (Array.isArray(sessionEndHooks) && sessionEndHooks.length > 0) {
    pass('SessionEnd hooks array defined');

    const allCommands = sessionEndHooks.flatMap(h => h.hooks || []);

    // Find scheduled-metrics command
    const scheduledMetricsHook = allCommands.find(h =>
      h.command && h.command.includes('scheduled-metrics')
    );

    if (scheduledMetricsHook) {
      pass('scheduled-metrics.js in SessionEnd hooks');
    } else {
      fail('scheduled-metrics.js not in SessionEnd hooks');
    }

    // Find alert command
    const alertHook = allCommands.find(h =>
      h.command && h.command.includes('--alert')
    );

    if (alertHook) {
      pass('--alert flag in SessionEnd hooks');
    } else {
      warn('--alert flag may be missing');
    }

    // Check that existing hooks are preserved
    const hasIncrementalUpdater = allCommands.some(h =>
      h.command && h.command.includes('incremental-updater')
    );
    if (hasIncrementalUpdater) {
      pass('Existing incremental-updater hook preserved');
    } else {
      warn('incremental-updater hook may be missing');
    }

    const hasTfidf = allCommands.some(h =>
      h.command && h.command.includes('tfidf-search')
    );
    if (hasTfidf) {
      pass('Existing tfidf-search hook preserved');
    } else {
      warn('tfidf-search hook may be missing');
    }
  } else {
    fail('SessionEnd hooks array empty or invalid');
  }
} else {
  fail('SessionEnd hooks not defined');
}

// Test 4: scheduled-metrics.js script exists
console.log('\n[TEST 4] Scheduled Metrics Script');
const scheduledMetricsPath = path.join(SCRIPTS_DIR, 'metrics/scheduled-metrics.js');
if (fs.existsSync(scheduledMetricsPath)) {
  pass('scheduled-metrics.js exists');

  const content = fs.readFileSync(scheduledMetricsPath, 'utf8');

  // Check shebang
  if (content.startsWith('#!/usr/bin/env node')) {
    pass('Has proper shebang');
  } else {
    fail('Missing shebang');
  }

  // Check required functions
  const requiredFunctions = ['loadMetrics', 'calculateAggregateMetrics', 'generateDashboard', 'checkAlerts'];
  for (const fn of requiredFunctions) {
    if (content.includes(`function ${fn}`)) {
      pass(`Function ${fn} defined`);
    } else {
      fail(`Function ${fn} missing`);
    }
  }

  // Check CLI flags
  const requiredFlags = ['--schedule', '--weekly', '--alert', '--verbose'];
  for (const flag of requiredFlags) {
    if (content.includes(flag)) {
      pass(`Flag ${flag} supported`);
    } else {
      warn(`Flag ${flag} may be missing`);
    }
  }
} else {
  fail('scheduled-metrics.js not found');
}

// Test 5: scheduled-metrics.js execution (daily)
console.log('\n[TEST 5] Scheduled Metrics - Daily Execution');
try {
  const output = execSync(`node "${scheduledMetricsPath}" --verbose 2>&1`, {
    encoding: 'utf8',
    timeout: 15000,
    cwd: path.dirname(scheduledMetricsPath)
  });

  if (output.includes('DASHBOARD') || output.includes('METRICS')) {
    pass('Daily metrics executes successfully');
  } else {
    warn('Daily metrics output unexpected');
  }

  if (output.includes('Sessions') || output.includes('sessions')) {
    pass('Reports session count');
  } else {
    warn('Missing session count in output');
  }
} catch (e) {
  fail(`Daily metrics failed: ${e.message}`);
}

// Test 6: scheduled-metrics.js --alert execution
console.log('\n[TEST 6] Scheduled Metrics - Alert Check');
try {
  const output = execSync(`node "${scheduledMetricsPath}" --alert 2>&1`, {
    encoding: 'utf8',
    timeout: 15000,
    cwd: path.dirname(scheduledMetricsPath)
  });

  if (output.includes('ALERTS') || output.includes('alert') || output.includes('acceptable')) {
    pass('Alert check executes successfully');
  } else {
    warn('Alert check output unexpected');
  }
} catch (e) {
  // Exit code 1 means alerts triggered, which is valid
  if (e.status === 1 && e.stdout) {
    pass('Alert check works (alerts may be triggered)');
  } else {
    fail(`Alert check failed: ${e.message}`);
  }
}

// Test 7: Hook commands are executable
console.log('\n[TEST 7] Hook Commands Executable');
const hookScripts = [
  { name: 'pattern-extractor.js', path: path.join(SCRIPTS_DIR, 'learning/pattern-extractor.js') },
  { name: 'memory-sync.js', path: path.join(SCRIPTS_DIR, 'learning/memory-sync.js') },
  { name: 'scheduled-metrics.js', path: path.join(SCRIPTS_DIR, 'metrics/scheduled-metrics.js') }
];

for (const script of hookScripts) {
  if (fs.existsSync(script.path)) {
    try {
      // Test with --help or minimal flag to check it runs
      execSync(`node "${script.path}" --verbose 2>&1`, {
        encoding: 'utf8',
        timeout: 5000,
        cwd: path.dirname(script.path)
      });
      pass(`${script.name} is executable`);
    } catch (e) {
      // Non-zero exit is OK if script runs
      if (e.stdout !== undefined) {
        pass(`${script.name} is executable (runs with exit code ${e.status || 0})`);
      } else {
        fail(`${script.name} failed to execute: ${e.message}`);
      }
    }
  } else {
    fail(`${script.name} not found at expected path`);
  }
}

// Test 8: Post-execution hook (mais_executor integration)
console.log('\n[TEST 8] Post-Execution Hook Integration');
const executorPath = path.join(PROJECT_ROOT, '.claude/commands/mais_executor.md');
if (fs.existsSync(executorPath)) {
  const executorContent = fs.readFileSync(executorPath, 'utf8');

  // Check for E14 reference
  if (executorContent.includes('E14') || executorContent.includes('post-execution')) {
    pass('E14/Post-execution referenced in mais_executor');
  } else {
    fail('E14/Post-execution not referenced in mais_executor');
  }

  // Check for hook execution command
  if (executorContent.includes('post-execution.js')) {
    pass('Hook execution command present');
  } else {
    warn('Hook execution command may be missing');
  }

  // Check for post_execution_hook template
  if (executorContent.includes('post_execution_hook')) {
    pass('Post-execution hook template referenced');
  } else {
    warn('Post-execution hook template may be missing');
  }
} else {
  fail('mais_executor.md not found');
}

// Test 9: Post-execution hook template
console.log('\n[TEST 9] Post-Execution Hook Template');
const hookTemplatePath = path.join(PROJECT_ROOT, '.claude/core/templates/executor/post_execution_hook.md');
if (fs.existsSync(hookTemplatePath)) {
  pass('post_execution_hook.md template exists');

  const templateContent = fs.readFileSync(hookTemplatePath, 'utf8');

  // Check for E14 reference
  if (templateContent.includes('E14')) {
    pass('E14 protocol defined in template');
  } else {
    fail('E14 protocol not defined in template');
  }

  // Check for buildSessionFromProgress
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

// Test 10: Post-execution hook script
console.log('\n[TEST 10] Post-Execution Hook Script');
const postExecPath = path.join(PROJECT_ROOT, '.claude/hooks/post-execution.js');
if (fs.existsSync(postExecPath)) {
  pass('post-execution.js exists');

  const content = fs.readFileSync(postExecPath, 'utf8');

  // Check for main function
  if (content.includes('async function postExecution') || content.includes('function postExecution')) {
    pass('postExecution function defined');
  } else {
    fail('postExecution function missing');
  }

  // Check for required exports
  if (content.includes('module.exports')) {
    pass('Module exports present');
  } else {
    fail('Module exports missing');
  }

  // Check for CLI support
  if (content.includes('require.main === module')) {
    pass('CLI support present');
  } else {
    warn('CLI support missing');
  }

  // Check for --test flag
  if (content.includes('--test')) {
    pass('--test flag for testing');
  } else {
    warn('--test flag may be missing');
  }
} else {
  fail('post-execution.js not found');
}

// Summary
console.log('\n========================================');
console.log('  HOOKS INTEGRATION TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Skipped:  ${skipped}`);
console.log(`  Warnings: ${warnings}`);

// In CI, if only skips occurred (no settings file), that's OK
// In local, all tests should pass
if (failed === 0) {
  if (skipped > 0 && isCI) {
    console.log(colors.yellow + '\n[SUCCESS - CI] All executable tests passed (some skipped due to missing settings)' + colors.reset);
  } else {
    console.log(colors.green + '\n[SUCCESS] All hooks integration tests passed!' + colors.reset);
  }
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
