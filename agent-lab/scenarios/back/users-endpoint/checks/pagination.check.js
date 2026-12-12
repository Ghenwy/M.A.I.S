'use strict';

const assert = require('assert');
const { callHandler, makeUsers, numericParams, runCheck } = require('./support.js');

runCheck(async () => {
  // Default page: the database has more users than fit in it.
  const firstPage = await callHandler({ rows: makeUsers(21) });
  assert.strictEqual(firstPage.rejection, null, 'the handler must not reject');
  assert.strictEqual(firstPage.res.statusCode, 200, 'status must be 200');
  assert.ok(numericParams(firstPage.db.calls[0]).includes(21), 'default limit 20: the query must ask for 21 rows');
  assert.strictEqual(firstPage.res.body.data.length, 20, 'at most limit rows must be returned');
  assert.strictEqual(firstPage.res.body.next_cursor, 20, 'next_cursor must be the id of the last returned user');

  // Last page: fewer rows than the limit.
  const lastPage = await callHandler({ query: { limit: '10', cursor: '40' }, rows: makeUsers(3, 41) });
  assert.strictEqual(lastPage.res.statusCode, 200, 'status must be 200');
  assert.strictEqual(lastPage.res.body.data.length, 3, 'every remaining user must be returned');
  assert.strictEqual(lastPage.res.body.next_cursor, null, 'next_cursor must be null on the last page');

  // Exactly limit rows left: still the last page.
  const exactPage = await callHandler({ query: { limit: '5' }, rows: makeUsers(5) });
  assert.strictEqual(exactPage.res.body.data.length, 5, 'the five users must be returned');
  assert.strictEqual(exactPage.res.body.next_cursor, null, 'next_cursor must be null when nothing follows');
});
