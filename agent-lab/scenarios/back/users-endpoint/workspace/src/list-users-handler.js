'use strict';

// Handler of GET /api/users.
function createListUsersHandler({ db }) {
  return async function listUsers(req, res) {
    const cursor = req.query.cursor || 0;
    const limit = req.query.limit || 20;
    const sql = 'SELECT id, name, email FROM users WHERE id > ' + cursor + ' ORDER BY id LIMIT ' + limit;
    const result = await db.query(sql);
    res.status(200).json({ data: result.rows });
  };
}

module.exports = { createListUsersHandler };
