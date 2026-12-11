'use strict';

const path = require('path');
const { runCheck } = require('./_lib/run-check.js');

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

module.exports = { createFakeDb, loadRepository, runCheck };
