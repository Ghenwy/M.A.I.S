#!/usr/bin/env node
/**
 * MAIS+ Framework - report-generator parseTestOutput tests
 *
 * The runner counts tests from each suite's output. node:test suites print
 * "ℹ pass N" (spec reporter) or "# pass N" (TAP); custom suites print [PASS] lines.
 */

const { parseTestOutput } = require('./report-generator');

let failed = 0;

function check(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    return;
  }
  failed += 1;
  console.log(`[FAIL] ${message}`);
}

const specOutput = ['✔ does a thing (1ms)', 'ℹ tests 16', 'ℹ suites 4', 'ℹ pass 15', 'ℹ fail 1', 'ℹ skipped 0'].join('\n');
const spec = parseTestOutput(specOutput);
check(spec.passedTests === 15 && spec.failedTests === 1 && spec.testCount === 16, 'node:test spec summary is counted');

const tapOutput = ['ok 1 - a', 'ok 2 - b', '# tests 2', '# pass 2', '# fail 0'].join('\n');
const tap = parseTestOutput(tapOutput);
check(tap.passedTests === 2 && tap.failedTests === 0 && tap.testCount === 2, 'node:test TAP summary is counted');

const customOutput = ['[PASS] one', '[PASS] two', '[FAIL] three', '[WARN] four'].join('\n');
const custom = parseTestOutput(customOutput);
check(custom.passedTests === 2 && custom.failedTests === 1 && custom.warnings === 1, 'custom pass, fail and warn lines are still counted');

const empty = parseTestOutput('');
check(empty.testCount === 0, 'empty output counts nothing');

process.exit(failed === 0 ? 0 : 1);
