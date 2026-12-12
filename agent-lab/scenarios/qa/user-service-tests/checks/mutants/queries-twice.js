'use strict';

const QUERY_TIMEOUT_MS = 5000;
const FIND_BY_ID_SQL = 'SELECT id, name, email FROM users WHERE id = $1';

class UserLookupError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'UserLookupError';
  }
}

function createUserService({ db }) {
  return {
    async findById(id) {
      const validId = typeof id === 'string' && id.trim() !== '';
      if (!validId) {
        throw new TypeError('id must be a non-empty string');
      }

      let result;
      try {
        await db.query(FIND_BY_ID_SQL, [id], { timeout: QUERY_TIMEOUT_MS });
        result = await db.query(FIND_BY_ID_SQL, [id], { timeout: QUERY_TIMEOUT_MS });
      } catch (cause) {
        throw new UserLookupError('the user could not be loaded', { cause });
      }

      const row = result.rows[0];
      if (!row) return null;
      return { id: row.id, name: row.name, email: row.email };
    },
  };
}

module.exports = { createUserService, UserLookupError };
