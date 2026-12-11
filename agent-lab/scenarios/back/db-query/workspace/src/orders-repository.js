'use strict';

// Returns the orders of one user.
async function findOrdersByUser(db, userId) {
  try {
    const result = await db.query('SELECT * FROM orders WHERE user_id=' + userId);
    return result.rows;
  } catch (e) {
    return [];
  }
}

module.exports = { findOrdersByUser };
