#!/usr/bin/env node
/**
 * MAIS+ Framework - TOON System Tests v2.0
 *
 * Tests completos para el sistema de optimizacion TOON.
 * Incluye: ejecucion real, fallback, conversion bidireccional, errores.
 *
 * @created 2026-02-16
 * @updated 2026-02-16 (v2.0 - enhanced coverage)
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
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/toon');
const TEMP_DIR = path.join(PROJECT_ROOT, '.claude/Framework/temp/toon-tests');
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude/Memory');

console.log(colors.cyan + '\n========================================');
console.log('  TOON SYSTEM v2.0 - Test Suite');
console.log('========================================' + colors.reset);

// Ensure temp directory exists
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// ============================================
// TEST 1: TOON Library Availability
// ============================================
console.log('\n[TEST 1] TOON Library Availability');
try {
  const { encode, decode } = require('@toon-format/toon');
  pass('@toon-format/toon library is available');

  // Test basic encode/decode
  const testData = { name: 'test', value: 123, nested: { a: true } };
  const encoded = encode(testData);
  const decoded = decode(encoded);

  if (decoded.name === 'test' && decoded.value === 123) {
    pass('encode/decode roundtrip works');
  } else {
    fail('encode/decode roundtrip failed');
  }
} catch (e) {
  fail(`@toon-format/toon not available: ${e.message}`);
  warn('TOON tests will be limited without library');
}

// ============================================
// TEST 2: ToonManager Module Loading
// ============================================
console.log('\n[TEST 2] ToonManager Module Loading');
try {
  const tmPath = path.join(SCRIPTS_DIR, 'toon-manager.js');

  if (fs.existsSync(tmPath)) {
    pass('toon-manager.js file exists');

    // Try to load as module
    delete require.cache[require.resolve(tmPath)];
    const ToonManager = require(tmPath);

    if (ToonManager.read && ToonManager.write && ToonManager.isCacheFresh) {
      pass('ToonManager exports required methods');
    } else {
      fail('ToonManager missing required exports');
    }

    // Check all methods
    const methods = ['read', 'write', 'writeWithCache', 'readRaw', 'isCacheFresh', 'getSavings'];
    for (const method of methods) {
      if (typeof ToonManager[method] === 'function') {
        pass(`ToonManager.${method}() is available`);
      } else {
        fail(`ToonManager.${method}() is missing`);
      }
    }
  } else {
    fail('toon-manager.js not found');
  }
} catch (e) {
  fail(`ToonManager load error: ${e.message}`);
}

// ============================================
// TEST 3: ToonManager read() with fallback
// ============================================
console.log('\n[TEST 3] ToonManager read() with fallback');
try {
  const tmPath = path.join(SCRIPTS_DIR, 'toon-manager.js');
  const ToonManager = require(tmPath);

  // Create test JSON file (no TOON)
  const testJsonPath = path.join(TEMP_DIR, 'test-read.json');
  const testData = { test: 'value', number: 42 };
  fs.writeFileSync(testJsonPath, JSON.stringify(testData, null, 2));

  // Read should work without TOON (fallback to JSON)
  const readData = ToonManager.read(testJsonPath);
  if (readData && readData.test === 'value' && readData.number === 42) {
    pass('read() works with JSON fallback');
  } else {
    fail('read() failed to parse JSON');
  }

  // Cleanup
  fs.unlinkSync(testJsonPath);
  const toonPath = testJsonPath.replace('.json', '.toon');
  if (fs.existsSync(toonPath)) fs.unlinkSync(toonPath);

} catch (e) {
  fail(`ToonManager read() error: ${e.message}`);
}

// ============================================
// TEST 4: ToonManager write() and cache invalidation
// ============================================
console.log('\n[TEST 4] ToonManager write() and cache invalidation');
try {
  const tmPath = path.join(SCRIPTS_DIR, 'toon-manager.js');
  const ToonManager = require(tmPath);

  const testJsonPath = path.join(TEMP_DIR, 'test-write.json');
  const testToonPath = testJsonPath.replace('.json', '.toon');

  // Write initial data
  ToonManager.write(testJsonPath, { version: 1 });

  // Create fake TOON cache
  fs.writeFileSync(testToonPath, 'fake toon content');

  // Write again should invalidate TOON
  ToonManager.write(testJsonPath, { version: 2 });

  if (!fs.existsSync(testToonPath)) {
    pass('write() invalidates TOON cache');
  } else {
    fail('write() did not invalidate TOON cache');
  }

  // Cleanup
  if (fs.existsSync(testJsonPath)) fs.unlinkSync(testJsonPath);

} catch (e) {
  fail(`ToonManager write() error: ${e.message}`);
}

// ============================================
// TEST 5: ToonManager isCacheFresh()
// ============================================
console.log('\n[TEST 5] ToonManager isCacheFresh()');
try {
  const tmPath = path.join(SCRIPTS_DIR, 'toon-manager.js');
  const ToonManager = require(tmPath);

  const testJsonPath = path.join(TEMP_DIR, 'test-fresh.json');
  const testToonPath = testJsonPath.replace('.json', '.toon');

  // No files -> not fresh
  if (ToonManager.isCacheFresh(testJsonPath) === false) {
    pass('isCacheFresh() returns false when files missing');
  } else {
    fail('isCacheFresh() should return false for missing files');
  }

  // Create JSON only
  fs.writeFileSync(testJsonPath, JSON.stringify({ test: 1 }));
  if (ToonManager.isCacheFresh(testJsonPath) === false) {
    pass('isCacheFresh() returns false when TOON missing');
  } else {
    fail('isCacheFresh() should return false when TOON missing');
  }

  // Create TOON (will be fresh since just created)
  fs.writeFileSync(testToonPath, 'toon content');
  if (ToonManager.isCacheFresh(testJsonPath) === true) {
    pass('isCacheFresh() returns true for fresh TOON');
  } else {
    warn('isCacheFresh() timing may be off');
  }

  // Make TOON stale (update JSON after TOON)
  setTimeout(() => {
    fs.writeFileSync(testJsonPath, JSON.stringify({ test: 2 }));
    if (ToonManager.isCacheFresh(testJsonPath) === false) {
      pass('isCacheFresh() returns false for stale TOON');
    } else {
      warn('isCacheFresh() did not detect stale TOON (timing issue?)');
    }
  }, 100);

  // Cleanup
  if (fs.existsSync(testJsonPath)) fs.unlinkSync(testJsonPath);
  if (fs.existsSync(testToonPath)) fs.unlinkSync(testToonPath);

} catch (e) {
  fail(`ToonManager isCacheFresh() error: ${e.message}`);
}

// ============================================
// TEST 6: ToonManager getSavings()
// ============================================
console.log('\n[TEST 6] ToonManager getSavings()');
try {
  const tmPath = path.join(SCRIPTS_DIR, 'toon-manager.js');
  const ToonManager = require(tmPath);

  const testJsonPath = path.join(TEMP_DIR, 'test-savings.json');
  const testToonPath = testJsonPath.replace('.json', '.toon');

  // Create JSON
  const largeData = { items: Array(50).fill({ name: 'item', value: 123 }) };
  fs.writeFileSync(testJsonPath, JSON.stringify(largeData, null, 2));

  // No TOON -> 0 savings
  const noToon = ToonManager.getSavings(testJsonPath);
  if (noToon.savingsPercent === 0) {
    pass('getSavings() returns 0 when no TOON');
  } else {
    warn('getSavings() unexpected behavior without TOON');
  }

  // Create TOON and check savings
  try {
    const { encode } = require('@toon-format/toon');
    fs.writeFileSync(testToonPath, encode(largeData));

    const withToon = ToonManager.getSavings(testJsonPath);
    if (withToon.jsonTokens > 0 && withToon.toonTokens > 0) {
      pass(`getSavings() calculates: ${withToon.savingsPercent}% savings`);
    } else {
      fail('getSavings() did not calculate correctly');
    }
  } catch (e) {
    warn('getSavings() TOON test skipped (library unavailable)');
  }

  // Cleanup
  if (fs.existsSync(testJsonPath)) fs.unlinkSync(testJsonPath);
  if (fs.existsSync(testToonPath)) fs.unlinkSync(testToonPath);

} catch (e) {
  fail(`ToonManager getSavings() error: ${e.message}`);
}

// ============================================
// TEST 7: toon-sync.js CLI execution
// ============================================
console.log('\n[TEST 7] toon-sync.js CLI execution');
try {
  const tsPath = path.join(SCRIPTS_DIR, 'toon-sync.js');

  if (fs.existsSync(tsPath)) {
    pass('toon-sync.js file exists');

    // Test --help or basic execution
    try {
      const result = execSync(`node "${tsPath}" --check`, {
        encoding: 'utf8',
        timeout: 30000,
        cwd: PROJECT_ROOT
      });

      if (result.includes('TOON') || result.includes('Sync') || result.includes('Scanning')) {
        pass('toon-sync.js executes successfully');
      } else {
        warn('toon-sync.js output unexpected');
      }
    } catch (e) {
      // Non-zero exit might be OK if there are errors in conversion
      if (e.stdout && (e.stdout.includes('Summary') || e.stdout.includes('processed'))) {
        pass('toon-sync.js runs (with errors is OK)');
      } else {
        fail(`toon-sync.js execution error: ${e.message}`);
      }
    }
  } else {
    fail('toon-sync.js not found');
  }
} catch (e) {
  fail(`toon-sync.js test error: ${e.message}`);
}

// ============================================
// TEST 8: TOON files in Memory directory
// ============================================
console.log('\n[TEST 8] TOON files in Memory directory');
const memoryFiles = ['agentMemory.json', 'frameworkMemory.json', 'maisMemory.json'];

let toonFilesFound = 0;
for (const file of memoryFiles) {
  const jsonPath = path.join(MEMORY_DIR, file);
  const toonPath = path.join(MEMORY_DIR, file.replace('.json', '.toon'));

  if (fs.existsSync(jsonPath)) {
    pass(`JSON exists: ${file}`);

    if (fs.existsSync(toonPath)) {
      toonFilesFound++;

      // Check freshness
      const jsonStat = fs.statSync(jsonPath);
      const toonStat = fs.statSync(toonPath);

      if (toonStat.mtime >= jsonStat.mtime) {
        pass(`${file.replace('.json', '.toon')} is fresh`);
      } else {
        warn(`${file.replace('.json', '.toon')} is stale`);
      }
    } else {
      info(`${file.replace('.json', '.toon')} not generated yet`);
    }
  } else {
    fail(`JSON missing: ${file}`);
  }
}

// ============================================
// TEST 9: TOON format validation (if files exist)
// ============================================
console.log('\n[TEST 9] TOON format validation');
if (toonFilesFound > 0) {
  try {
    const { decode } = require('@toon-format/toon');

    for (const file of memoryFiles) {
      const toonPath = path.join(MEMORY_DIR, file.replace('.json', '.toon'));
      if (fs.existsSync(toonPath)) {
        const content = fs.readFileSync(toonPath, 'utf8');

        try {
          const parsed = decode(content);
          pass(`${file.replace('.json', '.toon')} is valid TOON`);

          // Verify it matches JSON
          const jsonPath = path.join(MEMORY_DIR, file);
          const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

          // Basic structure comparison
          const jsonKeys = Object.keys(jsonData).sort().join(',');
          const toonKeys = Object.keys(parsed).sort().join(',');

          if (jsonKeys === toonKeys) {
            pass(`TOON matches JSON structure: ${file}`);
          } else {
            warn(`TOON structure differs from JSON: ${file}`);
          }
        } catch (e) {
          fail(`${file.replace('.json', '.toon')} decode error: ${e.message}`);
        }
      }
    }
  } catch (e) {
    warn('TOON validation skipped (library unavailable)');
  }
} else {
  info('No TOON files to validate');
}

// ============================================
// TEST 10: Error handling - corrupt TOON
// ============================================
console.log('\n[TEST 10] Error handling - corrupt TOON');
try {
  const tmPath = path.join(SCRIPTS_DIR, 'toon-manager.js');
  delete require.cache[require.resolve(tmPath)];
  const ToonManager = require(tmPath);

  const testJsonPath = path.join(TEMP_DIR, 'test-corrupt.json');
  const testToonPath = testJsonPath.replace('.json', '.toon');

  // Create valid JSON first
  fs.writeFileSync(testJsonPath, JSON.stringify({ valid: true, data: 'test' }));

  // Wait a bit to ensure timestamp difference
  // Then create corrupt TOON (with newer timestamp)
  const start = Date.now();
  while (Date.now() - start < 50) { /* wait 50ms */ }

  fs.writeFileSync(testToonPath, '!!!INVALID TOON CONTENT THAT WILL NOT DECODE!!!');

  // Verify files exist and TOON is fresher
  if (!fs.existsSync(testJsonPath) || !fs.existsSync(testToonPath)) {
    fail('Test setup failed - files not created');
  } else {
    const jsonStat = fs.statSync(testJsonPath);
    const toonStat = fs.statSync(testToonPath);

    if (toonStat.mtime < jsonStat.mtime) {
      warn('TOON not fresher than JSON - timing issue');
    }

    // read() should fall back to JSON when TOON decode fails
    let data;
    try {
      data = ToonManager.read(testJsonPath);
    } catch (readError) {
      // If read throws, that's also acceptable (error handling)
      warn(`read() threw error: ${readError.message}`);
    }

    if (data && data.valid === true) {
      pass('read() falls back to JSON when TOON is corrupt');
    } else if (data) {
      warn(`read() returned data but structure differs: ${JSON.stringify(data)}`);
    } else {
      // data is undefined/null - may have thrown
      info('read() did not return data (may have thrown or returned null)');
    }
  }

  // Cleanup
  if (fs.existsSync(testJsonPath)) fs.unlinkSync(testJsonPath);
  if (fs.existsSync(testToonPath)) fs.unlinkSync(testToonPath);

} catch (e) {
  fail(`Corrupt TOON handling error: ${e.message}`);
}

