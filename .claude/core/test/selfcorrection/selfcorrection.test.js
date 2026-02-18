#!/usr/bin/env node
/**
 * MAIS+ Framework - Self-Correction System Tests
 *
 * Tests para validar el sistema de auto-corrección (RESEARCH-06).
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
const TEMPLATES_DIR = path.join(PROJECT_ROOT, '.claude/core/templates/shared');
const RESEARCH_DIR = path.join(PROJECT_ROOT, '.claude/Framework/docs/research');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts');

console.log(colors.cyan + '\n========================================');
console.log('  SELF-CORRECTION SYSTEM - Test Suite');
console.log('  RESEARCH-06 Implementation');
console.log('========================================' + colors.reset);

// Test 1: Error Classifier (GAP-006)
console.log('\n[TEST 1] Error Classifier (GAP-006)');
const classifierPath = path.join(TEMPLATES_DIR, 'error_classifier.json');
if (fs.existsSync(classifierPath)) {
  pass('error_classifier.json exists');

  try {
    const classifier = JSON.parse(fs.readFileSync(classifierPath, 'utf8'));

    // Validate error types
    const requiredTypes = ['SYNTAX', 'TYPE', 'RUNTIME', 'CONTRACT', 'TIMEOUT', 'RATE_LIMIT', 'FATAL'];
    let typesFound = 0;
    for (const type of requiredTypes) {
      if (classifier.error_types && classifier.error_types[type]) {
        typesFound++;
      }
    }

    if (typesFound >= requiredTypes.length) {
      pass(`All ${requiredTypes.length} error types defined`);
    } else {
      warn(`Only ${typesFound}/${requiredTypes.length} error types found`);
    }

    // Validate severity levels
    if (classifier.severity_levels) {
      pass('Severity levels defined');
    } else {
      fail('Severity levels missing');
    }

    // Validate backoff strategies
    if (classifier.backoff_strategies) {
      pass('Backoff strategies defined');
    } else {
      fail('Backoff strategies missing');
    }

    // Validate default classification
    if (classifier.default_classification) {
      pass('Default classification defined');
    } else {
      warn('Default classification missing');
    }
  } catch (e) {
    fail('error_classifier.json is not valid JSON');
  }
} else {
  fail('error_classifier.json not found');
}

// Test 2: Self-Correction Engine (GAP-007)
console.log('\n[TEST 2] Self-Correction Engine (GAP-007)');
const enginePath = path.join(TEMPLATES_DIR, 'self_correction_engine.md');
if (fs.existsSync(enginePath)) {
  pass('self_correction_engine.md exists');

  const engineContent = fs.readFileSync(enginePath, 'utf8');

  // Validate protocol SC0-SC9
  const protocols = ['SC0', 'SC1', 'SC2', 'SC3', 'SC4', 'SC5', 'SC6', 'SC7', 'SC8', 'SC9'];
  let protocolsFound = 0;
  for (const protocol of protocols) {
    if (engineContent.includes(protocol)) {
      protocolsFound++;
    }
  }

  if (protocolsFound >= 10) {
    pass('All SC0-SC9 protocols referenced');
  } else {
    warn(`Only ${protocolsFound}/10 protocols found`);
  }

  // Validate key components
  if (engineContent.includes('Convergence') && engineContent.includes('Rollback')) {
    pass('Convergence and Rollback defined');
  } else {
    fail('Missing Convergence or Rollback');
  }

  // Validate error codes
  if (engineContent.includes('SC-MAX-ITERATIONS') && engineContent.includes('SC-FATAL-ERROR')) {
    pass('Error codes defined');
  } else {
    warn('Some error codes may be missing');
  }
} else {
  fail('self_correction_engine.md not found');
}

// Test 3: Convergence Config (GAP-009)
console.log('\n[TEST 3] Convergence Config (GAP-009)');
const convergencePath = path.join(TEMPLATES_DIR, 'convergence_config.json');
if (fs.existsSync(convergencePath)) {
  pass('convergence_config.json exists');

  try {
    const config = JSON.parse(fs.readFileSync(convergencePath, 'utf8'));

    // Validate stop conditions
    const requiredConditions = ['same_error_twice', 'error_gets_worse', 'max_iterations', 'max_time_ms'];
    let conditionsFound = 0;
    for (const cond of requiredConditions) {
      if (config.stop_conditions && config.stop_conditions[cond]) {
        conditionsFound++;
      }
    }

    if (conditionsFound >= requiredConditions.length) {
      pass(`All ${requiredConditions.length} stop conditions defined`);
    } else {
      warn(`Only ${conditionsFound}/${requiredConditions.length} stop conditions found`);
    }

    // Validate rollback triggers
    if (config.rollback_triggers && config.rollback_triggers.length > 0) {
      pass(`Rollback triggers defined (${config.rollback_triggers.length})`);
    } else {
      fail('Rollback triggers missing');
    }

    // Validate escalation triggers
    if (config.escalation_triggers && config.escalation_triggers.length > 0) {
      pass(`Escalation triggers defined (${config.escalation_triggers.length})`);
    } else {
      fail('Escalation triggers missing');
    }

    // Validate checkpoint policy
    if (config.checkpoint_policy) {
      pass('Checkpoint policy defined');
    } else {
      warn('Checkpoint policy missing');
    }
  } catch (e) {
    fail('convergence_config.json is not valid JSON');
  }
} else {
  fail('convergence_config.json not found');
}

// Test 4: Metrics Schema (GAP-010)
console.log('\n[TEST 4] Metrics Schema (GAP-010)');
const metricsPath = path.join(TEMPLATES_DIR, 'metrics_schema.json');
if (fs.existsSync(metricsPath)) {
  pass('metrics_schema.json exists');

  try {
    const schema = JSON.parse(fs.readFileSync(metricsPath, 'utf8'));

    // Validate targets
    const requiredTargets = [
      'correction_success_rate',
      'first_iteration_fix_rate',
      'average_iterations',
      'escalation_rate',
      'regression_rate',
      'time_to_correction'
    ];
    let targetsFound = 0;
    for (const target of requiredTargets) {
      if (schema.targets && schema.targets[target]) {
        targetsFound++;
      }
    }

    if (targetsFound >= requiredTargets.length) {
      pass(`All ${requiredTargets.length} metric targets defined`);
    } else {
      warn(`Only ${targetsFound}/${requiredTargets.length} targets found`);
    }

    // Validate session metrics
    if (schema.session_metrics && schema.session_metrics.required) {
      pass('Session metrics schema defined');
    } else {
      fail('Session metrics schema missing');
    }

    // Validate collection config
    if (schema.collection) {
      pass('Collection config defined');
    } else {
      warn('Collection config missing');
    }
  } catch (e) {
    fail('metrics_schema.json is not valid JSON');
  }
} else {
  fail('metrics_schema.json not found');
}

// Test 5: Learning Scripts (GAP-011)
console.log('\n[TEST 5] Learning Scripts (GAP-011)');
const scripts = [
  { name: 'pattern-extractor.js', path: 'learning/pattern-extractor.js' },
  { name: 'memory-sync.js', path: 'learning/memory-sync.js' },
  { name: 'correction-metrics.js', path: 'metrics/correction-metrics.js' }
];

for (const script of scripts) {
  const scriptPath = path.join(SCRIPTS_DIR, script.path);
  if (fs.existsSync(scriptPath)) {
    pass(`${script.name} exists`);

    // Check for proper shebang
    const content = fs.readFileSync(scriptPath, 'utf8');
    if (content.startsWith('#!/usr/bin/env node')) {
      pass(`  - ${script.name} has proper shebang`);
    } else {
      warn(`  - ${script.name} missing shebang`);
    }

    // Check for basic structure
    if (content.includes('PROJECT_ROOT') && content.includes('fs.')) {
      pass(`  - ${script.name} has valid structure`);
    } else {
      warn(`  - ${script.name} may have structural issues`);
    }
  } else {
    fail(`${script.name} not found`);
  }
}

// Test 6: Research Documents
console.log('\n[TEST 6] Research Documents');
const researchDocs = [
  'RESEARCH-06-Self-Correction-System.md',
  'RESEARCH-06-GAP006-error-classifier.md',
  'RESEARCH-06-GAP007-self-correction-engine.md',
  'RESEARCH-06-GAP008-learning-loop.md',
  'RESEARCH-06-GAP009-010-011-convergence-metrics-scripts.md'
];

for (const doc of researchDocs) {
  const docPath = path.join(RESEARCH_DIR, doc);
  if (fs.existsSync(docPath)) {
    pass(`${doc} exists`);
  } else {
    fail(`${doc} not found`);
  }
}

// Test 7: Executor Memory v2
console.log('\n[TEST 7] Executor Memory v2');
const memoryPath = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/executor_memory_v2.json');
if (fs.existsSync(memoryPath)) {
  pass('executor_memory_v2.json exists');

  try {
    const memory = JSON.parse(fs.readFileSync(memoryPath, 'utf8'));

    // Check for learning stats
    if (memory.learning_stats) {
      pass('Learning stats structure present');
    } else {
      warn('Learning stats missing');
    }

    // Check for pattern schema documentation
    if (memory._pattern_schema) {
      pass('Pattern schema documented');
    } else {
      warn('Pattern schema not documented');
    }

    // Check for convergence stats
    if (memory.convergence_stats) {
      pass('Convergence stats structure present');
    } else {
      warn('Convergence stats missing');
    }
  } catch (e) {
    fail('executor_memory_v2.json is not valid JSON');
  }
} else {
  fail('executor_memory_v2.json not found');
}

// Test 8: Integration with existing commands
console.log('\n[TEST 8] Integration with existing commands');
const commandsToCheck = [
  { name: 'mais_executor.md', keyword: 'self_healing' },
  { name: 'mais_dev_team.md', keyword: 'retry' },
  { name: 'mais_fixer.md', keyword: 'fix' }
];

for (const cmd of commandsToCheck) {
  const cmdPath = path.join(PROJECT_ROOT, '.claude/commands', cmd.name);
  if (fs.existsSync(cmdPath)) {
    const content = fs.readFileSync(cmdPath, 'utf8').toLowerCase();
    if (content.includes(cmd.keyword)) {
      pass(`${cmd.name} has ${cmd.keyword} reference`);
    } else {
      warn(`${cmd.name} may not reference ${cmd.keyword}`);
    }
  } else {
    fail(`${cmd.name} not found`);
  }
}

// Test 9: Shared templates directory
console.log('\n[TEST 9] Shared templates directory');
if (fs.existsSync(TEMPLATES_DIR)) {
  pass('shared templates directory exists');

  const files = fs.readdirSync(TEMPLATES_DIR).filter(f => f.endsWith('.json') || f.endsWith('.md'));
  if (files.length >= 3) {
    pass(`Found ${files.length} shared template files`);
  } else {
    warn(`Only ${files.length} shared template files`);
  }
} else {
  fail('shared templates directory not found');
}

// Test 10: Metrics output directory
console.log('\n[TEST 10] Metrics output directory');
const metricsDir = path.join(PROJECT_ROOT, '.claude/Framework/metrics/self_correction');
if (fs.existsSync(metricsDir)) {
  pass('metrics output directory exists');
} else {
  warn('metrics output directory not found (will be created on first run)');
}

// Summary
console.log('\n========================================');
console.log('  SELF-CORRECTION SYSTEM TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All self-correction tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
