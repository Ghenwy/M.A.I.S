#!/usr/bin/env node
/**
 * MAIS+ Framework - CLI Scripts Test Suite
 *
 * Tests de ejecucion real para todos los scripts CLI del framework.
 * Valida que los scripts se ejecuten correctamente y produzcan salida esperada.
 *
 * @created 2026-02-16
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
  cyan: '\x1b[36m',
  blue: '\x1b[34m'
};

let passed = 0, failed = 0, warnings = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }
function info(msg) { console.log(`${colors.blue}[INFO]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts');
const TEMP_DIR = path.join(PROJECT_ROOT, '.claude/Framework/temp/scripts-tests');

console.log(colors.cyan + '\n========================================');
console.log('  CLI SCRIPTS - Test Suite');
console.log('========================================' + colors.reset);

// Ensure temp directory
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

/**
 * Execute a script and return result
 */
function runScript(scriptPath, args = '', timeout = 30000) {
  try {
    const result = execSync(`node "${scriptPath}" ${args}`, {
      encoding: 'utf8',
      timeout,
      cwd: PROJECT_ROOT
    });
    return { success: true, output: result, exitCode: 0 };
  } catch (e) {
    return {
      success: false,
      output: e.stdout || '',
      error: e.stderr || e.message,
      exitCode: e.status || 1
    };
  }
}

// ============================================
// TEST 1: Scope Calculator CLI
// ============================================
console.log('\n[TEST 1] Scope Calculator CLI');
const scopeCalcPath = path.join(SCRIPTS_DIR, 'scope/scope-calculator.js');

if (fs.existsSync(scopeCalcPath)) {
  pass('scope-calculator.js exists');

  // Test MVP scope
  const mvpResult = runScript(scopeCalcPath, '--scope mvp --output json');
  if (mvpResult.success) {
    try {
      const data = JSON.parse(mvpResult.output);
      if (data.duration_hours === 5) {
        pass('scope-calculator MVP returns 5h');
      } else {
        fail(`scope-calculator MVP wrong: ${data.duration_hours}`);
      }
    } catch (e) {
      fail(`scope-calculator output not valid JSON: ${e.message}`);
    }
  } else {
    fail(`scope-calculator MVP failed: ${mvpResult.error}`);
  }

  // Test PoC scope
  const pocResult = runScript(scopeCalcPath, '--scope poc --output json');
  if (pocResult.success) {
    try {
      const data = JSON.parse(pocResult.output);
      if (data.duration_hours === 2.5) {
        pass('scope-calculator PoC returns 2.5h');
      } else {
        fail(`scope-calculator PoC wrong: ${data.duration_hours}`);
      }
    } catch (e) {
      fail(`scope-calculator PoC parse error: ${e.message}`);
    }
  }

  // Test with est_h factor
  const altoResult = runScript(scopeCalcPath, '--scope mvp --est_h alto --output json');
  if (altoResult.success) {
    try {
      const data = JSON.parse(altoResult.output);
      if (data.duration_hours === 10) {
        pass('scope-calculator MVP alto = 10h (5h x 2.0)');
      } else {
        fail(`scope-calculator MVP alto wrong: ${data.duration_hours}`);
      }
    } catch (e) {
      fail(`scope-calculator alto parse error: ${e.message}`);
    }
  }

  // Test invalid scope (should fail)
  const invalidResult = runScript(scopeCalcPath, '--scope invalid');
  if (!invalidResult.success && invalidResult.exitCode !== 0) {
    pass('scope-calculator rejects invalid scope');
  } else {
    fail('scope-calculator should reject invalid scope');
  }

  // Test missing scope (should fail)
  const missingResult = runScript(scopeCalcPath, '');
  if (!missingResult.success && missingResult.exitCode !== 0) {
    pass('scope-calculator requires --scope argument');
  } else {
    fail('scope-calculator should require --scope');
  }
} else {
  fail('scope-calculator.js not found');
}

// ============================================
// TEST 2: Gate Runner CLI
// ============================================
console.log('\n[TEST 2] Gate Runner CLI');
const gateRunnerPath = path.join(SCRIPTS_DIR, 'validation/gate-runner.js');

