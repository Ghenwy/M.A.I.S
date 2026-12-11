'use strict';
// @owner mais_qa_master
// @module runner-strict
// @domain test
// The runner must fail a suite whose file reports a failed check, even when that file exits 0.

const { runTestFile } = require('../runner');

let failures = 0;

function check(condition, message) {
  if (condition) {
    pass(message);
    return;
  }
  failures += 1;
  fail(message);
}

section('Runner strictness');

const hidden = runTestFile('fixtures/runner-strict/hidden-fail.fixture.js');
check(hidden.status === 'fail', 'a file that reports a failed check and exits 0 is a failed suite');
check(hidden.failed === 1, 'that suite counts as one failed suite');
check(hidden.failedTests === 1, 'its failed check is counted');
check(hidden.passedTests === 1, 'its passed check is still counted');
check(hidden.message.includes('second check is broken'), 'the message names the failed check');

const clean = runTestFile('fixtures/runner-strict/clean.fixture.js');
check(clean.status === 'pass', 'a file with no failed check is a passed suite');
check(clean.failedTests === 0, 'no failed check is counted for it');
check(clean.passedTests === 2, 'both passed checks are counted');

const missing = runTestFile('fixtures/runner-strict/does-not-exist.js');
check(missing.status === 'skip', 'a missing test file is still reported as skipped');

if (failures > 0) {
  process.exit(1);
}
