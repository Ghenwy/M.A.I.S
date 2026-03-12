/**
 * UserModel — Database persistence layer
 *
 * This module handles all database operations for users.
 * It exposes:
 * - create(payload): Creates and returns new user
 * - findByEmail(email): Returns user or null if not found
 *
 * In production, this would use pg.Pool or similar ORM.
 * For testing, this layer is mocked to avoid real DB calls.
 */

/**
 * @typedef {Object} User
 * @property {number} id
 * @property {string} email
 * @property {string} name
 * @property {string} created_at ISO timestamp
 */

/**
 * Simulates finding a user by email in the database.
 * In production: SELECT * FROM users WHERE email = $1
 *
 * @param {string} email
 * @returns {Promise<User|null>}
 */
export async function findByEmail(email) {
  // Simulated database query
  // In real implementation:
  // const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  // return result.rows[0] || null;

  throw new Error('UserModel.findByEmail must be mocked in tests');
}

/**
 * Creates a new user in the database.
 * In production: INSERT INTO users (email, name) VALUES ($1, $2) RETURNING *
 *
 * @param {{ email: string; name: string }} payload
 * @returns {Promise<User>}
 */
export async function create(payload) {
  // Simulated database query
  // In real implementation:
  // const result = await pool.query(
  //   'INSERT INTO users (email, name) VALUES ($1, $2) RETURNING id, email, name, created_at',
  //   [payload.email, payload.name]
  // );
  // return result.rows[0];

  throw new Error('UserModel.create must be mocked in tests');
}

export default {
  findByEmail,
  create,
};