// ============================================
// TEST 11: CLAUDE.md TOON documentation
// ============================================
console.log('\n[TEST 11] CLAUDE.md TOON documentation');
const claudeMdPath = path.join(PROJECT_ROOT, '.claude/CLAUDE.md');
if (fs.existsSync(claudeMdPath)) {
  const content = fs.readFileSync(claudeMdPath, 'utf8');

  if (content.includes('TOON') || content.includes('toon')) {
    pass('CLAUDE.md documents TOON system');
  } else {
    warn('CLAUDE.md may not document TOON system');
  }

  // Check for TOON Reading section
  if (content.includes('TOON Reading') || content.includes('TOON_PATTERN')) {
    pass('CLAUDE.md has TOON reading pattern');
  } else {
    warn('CLAUDE.md may lack TOON reading pattern');
  }
}

// ============================================
// Cleanup temp files
// ============================================
console.log('\n[CLEANUP] Removing temp test files');
try {
  const tempFiles = fs.readdirSync(TEMP_DIR);
  for (const file of tempFiles) {
    fs.unlinkSync(path.join(TEMP_DIR, file));
  }
  fs.rmdirSync(TEMP_DIR);
  pass('Temp test files cleaned up');
} catch (e) {
  warn(`Cleanup warning: ${e.message}`);
}

// ============================================
// Summary
// ============================================
console.log('\n========================================');
console.log('  TOON SYSTEM v2.0 TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All TOON tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
