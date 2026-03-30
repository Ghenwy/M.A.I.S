/**
 * Integration Tests: POST /users Endpoint with PostgreSQL (REAL Infra via Testcontainers)
 *
 * THIS IS A TEMPLATE FOR PRODUCTION USE
 * Run this test when PostgreSQL testcontainers is available
 *
 * Prerequisites:
 * - npm install --save-dev testcontainers
 * - Docker daemon running
 * - Node >=18.0.0
 *
 * Usage:
 * npm test -- docs/testing/templates/users.integration.testcontainers.template.js
 *
 * Infra: REAL (PostgreSQL:15 via testcontainers)
 * Isolation: Transaction BEGIN/ROLLBACK (AP-QA-INT-001)
 * DB Assertions: Field-level SELECT validation (AP-QA-INT-005)
 */

import { describe, it, beforeAll, afterAll, beforeEach, afterEach, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import pg from 'pg';

// TEMPLATE NOTE: Uncomment when testcontainers is available
// import { PostgreSqlContainer } from 'testcontainers';

// ============================================================================
// TESTCONTAINERS SETUP (TEMPLATE)
// ============================================================================

let container; // PostgreSQL container instance
let db; // pg.Pool instance

class UserModel {
  /**
   * Create user in REAL PostgreSQL database
   */
  static async create({ email, name }) {
    // Validation
    if (!email || !name) {
      throw new Error('Email and name are required');
    }

    const query = `
      INSERT INTO users (email, name, created_at)
      VALUES ($1, $2, NOW())
      RETURNING id, email, name, created_at;
    `;

    try {
      const result = await db.query(query, [email, name]);
      return result.rows[0];
    } catch (err) {
      // PostgreSQL unique constraint violation (duplicate email)
      if (err.code === '23505') {
        const dupErr = new Error('Email already exists');
        dupErr.code = 'DUPLICATE_EMAIL';
        dupErr.statusCode = 409;
        throw dupErr;
      }
      throw err;
    }
  }

  static async findById(id) {
    const result = await db.query(
      'SELECT id, email, name, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findByEmail(email) {
    const result = await db.query(
      'SELECT id, email, name, created_at FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  }

  static async countAll() {
    const result = await db.query('SELECT COUNT(*) as count FROM users');
    return parseInt(result.rows[0].count, 10);
  }

  static async findAll() {
    const result = await db.query(
      'SELECT id, email, name, created_at FROM users ORDER BY id ASC'
    );
    return result.rows;
  }
}

describe.skip('POST /users - Integration Tests (PostgreSQL Testcontainers)', () => {
  // Skip by default; use .only when testcontainers available
  // Change to describe() when ready for production

  let app;
  let server;
  let serverAddress;

  // ====================================================================
  // LIFECYCLE: beforeAll, afterAll, beforeEach, afterEach
  // ====================================================================

  beforeAll(async () => {
    // TEMPLATE: Uncomment when ready
    /*
    // 1. Start PostgreSQL container
    container = await new PostgreSqlContainer('postgres:15')
      .withDatabase('test_db')
      .withUsername('test_user')
      .withUserPassword('test_pass')
      .start();

    // 2. Create connection pool
    db = new pg.Pool({
      host: container.getHost(),
      port: container.getFirstMappedPort(),
      database: 'test_db',
      user: 'test_user',
      password: 'test_pass'
    });

    // 3. Migrate schema (create users table)
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE UNIQUE INDEX idx_users_email ON users(email);
    `);

    console.log(`PostgreSQL container running on port ${container.getFirstMappedPort()}`);
    */

    // 4. Initialize Express app
    app = express();
    app.use(express.json());

    // Route: POST /users
    app.post('/users', async (req, res) => {
      try {
        const { email, name } = req.body;

        if (!email || !name) {
          return res.status(400).json({
            error: 'ValidationError',
            message: 'Email and name are required',
            details: { email: !email ? 'required' : null, name: !name ? 'required' : null }
          });
        }

        const user = await UserModel.create({ email, name });

        res.status(201).json({
          id: user.id,
          email: user.email,
          name: user.name,
          createdAt: user.created_at.toISOString()
        });
      } catch (err) {
        if (err.code === 'DUPLICATE_EMAIL') {
          return res.status(409).json({
            error: 'ConflictError',
            message: 'Email already in use',
            code: 'DUPLICATE_EMAIL'
          });
        }

        res.status(500).json({
          error: 'InternalServerError',
          message: err.message || 'Failed to create user'
        });
      }
    });

    // Route: GET /users
    app.get('/users', async (req, res) => {
      const users = await UserModel.findAll();
      res.status(200).json(users);
    });

    // Route: GET /users/:id
    app.get('/users/:id', async (req, res) => {
      const user = await UserModel.findById(parseInt(req.params.id));
      if (!user) {
        return res.status(404).json({ error: 'NotFound' });
      }
      res.status(200).json({
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.created_at.toISOString()
      });
    });

    // Start server
    await new Promise((resolve, reject) => {
      server = app.listen(0, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    serverAddress = server.address();
    console.log(`Test server listening on port ${serverAddress.port}`);
  });

  afterAll(async () => {
    // Close server
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      console.log('Test server closed');
    }

    // Close DB connection pool
    if (db) {
      await db.end();
      console.log('DB connection pool closed');
    }

    // Stop container
    if (container) {
      await container.stop();
      console.log('PostgreSQL container stopped');
    }
  });

  beforeEach(async () => {
    // Start transaction for isolation
    // TEMPLATE: Uncomment when ready
    /*
    await db.query('BEGIN TRANSACTION ISOLATION LEVEL READ COMMITTED');
    console.log('Transaction started');
    */
  });

  afterEach(async () => {
    // Rollback transaction (AP-QA-INT-001)
    // TEMPLATE: Uncomment when ready
    /*
    try {
      await db.query('ROLLBACK');
      console.log('Transaction rolled back');
    } catch (err) {
      console.warn('Rollback error:', err.message);
    }

    // Verify rollback: COUNT(*) = 0
    const count = await UserModel.countAll();
    expect(count).toBe(0);
    */
  });

  // ====================================================================
  // TEST: Happy Path
  // ====================================================================

  it('should create user with valid email and name', async () => {
    const payload = {
      email: 'alice@example.com',
      name: 'Alice Smith'
    };

    const response = await request(app)
      .post('/users')
      .send(payload)
      .expect(201);

    expect(response.body).toHaveProperty('id');
    expect(response.body.email).toBe('alice@example.com');
    expect(response.body.name).toBe('Alice Smith');

    // DB assertion (AP-QA-INT-005)
    // const user = await UserModel.findById(response.body.id);
    // expect(user.email).toBe('alice@example.com');
  });

  // ====================================================================
  // TEST: Duplicate Email
  // ====================================================================

  it('should reject duplicate email with 409 Conflict', async () => {
    const payload = {
      email: 'bob@example.com',
      name: 'Bob Jones'
    };

    // First user succeeds
    await request(app)
      .post('/users')
      .send(payload)
      .expect(201);

    // Second user with same email fails
    const response = await request(app)
      .post('/users')
      .send({ ...payload, name: 'Bob Different' })
      .expect(409);

    expect(response.body.error).toBe('ConflictError');
    expect(response.body.code).toBe('DUPLICATE_EMAIL');

    // DB assertion: only one user (AP-QA-INT-005)
    // const count = await UserModel.countAll();
    // expect(count).toBe(1);
  });

  // ====================================================================
  // TEST: Missing Email
  // ====================================================================

  it('should reject missing email with 400 ValidationError', async () => {
    const response = await request(app)
      .post('/users')
      .send({ name: 'Charlie' })
      .expect(400);

    expect(response.body.error).toBe('ValidationError');

    // DB assertion: no user created
    // const count = await UserModel.countAll();
    // expect(count).toBe(0);
  });

  // ====================================================================
  // TEST: Missing Name
  // ====================================================================

  it('should reject missing name with 400 ValidationError', async () => {
    const response = await request(app)
      .post('/users')
      .send({ email: 'david@example.com' })
      .expect(400);

    expect(response.body.error).toBe('ValidationError');

    // DB assertion: no user created
    // const count = await UserModel.countAll();
    // expect(count).toBe(0);
  });

  // ====================================================================
  // NOTES FOR PRODUCTION USE
  // ====================================================================

  /*
   * To enable this test:
   *
   * 1. Install testcontainers:
   *    npm install --save-dev testcontainers @testcontainers/postgresql
   *
   * 2. Uncomment all "TEMPLATE: Uncomment" sections
   *
   * 3. Import PostgreSQL container:
   *    import { PostgreSqlContainer } from '@testcontainers/postgresql';
   *
   * 4. Change describe.skip to describe:
   *    describe('POST /users - Integration Tests (PostgreSQL Testcontainers)', () => {
   *
   * 5. Run tests:
   *    npm test -- docs/testing/templates/users.integration.testcontainers.template.js
   *
   * Benefits of REAL infra (PostgreSQL):
   * - Full end-to-end integration with real database
   * - Validates SQL queries and constraints
   * - Tests unique key violations, transactions, concurrency
   * - Production-representative behavior
   *
   * Trade-offs:
   * - Slower than SIMULATED (container startup: ~3-5s overhead)
   * - Requires Docker daemon
   * - Better for CI/CD validation than local dev
   */
});
