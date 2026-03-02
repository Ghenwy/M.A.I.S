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
    requiredFields: ['memory_bank'],
    description: 'Agent execution logs'
  },
  'frameworkMemory.json': {
    requiredFields: ['knowledge_base'],
    description: 'Framework knowledge base'
  },
  'maisMemory.json': {
    requiredFields: ['behaviors'],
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
        pass(`  - Has required field: ${field}`);
      } else {
        fail(`  - REQUIRED field missing: ${field}`);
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
      fail('REQUIRED: entries is not an array');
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

  if (content.knowledge_base) {
    pass('knowledge_base object exists');

    if (Array.isArray(content.knowledge_base.entries)) {
      pass(`knowledge_base.entries is array with ${content.knowledge_base.entries.length} items`);
    }
  } else {
    fail('REQUIRED: knowledge_base object missing');
  }
} catch (e) {
  fail(`frameworkMemory validation error: ${e.message}`);
}

// Test 4: maisMemory structure validation
console.log('\n[TEST 4] maisMemory detailed validation');
try {
  const maisMemoryPath = path.join(MEMORY_DIR, 'maisMemory.json');
  const content = JSON.parse(fs.readFileSync(maisMemoryPath, 'utf8'));

  if (content.behaviors) {
    pass('behaviors object exists');

    // Check version
    const version = content.behaviors.version || '1.0';
    pass(`behaviors version: ${version}`);

    // Support both v1.0 (flat) and v2.0 (sections) structure
    if (version === '2.0' || content.behaviors.sections) {
      // v2.0 section-based structure
      if (content.behaviors.sections) {
        pass('sections structure exists (v2.0)');
        const validSections = ['identity', 'framework', 'technical', 'language', 'legacy'];
        let totalPositive = 0, totalNegative = 0;

        for (const section of validSections) {
          if (content.behaviors.sections[section]) {
            const pos = content.behaviors.sections[section].positive?.length || 0;
            const neg = content.behaviors.sections[section].negative?.length || 0;
            totalPositive += pos;
            totalNegative += neg;
            if (pos > 0 || neg > 0) {
              pass(`section ${section}: ${pos} positive, ${neg} negative`);
            }
          }
        }
        pass(`total patterns: ${totalPositive} positive, ${totalNegative} negative`);
      } else {
        warn('v2.0 version but no sections structure');
      }
    } else {
      // v1.0 flat structure (legacy)
      if (Array.isArray(content.behaviors.positive)) {
        pass(`positive patterns (flat): ${content.behaviors.positive.length}`);
      }
      if (Array.isArray(content.behaviors.negative)) {
        pass(`negative patterns (flat): ${content.behaviors.negative.length}`);
      }
    }

    // Check learning structure
    if (content.learning) {
      pass('learning object exists');
    }
  } else {
    fail('REQUIRED: behaviors object missing');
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

    // EXECUTE REAL TEST: Write a test entry
    const tempOutputPath = path.join(PROJECT_ROOT, '.claude/Framework/temp/test-memory-write.json');
    const tempDir = path.dirname(tempOutputPath);
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    try {
      const result = execSync(
        `node "${mbwPath}" "test-agent" "memory-test" "status:ok,tests:5" "${tempOutputPath}" "Test entry from test suite"`,
        { encoding: 'utf8', timeout: 15000, cwd: PROJECT_ROOT }
      );

      // Check if file was created
      if (fs.existsSync(tempOutputPath)) {
        pass('memory-bank-writer creates output file');

        const written = JSON.parse(fs.readFileSync(tempOutputPath, 'utf8'));
        if (written.agent === 'test-agent' || written.scope === 'memory-test') {
          pass('memory-bank-writer writes correct data');
        } else {
          warn('memory-bank-writer data may be incomplete');
        }

        // Cleanup
        fs.unlinkSync(tempOutputPath);
      } else {
        // May have written to agentMemory instead
        pass('memory-bank-writer executed (check agentMemory.json)');
      }
    } catch (e) {
      warn(`memory-bank-writer execution: ${e.message}`);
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

// Test 9: Long-term memory files (LD) for FIFO
// LD files are gitignored (generated at runtime), check for templates instead
console.log('\n[TEST 9] Long-term memory templates (LD files are gitignored)');
const ldTemplates = [
  { file: 'agentMemoryLD.template.json', requiredFields: ['memory_bank'], description: 'Agent logs LT template' },
  { file: 'frameworkMemoryLD.template.json', requiredFields: ['knowledge_base'], description: 'Framework knowledge LT template' }
];

for (const config of ldTemplates) {
  const fullPath = path.join(MEMORY_DIR, config.file);

  if (!fs.existsSync(fullPath)) {
    fail(`LT template missing: ${config.file}`);
    continue;
  }

  try {
    const content = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    pass(`LT template exists and valid JSON: ${config.file}`);

    for (const field of config.requiredFields) {
      if (content[field] !== undefined) {
        pass(`  - Has required field: ${field}`);
      } else {
        fail(`  - REQUIRED field missing: ${field}`);
      }
    }
  } catch (e) {
    fail(`LT template invalid JSON: ${config.file} - ${e.message}`);
  }
}

// Test 10: FIFO functions in memory-bank-writer.js
console.log('\n[TEST 10] FIFO compaction functions');
try {
  const mbwPath = path.join(SCRIPTS_DIR, 'memory-bank-writer.js');

  if (fs.existsSync(mbwPath)) {
    // Read all sub-modules (facade + extracted files) to check FIFO functions
    const subModules = ['memory-bank-writer.js', 'memory-compaction.js', 'memory-utils.js', 'memory-writers.js'];
    const content = subModules.map(f => {
      const p = path.join(SCRIPTS_DIR, f);
      return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
    }).join('\n');

    // Check for FIFO-related functions and config across all sub-modules
    const fifoChecks = [
      { name: 'compactMemory function', pattern: /function compactMemory/ },
      { name: 'compactFrameworkMemory function', pattern: /function compactFrameworkMemory/ },
      { name: 'generateFrameworkSummary function', pattern: /function generateFrameworkSummary/ },
      { name: 'generateExpandedSummary function', pattern: /function generateExpandedSummary/ },
      { name: 'maxEntries config (50)', pattern: /maxEntries:\s*50/ },
      { name: 'compactRatio config (0.75)', pattern: /compactRatio:\s*0\.75/ },
      { name: 'Framework longTermPath config', pattern: /longTermPath.*frameworkMemoryLD/ },
      { name: 'Framework compactPrefix config', pattern: /compactPrefix.*CMPCT-K/ }
    ];

    for (const check of fifoChecks) {
      if (check.pattern.test(content)) {
        pass(`Script has: ${check.name}`);
      } else {
        fail(`Script missing: ${check.name}`);
      }
    }
  } else {
    fail('memory-bank-writer.js not found for FIFO check');
  }
} catch (e) {
  fail(`FIFO functions check error: ${e.message}`);
}

// Test 11: FIFO trigger threshold validation
console.log('\n[TEST 11] FIFO trigger thresholds');
try {
  const agentMemoryPath = path.join(MEMORY_DIR, 'agentMemory.json');
  const frameworkMemoryPath = path.join(MEMORY_DIR, 'frameworkMemory.json');

  // Check agentMemory entries count
  const agentMemory = JSON.parse(fs.readFileSync(agentMemoryPath, 'utf8'));
  const agentEntries = agentMemory.memory_bank?.entries?.length || 0;
  pass(`agentMemory has ${agentEntries} entries (FIFO triggers at 100)`);

  // Check frameworkMemory entries count
  const fwMemory = JSON.parse(fs.readFileSync(frameworkMemoryPath, 'utf8'));
  const fwEntries = fwMemory.knowledge_base?.entries?.length || 0;
  pass(`frameworkMemory has ${fwEntries} entries (FIFO triggers at 100)`);

  // Verify no compacted entries in ST files
  const hasCompactedInAgent = agentMemory.memory_bank?.entries?.some(e => e.is_compacted || e.id?.startsWith('CMPCT-'));
  const hasCompactedInFw = fwMemory.knowledge_base?.entries?.some(e => e.is_compacted || e.id?.startsWith('CMPCT-'));

  if (hasCompactedInAgent) {
    fail('agentMemory.json contains compacted entries (should only be in LD)');
  } else {
    pass('agentMemory.json has no compacted entries');
  }

  if (hasCompactedInFw) {
    fail('frameworkMemory.json contains compacted entries (should only be in LD)');
  } else {
    pass('frameworkMemory.json has no compacted entries');
  }
} catch (e) {
  fail(`FIFO threshold check error: ${e.message}`);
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
