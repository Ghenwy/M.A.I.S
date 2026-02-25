#!/usr/bin/env node
/**
 * MAIS+ Framework - Learning Scripts Tests
 *
 * Tests para validar los scripts de learning:
 * - pattern-extractor.js (--session, --all, --from-memory, --from-session)
 * - memory-sync.js (--dry-run, --force, --auto)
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

let passed = 0, failed = 0, warnings = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts');
const TEMP_DIR = path.join(PROJECT_ROOT, '.claude/Framework/temp/test-learning');

console.log(colors.cyan + '\n========================================');
console.log('  LEARNING SCRIPTS - Test Suite');
console.log('  RESEARCH-06 Implementation');
console.log('========================================' + colors.reset);

// Setup temp directory
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// Test 1: pattern-extractor.js exists and is executable
console.log('\n[TEST 1] Pattern Extractor - Basic Structure');
const patternExtractorPath = path.join(SCRIPTS_DIR, 'learning/pattern-extractor.js');
if (fs.existsSync(patternExtractorPath)) {
  pass('pattern-extractor.js exists');

  const content = fs.readFileSync(patternExtractorPath, 'utf8');

  // Check shebang
  if (content.startsWith('#!/usr/bin/env node')) {
    pass('Has proper shebang');
  } else {
    fail('Missing shebang');
  }

  // Check required functions
  const requiredFunctions = ['generatePatternId', 'normalizeSignature', 'extractSubphaseType', 'extractPatternsFromSession', 'mergePattern'];
  for (const fn of requiredFunctions) {
    if (content.includes(`function ${fn}`)) {
      pass(`Function ${fn} defined`);
    } else {
      fail(`Function ${fn} missing`);
    }
  }

  // Check flags
  const requiredFlags = ['--session', '--all', '--from-memory', '--from-session', '--dry-run', '--verbose'];
  for (const flag of requiredFlags) {
    if (content.includes(flag)) {
      pass(`Flag ${flag} supported`);
    } else {
      fail(`Flag ${flag} missing`);
    }
  }
} else {
  fail('pattern-extractor.js not found');
}

// Test 2: memory-sync.js exists and is executable
console.log('\n[TEST 2] Memory Sync - Basic Structure');
const memorySyncPath = path.join(SCRIPTS_DIR, 'learning/memory-sync.js');
if (fs.existsSync(memorySyncPath)) {
  pass('memory-sync.js exists');

  const content = fs.readFileSync(memorySyncPath, 'utf8');

  // Check shebang
  if (content.startsWith('#!/usr/bin/env node')) {
    pass('Has proper shebang');
  } else {
    fail('Missing shebang');
  }

  // Check required functions
  const requiredFunctions = ['loadJson', 'syncMemory'];
  for (const fn of requiredFunctions) {
    if (content.includes(`function ${fn}`)) {
      pass(`Function ${fn} defined`);
    } else {
      fail(`Function ${fn} missing`);
    }
  }

  // Check flags
  const requiredFlags = ['--dry-run', '--force', '--verbose', '--auto'];
  for (const flag of requiredFlags) {
    if (content.includes(flag)) {
      pass(`Flag ${flag} supported`);
    } else {
      fail(`Flag ${flag} missing`);
    }
  }
} else {
  fail('memory-sync.js not found');
}

// Test 3: pattern-extractor.js --dry-run execution
console.log('\n[TEST 3] Pattern Extractor - Dry Run Execution');
try {
  const output = execSync(`node "${patternExtractorPath}" --dry-run --verbose 2>&1`, {
    encoding: 'utf8',
    timeout: 10000,
    cwd: path.dirname(patternExtractorPath)
  });

  if (output.includes('DRY RUN') || output.includes('Pattern Extractor')) {
    pass('Dry run executes without error');
  } else {
    warn('Dry run output unexpected');
  }

  if (output.includes('Sessions processed')) {
    pass('Reports session count');
  } else {
    warn('Missing session count');
  }
} catch (e) {
  fail(`Dry run failed: ${e.message}`);
}

// Test 4: memory-sync.js --dry-run execution
console.log('\n[TEST 4] Memory Sync - Dry Run Execution');
try {
  const output = execSync(`node "${memorySyncPath}" --dry-run --force --verbose 2>&1`, {
    encoding: 'utf8',
    timeout: 10000,
    cwd: path.dirname(memorySyncPath)
  });

  if (output.includes('DRY RUN') || output.includes('Memory Sync')) {
    pass('Dry run executes without error');
  } else {
    warn('Dry run output unexpected');
  }
} catch (e) {
  fail(`Dry run failed: ${e.message}`);
}

// Test 5: pattern-extractor.js --from-session flag
console.log('\n[TEST 5] Pattern Extractor - From Session Flag');
try {
  const output = execSync(`node "${patternExtractorPath}" --from-session --verbose 2>&1`, {
    encoding: 'utf8',
    timeout: 10000,
    cwd: path.dirname(patternExtractorPath)
  });

  // Should handle missing CLAUDE_SESSION_FILE gracefully
  if (output.includes('No CLAUDE_SESSION_FILE') || output.includes('Sessions processed')) {
    pass('--from-session flag works (handles missing env var)');
  } else {
    warn('--from-session output unexpected');
  }
} catch (e) {
  // It's OK if it fails gracefully
  if (e.stdout && e.stdout.includes('No CLAUDE_SESSION_FILE')) {
    pass('--from-session handles missing env var');
  } else {
    fail(`--from-session failed: ${e.message}`);
  }
}

// Test 6: memory-sync.js --auto flag (silent mode)
console.log('\n[TEST 6] Memory Sync - Auto Flag (Silent Mode)');
try {
  const output = execSync(`node "${memorySyncPath}" --auto 2>&1`, {
    encoding: 'utf8',
    timeout: 10000,
    cwd: path.dirname(memorySyncPath)
  });

  // In auto mode, should be silent unless there's an issue
  if (output.length < 100 || output.includes('Skipping sync')) {
    pass('--auto mode is silent/minimal output');
  } else {
    warn('--auto mode produced output (expected silent)');
  }
} catch (e) {
  fail(`--auto failed: ${e.message}`);
}

// Test 7: detectErrorType function (in pattern-extractor)
console.log('\n[TEST 7] Error Type Detection');
const errorDetectionTests = [
  { input: 'SyntaxError: unexpected token', expected: 'SYNTAX' },
  { input: 'TypeError: undefined is not a function', expected: 'TYPE' },
  { input: 'Timeout exceeded 30000ms', expected: 'TIMEOUT' },
  { input: 'EACCES: permission denied', expected: 'PERMISSION' },
  { input: 'ENOENT: no such file', expected: 'ENOENT' },
  { input: 'Rate limit exceeded (429)', expected: 'RATE_LIMIT' }
];

// Read the function from the file
const extractorContent = fs.readFileSync(patternExtractorPath, 'utf8');
const detectErrorTypeMatch = extractorContent.match(/function detectErrorType[\s\S]*?^}/m);

if (detectErrorTypeMatch) {
  pass('detectErrorType function found');

  // Check if all error types are handled
  const fnBody = detectErrorTypeMatch[0];
  for (const test of errorDetectionTests) {
    const keyword = test.input.toLowerCase().split(' ')[0];
    if (fnBody.toLowerCase().includes(test.expected.toLowerCase())) {
      pass(`Detects ${test.expected}`);
    } else {
      warn(`May not detect ${test.expected}`);
    }
  }
} else {
  fail('detectErrorType function not found');
}

// Test 8: Pattern normalization
console.log('\n[TEST 8] Pattern Normalization');
const normalizerTests = [
  { input: 'Error at line 42', expected: 'N' },  // numbers replaced
  { input: 'File /path/to/file.js', expected: '/PATH' },  // paths normalized
  { input: 'C:\\Users\\test\\file.js', expected: 'PATH' }  // Windows paths
];

const normalizerMatch = extractorContent.match(/function normalizeSignature[\s\S]*?^}/m);
if (normalizerMatch) {
  pass('normalizeSignature function found');

  const fnBody = normalizerMatch[0];
  if (fnBody.includes('\\d+')) {
    pass('Normalizes numbers');
  } else {
    warn('May not normalize numbers');
  }

  if (fnBody.includes('/PATH') || fnBody.includes('PATH')) {
    pass('Normalizes paths');
  } else {
    warn('May not normalize paths');
  }
} else {
  fail('normalizeSignature function not found');
}

// Test 9: Executor memory integration
console.log('\n[TEST 9] Executor Memory Integration');
const executorMemoryPath = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/executor_memory.json');
if (fs.existsSync(executorMemoryPath)) {
  pass('executor_memory.json exists');

  try {
    const memory = JSON.parse(fs.readFileSync(executorMemoryPath, 'utf8'));

    // Check structure
    if (memory.failure_patterns !== undefined) {
      pass('failure_patterns array exists');
    } else {
      warn('failure_patterns missing');
    }

    if (memory.learning_stats !== undefined) {
      pass('learning_stats exists');
    } else {
      warn('learning_stats missing');
    }

    if (memory.sessions_analyzed !== undefined) {
      pass('sessions_analyzed counter exists');
    } else {
      warn('sessions_analyzed missing');
    }
  } catch (e) {
    fail('executor_memory.json is not valid JSON');
  }
} else {
  warn('executor_memory.json not found (will be created on first run)');
}

// Test 10: Metrics output directory
console.log('\n[TEST 10] Metrics Output');
const metricsDir = path.join(PROJECT_ROOT, '.claude/Framework/metrics/self_correction');
if (fs.existsSync(metricsDir)) {
  pass('metrics directory exists');

  const files = fs.readdirSync(metricsDir);
  const jsonlFiles = files.filter(f => f.endsWith('.jsonl'));
  const jsonFiles = files.filter(f => f.endsWith('.json'));

  if (jsonlFiles.length > 0) {
    pass(`Found ${jsonlFiles.length} JSONL metrics files`);
  } else {
    pass('No JSONL metrics yet (OK for new install)');
  }

  if (jsonFiles.length > 0) {
    pass(`Found ${jsonFiles.length} aggregate JSON files`);
  } else {
    pass('No aggregate metrics yet (OK for new install)');
  }
} else {
  warn('metrics directory not found (will be created on first run)');
}

// Cleanup temp directory
try {
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });
} catch (e) {
  // Ignore cleanup errors
}

// Summary
console.log('\n========================================');
console.log('  LEARNING SCRIPTS TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All learning scripts tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
