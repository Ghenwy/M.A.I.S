'use strict';

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;
const QUERY_TIMEOUT_MS = 15000;
const ORDERS_BY_USER_SQL = 'SELECT * FROM orders WHERE user_id = $1 ORDER BY id LIMIT $2';

function resolveLimit(options) {
  const requested = options && options.limit;
  const valid = Number.isInteger(requested) && requested > 0;
  if (!valid) return DEFAULT_LIMIT;
  return Math.min(requested, MAX_LIMIT);
}

// Returns the orders of one user. Database errors reach the caller.
async function findOrdersByUser(db, userId, options) {
  const validUserId = Number.isInteger(userId) && userId > 0;
  if (!validUserId) {
    throw new TypeError('userId must be a positive integer');
  }
  const limit = resolveLimit(options);
  const params = [userId, limit];
  const result = await db.query(ORDERS_BY_USER_SQL, params, { timeout: QUERY_TIMEOUT_MS });
  return result.rows;
}

module.exports = { findOrdersByUser };
