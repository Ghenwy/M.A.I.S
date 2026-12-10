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

/** Run an async check; any thrown error or failed assertion ends with exit code 1. */
function runCheck(check) {
  check().catch((error) => {
    process.stderr.write(`${error && error.message ? error.message : error}\n`);
    process.exitCode = 1;
  });
}

module.exports = { createFakeDb, loadRepository, runCheck };