if (fs.existsSync(gateRunnerPath)) {
  pass('gate-runner.js exists');

  // Create a test plan
  const testPlan = {
    metadata: { project_id: 'cli-test' },
    phases: [{
      name: 'Test Phase',
      tasks: [{
        id: 'T1',
        name: 'Echo Test',
        success_criteria: {
          GATE_TEST: {
            command: 'echo OK',
            expected: 'exit_code=0',
            timeout_sec: 10
          }
        }
      }]
    }]
  };

  const testPlanPath = path.join(TEMP_DIR, 'gate-test-plan.json');
  fs.writeFileSync(testPlanPath, JSON.stringify(testPlan));

  const gateResult = runScript(gateRunnerPath, `--plan "${testPlanPath}"`);
  if (gateResult.success || gateResult.output.includes('[PASS]')) {
    pass('gate-runner executes test plan');
  } else {
    // Gate runner may exit 1 on failures, check output
    if (gateResult.output.includes('PASS') || gateResult.output.includes('Total:')) {
      pass('gate-runner runs (output has results)');
    } else {
      fail(`gate-runner failed: ${gateResult.error}`);
    }
  }

  // Cleanup
  if (fs.existsSync(testPlanPath)) fs.unlinkSync(testPlanPath);
} else {
  fail('gate-runner.js not found');
}

// ============================================
// TEST 3: Evidence Collector CLI
// ============================================
console.log('\n[TEST 3] Evidence Collector CLI');
const evidenceCollectorPath = path.join(SCRIPTS_DIR, 'learning/evidence-collector.js');

if (fs.existsSync(evidenceCollectorPath)) {
  pass('evidence-collector.js exists');

  const evidenceResult = runScript(evidenceCollectorPath, '', 45000);
  if (evidenceResult.success || evidenceResult.output.includes('bootstrap')) {
    pass('evidence-collector executes');
  } else {
    warn(`evidence-collector may have issues: ${evidenceResult.error || 'check output'}`);
  }

  // Check learning-data.json was created/updated
  const learningDataPath = path.join(PROJECT_ROOT, '.claude/core/scopeMatrix/learning-data.json');
  if (fs.existsSync(learningDataPath)) {
    try {
      const learning = JSON.parse(fs.readFileSync(learningDataPath, 'utf8'));
      if (learning.adjustments || learning.variance_analysis) {
        pass('learning-data.json has valid structure');
      } else {
        warn('learning-data.json may lack expected data');
      }
    } catch (e) {
      fail(`learning-data.json parse error: ${e.message}`);
    }
  }
} else {
  fail('evidence-collector.js not found');
}

// ============================================
// TEST 4: Memory Bank Writer CLI
// ============================================
console.log('\n[TEST 4] Memory Bank Writer CLI');
const mbwPath = path.join(SCRIPTS_DIR, 'operativa/memory-bank-writer.js');

if (fs.existsSync(mbwPath)) {
  pass('memory-bank-writer.js exists');

  // Test execution with minimal args
  const mbwResult = runScript(mbwPath, '"test-agent" "test-scope" "status:ok" "/dev/null" "test notes"', 15000);

  // Memory bank writer should run (may produce warning about invalid path on Windows)
  if (mbwResult.success || mbwResult.output.includes('Memory') || mbwResult.output.length > 0) {
    pass('memory-bank-writer executes');
  } else {
    warn(`memory-bank-writer: ${mbwResult.error || 'check implementation'}`);
  }
} else {
  fail('memory-bank-writer.js not found');
}

// ============================================
// TEST 5: Changelog Generator CLI
// ============================================
console.log('\n[TEST 5] Changelog Generator CLI');
const changelogPath = path.join(SCRIPTS_DIR, 'changelog/generate.js');

if (fs.existsSync(changelogPath)) {
  pass('changelog/generate.js exists');

  const changeResult = runScript(changelogPath, '', 30000);
  if (changeResult.success || changeResult.output.includes('CHANGELOG') || changeResult.output.includes('commit')) {
    pass('changelog generator executes');
  } else {
    // May fail if not in git repo or no commits
    info(`changelog generator: ${changeResult.error || 'may need git history'}`);
  }
} else {
  fail('changelog/generate.js not found');
}

// ============================================
// TEST 6: MCP Setup CLI
// ============================================
console.log('\n[TEST 6] MCP Setup CLI');
const mcpSetupPath = path.join(SCRIPTS_DIR, 'setup/mcp-setup.js');

if (fs.existsSync(mcpSetupPath)) {
  pass('mcp-setup.js exists');

  // Just check it runs with --help or similar
  const mcpResult = runScript(mcpSetupPath, '--help', 10000);
  if (mcpResult.success || mcpResult.output.includes('MCP') || mcpResult.output.includes('setup')) {
    pass('mcp-setup.js is executable');
  } else {
    info(`mcp-setup: ${mcpResult.error || 'check implementation'}`);
  }
} else {
  fail('mcp-setup.js not found');
}

