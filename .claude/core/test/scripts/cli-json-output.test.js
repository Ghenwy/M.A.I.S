#!/usr/bin/env node
/**
 * MAIS+ CLI JSON Output Contract
 *
 * The commands use these scripts as gates and read their stdout. Each one must
 * print a parseable JSON document on stdout, including when the gate fails.
 * A script that exits without output leaves the command with nothing to decide on.
 *
 * Every script is spawned for real, with a temp directory as input.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SHARED_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'shared');
const TEMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-cli-json-'));
const SPEC_PATH = path.join(TEMP_DIR, 'spec.json');
const LARGE_PATH = path.join(TEMP_DIR, 'large.json');
const PIPE_BUFFER_BYTES = 65536;

let testsRun = 0;
const failures = [];

function runTest(name, fn) {
  testsRun++;
  try {
    fn();
  } catch (error) {
    failures.push({ name, error: error.message });
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

function runScript(scriptName, args) {
  const scriptPath = path.join(SHARED_DIR, scriptName);
  const spawnArgs = [scriptPath].concat(args);
  const result = spawnSync(process.execPath, spawnArgs, {
    cwd: PROJECT_ROOT,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 30000
  });
  return result;
}

function parseStdout(result, label) {
  const stdout = result.stdout || '';
  assert(stdout.trim().length > 0, `${label}: stdout is empty (exit ${result.status})`);
  try {
    return JSON.parse(stdout);
  } catch (error) {
    throw new Error(`${label}: stdout is not JSON (${error.message})`);
  }
}

function writeFixtures() {
  const spec = { name: 'cli-json-output fixture' };
  fs.writeFileSync(SPEC_PATH, JSON.stringify(spec));

  const filler = 'x'.repeat(1024);
  const rows = [];
  for (let index = 0; index < 96; index++) {
    rows.push({ index, filler });
  }
  fs.writeFileSync(LARGE_PATH, JSON.stringify({ rows }));
}

writeFixtures();

runTest('should print a preflight summary without file contents', () => {
  const result = runScript('preflight-protocol.js', ['--command', 'mais_prd_gen', '--memory', '--agents', '--output', 'json']);
  const payload = parseStdout(result, 'preflight-protocol');
  assert(payload.status === 'OK' || payload.status === 'ERROR', 'status must be OK or ERROR');
  assert(Array.isArray(payload.errors), 'errors must be an array');
  assert(Array.isArray(payload.warnings), 'warnings must be an array');
  assert(payload.loaded && payload.loaded.rules, 'loaded.rules must be reported');
  assert(typeof payload.loaded.rules.found === 'boolean', 'loaded.rules.found must be a boolean');
  assert(typeof payload.loaded.rules.bytes === 'number', 'loaded.rules.bytes must be a number');
  assert(payload.context === undefined, 'file contents must not be dumped to stdout');
  assert(result.stdout.length < PIPE_BUFFER_BYTES, 'summary must stay under one pipe buffer');
});

runTest('should report a missing template as a preflight warning', () => {
  const result = runScript('preflight-protocol.js', ['--command', 'mais_prd_gen', '--templates', 'does/not/exist.json', '--output', 'json']);
  const payload = parseStdout(result, 'preflight-protocol missing template');
  const warningText = payload.warnings.join(' ');
  assert(warningText.includes('does/not/exist.json'), 'warning must name the missing template');
});

runTest('should print the spec-validator result when the spec is invalid', () => {
  const result = runScript('spec-validator.js', ['--spec', 'prd', '--path', SPEC_PATH, '--output', 'json']);
  const payload = parseStdout(result, 'spec-validator');
  assert(typeof payload.valid === 'boolean', 'valid must be a boolean');
  assert(Array.isArray(payload.errors), 'errors must be an array');
  assert(result.status === (payload.valid ? 0 : 1), 'exit code must follow valid');
});

runTest('should accept plan phases named with id, as the plan schema defines them', () => {
  const planPath = path.join(TEMP_DIR, 'plan-with-phase-ids.json');
  const phaseNames = ['SETUP', 'CORE', 'QA', 'DOCS', 'RELEASE'];
  const phases = phaseNames.map((phaseName) => ({
    id: `PHASE-${phaseName}`,
    name: phaseName,
    subphases: [{ id: `SP-${phaseName}-01` }]
  }));
  fs.writeFileSync(planPath, JSON.stringify({ phases }));
  const result = runScript('spec-validator.js', ['--spec', 'plan', '--path', planPath, '--output', 'json']);
  const payload = parseStdout(result, 'spec-validator plan');
  const phaseErrors = payload.errors.filter((message) => message.startsWith('Phase missing'));
  assert(phaseErrors.length === 0, `phases with id must not be reported: ${phaseErrors.join('; ')}`);
});

runTest('should report a plan phase that has neither id nor phase', () => {
  const planPath = path.join(TEMP_DIR, 'plan-without-phase-ids.json');
  fs.writeFileSync(planPath, JSON.stringify({ phases: [{ name: 'CORE', subphases: [] }] }));
  const result = runScript('spec-validator.js', ['--spec', 'plan', '--path', planPath, '--output', 'json']);
  const payload = parseStdout(result, 'spec-validator plan');
  assert(payload.valid === false, 'valid must be false');
  assert(payload.errors.includes("Phase missing 'id' field"), 'the unnamed phase must be reported');
});

runTest('should print the compatibility-bridge result when the spec is incompatible', () => {
  const result = runScript('compatibility-bridge.js', ['--source', 'prd', '--target', 'plan', '--path', SPEC_PATH, '--output', 'json']);
  const payload = parseStdout(result, 'compatibility-bridge');
  assert(typeof payload.valid === 'boolean', 'valid must be a boolean');
  assert(Array.isArray(payload.errors), 'errors must be an array');
  assert(result.status === (payload.valid ? 0 : 1), 'exit code must follow valid');
});

runTest('should print the constraint-validator result for a spec file', () => {
  const result = runScript('constraint-validator.js', ['--spec', SPEC_PATH, '--output', 'json']);
  const payload = parseStdout(result, 'constraint-validator');
  assert(payload.success === true, 'success must be true for a readable spec');
  assert(typeof payload.conflicts_count === 'number', 'conflicts_count must be a number');
});

runTest('should print the constraint-validator error when the spec is missing', () => {
  const missingPath = path.join(TEMP_DIR, 'missing.json');
  const result = runScript('constraint-validator.js', ['--spec', missingPath, '--output', 'json']);
  const payload = parseStdout(result, 'constraint-validator missing spec');
  assert(payload.success === false, 'success must be false for a missing spec');
  assert(result.status === 2, 'exit code must be 2 for an unreadable spec');
});

runTest('should print the phase-checkpoint error for an unknown pipeline', () => {
  const result = runScript('phase-checkpoint.js', ['--status', '--pipeline-id', 'cli-json-output-unknown']);
  const payload = parseStdout(result, 'phase-checkpoint status');
  assert(typeof payload.error === 'string', 'error must be reported');
  assert(result.status === 1, 'exit code must be 1 when the pipeline does not exist');
});

runTest('should print the phase-checkpoint usage when no operation is given', () => {
  const result = runScript('phase-checkpoint.js', []);
  const payload = parseStdout(result, 'phase-checkpoint usage');
  assert(typeof payload.usage === 'string', 'usage must be reported');
});

runTest('should print toon-helper stats for a JSON file', () => {
  const result = runScript('toon-helper.js', ['--stats', SPEC_PATH]);
  const payload = parseStdout(result, 'toon-helper stats');
  assert(payload.jsonExists === true, 'jsonExists must be true');
});

runTest('should print a document larger than one pipe buffer without truncating it', () => {
  const result = runScript('toon-helper.js', ['--read', LARGE_PATH]);
  assert(result.stdout.length > PIPE_BUFFER_BYTES, 'fixture must exceed one pipe buffer');
  const payload = parseStdout(result, 'toon-helper read');
  assert(payload.rows.length === 96, 'all rows must be printed');
});

fs.rmSync(TEMP_DIR, { recursive: true, force: true });

const passed = testsRun - failures.length;
const summary = { suite: 'cli-json-output', total: testsRun, passed, failed: failures.length, failures };
process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
process.exitCode = failures.length > 0 ? 1 : 0;
