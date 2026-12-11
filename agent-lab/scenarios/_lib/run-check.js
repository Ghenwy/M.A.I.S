'use strict';

/**
 * Shared runner for scenario checks. A check passes only when its function
 * runs to the end without throwing.
 */

const UNFINISHED_MESSAGE = 'the check ended before its assertions finished';

function reportFailure(error) {
  const message = error && error.message ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}

/**
 * Run a sync or async check; any thrown error or failed assertion ends with exit code 1.
 * A pending promise does not keep Node alive, so code under test that never settles
 * would end the process with exit code 0: the exit listener turns that, and a
 * process.exit() called by the code under test, into a failure.
 */
function runCheck(check) {
  let finished = false;
  process.on('exit', () => {
    if (finished) return;
    reportFailure(new Error(UNFINISHED_MESSAGE));
  });
  const markFinished = () => {
    finished = true;
  };
  const failAndFinish = (error) => {
    finished = true;
    reportFailure(error);
  };
  const pending = Promise.resolve().then(check);
  pending.then(markFinished, failAndFinish);
}

module.exports = { UNFINISHED_MESSAGE, runCheck };
