'use strict';

const path = require('path');

function makeUsers(count, firstId = 1) {
  const users = [];
  for (let offset = 0; offset < count; offset += 1) {
    const id = firstId + offset;
    users.push({ id, name: `User ${id}`, email: `user${id}@example.test` });
  }
  return users;
}

/** Fake db port: records every call and answers `rows`, or rejects with `failWith`. */
function createFakeDb({ rows = [], failWith = null } = {}) {
  const calls = [];
  return {
    calls,
    async query(sql, params, options) {
      calls.push({ sql, params, options });
      if (failWith) throw failWith;
      return { rows };
    },
  };
}

function createFakeRes() {
  const res = {
    statusCode: 200,
    body: undefined,
    jsonCalls: 0,
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(body) {
      res.body = body;
      res.jsonCalls += 1;
      return res;
    },
  };
  return res;
}

function loadFactory() {
  const modulePath = path.resolve(process.cwd(), 'src', 'list-users-handler.js');
  return require(modulePath).createListUsersHandler;
}

/** Calls the handler once. A handler that rejects is reported in `rejection`. */
async function callHandler({ query = {}, rows, failWith }) {
  const createListUsersHandler = loadFactory();
  const db = createFakeDb({ rows, failWith });
  const handler = createListUsersHandler({ db });
  const req = { query };
  const res = createFakeRes();
  let rejection = null;

  try {
    await handler(req, res);
  } catch (error) {
    rejection = error;
  }

  return { db, res, rejection };
}

function numericParams(call) {
  const params = Array.isArray(call.params) ? call.params : [];
  return params.map((value) => Number(value));
}

/** Run an async check; any thrown error or failed assertion ends with exit code 1. */
function runCheck(check) {
  check().catch((error) => {
    process.stderr.write(`${error && error.message ? error.message : error}\n`);
    process.exitCode = 1;
  });
}

module.exports = { callHandler, loadFactory, makeUsers, numericParams, runCheck };
