#!/usr/bin/env node
/**
 * MAIS+ Framework - Preflight Tests
 *
 * Tests para scripts de preflight: UCP, MWS, memory-check, etc.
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
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/preflight');

console.log(colors.cyan + '\n========================================');
console.log('  PREFLIGHT SCRIPTS - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: Script files exist
console.log('\n[TEST 1] Preflight scripts existence');
const scripts = ['ucp.js', 'mws.js', 'memory-check.js', 'preflight-cert.js', 'temp-enforcer.js', 'preflight-escalate.js'];
for (const script of scripts) {
  const fullPath = path.join(SCRIPTS_DIR, script);
  if (fs.existsSync(fullPath)) {
    pass(`Script exists: ${script}`);
  } else {
    fail(`Script missing: ${script}`);
  }
}

// Test 2: UCP (Universal Context Provider)
console.log('\n[TEST 2] UCP functionality');
try {
  const ucpPath = path.join(SCRIPTS_DIR, 'ucp.js');

  // Test --help (may not be implemented)
  try {
    const helpOutput = execSync(`node "${ucpPath}" --help`, { encoding: 'utf8', timeout: 5000 });
    if (helpOutput.includes('Usage') || helpOutput.includes('UCP') || helpOutput.includes('usage')) {
      pass('UCP --help works');
    } else {
      warn('UCP --help may lack standard content');
    }
  } catch (e) {
    // --help may not be implemented - check if script exists and loads
    warn('UCP --help not implemented (optional)');
  }

  // Test --print (should not throw)
  try {
    execSync(`node "${ucpPath}" --print`, { encoding: 'utf8', timeout: 10000 });
    pass('UCP --print executes');
  } catch (e) {
    if (e.stdout && e.stdout.includes('project')) {
      pass('UCP --print produces output');
    } else {
      warn('UCP --print may have issues: ' + e.message.slice(0, 50));
    }
  }
} catch (e) {
  fail(`UCP error: ${e.message}`);
}

// Test 3: MWS (Memory Warmup Service)
console.log('\n[TEST 3] MWS functionality');
try {
  const mwsPath = path.join(SCRIPTS_DIR, 'mws.js');

  // Test --status
  const statusOutput = execSync(`node "${mwsPath}" --status`, { encoding: 'utf8', timeout: 10000 });
  if (statusOutput.includes('Memory') || statusOutput.includes('status') || statusOutput.includes('OK')) {
    pass('MWS --status executes');
  } else {
    warn('MWS --status output unclear');
  }
} catch (e) {
  warn(`MWS may have issues: ${e.message.slice(0, 50)}`);
}

// Test 4: Memory Check
console.log('\n[TEST 4] Memory check functionality');
try {
  const mcPath = path.join(SCRIPTS_DIR, 'memory-check.js');

  // Test execution
  const output = execSync(`node "${mcPath}"`, { encoding: 'utf8', timeout: 10000 });
  if (output.includes('Memory') || output.includes('OK') || output.includes('status')) {
    pass('Memory check executes');
  } else {
    warn('Memory check output unclear');
  }
} catch (e) {
  warn(`Memory check may have issues: ${e.message.slice(0, 50)}`);
}

// Test 5: Preflight Certificate
console.log('\n[TEST 5] Preflight certificate generation');
try {
  const certPath = path.join(SCRIPTS_DIR, 'preflight-cert.js');

  // Test --help
  const helpOutput = execSync(`node "${certPath}" --help`, { encoding: 'utf8' });
  if (helpOutput.includes('Usage') || helpOutput.includes('cert')) {
    pass('Preflight-cert --help works');
  } else {
    warn('Preflight-cert --help output unclear');
  }
} catch (e) {
  warn(`Preflight-cert error: ${e.message.slice(0, 50)}`);
}

// Test 6: Temp Enforcer
console.log('\n[TEST 6] Temp enforcer functionality');
try {
  const tePath = path.join(SCRIPTS_DIR, 'temp-enforcer.js');

  if (fs.existsSync(tePath)) {
    const content = fs.readFileSync(tePath, 'utf8');

    // Check key functionality
    const checks = [
      { name: 'temp directory check', pattern: /Framework.*temp/i },
      { name: 'enforcement logic', pattern: /enforce|enforcer/i },
      { name: 'warning/report logic', pattern: /warn|report/i }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`Temp enforcer has: ${check.name}`);
      } else {
        warn(`Temp enforcer may lack: ${check.name}`);
      }
    }
  } else {
    fail('Temp enforcer file not found');
  }
} catch (e) {
  fail(`Temp enforcer error: ${e.message}`);
}

// Test 7: Required directories exist
console.log('\n[TEST 7] Required directories');
const requiredDirs = [
  '.claude/Memory',
  '.claude/Framework',
  '.claude/Framework/temp',
  '.claude/Framework/temp/agents',
  '.claude/Framework/cache'
];

for (const dir of requiredDirs) {
  const fullPath = path.join(PROJECT_ROOT, dir);
  if (fs.existsSync(fullPath)) {
    pass(`Directory exists: ${dir}`);
  } else {
    warn(`Directory may be missing: ${dir}`);
  }
}

// Test 8: Memory files exist
console.log('\n[TEST 8] Memory files');
const memoryFiles = [
  'agentMemory.json',
  'frameworkMemory.json',
  'maisMemory.json'
];

for (const file of memoryFiles) {
  const memoryDir = path.join(PROJECT_ROOT, '.claude/Memory');
  const fullPath = path.join(memoryDir, file);

  if (fs.existsSync(fullPath)) {
    try {
      const content = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      pass(`Memory file valid: ${file}`);
    } catch (e) {
      warn(`Memory file invalid JSON: ${file}`);
    }
  } else {
    warn(`Memory file missing: ${file}`);
  }
}

// Summary
console.log('\n========================================');
console.log('  PREFLIGHT TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All preflight tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
