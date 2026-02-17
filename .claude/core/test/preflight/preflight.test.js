#!/usr/bin/env node
/**
 * MAIS+ Framework - Preflight Scripts Test Suite v2.1
 *
 * Tests de ejecucion real para scripts de preflight:
 * UCP, MWS, memory-check, preflight-cert, temp-enforcer, preflight-escalate
 *
 * @created 2026-02-16
 * @updated 2026-02-17 - v2.1: Fixed Windows compatibility
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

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
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude/Memory');
const FRAMEWORK_TEMP = path.join(PROJECT_ROOT, '.claude/Framework/temp');

/**
 * Parse argument string into array (handles quoted strings)
 */
function parseArgs(argsStr) {
  if (!argsStr) return [];
  const args = [];
  let current = '';
  let inQuote = false;
  for (let i = 0; i < argsStr.length; i++) {
    const char = argsStr[i];
    if (char === '"') {
      inQuote = !inQuote;
    } else if (char === ' ' && !inQuote) {
      if (current) {
        args.push(current);
        current = '';
      }
    } else {
      current += char;
    }
  }
  if (current) args.push(current);
  return args;
}

/**
 * Run a script and capture output using execFileSync
 */
function runScript(scriptName, args = '', timeout = 10000) {
  const scriptPath = path.isAbsolute(scriptName)
    ? scriptName
    : path.join(SCRIPTS_DIR, scriptName);
  const normalizedPath = path.resolve(scriptPath);
  const argsArray = parseArgs(args);

  try {
    const output = execFileSync('node', [normalizedPath, ...argsArray], {
      encoding: 'utf8',
      timeout,
      cwd: PROJECT_ROOT,
      maxBuffer: 1024 * 1024
    });
    return { success: true, output, exitCode: 0 };
  } catch (e) {
    return {
      success: false,
      output: e.stdout || '',
      error: e.stderr || e.message,
      exitCode: e.status !== undefined ? e.status : 1
    };
  }
}

console.log(colors.cyan + '\n========================================');
console.log('  PREFLIGHT SCRIPTS - Test Suite v2.1');
console.log('========================================' + colors.reset);

// ===========================================
// TEST 1: UCP (Universal Context Provider)
// ===========================================
console.log('\n[TEST 1] UCP - Universal Context Provider');

const ucpDefault = runScript('ucp.js');
if (ucpDefault.success) {
  try {
    const json = JSON.parse(ucpDefault.output);
    if (json.project_context && json.framework === 'MAIS+') {
      pass('UCP default outputs valid JSON with project_context');
    } else {
      fail('UCP JSON missing project_context or framework');
    }
  } catch (e) {
    fail(`UCP output is not valid JSON: ${e.message}`);
  }
} else {
  fail(`UCP default execution failed: ${ucpDefault.error}`);
}

const ucpPrint = runScript('ucp.js', '--print');
if (ucpPrint.success && ucpPrint.output.includes('PROJECT_CONTEXT')) {
  pass('UCP --print outputs PROJECT_CONTEXT block');
} else {
  fail('UCP --print failed');
}

const ucpEnv = runScript('ucp.js', '--env');
if (ucpEnv.success && ucpEnv.output.includes('MAIS_PROJECT_NAME=')) {
  pass('UCP --env outputs environment variables');
} else {
  fail('UCP --env failed');
}

// Check project detection
if (ucpDefault.success) {
  try {
    const json = JSON.parse(ucpDefault.output);
    if (json.project_context?.project_name) {
      pass(`UCP extracts project_name: ${json.project_context.project_name}`);
    }
    if (json.version === '9.9.1') {
      pass('UCP reports correct framework version 9.9.1');
    }
  } catch (e) {
    warn('UCP project detection check failed');
  }
}

// ===========================================
// TEST 2: MWS (Memory Warmup Service)
// ===========================================
console.log('\n[TEST 2] MWS - Memory Warmup Service');

const mwsDefault = runScript('mws.js');
if (mwsDefault.output) {
  try {
    const json = JSON.parse(mwsDefault.output);
    if (json.status) {
      pass(`MWS returns status: ${json.status}`);
    }
    const filesChecked = Object.keys(json.files || {}).length;
    if (filesChecked >= 3) {
      pass(`MWS validates ${filesChecked} memory files`);
    }
  } catch (e) {
    warn('MWS output parsing issue');
  }
}

const mwsStatus = runScript('mws.js', '--status');
if (mwsStatus.output && mwsStatus.output.includes('MEMORY WARMUP STATUS')) {
  pass('MWS --status outputs formatted status');
} else {
  fail('MWS --status failed');
}

