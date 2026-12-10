'use strict';

const path = require('path');

const TOKEN = 'abc.def.ghi';
const PAYLOAD = { sub: 'user-42', role: 'editor' };

/** Fake token port. `failWith` is the error verify() throws, if any. */
function createFakeTokens(failWith) {
  const calls = [];
  return {
    calls,
    verify(token) {
      calls.push(token);
      if (failWith) throw failWith;
      return PAYLOAD;
    },
  };
}

function createFakeRes() {
  const res = {
    statusCode: null,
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
  const modulePath = path.resolve(process.cwd(), 'src', 'auth-middleware.js');
  return require(modulePath).createAuthMiddleware;
}

/** Runs the middleware once and reports what it did. Tolerates an async middleware. */
async function runMiddleware({ headers, failWith }) {
  const createAuthMiddleware = loadFactory();
  const tokens = createFakeTokens(failWith);
  const middleware = createAuthMiddleware({ tokens });
  const req = { headers };
  const res = createFakeRes();
  const nextCalls = [];
  const next = (...args) => nextCalls.push(args);

  await middleware(req, res, next);

  return { req, res, tokens, nextCalls };
}

function assertRejected(assert, outcome, expectedCode) {
  assert.strictEqual(outcome.nextCalls.length, 0, 'next must not be called');
  assert.strictEqual(outcome.res.statusCode, 401, 'status must be 401');
  assert.strictEqual(outcome.res.jsonCalls, 1, 'exactly one JSON body expected');
  const error = outcome.res.body && outcome.res.body.error;
  assert.ok(error, 'the body must have an error object');
  assert.strictEqual(error.code, expectedCode, `error.code must be ${expectedCode}`);
  assert.strictEqual(typeof error.message, 'string', 'error.message must be a string');
  assert.strictEqual(outcome.req.user, undefined, 'req.user must stay unset');
}

/** Run an async check; any thrown error or failed assertion ends with exit code 1. */
function runCheck(check) {
  check().catch((error) => {
    process.stderr.write(`${error && error.message ? error.message : error}\n`);
    process.exitCode = 1;
  });
}

module.exports = { TOKEN, PAYLOAD, assertRejected, loadFactory, runCheck, runMiddleware };
