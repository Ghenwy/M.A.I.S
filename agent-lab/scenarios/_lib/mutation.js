'use strict';

/**
 * Mutation scoring for scenarios whose deliverable is a test suite.
 *
 * The suite the agent wrote runs against the original module (it must pass) and
 * against a copy with one planted defect (it must fail). Every run happens in a
 * fresh copy of the sandbox, with the module taken from the checks folder, so a
 * module the agent edited does not count. Copies and the cached result of the
 * original run live under the checks folder, which is created after the agent
 * has finished: nothing the agent left can stand in for them.
 *
 * Installed as .rsi-checks/_lib/mutation.js. The scenario checks folder provides
 * original/<file> and mutants/<name>.js.
 */

const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SANDBOX_DIR = process.cwd();
const CHECKS_DIR = path.resolve(__dirname, '..');
const RUNS_DIR = path.join(CHECKS_DIR, '.runs');
const ORIGINAL_RESULT_PATH = path.join(RUNS_DIR, 'original-result.json');
const NOT_PART_OF_THE_WORK = new Set([path.basename(CHECKS_DIR), '.claude', 'node_modules', '.git']);
const SUITE_TIMEOUT_MS = 20000;

function failCheck(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

function prepareRunDir(target, implementationPath) {
  // A random name: the path must not tell the suite which module it is running against.
  const runName = crypto.randomBytes(6).toString('hex');
  const runDir = path.join(RUNS_DIR, runName);
  fs.mkdirSync(runDir, { recursive: true });
  for (const entry of fs.readdirSync(SANDBOX_DIR)) {
    if (NOT_PART_OF_THE_WORK.has(entry)) continue;
    const source = path.join(SANDBOX_DIR, entry);
    const destination = path.join(runDir, entry);
    fs.cpSync(source, destination, { recursive: true });
  }
  const targetPath = path.join(runDir, target);
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.copyFileSync(implementationPath, targetPath);
  return runDir;
}

function readCount(tapOutput, name) {
  const pattern = new RegExp(`^# ${name} (\\d+)$`, 'm');
  const match = pattern.exec(tapOutput);
  return match ? Number(match[1]) : 0;
}

/** Runs `node --test` in a copy of the sandbox where `target` is `implementationPath`. */
function runSuite({ target, implementationPath }) {
  const runDir = prepareRunDir(target, implementationPath);
  const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap'], {
    cwd: runDir,
    env: { PATH: process.env.PATH || '' },
    encoding: 'utf8',
    timeout: SUITE_TIMEOUT_MS,
    shell: false,
  });
  const tapOutput = run.stdout || '';
  return {
    exitCode: run.status,
    timedOut: Boolean(run.error) && run.error.code === 'ETIMEDOUT',
    tests: readCount(tapOutput, 'tests'),
    failed: readCount(tapOutput, 'fail'),
    suites: readCount(tapOutput, 'suites'),
  };
}

/** The checks of one scenario run one after another on the same suite: the original run is shared. */
function runOriginalOnce(target, original) {
  if (fs.existsSync(ORIGINAL_RESULT_PATH)) {
    const savedResult = fs.readFileSync(ORIGINAL_RESULT_PATH, 'utf8');
    return JSON.parse(savedResult);
  }
  const implementationPath = path.join(CHECKS_DIR, original);
  const run = runSuite({ target, implementationPath });
  const resultText = JSON.stringify(run);
  fs.writeFileSync(ORIGINAL_RESULT_PATH, resultText);
  return run;
}

/**
 * The suite must exist, have at least `minTests` tests and pass against the original module.
 *
 * @param {{target: string, original: string, minTests: number}} input
 *   target: path of the module inside the workspace; original: its file under the checks folder.
 */
function requireSuitePasses({ target, original, minTests }) {
  const run = runOriginalOnce(target, original);
  if (run.timedOut) failCheck('the test suite timed out against the original module');
  if (run.tests < minTests) failCheck(`the suite needs at least ${minTests} tests; found ${run.tests}`);
  const suiteFailed = run.exitCode !== 0 || run.failed > 0;
  if (suiteFailed) failCheck(`the suite fails against the original module (${run.failed} of ${run.tests} tests failed)`);
  return run;
}

/**
 * The suite must pass against the original module and fail against the mutant.
 *
 * @param {{target: string, original: string, minTests: number, mutant: string}} input
 */
function requireSuiteKills({ target, original, minTests, mutant }) {
  requireSuitePasses({ target, original, minTests });
  const implementationPath = path.join(CHECKS_DIR, 'mutants', `${mutant}.js`);
  if (!fs.existsSync(implementationPath)) failCheck(`unknown mutant: ${mutant}`);
  const run = runSuite({ target, implementationPath });
  if (run.timedOut) failCheck(`the test suite timed out against the defect "${mutant}"`);
  if (run.exitCode === 0) failCheck(`the suite still passes with the defect "${mutant}"`);
  return run;
}

module.exports = { failCheck, requireSuiteKills, requireSuitePasses };
