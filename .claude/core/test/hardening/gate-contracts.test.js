#!/usr/bin/env node
/**
 * MAIS+ Gate Contracts Test Suite
 *
 * Validates fail-closed helpers and gate result contract checks.
 */

const {
  parseJsonStrict,
  createBrokenGateResult,
  validateProducedGateResult
} = require('../../scripts/hardening/framework-health');

let testsRun = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function runTest(name, fn) {
  testsRun++;
  try {
    fn();
  } catch (error) {
    testsFailed++;
    process.stderr.write(`FAIL ${name}: ${error.message}\n`);
  }
}

runTest('parseJsonStrict rejects empty stdout', () => {
  const result = parseJsonStrict('');
  assert(result.ok === false, 'Empty stdout should fail');
  assert(result.reason === 'EMPTY_STDOUT', 'Should report EMPTY_STDOUT');
});

runTest('parseJsonStrict rejects invalid JSON', () => {
  const result = parseJsonStrict('{invalid');
  assert(result.ok === false, 'Invalid JSON should fail');
  assert(result.reason === 'INVALID_JSON', 'Should report INVALID_JSON');
});

runTest('createBrokenGateResult marks BROKEN_GATE and records timeout evidence', () => {
  const result = createBrokenGateResult(
    'synthetic-gate',
    { exitCode: 1, stdout: '', stderr: '', timedOut: true, errorMessage: 'timeout' },
    'Synthetic timeout'
  );
  assert(result.status === 'BROKEN_GATE', 'Broken result should expose BROKEN_GATE');
  assert(result.error.details.timed_out === true, 'Broken result should preserve timeout evidence');
});

runTest('validateProducedGateResult accepts coherent PASS gate', () => {
  const result = validateProducedGateResult('coherent-gate', { exitCode: 0 }, {
    gate_id: 'coherent-gate',
    status: 'PASS',
    exit_code: 0,
    summary: { message: 'ok', totals: {} },
    evidence: { generated_at: new Date().toISOString() },
    schema: 'gate_result.schema.json',
    version: '1.0.0'
  });
  assert(result.valid === true, 'Coherent PASS gate should validate');
});

runTest('validateProducedGateResult rejects exit/status mismatch', () => {
  const result = validateProducedGateResult('broken-gate', { exitCode: 1 }, {
    gate_id: 'broken-gate',
    status: 'PASS',
    exit_code: 1,
    summary: { message: 'incorrect', totals: {} },
    evidence: { generated_at: new Date().toISOString() },
    schema: 'gate_result.schema.json',
    version: '1.0.0'
  });
  assert(result.valid === false, 'PASS with non-zero exit code must be rejected');
});

process.exit(testsFailed > 0 ? 1 : 0);