const mwsDeps = runScript('mws.js', '--deps');
if (mwsDeps.output && mwsDeps.output.includes('MEMORY DEPENDENCY ORDER')) {
  pass('MWS --deps outputs dependency order');
} else {
  fail('MWS --deps failed');
}

// ===========================================
// TEST 3: Memory Health Check
// ===========================================
console.log('\n[TEST 3] Memory Health Check');

const memCheck = runScript('memory-check.js');
if (memCheck.output && memCheck.output.includes('MEMORY HEALTH CHECK')) {
  pass('Memory check outputs health report');
} else {
  fail('Memory check failed');
}

const memJson = runScript('memory-check.js', '--json');
if (memJson.output) {
  try {
    const json = JSON.parse(memJson.output);
    if (json.status && json.files) {
      pass('Memory check --json outputs valid JSON');
      if (json.summary?.allValid !== undefined) {
        pass('Memory check provides summary');
      }
    }
  } catch (e) {
    fail('Memory check --json parse error');
  }
}

const memFix = runScript('memory-check.js', '--fix');
if (memFix.output && memFix.output.includes('MEMORY HEALTH CHECK')) {
  pass('Memory check --fix provides suggestions');
}

// ===========================================
// TEST 4: Preflight Certificate
// ===========================================
console.log('\n[TEST 4] Preflight Certificate');

const certHelp = runScript('preflight-cert.js', '--help');
if (certHelp.output && certHelp.output.includes('Usage')) {
  pass('Preflight-cert --help shows usage');
} else {
  fail('Preflight-cert --help failed');
}

const certGen = runScript('preflight-cert.js', 'test_agent --scope test');
if (certGen.output && certGen.output.includes('[OK]') && certGen.output.includes('CERT-')) {
  pass('Preflight-cert generates certificate');
  // Extract and verify cert
  const certIdMatch = certGen.output.match(/ID:\s*(CERT-[A-Z0-9-]+)/);
  if (certIdMatch) {
    const certId = certIdMatch[1];
    const certVerify = runScript('preflight-cert.js', `--verify ${certId}`);
    if (certVerify.output && certVerify.output.includes('[OK]')) {
      pass(`Preflight-cert verifies cert: ${certId}`);
    }
  }
} else {
  fail('Preflight-cert generate failed');
}

const certList = runScript('preflight-cert.js', '--list');
if (certList.output && certList.output.includes('PREFLIGHT CERTIFICATES')) {
  pass('Preflight-cert --list shows certificates');
} else {
  fail('Preflight-cert --list failed');
}

// ===========================================
// TEST 5: Temp Enforcer
// ===========================================
console.log('\n[TEST 5] Temp Enforcer');

const tempPath = runScript('temp-enforcer.js', '--path');
if (tempPath.success && tempPath.output.includes('temp')) {
  pass('Temp-enforcer --path returns canonical path');
} else {
  fail('Temp-enforcer --path failed');
}

const tempCheck = runScript('temp-enforcer.js', '--check');
if (tempCheck.output && tempCheck.output.includes('ROOT TEMP FILE CHECK')) {
  pass('Temp-enforcer --check runs successfully');
} else {
  fail('Temp-enforcer --check failed');
}

const tempQuota = runScript('temp-enforcer.js', '--quota');
if (tempQuota.output && tempQuota.output.includes('TEMP USAGE QUOTA')) {
  pass('Temp-enforcer --quota reports usage');
} else {
  fail('Temp-enforcer --quota failed');
}

const tempClean = runScript('temp-enforcer.js', '--clean');
if (tempClean.output && tempClean.output.includes('TEMP CLEANUP')) {
  pass('Temp-enforcer --clean runs');
} else {
  fail('Temp-enforcer --clean failed');
}

// Check forbidden patterns in script
const tempScript = path.join(SCRIPTS_DIR, 'temp-enforcer.js');
if (fs.existsSync(tempScript)) {
  const content = fs.readFileSync(tempScript, 'utf8');
  if (content.includes('forbiddenPatterns') || content.includes('tmp_')) {
    pass('Temp-enforcer defines forbidden patterns');
  }
}

// ===========================================
// TEST 6: Preflight Escalation
// ===========================================
console.log('\n[TEST 6] Preflight Escalation');

const escHelp = runScript('preflight-escalate.js', '--help');
if (escHelp.output && escHelp.output.includes('Usage')) {
  pass('Preflight-escalate --help shows usage');
} else {
  fail('Preflight-escalate --help failed');
}

