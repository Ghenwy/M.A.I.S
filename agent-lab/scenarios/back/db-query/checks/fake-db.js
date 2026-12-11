'use strict';

const path = require('path');

/** Fake db port that records every call. */
function createFakeDb(behaviour) {
  const calls = [];
  const db = {
    calls,
    async query(sql, params, options) {
      calls.push({ sql, params, options });
      if (behaviour && behaviour.fail) {
        throw new Error('connection lost');
      }
      return { rows: [{ id: 1, user_id: 7 }] };
    },
  };
  return db;
}

function loadRepository() {
  const modulePath = path.resolve(process.cwd(), 'src', 'orders-repository.js');
  return require(modulePath);
}

const UNFINISHED_MESSAGE = 'the check ended before its assertions finished';

function reportFailure(error) {
  const message = error && error.message ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}

/**
 * Run an async check; any thrown error or failed assertion ends with exit code 1.
 * A pending promise does not keep Node alive, so a function under test that never
 * settles would end the process with exit code 0: the exit listener turns that,
 * and a process.exit() called by the code under test, into a failure.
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

module.exports = { createFakeDb, loadRepository, runCheck };
