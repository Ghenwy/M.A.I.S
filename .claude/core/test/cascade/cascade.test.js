#!/usr/bin/env node
/**
 * MAIS+ Framework - Cascade v2.0 Test Suite
 *
 * Tests completos para el sistema de contexto Cascade.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');

// Resolve paths relative to this test file
const CONTEXT_DIR = path.resolve(__dirname, '../../context');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

let passed = 0;
let failed = 0;
let warnings = 0;

function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }
function info(msg) { console.log(`${colors.blue}[INFO]${colors.reset} ${msg}`); }

console.log(colors.cyan + '\n========================================');
console.log('  CASCADE v2.0 - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: Module files exist
console.log('\n[TEST 1] Module files existence');
const requiredFiles = [
  'cascade-config.js',
  'cascade-hook.js',
  'cascade-cache.js',
  'cascade-scoring.js',
  'smart-cascade-provider.js',
  'cascade-test.js',
  'cascade-validate.js',
  'cascade-versioning.js',
  'cascade-search.js',
  'cascade-cache-cleanup.js',
  'index.js'
];

for (const file of requiredFiles) {
  const fullPath = path.join(CONTEXT_DIR, file);
  if (fs.existsSync(fullPath)) {
    pass(`File exists: ${file}`);
  } else {
    fail(`File missing: ${file}`);
  }
}

// Test 2: Config structure
console.log('\n[TEST 2] Config structure validation');
try {
  const configPath = path.join(CONTEXT_DIR, 'cascade-config.js');
  delete require.cache[require.resolve(configPath)];
  const { CASCADE_CONFIG } = require(configPath);

  if (CASCADE_CONFIG.modules && Object.keys(CASCADE_CONFIG.modules).length >= 8) {
    pass(`Modules defined: ${Object.keys(CASCADE_CONFIG.modules).length}`);
  } else {
    fail('Modules section incomplete');
  }

  if (CASCADE_CONFIG.scenarios && Object.keys(CASCADE_CONFIG.scenarios).length >= 6) {
    pass(`Scenarios defined: ${Object.keys(CASCADE_CONFIG.scenarios).length}`);
  } else {
    fail('Scenarios section incomplete');
  }

  if (CASCADE_CONFIG.cache && CASCADE_CONFIG.cache.ttl_by_scenario) {
    pass('Cache TTL configuration present');
  } else {
    warn('Cache TTL configuration missing');
  }
} catch (e) {
  fail(`Config load error: ${e.message}`);
}

// Test 3: Scenario detection
console.log('\n[TEST 3] Scenario detection');
try {
  const hookPath = path.join(CONTEXT_DIR, 'cascade-hook.js');
  delete require.cache[require.resolve(hookPath)];
  const { detectScenario } = require(hookPath);

  const testCases = [
    { trigger: 'tool_call:Task', input: '', expected: 'agent_execution' },
    { trigger: 'session_start', input: '', expected: 'session_start' },
    { trigger: 'user_submit', input: 'quiero testing', expected: 'testing' },
    { trigger: 'user_submit', input: '/mais_executor', expected: 'command_execution' },
    { trigger: 'tool_call:Skill', input: '', expected: 'skill_invocation' }
  ];

  for (const tc of testCases) {
    const result = detectScenario(tc.trigger, tc.input);
    if (result === tc.expected) {
      pass(`detectScenario('${tc.trigger}', '${tc.input}') -> '${result}'`);
    } else {
      fail(`detectScenario('${tc.trigger}', '${tc.input}') -> '${result}' (expected: ${tc.expected})`);
    }
  }
} catch (e) {
  fail(`Scenario detection error: ${e.message}`);
}

// Test 4: Prompt generation
console.log('\n[TEST 4] Prompt generation');
try {
  const hookPath = path.join(CONTEXT_DIR, 'cascade-hook.js');
  delete require.cache[require.resolve(hookPath)];
  const { generateCascadePrompt } = require(hookPath);

  const prompt = generateCascadePrompt('session_start', '');
  if (prompt.includes('CLAUDE CASCADE') && prompt.includes('rules')) {
    pass('Prompt generated correctly for session_start');
  } else {
    fail('Prompt missing expected content');
  }

  if (prompt.includes('.claude/rules/rules.md')) {
    pass('Prompt includes correct file paths');
  } else {
    fail('Prompt missing file paths');
  }
} catch (e) {
  fail(`Prompt generation error: ${e.message}`);
}

// Test 5: Cache functionality
console.log('\n[TEST 5] Cache functionality');
try {
  const cachePath = path.join(CONTEXT_DIR, 'cascade-cache.js');
  delete require.cache[require.resolve(cachePath)];
  const cache = require(cachePath);

  // Test set/get
  cache.set('test_key', { data: 'test_value' }, 'testing');
  const retrieved = cache.get('test_key', 'testing');

  if (retrieved && retrieved.data === 'test_value') {
    pass('Cache set/get works');
  } else {
    fail('Cache set/get failed');
  }

  // Test stats
  const stats = cache.getStats();
  if (typeof stats.size === 'number') {
    pass(`Cache stats available: ${stats.size} entries`);
  } else {
    fail('Cache stats unavailable');
  }

  // Cleanup test key
  cache.delete('test_key');
} catch (e) {
  fail(`Cache error: ${e.message}`);
}

// Test 6: Scoring functionality
console.log('\n[TEST 6] Scoring functionality');
try {
  const scoringPath = path.join(CONTEXT_DIR, 'cascade-scoring.js');
  delete require.cache[require.resolve(scoringPath)];
  const { calculateRelevanceWithMemory, rankModules } = require(scoringPath);

  const scores = calculateRelevanceWithMemory('frontend testing');
  if (scores.skills > 0 || scores.agents > 0) {
    pass(`Scoring works: skills=${scores.skills}, agents=${scores.agents}`);
  } else {
    warn('Scoring returned zero for known keywords');
  }

  const ranking = rankModules(scores);
  if (ranking.length > 0) {
    pass(`Ranking generated: ${ranking.length} modules`);
  } else {
    fail('Ranking empty');
  }
} catch (e) {
  fail(`Scoring error: ${e.message}`);
}

// Test 7: Smart context provider
console.log('\n[TEST 7] Smart context provider');
try {
  const providerPath = path.join(CONTEXT_DIR, 'smart-cascade-provider.js');
  delete require.cache[require.resolve(providerPath)];
  const { getSmartContext, getCacheStats } = require(providerPath);

  // Clear cache first
  const cachePath = path.join(CONTEXT_DIR, 'cascade-cache.js');
  const cache = require(cachePath);
  cache.clear();

  // First call - should compute
  const context1 = getSmartContext('user_submit', 'testing frontend');
  if (context1.source === 'computed') {
    pass('First call computes context');
  } else {
    warn('First call should compute, got: ' + context1.source);
  }

  // Second call - should hit cache
  const context2 = getSmartContext('user_submit', 'testing frontend');
  if (context2.cache_hit === true || context2.source === 'cache') {
    pass('Second call hits cache');
  } else {
    warn('Second call should hit cache');
  }

  // Stats
  const stats = getCacheStats();
  if (stats.size > 0) {
    pass(`Cache has ${stats.size} entries`);
  }
} catch (e) {
  fail(`Smart provider error: ${e.message}`);
}

// Test 8: Module files are valid modules
console.log('\n[TEST 8] Module exports validation');
try {
  const indexPath = path.join(CONTEXT_DIR, 'index.js');
  delete require.cache[require.resolve(indexPath)];
  const cascade = require(indexPath);

  const requiredExports = [
    'CASCADE_CONFIG',
    'generateCascadePrompt',
    'detectScenario',
    'cache',
    'getSmartContext',
    'calculateRelevanceWithMemory'
  ];

  for (const exp of requiredExports) {
    if (cascade[exp]) {
      pass(`Export exists: ${exp}`);
    } else {
      fail(`Export missing: ${exp}`);
    }
  }
} catch (e) {
  fail(`Module exports error: ${e.message}`);
}

// Test 9: Cascade Bridge v2.1 (integrated from verify-all.js)
console.log('\n[TEST 9] Cascade Bridge v2.1 - node_id resolution');
try {
  const bridgePath = path.join(CONTEXT_DIR, 'cascade-bridge.js');
  if (!require('fs').existsSync(bridgePath)) {
    warn('cascade-bridge.js not found (requires Cascade v2.1)');
  } else {
    delete require.cache[require.resolve(bridgePath)];
    const bridge = require(bridgePath);

    const resolutions = [
      ['RULES',            '.claude/rules/rules.md'],
      ['SOT',              '.claude/CLAUDE.md'],
      ['MEMORY-MAIS',      '.claude/Memory/maisMemory.json'],
      ['MEMORY-FRAMEWORK', '.claude/Memory/frameworkMemory.json'],
      ['MEMORY-AGENT',     '.claude/Memory/agentMemory.json']
    ];

    for (const [nodeId, expected] of resolutions) {
      const result = bridge.resolveNodeId(nodeId);
      if (result === expected) {
        pass(`resolveNodeId('${nodeId}') -> '${result}'`);
      } else {
        fail(`resolveNodeId('${nodeId}') expected '${expected}', got '${result}'`);
      }
    }

    // Unknown node must return null (no throw)
    const unknown = bridge.resolveNodeId('TOTALLY_UNKNOWN');
    if (unknown === null) {
      pass('resolveNodeId(UNKNOWN) returns null safely');
    } else {
      fail(`resolveNodeId(UNKNOWN) should return null, got '${unknown}'`);
    }

    // getAllModulePaths must return >= 12 entries
    const allPaths = bridge.getAllModulePaths();
    const pathCount = Object.keys(allPaths).length;
    if (pathCount >= 12) {
      pass(`getAllModulePaths returns ${pathCount} entries (>= 12 required)`);
    } else {
      fail(`getAllModulePaths returned only ${pathCount} entries (expected >= 12)`);
    }

    // NODE_TO_MODULE and MODULE_TO_NODE must be exported
    if (bridge.NODE_TO_MODULE && typeof bridge.NODE_TO_MODULE === 'object') {
      pass('NODE_TO_MODULE map exported');
    } else {
      fail('NODE_TO_MODULE map missing');
    }
    if (bridge.MODULE_TO_NODE && typeof bridge.MODULE_TO_NODE === 'object') {
      pass('MODULE_TO_NODE map exported');
    } else {
      fail('MODULE_TO_NODE map missing');
    }
  }
} catch (e) {
  fail(`Bridge tests error: ${e.message}`);
}

// Test 10: Index.js v2.1 exports
console.log('\n[TEST 10] index.js version + cascadeBridge export (v2.1)');
try {
  const indexPath = path.join(CONTEXT_DIR, 'index.js');
  delete require.cache[require.resolve(indexPath)];
  const cascade = require(indexPath);

  if (cascade.version === '2.1.0') {
    pass(`index.js version = ${cascade.version}`);
  } else {
    warn(`index.js version is '${cascade.version}' (expected 2.1.0 for Cascade v2.1)`);
  }

  if (cascade.cascadeBridge && typeof cascade.cascadeBridge === 'object') {
    pass('cascadeBridge exported from index.js');
    if (typeof cascade.cascadeBridge.resolveNodeId === 'function') {
      pass('cascadeBridge.resolveNodeId is a function');
    } else {
      fail('cascadeBridge.resolveNodeId is not a function');
    }
  } else {
    fail('cascadeBridge not exported from index.js');
  }
} catch (e) {
  fail(`index.js v2.1 export error: ${e.message}`);
}

// Summary
console.log('\n========================================');
console.log('  TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);
console.log('');

if (failed === 0) {
  console.log(colors.green + '[SUCCESS] All tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