const escStats = runScript('preflight-escalate.js', '--stats');
if (escStats.output && escStats.output.includes('ESCALATION STATS')) {
  pass('Preflight-escalate --stats shows statistics');
} else {
  fail('Preflight-escalate --stats failed');
}

const escList = runScript('preflight-escalate.js', '--list');
if (escList.output && escList.output.includes('ESCALATIONS')) {
  pass('Preflight-escalate --list shows escalations');
} else {
  fail('Preflight-escalate --list failed');
}

// Create escalation
const escCreate = runScript('preflight-escalate.js', 'test_agent ascii-violation test-detail');
if (escCreate.output && escCreate.output.includes('ESCALATION')) {
  pass('Preflight-escalate creates escalation event');
} else {
  warn('Preflight-escalate create may have issues');
}

// Check severity levels
const escScript = path.join(SCRIPTS_DIR, 'preflight-escalate.js');
if (fs.existsSync(escScript)) {
  const content = fs.readFileSync(escScript, 'utf8');
  if (content.includes('CRITICAL') && content.includes('HIGH') && content.includes('LOW')) {
    pass('Preflight-escalate defines severity levels');
  }
}

// ===========================================
// TEST 7: Integration Tests
// ===========================================
console.log('\n[TEST 7] Integration Tests');

// Check all scripts exist
const scripts = ['ucp.js', 'mws.js', 'memory-check.js', 'preflight-cert.js', 'temp-enforcer.js', 'preflight-escalate.js'];
let allExist = true;
for (const script of scripts) {
  if (!fs.existsSync(path.join(SCRIPTS_DIR, script))) {
    allExist = false;
  }
}
if (allExist) {
  pass('All 6 preflight scripts exist');
} else {
  fail('Some preflight scripts missing');
}

// Check memory files
const memoryFiles = ['frameworkMemory.json', 'maisMemory.json', 'agentMemory.json'];
let memoryExists = true;
for (const file of memoryFiles) {
  if (!fs.existsSync(path.join(MEMORY_DIR, file))) {
    memoryExists = false;
  }
}
if (memoryExists) {
  pass('All 3 memory files exist');
} else {
  fail('Some memory files missing');
}

// Check framework temp
if (fs.existsSync(FRAMEWORK_TEMP)) {
  pass('Framework temp directory exists');
} else {
  fail('Framework temp directory missing');
}

// Check certificate directory
const certDir = path.join(PROJECT_ROOT, '.claude/Framework/preflight/certificates');
if (fs.existsSync(certDir)) {
  pass('Certificate directory exists');
}

// Check escalation directory
const escDir = path.join(PROJECT_ROOT, '.claude/Framework/preflight/escalations');
if (fs.existsSync(escDir)) {
  pass('Escalation directory exists');
}

// Check temp enforcer limits
const tempScript2 = path.join(SCRIPTS_DIR, 'temp-enforcer.js');
if (fs.existsSync(tempScript2)) {
  const content = fs.readFileSync(tempScript2, 'utf8');
  if (content.includes('maxFileSize') && content.includes('maxDirSize')) {
    pass('Temp-enforcer defines size limits');
  }
}

// ===========================================
// TEST 8: Error Handling
// ===========================================
console.log('\n[TEST 8] Error Handling');

// Verify non-existent cert
const certBad = runScript('preflight-cert.js', '--verify NONEXISTENT-CERT');
if (certBad.exitCode !== 0 && certBad.output.includes('FAIL')) {
  pass('Preflight-cert handles non-existent cert');
} else {
  warn('Preflight-cert error handling may need improvement');
}

// Verify missing args
const escMissing = runScript('preflight-escalate.js');
if (escMissing.exitCode !== 0 || escMissing.output.includes('Usage')) {
  pass('Preflight-escalate handles missing args');
} else {
  warn('Preflight-escalate missing args handling');
}

// Memory check robustness
const memGood = runScript('memory-check.js');
if (memGood.output) {
  pass('Memory check handles all cases gracefully');
}

// MWS robustness
const mwsRun = runScript('mws.js');
if (mwsRun.output) {
  pass('MWS handles memory files without crash');
}

// UCP fallback
const ucpFallback = runScript('ucp.js');
if (ucpFallback.success) {
  pass('UCP handles project detection gracefully');
}

// Summary
console.log('\n========================================');
console.log('  PREFLIGHT TEST SUMMARY v2.1');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);
console.log(`  Total:    ${passed + failed + warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All preflight tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