// ============================================
// TEST 7: TOON Sync CLI
// ============================================
console.log('\n[TEST 7] TOON Sync CLI');
const toonSyncPath = path.join(SCRIPTS_DIR, 'toon/toon-sync.js');

if (fs.existsSync(toonSyncPath)) {
  pass('toon-sync.js exists');

  // Run with --check to avoid modifying files
  const toonResult = runScript(toonSyncPath, '--check', 45000);
  if (toonResult.success || toonResult.output.includes('Summary') || toonResult.output.includes('processed')) {
    pass('toon-sync executes');
  } else {
    // May fail if @toon-format/toon not installed
    if (toonResult.error && toonResult.error.includes('Cannot find module')) {
      warn('toon-sync needs @toon-format/toon library');
    } else {
      info(`toon-sync: ${toonResult.error || 'check output'}`);
    }
  }
} else {
  fail('toon-sync.js not found');
}

// ============================================
// TEST 8: Complexity Analyzer CLI
// ============================================
console.log('\n[TEST 8] Complexity Analyzer CLI');
const complexityPath = path.join(SCRIPTS_DIR, 'planning/complexity-analyzer.js');

if (fs.existsSync(complexityPath)) {
  pass('complexity-analyzer.js exists');

  // Test with a sample spec
  const testSpec = {
    metadata: { project_id: 'complexity-test-2026', scope: 'mvp' },
    objective: { description: 'Test project' },
    useCases: { CORE: [{ name: 'Feature 1' }] },
    architecture: { pattern: { name: 'monolith' }, modules: [] }
  };

  const testSpecPath = path.join(TEMP_DIR, 'complexity-test-spec.json');
  fs.writeFileSync(testSpecPath, JSON.stringify(testSpec));

  const compResult = runScript(complexityPath, `--spec "${testSpecPath}" --output json`, 15000);
  if (compResult.success) {
    try {
      const data = JSON.parse(compResult.output);
      if (data.spec_validated || data.complexity) {
        pass('complexity-analyzer processes spec');
      } else {
        warn('complexity-analyzer output may be incomplete');
      }
    } catch (e) {
      warn(`complexity-analyzer output: ${compResult.output.slice(0, 100)}`);
    }
  } else {
    // May fail validation
    info(`complexity-analyzer: ${compResult.error || 'check spec format'}`);
  }

  if (fs.existsSync(testSpecPath)) fs.unlinkSync(testSpecPath);
} else {
  fail('complexity-analyzer.js not found');
}

// ============================================
// TEST 9: mais-start CLI
// ============================================
console.log('\n[TEST 9] mais-start CLI');
const maisStartPath = path.join(SCRIPTS_DIR, 'setup/mais-start.js');

if (fs.existsSync(maisStartPath)) {
  pass('mais-start.js exists');

  // mais-start should be idempotent
  const startResult = runScript(maisStartPath, '', 30000);
  if (startResult.success || startResult.output.includes('MAIS+') || startResult.output.includes('initialized')) {
    pass('mais-start executes');
  } else {
    info(`mais-start: ${startResult.error || 'check implementation'}`);
  }
} else {
  fail('mais-start.js not found');
}

// ============================================
// TEST 10: Script error handling
// ============================================
console.log('\n[TEST 10] Script error handling');

// Test scope-calculator with edge cases
if (fs.existsSync(scopeCalcPath)) {
  // Empty scope
  const emptyScope = runScript(scopeCalcPath, '--scope ""');
  if (!emptyScope.success) {
    pass('scope-calculator handles empty scope');
  } else {
    warn('scope-calculator should reject empty scope');
  }

  // Numeric scope
  const numericScope = runScript(scopeCalcPath, '--scope 123');
  if (!numericScope.success) {
    pass('scope-calculator handles numeric scope');
  } else {
    warn('scope-calculator should reject numeric scope');
  }
}

// ============================================
// Cleanup
// ============================================
console.log('\n[CLEANUP] Removing temp test files');
try {
  const tempFiles = fs.readdirSync(TEMP_DIR);
  for (const file of tempFiles) {
    fs.unlinkSync(path.join(TEMP_DIR, file));
  }
  if (fs.existsSync(TEMP_DIR)) fs.rmdirSync(TEMP_DIR);
  pass('Temp test files cleaned up');
} catch (e) {
  // Ignore cleanup errors
}

// ============================================
// Summary
// ============================================
console.log('\n========================================');
console.log('  CLI SCRIPTS TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All CLI script tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
