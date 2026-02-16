#!/usr/bin/env node
/**
 * MAIS+ Framework - Memory System Tests
 *
 * Tests para el sistema de memoria de tres niveles.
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
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

let passed = 0, failed = 0, warnings = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude/Memory');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/operativa');

console.log(colors.cyan + '\n========================================');
console.log('  MEMORY SYSTEM - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: Memory files existence and structure
console.log('\n[TEST 1] Memory files structure');
const memoryFiles = {
  'agentMemory.json': {
    requiredFields: ['memory_bank', 'entries'],
    description: 'Agent execution logs'
  },
  'frameworkMemory.json': {
    requiredFields: ['knowledge', 'entries'],
    description: 'Framework knowledge base'
  },
  'maisMemory.json': {
    requiredFields: ['patterns', 'positive', 'negative'],
    description: 'Behavioral patterns'
  }
};

for (const [file, config] of Object.entries(memoryFiles)) {
  const fullPath = path.join(MEMORY_DIR, file);

  if (!fs.existsSync(fullPath)) {
    fail(`File missing: ${file}`);
    continue;
  }

  try {
    const content = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    pass(`File exists and valid JSON: ${file}`);

    for (const field of config.requiredFields) {
      if (content[field] !== undefined) {
        pass(`  - Has field: ${field}`);
      } else {
        warn(`  - Missing field: ${field}`);
      }
    }
  } catch (e) {
    fail(`File invalid JSON: ${file} - ${e.message}`);
  }
}

// Test 2: agentMemory structure validation
console.log('\n[TEST 2] agentMemory detailed validation');
try {
  const agentMemoryPath = path.join(MEMORY_DIR, 'agentMemory.json');
  const content = JSON.parse(fs.readFileSync(agentMemoryPath, 'utf8'));

  // Check memory_bank structure
  if (content.memory_bank) {
    pass('memory_bank object exists');

    if (Array.isArray(content.memory_bank.entries)) {
      pass(`entries is array with ${content.memory_bank.entries.length} items`);

      // Validate entry structure
      if (content.memory_bank.entries.length > 0) {
        const sample = content.memory_bank.entries[0];
        const expectedFields = ['id', 'timestamp', 'agent', 'scope'];
        for (const field of expectedFields) {
          if (sample[field] !== undefined) {
            pass(`Entry has field: ${field}`);
          } else {
            warn(`Entry may lack field: ${field}`);
          }
        }
      }
    } else {
      warn('entries is not an array');
    }
  } else {
    fail('memory_bank object missing');
  }
} catch (e) {
  fail(`agentMemory validation error: ${e.message}`);
}

// Test 3: frameworkMemory structure validation
console.log('\n[TEST 3] frameworkMemory detailed validation');
try {
  const fwMemoryPath = path.join(MEMORY_DIR, 'frameworkMemory.json');
  const content = JSON.parse(fs.readFileSync(fwMemoryPath, 'utf8'));

  if (content.knowledge) {
    pass('knowledge object exists');

    if (Array.isArray(content.knowledge.entries)) {
      pass(`knowledge.entries is array with ${content.knowledge.entries.length} items`);
    }
  } else {
    warn('knowledge object missing');
  }
} catch (e) {
  fail(`frameworkMemory validation error: ${e.message}`);
}

// Test 4: maisMemory structure validation
console.log('\n[TEST 4] maisMemory detailed validation');
try {
  const maisMemoryPath = path.join(MEMORY_DIR, 'maisMemory.json');
  const content = JSON.parse(fs.readFileSync(maisMemoryPath, 'utf8'));

  if (content.patterns) {
    pass('patterns object exists');

    if (Array.isArray(content.patterns.positive)) {
      pass(`positive patterns: ${content.patterns.positive.length}`);
    }

    if (Array.isArray(content.patterns.negative)) {
      pass(`negative patterns: ${content.patterns.negative.length}`);
    }
  } else {
    warn('patterns object missing');
  }
} catch (e) {
  fail(`maisMemory validation error: ${e.message}`);
}

// Test 5: Memory Bank Writer script
console.log('\n[TEST 5] Memory bank writer script');
try {
  const mbwPath = path.join(SCRIPTS_DIR, 'memory-bank-writer.js');

  if (fs.existsSync(mbwPath)) {
    pass('memory-bank-writer.js exists');

    const content = fs.readFileSync(mbwPath, 'utf8');

    // Check key functionality
    const checks = [
      { name: 'CLI argument parsing', pattern: /process\.argv/ },
      { name: 'File writing', pattern: /writeFileSync|fs\.write/ },
      { name: 'JSON handling', pattern: /JSON\.stringify|JSON\.parse/ },
      { name: 'Memory path handling', pattern: /Memory|memory/ }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`Script has: ${check.name}`);
      } else {
        warn(`Script may lack: ${check.name}`);
      }
    }
  } else {
    fail('memory-bank-writer.js not found');
  }
} catch (e) {
  fail(`Memory bank writer check error: ${e.message}`);
}

// Test 6: Session analyzer script
console.log('\n[TEST 6] Session analyzer script');
try {
  const saPath = path.join(SCRIPTS_DIR, 'session-analyzer.js');

  if (fs.existsSync(saPath)) {
    pass('session-analyzer.js exists');

    const content = fs.readFileSync(saPath, 'utf8');

    if (content.includes('analyze') && content.includes('session')) {
      pass('Script has analyze functionality');
    } else {
      warn('Script may lack analyze logic');
    }
  } else {
    warn('session-analyzer.js not found (may be optional)');
  }
} catch (e) {
  warn(`Session analyzer check: ${e.message}`);
}

// Test 7: Auto memory save script
console.log('\n[TEST 7] Auto memory save script');
try {
  const amsPath = path.join(SCRIPTS_DIR, 'auto-memory-save.js');

  if (fs.existsSync(amsPath)) {
    pass('auto-memory-save.js exists');

    // Try to execute with --help or check it loads
    try {
      require.resolve(amsPath);
      pass('auto-memory-save.js is valid module');
    } catch (e) {
      warn('auto-memory-save.js may have import issues');
    }
  } else {
    warn('auto-memory-save.js not found');
  }
} catch (e) {
  warn(`Auto memory save check: ${e.message}`);
}

// Test 8: CLAUDE.md in Memory directory
console.log('\n[TEST 8] Memory CLAUDE.md documentation');
try {
  const claudeMdPath = path.join(MEMORY_DIR, 'CLAUDE.md');

  if (fs.existsSync(claudeMdPath)) {
    const content = fs.readFileSync(claudeMdPath, 'utf8');

    if (content.includes('Memory') && content.length > 100) {
      pass('CLAUDE.md exists with content');
    } else {
      warn('CLAUDE.md may be empty or minimal');
    }
  } else {
    warn('CLAUDE.md not found in Memory directory');
  }
} catch (e) {
  warn(`Memory CLAUDE.md check: ${e.message}`);
}

// Summary
console.log('\n========================================');
console.log('  MEMORY SYSTEM TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All memory tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
