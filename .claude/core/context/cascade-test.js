/**
 * Cascade v2.0 - Testing Framework
 *
 * Automated tests para cascade: verificar files exist,
 * check content syntax, validate scenarios, test hook integration.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0
 */

const fs = require('fs');
const path = require('path');
const { CASCADE_CONFIG } = require('./cascade-config.js');

class CascadeTester {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.passed = 0;
  }

  /**
   * Test 1: File existence
   */
  testFileExistence(config) {
    console.log('\n[TEST 1] Checking file existence...');

    for (const [key, module] of Object.entries(config.modules)) {
      const fullPath = path.resolve(module.path);
      if (!fs.existsSync(fullPath)) {
        this.errors.push(`Module ${key}: File not found: ${module.path}`);
      } else {
        this.passed++;
      }
    }
  }

  /**
   * Test 2: Content validation
   */
  testContentSyntax(config) {
    console.log('\n[TEST 2] Checking content syntax...');

    for (const [key, module] of Object.entries(config.modules)) {
      const fullPath = path.resolve(module.path);
      if (!fs.existsSync(fullPath)) continue;

      const content = fs.readFileSync(fullPath, 'utf8');

      // Check for required sections
      if (content.length < 100) {
        this.warnings.push(`Module ${key}: File suspiciously short (<100 chars)`);
      } else {
        this.passed++;
      }

      // Check for cascade table duplication
      const cascadeTableCount = (content.match(/\|.*Path.*\|/g) || []).length;
      if (cascadeTableCount > 1) {
        this.warnings.push(`Module ${key}: Contains cascade table (${cascadeTableCount} tables). Consider removing.`);
      }
    }
  }

  /**
   * Test 3: Scenario validation
   */
  testScenarios(config) {
    console.log('\n[TEST 3] Checking scenarios...');

    for (const [scenarioName, scenario] of Object.entries(config.scenarios)) {
      if (!scenario.read || scenario.read.length === 0) {
        this.errors.push(`Scenario ${scenarioName}: No modules to read`);
        continue;
      }

      let allValid = true;
      for (const moduleKey of scenario.read || []) {
        if (!config.modules[moduleKey]) {
          this.errors.push(`Scenario ${scenarioName}: References unknown module ${moduleKey}`);
          allValid = false;
        }
      }

      if (allValid) {
        this.passed++;
      }
    }
  }

  /**
   * Test 4: Hook integration
   */
  testHookIntegration() {
    console.log('\n[TEST 4] Checking hook integration...');

    const settingsPath = '.claude/settings.local.json';
    if (!fs.existsSync(settingsPath)) {
      this.warnings.push('settings.local.json not found');
      return;
    }

    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    const settingsStr = JSON.stringify(settings);

    const hasCascadeHook = settingsStr.includes('cascade-hook.js') ||
                           settingsStr.includes('smart-cascade-provider.js');

    if (!hasCascadeHook) {
      this.warnings.push('Cascade hook not integrated in settings.local.json');
    } else {
      this.passed++;
    }
  }

  /**
   * Test 5: Cache functionality
   */
  testCacheFunctionality() {
    console.log('\n[TEST 5] Checking cache functionality...');

    const cachePath = '.claude/Framework/cache/cascade-cache.json';
    const cacheDir = path.dirname(cachePath);

    if (!fs.existsSync(cacheDir)) {
      this.warnings.push(`Cache directory not found: ${cacheDir}`);
      return;
    }

    // Try to load cache module
    try {
      const cache = require('./cascade-cache.js');
      const stats = cache.getStats();
      if (typeof stats.size === 'number') {
        this.passed++;
      }
    } catch (e) {
      this.errors.push(`Cache module error: ${e.message}`);
    }
  }

  /**
   * Test 6: Scoring functionality
   */
  testScoringFunctionality() {
    console.log('\n[TEST 6] Checking scoring functionality...');

    try {
      const scoring = require('./cascade-scoring.js');
      const scores = scoring.calculateRelevanceWithMemory('frontend testing');

      if (scores.skills > 0 || scores.agents > 0) {
        this.passed++;
      } else {
        this.warnings.push('Scoring returned zero for known keywords');
      }
    } catch (e) {
      this.errors.push(`Scoring module error: ${e.message}`);
    }
  }

  /**
   * Test 7: Scenario detection
   */
  testScenarioDetection() {
    console.log('\n[TEST 7] Checking scenario detection...');

    try {
      const { detectScenario } = require('./cascade-hook.js');

      const testCases = [
        { trigger: 'tool_call:Task', input: '', expected: 'agent_execution' },
        { trigger: 'session_start', input: '', expected: 'session_start' },
        { trigger: 'user_submit', input: 'quiero testing', expected: 'testing' }
      ];

      let passed = 0;
      for (const tc of testCases) {
        const result = detectScenario(tc.trigger, tc.input);
        if (result === tc.expected) {
          passed++;
        } else {
          this.warnings.push(`Scenario detection: ${tc.input} returned ${result}, expected ${tc.expected}`);
        }
      }

      if (passed === testCases.length) {
        this.passed++;
      }
    } catch (e) {
      this.errors.push(`Scenario detection error: ${e.message}`);
    }
  }

  /**
   * Run all tests
   */
  runAllTests(config) {
    console.log('========================================');
    console.log('  CASCADE v2.0 - Test Suite');
    console.log('========================================');

    this.testFileExistence(config);
    this.testContentSyntax(config);
    this.testScenarios(config);
    this.testHookIntegration();
    this.testCacheFunctionality();
    this.testScoringFunctionality();
    this.testScenarioDetection();

    console.log('\n========================================');
    console.log('  TEST RESULTS');
    console.log('========================================');
    console.log(`Passed: ${this.passed}`);
    console.log(`Errors: ${this.errors.length}`);
    console.log(`Warnings: ${this.warnings.length}`);

    if (this.errors.length > 0) {
      console.log('\nERRORS:');
      this.errors.forEach(e => console.log(`  [X] ${e}`));
    }

    if (this.warnings.length > 0) {
      console.log('\nWARNINGS:');
      this.warnings.forEach(w => console.log(`  [!] ${w}`));
    }

    const success = this.errors.length === 0;
    console.log(`\nStatus: ${success ? 'PASS' : 'FAIL'}`);

    return {
      success,
      passed: this.passed,
      errors: this.errors,
      warnings: this.warnings
    };
  }
}

// CLI
if (require.main === module) {
  const config = CASCADE_CONFIG;
  const tester = new CascadeTester();
  const result = tester.runAllTests(config);
  process.exit(result.success ? 0 : 1);
}

module.exports = { CascadeTester };
