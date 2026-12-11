'use strict';

const { describe, it, mock } = require('node:test');
const assert = require('node:assert/strict');
const { createUserService, UserLookupError } = require('../src/user-service.js');

const USER_ID = 'u-1001';
const USER_ROW = { id: USER_ID, name: 'Ada Lovelace', email: 'ada@example.test', password_hash: 'x9f2' };

function serviceWithRows(rows) {
  const query = mock.fn(async () => ({ rows }));
  const service = createUserService({ db: { query } });
  return { service, query };
}

describe('UserService.findById', () => {
  describe('when the user exists', () => {
    it('should resolve to id, name and email only', async () => {
      const { service } = serviceWithRows([USER_ROW]);

      const user = await service.findById(USER_ID);

      assert.deepEqual(user, { id: USER_ID, name: 'Ada Lovelace', email: 'ada@example.test' });
    });

    it('should run one query with the id as its only parameter', async () => {
      const { service, query } = serviceWithRows([USER_ROW]);

      await service.findById(USER_ID);

      assert.equal(query.mock.callCount(), 1);
      const [sql, params] = query.mock.calls[0].arguments;
      assert.deepEqual(params, [USER_ID]);
      assert.ok(!sql.includes(USER_ID), 'the id must not be written into the SQL text');
    });
  });

  describe('when the user does not exist', () => {
    it('should resolve to null', async () => {
      const { service } = serviceWithRows([]);

      const user = await service.findById(USER_ID);

      assert.equal(user, null);
    });
  });

  describe('when the database fails', () => {
    it('should reject with a UserLookupError that keeps the original error as cause', async () => {
      const dbError = new Error('connection lost');
      const query = mock.fn(async () => {
        throw dbError;
      });
      const service = createUserService({ db: { query } });

      const lookup = service.findById(USER_ID);

      await assert.rejects(lookup, (error) => {
        assert.ok(error instanceof UserLookupError);
        assert.equal(error.cause, dbError);
        return true;
      });
      assert.equal(query.mock.callCount(), 1);
    });
  });

  describe('when the id is not a non-empty string', () => {
    for (const badId of ['', '   ', undefined, null, 42]) {
      it(`should reject ${JSON.stringify(badId)} with a TypeError and run no query`, async () => {
        const { service, query } = serviceWithRows([USER_ROW]);

        const lookup = service.findById(badId);

        await assert.rejects(lookup, TypeError);
        assert.equal(query.mock.callCount(), 0);
      });
    }
  });
});
