#!/usr/bin/env node
/**
 * MAIS+ Framework - TOON System Tests
 *
 * Tests para el sistema de optimizacion TOON (Token-Optimized Object Notation).
 *
 * @created 2026-02-16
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
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/toon');

console.log(colors.cyan + '\n========================================');
console.log('  TOON SYSTEM - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: TOON scripts existence
console.log('\n[TEST 1] TOON scripts existence');
const toonScripts = ['toon-manager.js', 'toon-sync.js'];

for (const script of toonScripts) {
  const scriptPath = path.join(SCRIPTS_DIR, script);
  if (fs.existsSync(scriptPath)) {
    pass(`Script exists: ${script}`);
  } else {
    fail(`Script missing: ${script}`);
  }
}

// Test 2: toon-manager.js functionality
console.log('\n[TEST 2] toon-manager.js functionality');
try {
  const tmPath = path.join(SCRIPTS_DIR, 'toon-manager.js');

  if (fs.existsSync(tmPath)) {
    const content = fs.readFileSync(tmPath, 'utf8');

    const checks = [
      { name: 'File reading', pattern: /readFileSync|fs\.read/ },
      { name: 'File writing', pattern: /writeFileSync|fs\.write/ },
      { name: 'JSON handling', pattern: /JSON\.stringify|JSON\.parse/ },
      { name: 'TOON conversion', pattern: /toon|TOON/i },
      { name: 'Compression logic', pattern: /compress|minif/i }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`toon-manager has: ${check.name}`);
      } else {
        warn(`toon-manager may lack: ${check.name}`);
      }
    }
  } else {
    fail('toon-manager.js not found');
  }
} catch (e) {
  fail(`toon-manager check error: ${e.message}`);
}

// Test 3: toon-sync.js functionality
console.log('\n[TEST 3] toon-sync.js functionality');
try {
  const tsPath = path.join(SCRIPTS_DIR, 'toon-sync.js');

  if (fs.existsSync(tsPath)) {
    const content = fs.readFileSync(tsPath, 'utf8');

    const checks = [
      { name: 'Synchronization logic', pattern: /sync|Sync/ },
      { name: 'File watching', pattern: /watch|fs\.watch/ },
      { name: 'Timestamp checking', pattern: /mtime|timestamp/i },
      { name: 'JSON handling', pattern: /JSON/ }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`toon-sync has: ${check.name}`);
      } else {
        warn(`toon-sync may lack: ${check.name}`);
      }
    }
  } else {
    fail('toon-sync.js not found');
  }
} catch (e) {
  fail(`toon-sync check error: ${e.message}`);
}

// Test 4: TOON files in Memory directory
console.log('\n[TEST 4] TOON files in Memory');
const memoryDir = path.join(PROJECT_ROOT, '.claude/Memory');
const memoryFiles = ['agentMemory.json', 'frameworkMemory.json', 'maisMemory.json'];

let toonFilesFound = 0;
for (const file of memoryFiles) {
  const jsonPath = path.join(memoryDir, file);
  const toonPath = path.join(memoryDir, file.replace('.json', '.toon'));

  if (fs.existsSync(toonPath)) {
    toonFilesFound++;

    // Check if TOON is fresher than JSON
    if (fs.existsSync(jsonPath)) {
      const jsonStat = fs.statSync(jsonPath);
      const toonStat = fs.statSync(toonPath);

      if (toonStat.mtime >= jsonStat.mtime) {
        pass(`${file.replace('.json', '.toon')} exists and is fresh`);
      } else {
        warn(`${file.replace('.json', '.toon')} is stale (older than JSON)`);
      }
    } else {
      pass(`${file.replace('.json', '.toon')} exists`);
    }
  } else {
    // TOON not required, just informational
    warn(`${file.replace('.json', '.toon')} not found (will be generated on first use)`);
  }
}

// Test 5: TOON format validation
console.log('\n[TEST 5] TOON format validation');
if (toonFilesFound > 0) {
  const sampleToon = path.join(memoryDir, 'agentMemory.toon');
  if (fs.existsSync(sampleToon)) {
    const content = fs.readFileSync(sampleToon, 'utf8');

    // TOON should be valid JSON (just minified)
    try {
      const parsed = JSON.parse(content);
      pass('TOON file is valid JSON');

      // Check if minified (no pretty printing)
      if (!content.includes('\n  ')) {
        pass('TOON file is minified');
      } else {
        warn('TOON file may not be fully minified');
      }

      // Check token savings
      const prettyVersion = JSON.stringify(parsed, null, 2);
      const savings = Math.round((1 - content.length / prettyVersion.length) * 100);
      if (savings >= 20) {
        pass(`TOON saves ~${savings}% tokens vs pretty JSON`);
      } else {
        warn(`TOON savings only ~${savings}%`);
      }
    } catch (e) {
      fail(`TOON file is not valid JSON: ${e.message}`);
    }
  }
} else {
  warn('No TOON files to validate');
}

// Test 6: CLAUDE.md TOON reference
console.log('\n[TEST 6] CLAUDE.md TOON documentation');
const claudeMdPath = path.join(PROJECT_ROOT, '.claude/CLAUDE.md');
if (fs.existsSync(claudeMdPath)) {
  const content = fs.readFileSync(claudeMdPath, 'utf8');
  if (content.includes('TOON') || content.includes('toon')) {
    pass('CLAUDE.md documents TOON system');
  } else {
    warn('CLAUDE.md may not document TOON system');
  }
}

// Summary
console.log('\n========================================');
console.log('  TOON SYSTEM TEST SUMMARY');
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
