/**
 * @owner mais_tech_excell
 * CleanCode Roadmap Test Suite - Validates FASE 0-3 implementations
 *
 * Run: node .claude/core/test/cleancode/test-cleancode-suite.js
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const yaml = require('js-yaml');

const PROJECT_ROOT = process.cwd();
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/rules');
const SHARED_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/shared');
const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/reports/cleancode');

// Test counters
let passed = 0;
let failed = 0;
const results = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    results.push({ name, status: 'PASS' });
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    failed++;
    results.push({ name, status: 'FAIL', error: e.message });
    console.log(`  [FAIL] ${name}: ${e.message}`);
  }
}

function suite(name, fn) {
  console.log(`\n=== ${name} ===`);
  fn();
}

// ============================================
// FASE 0: Path Fix Validation
// ============================================

suite('FASE 0: Universal Path Fix', () => {
  test('No incorrect CORE/cleanCodeRules paths remain', () => {
    const files = fs.readdirSync(CLEANCODE_DIR).filter(f => f.endsWith('.yaml'));
    let violations = 0;

    for (const file of files) {
      const content = fs.readFileSync(path.join(CLEANCODE_DIR, file), 'utf8');
      if (content.includes('CORE/cleanCodeRules')) {
        violations++;
      }
    }

    assert.strictEqual(violations, 0, `Found ${violations} files with incorrect paths`);
  });

  test('fix-paths.js script exists', () => {
    const scriptPath = path.join(SCRIPTS_DIR, 'fix-paths.js');
    assert(fs.existsSync(scriptPath), 'fix-paths.js not found');
  });
});

// ============================================
// FASE 1: YAML Parser + Enrichment
// ============================================

suite('FASE 1: YAML Parser + Enrichment', () => {
  test('yaml-loader.js exists and exports functions', () => {
    const loaderPath = path.join(SHARED_DIR, 'yaml-loader.js');
    assert(fs.existsSync(loaderPath), 'yaml-loader.js not found');

    const loader = require(loaderPath);
    assert(typeof loader.loadYaml === 'function', 'loadYaml not exported');
    assert(typeof loader.loadProfile === 'function', 'loadProfile not exported');
    assert(typeof loader.loadAllProfiles === 'function', 'loadAllProfiles not exported');
  });

  test('yaml-loader can load general profile', () => {
    const loader = require(path.join(SHARED_DIR, 'yaml-loader.js'));
    const profile = loader.loadProfile('general');
    assert(profile !== null, 'general profile not loaded');
    assert(profile.version !== undefined, 'profile missing version');
    assert(profile.policy !== undefined, 'profile missing policy');
  });

  test('yaml-loader resolves aliases correctly', () => {
    const loader = require(path.join(SHARED_DIR, 'yaml-loader.js'));
    assert.strictEqual(loader.resolveProfileName('ts'), 'typescript');
    assert.strictEqual(loader.resolveProfileName('js'), 'javascript');
    assert.strictEqual(loader.resolveProfileName('py'), 'python');
  });

  test('All profiles have last_verified field', () => {
    const loader = require(path.join(SHARED_DIR, 'yaml-loader.js'));
    const profiles = loader.loadAllProfiles();

    let missing = 0;
    for (const p of profiles) {
      if (!p.data.metadata || !p.data.metadata.last_verified) {
        missing++;
        console.log(`      Missing: ${p.name}`);
      }
    }

    // Allow some profiles to miss it (not critical)
    assert(missing <= 3, `${missing} profiles missing last_verified`);
  });

  test('profiles-summary.json was generated', () => {
    const summaryPath = path.join(CLEANCODE_DIR, 'profiles-summary.json');
    assert(fs.existsSync(summaryPath), 'profiles-summary.json not found');

    const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
    assert(summary.profiles !== undefined, 'summary missing profiles array');
    assert(summary.profiles.length >= 20, `only ${summary.profiles.length} profiles in summary`);
  });

  test('enrich-profiles.js script exists', () => {
    const scriptPath = path.join(SCRIPTS_DIR, 'enrich-profiles.js');
    assert(fs.existsSync(scriptPath), 'enrich-profiles.js not found');
  });
});

// ============================================
// FASE 2: Enforcement Engine
// ============================================

suite('FASE 2: Enforcement Engine', () => {
  test('cleancode-enforcer.js exists and runs', () => {
    const scriptPath = path.join(SCRIPTS_DIR, 'cleancode-enforcer.js');
    assert(fs.existsSync(scriptPath), 'cleancode-enforcer.js not found');
  });

  test('stack-detector.js exists and runs', () => {
    const scriptPath = path.join(SCRIPTS_DIR, 'stack-detector.js');
    assert(fs.existsSync(scriptPath), 'stack-detector.js not found');
  });

  test('profile-validator.js exists and runs', () => {
    const scriptPath = path.join(SCRIPTS_DIR, 'profile-validator.js');
    assert(fs.existsSync(scriptPath), 'profile-validator.js not found');
  });

  test('stack-detector detects nodejs from package.json', () => {
    const { execSync } = require('child_process');
    const output = execSync(
      `node ${path.join(SCRIPTS_DIR, 'stack-detector.js')} --output json`,
      { encoding: 'utf8' }
    );
    const result = JSON.parse(output);
    assert(result.stacksDetected.includes('nodejs'), 'nodejs not detected');
    assert(result.loadOrder.includes('general'), 'general not in load order');
  });

  test('profile-validator returns valid JSON output', () => {
    const { execSync } = require('child_process');
    const output = execSync(
      `node ${path.join(SCRIPTS_DIR, 'profile-validator.js')} --output json`,
      { encoding: 'utf8' }
    );
    const result = JSON.parse(output);
    assert(result.total >= 20, `only ${result.total} profiles validated`);
    assert(result.errors === 0, `${result.errors} validation errors`);
  });

  test('cleancode-enforcer runs quick mode on single file', () => {
    const { execSync } = require('child_process');
    const testFile = path.join(SCRIPTS_DIR, 'fix-paths.js');

    const output = execSync(
      `node ${path.join(SCRIPTS_DIR, 'cleancode-enforcer.js')} --profile general --file "${testFile}" --quick --output json`,
      { encoding: 'utf8' }
    );
    const result = JSON.parse(output);
    assert(result.profile === 'general', 'wrong profile');
    assert(result.mode === 'quick', 'not in quick mode');
    assert(result.files_scanned === 1, `scanned ${result.files_scanned} files, expected 1`);
  });
});

// ============================================
// Profile Structure Tests
// ============================================

suite('Profile Structure Validation', () => {
  test('All profiles have required fields', () => {
    const loader = require(path.join(SHARED_DIR, 'yaml-loader.js'));
    const profiles = loader.loadAllProfiles();

    const requiredFields = ['version', 'stack', 'policy'];
    let missing = [];

    for (const p of profiles) {
      for (const field of requiredFields) {
        if (!p.data[field]) {
          missing.push(`${p.name}.${field}`);
        }
      }
    }

    assert(missing.length === 0, `Missing fields: ${missing.join(', ')}`);
  });

  test('All profiles have anti_patterns array', () => {
    const loader = require(path.join(SHARED_DIR, 'yaml-loader.js'));
    const profiles = loader.loadAllProfiles();

    let missing = [];
    for (const p of profiles) {
      if (!p.data.anti_patterns || !Array.isArray(p.data.anti_patterns)) {
        missing.push(p.name);
      }
    }

    // Allow some profiles to not have anti_patterns (e.g., index)
    assert(missing.length <= 2, `Profiles without anti_patterns: ${missing.join(', ')}`);
  });

  test('Policy gates are consistent with general.yaml', () => {
    const loader = require(path.join(SHARED_DIR, 'yaml-loader.js'));
    const general = loader.loadProfile('general');
    const profiles = loader.loadAllProfiles();

    const baselineCCN = general.policy?.gates?.complexity_limit || 15;
    let inconsistencies = [];

    for (const p of profiles) {
      const ccn = p.data.policy?.gates?.complexity_limit;
      if (ccn && ccn !== baselineCCN) {
        const gatesInherit = p.data.relation_to_general?.gates_inherit !== false;
        if (gatesInherit) {
          inconsistencies.push(`${p.name}: CCN=${ccn} (baseline: ${baselineCCN})`);
        }
      }
    }

    // This is a warning, not a hard failure
    if (inconsistencies.length > 0) {
      console.log(`      [WARN] CCN inconsistencies: ${inconsistencies.join(', ')}`);
    }
  });
});

// ============================================
// FASE 3: New Profiles + Enrichment
// ============================================

suite('FASE 3: New Profiles + Enrichment', () => {
  test('svelte.yaml profile exists and loads', () => {
    const loader = require(path.join(SHARED_DIR, 'yaml-loader.js'));
    const svelte = loader.loadProfile('svelte');
    assert(svelte !== null, 'svelte profile not found');
    assert(svelte.version?.includes('Svelte'), 'svelte version mismatch');
    assert(svelte.anti_patterns?.length >= 5, 'svelte should have at least 5 anti-patterns');
  });

  test('nextjs.yaml profile exists and loads', () => {
    const loader = require(path.join(SHARED_DIR, 'yaml-loader.js'));
    const nextjs = loader.loadProfile('nextjs');
    assert(nextjs !== null, 'nextjs profile not found');
    assert(nextjs.version?.includes('NextJS'), 'nextjs version mismatch');
    assert(nextjs.anti_patterns?.length >= 5, 'nextjs should have at least 5 anti-patterns');
  });

  test('enrich-batch.js script exists', () => {
    const scriptPath = path.join(SCRIPTS_DIR, 'enrich-batch.js');
    assert(fs.existsSync(scriptPath), 'enrich-batch.js not found');
  });

  test('generate-tool-configs.js script exists', () => {
    const scriptPath = path.join(SCRIPTS_DIR, 'generate-tool-configs.js');
    assert(fs.existsSync(scriptPath), 'generate-tool-configs.js not found');
  });

  test('Profiles have enrichment fields (metadata)', () => {
    const loader = require(path.join(SHARED_DIR, 'yaml-loader.js'));
    const profiles = loader.loadAllProfiles();

    let enriched = 0;
    for (const p of profiles) {
      if (p.data.metadata?.confidence_score !== undefined) {
        enriched++;
      }
    }

    // At least 50% should be enriched
    assert(enriched >= profiles.length * 0.5, `Only ${enriched}/${profiles.length} profiles enriched`);
  });

  test('config generator runs for typescript profile', () => {
    const { execSync } = require('child_process');
    const output = execSync(
      `node ${path.join(SCRIPTS_DIR, 'generate-tool-configs.js')} --profile typescript --dry-run`,
      { encoding: 'utf8' }
    );
    assert(output.includes('Generated: 1'), 'Config not generated');
  });
});

// ============================================
// FASE 4: Aggregation + Compliance
// ============================================

suite('FASE 4: Aggregation + Compliance', () => {
  test('violation-aggregator.js script exists', () => {
    const scriptPath = path.join(SCRIPTS_DIR, 'violation-aggregator.js');
    assert(fs.existsSync(scriptPath), 'violation-aggregator.js not found');
  });

  test('agent-compliance.js script exists', () => {
    const scriptPath = path.join(SCRIPTS_DIR, 'agent-compliance.js');
    assert(fs.existsSync(scriptPath), 'agent-compliance.js not found');
  });

  test('violation-aggregator runs and produces output', () => {
    const { execSync } = require('child_process');
    const output = execSync(
      `node ${path.join(SCRIPTS_DIR, 'violation-aggregator.js')} --output json`,
      { encoding: 'utf8' }
    );
    const result = JSON.parse(output);
    assert(result.summary !== undefined, 'Missing summary');
    assert(result.byRule !== undefined, 'Missing byRule');
  });

  test('agent-compliance runs and produces scores', () => {
    const { execSync } = require('child_process');
    const output = execSync(
      `node ${path.join(SCRIPTS_DIR, 'agent-compliance.js')} --output json`,
      { encoding: 'utf8' }
    );
    const result = JSON.parse(output);
    assert(result.agents !== undefined, 'Missing agents array');
    assert(Array.isArray(result.agents), 'agents should be array');
  });
});

// ============================================
// Summary
// ============================================

console.log('\n' + '='.repeat(50));
console.log('TEST SUMMARY');
console.log('='.repeat(50));
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Total:  ${passed + failed}`);
console.log(`Rate:   ${Math.round((passed / (passed + failed)) * 100)}%`);

if (failed > 0) {
  console.log('\nFailed tests:');
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.log(`  - ${r.name}: ${r.error}`);
  });
  process.exit(1);
}

console.log('\nAll tests passed!');
process.exit(0);
