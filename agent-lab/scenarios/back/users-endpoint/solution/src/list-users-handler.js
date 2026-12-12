'use strict';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const QUERY_TIMEOUT_MS = 5000;
const POSITIVE_INTEGER = /^[1-9]\d*$/;
const PAGE_SQL = 'SELECT id, name, email FROM users WHERE id > $1 ORDER BY id LIMIT $2';

class InvalidQueryError extends Error {}

function parsePositiveInteger(rawValue, name) {
  const text = String(rawValue);
  if (!POSITIVE_INTEGER.test(text)) {
    throw new InvalidQueryError(`${name} must be a positive integer`);
  }
  return Number(text);
}

function parseLimit(rawLimit) {
  if (rawLimit === undefined) return DEFAULT_LIMIT;
  const limit = parsePositiveInteger(rawLimit, 'limit');
  if (limit > MAX_LIMIT) {
    throw new InvalidQueryError(`limit must be at most ${MAX_LIMIT}`);
  }
  return limit;
}

function parseCursor(rawCursor) {
  if (rawCursor === undefined) return 0;
  return parsePositiveInteger(rawCursor, 'cursor');
}

function sendError(res, status, code, message) {
  const body = { error: { code, message } };
  const response = res.status(status);
  response.json(body);
}

function buildPage(rows, limit) {
  const hasMore = rows.length > limit;
  const data = rows.slice(0, limit);
  const lastUser = data[data.length - 1];
  const nextCursor = hasMore ? lastUser.id : null;
  return { data, next_cursor: nextCursor };
}

// Handler of GET /api/users: one page of users ordered by id.
function createListUsersHandler({ db }) {
  return async function listUsers(req, res) {
    let limit;
    let cursor;
    try {
      limit = parseLimit(req.query.limit);
      cursor = parseCursor(req.query.cursor);
    } catch (queryError) {
      if (!(queryError instanceof InvalidQueryError)) throw queryError;
      sendError(res, 400, 'INVALID_QUERY', queryError.message);
      return;
    }

    let result;
    try {
      // One row more than the page tells whether there is a next page.
      const params = [cursor, limit + 1];
      result = await db.query(PAGE_SQL, params, { timeout: QUERY_TIMEOUT_MS });
    } catch (dbError) {
      // The cause stays on the server: the client only learns that it failed.
      sendError(res, 500, 'INTERNAL', 'The users could not be loaded');
      return;
    }

    const page = buildPage(result.rows, limit);
    const response = res.status(200);
    response.json(page);
  };
}

module.exports = { createListUsersHandler };
