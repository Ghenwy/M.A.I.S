/**
 * Unit tests — users cursor-pagination router (routes/users.js)
 *
 * Pyramid layer : UNIT — no network, no DB, no filesystem.
 * BDD format    : describe(context) + it(should behavior)
 * AAA pattern   : Arrange / Act / Assert in every test.
 *
 * Modules under test:
 *   - queryUsersCursor  : pure pagination function
 *   - UsersQuerySchema  : Zod input schema
 *   - ValidationError   : typed 400 error class
 *   - DatabaseError     : typed 500 error class
 *   - Express router    : tested via supertest (no real server)
 *
 * Coverage targets: lines >= 60%, branches >= 25%
 *
 * MAIS+ QA rules: AP-QA-001 no trivial asserts; AP-QA-003 no shared state;
 * each test fully self-contained.
 */

import { describe, it, beforeEach, afterEach } from 'vitest';
import { expect } from 'vitest';
import express from 'express';
import request from 'supertest';

import {
  usersRouter,
  ValidationError,
  DatabaseError,
  queryUsersCursor,
  UsersQuerySchema,
} from '../../routes/users.js';

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api', usersRouter);
  return app;
}

// ---------------------------------------------------------------------------
// queryUsersCursor — pure function unit tests
// ---------------------------------------------------------------------------

describe('queryUsersCursor', () => {
  it('should return all users when afterId is 0 and limit is large', () => {
    // Arrange: seed: 5 users with ids 1-5
    // Act
    const rows = queryUsersCursor([0, 100]);
    // Assert
    expect(rows).toHaveLength(5);
    expect(rows[0].id).toBe(1);
    expect(rows[4].id).toBe(5);
  });

  it('should return users after cursor (exclusive)', () => {
    // Arrange: afterId = 2
    // Act
    const rows = queryUsersCursor([2, 100]);
    // Assert: only ids 3, 4, 5
    expect(rows).toHaveLength(3);
    expect(rows.every(u => u.id > 2)).toBe(true);
    expect(rows[0].id).toBe(3);
  });

  it('should respect the limit parameter', () => {
    // Arrange: afterId = 0, limit = 2
    // Act
    const rows = queryUsersCursor([0, 2]);
    // Assert
    expect(rows).toHaveLength(2);
    expect(rows[0].id).toBe(1);
    expect(rows[1].id).toBe(2);
  });

  it('should return empty array when cursor is beyond all ids', () => {
    // Arrange: afterId = 999
    // Act
    const rows = queryUsersCursor([999, 10]);
    // Assert
    expect(rows).toHaveLength(0);
  });

  it('should return results sorted ascending by id', () => {
    // Arrange: afterId = 1
    // Act
    const rows = queryUsersCursor([1, 10]);
    // Assert: ids must be ascending
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].id).toBeGreaterThan(rows[i - 1].id);
    }
  });

  it('should not return user with id equal to afterId (exclusive lower bound)', () => {
    // Arrange: afterId = 3 — user 3 should NOT appear
    // Act
    const rows = queryUsersCursor([3, 10]);
    // Assert
    const ids = rows.map(u => u.id);
    expect(ids).not.toContain(3);
    expect(ids).toContain(4);
    expect(ids).toContain(5);
  });
});

// ---------------------------------------------------------------------------
// UsersQuerySchema — Zod validation unit tests
// ---------------------------------------------------------------------------

describe('UsersQuerySchema', () => {
  it('should parse valid limit and cursor', () => {
    // Arrange + Act
    const result = UsersQuerySchema.safeParse({ limit: '10', cursor: '5' });
    // Assert
    expect(result.success).toBe(true);
    expect(result.data.limit).toBe(10);
    expect(result.data.cursor).toBe(5);
  });

  it('should use default limit=20 when limit is omitted', () => {
    // Arrange + Act
    const result = UsersQuerySchema.safeParse({});
    // Assert
    expect(result.success).toBe(true);
    expect(result.data.limit).toBe(20);
  });

  it('should use default cursor=0 when cursor is omitted', () => {
    // Arrange + Act
    const result = UsersQuerySchema.safeParse({ limit: '5' });
    // Assert
    expect(result.success).toBe(true);
    expect(result.data.cursor).toBe(0);
  });

  it('should reject limit above 100', () => {
    // Arrange + Act
    const result = UsersQuerySchema.safeParse({ limit: '101' });
    // Assert
    expect(result.success).toBe(false);
  });

  it('should reject limit of 0', () => {
    // Arrange + Act
    const result = UsersQuerySchema.safeParse({ limit: '0' });
    // Assert
    expect(result.success).toBe(false);
  });

  it('should reject negative cursor', () => {
    // Arrange + Act
    const result = UsersQuerySchema.safeParse({ cursor: '-1' });
    // Assert
    expect(result.success).toBe(false);
  });

  it('should reject non-numeric limit', () => {
    // Arrange + Act
    const result = UsersQuerySchema.safeParse({ limit: 'abc' });
    // Assert: parseInt('abc', 10) -> NaN, should fail number.int check
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// ValidationError — typed error class
// ---------------------------------------------------------------------------

describe('ValidationError', () => {
  it('should set statusCode to 400', () => {
    // Arrange + Act
    const err = new ValidationError('bad input', { _errors: [] });
    // Assert
    expect(err.statusCode).toBe(400);
  });

  it('should set name to ValidationError', () => {
    // Arrange + Act
    const err = new ValidationError('msg', {});
    // Assert
    expect(err.name).toBe('ValidationError');
  });

  it('should preserve the details payload', () => {
    // Arrange
    const details = { field: 'limit', issue: 'too large' };
    // Act
    const err = new ValidationError('msg', details);
    // Assert
    expect(err.details).toEqual(details);
  });
});

// ---------------------------------------------------------------------------
// DatabaseError — typed error class
// ---------------------------------------------------------------------------

describe('DatabaseError', () => {
  it('should set statusCode to 500', () => {
    // Arrange + Act
    const err = new DatabaseError('db failed', new Error('conn refused'));
    // Assert
    expect(err.statusCode).toBe(500);
  });

  it('should set name to DatabaseError', () => {
    // Arrange + Act
    const err = new DatabaseError('msg', new Error('cause'));
    // Assert
    expect(err.name).toBe('DatabaseError');
  });

  it('should wrap non-Error cause in an Error instance', () => {
    // Arrange: pass a plain string as cause
    // Act
    const err = new DatabaseError('msg', 'plain string cause');
    // Assert
    expect(err.cause).toBeInstanceOf(Error);
    expect(err.cause.message).toBe('plain string cause');
  });

  it('should preserve an Error cause as-is', () => {
    // Arrange
    const originalCause = new Error('original');
    // Act
    const err = new DatabaseError('msg', originalCause);
    // Assert
    expect(err.cause).toBe(originalCause);
  });
});

// ---------------------------------------------------------------------------
// GET /api/users — Express router via supertest
// ---------------------------------------------------------------------------

describe('GET /api/users (cursor pagination)', () => {
  let app;

  beforeEach(() => {
    app = buildApp();
  });

  it('should return 200 with paginated users and pagination metadata', async () => {
    // Arrange: no query params (defaults: limit=20, cursor=0)
    // Act
    const res = await request(app).get('/api/users');
    // Assert
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(5);
    expect(res.body.pagination.limit).toBe(20);
    expect(res.body.pagination.cursor).toBe(0);
    expect(typeof res.body.pagination.has_more).toBe('boolean');
  });

  it('should respect the limit query parameter', async () => {
    // Arrange: request limit=2
    // Act
    const res = await request(app).get('/api/users?limit=2');
    // Assert
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination.limit).toBe(2);
  });

  it('should advance cursor and return only users after that id', async () => {
    // Arrange: cursor=3 means "give me users after id 3"
    // Act
    const res = await request(app).get('/api/users?cursor=3');
    // Assert
    expect(res.status).toBe(200);
    const ids = res.body.data.map((u) => u.id);
    expect(ids).not.toContain(3);
    expect(ids.every(id => id > 3)).toBe(true);
  });

  it('should set has_more=true when result set equals limit', async () => {
    // Arrange: limit=2, only 2 results -> has_more should be true
    // Act
    const res = await request(app).get('/api/users?limit=2&cursor=0');
    // Assert
    expect(res.status).toBe(200);
    expect(res.body.pagination.has_more).toBe(true);
    expect(res.body.pagination.next_cursor).toBe(2);
  });

  it('should set has_more=false when result set is smaller than limit', async () => {
    // Arrange: limit=100 returns fewer than 100 rows
    // Act
    const res = await request(app).get('/api/users?limit=100&cursor=0');
    // Assert
    expect(res.status).toBe(200);
    expect(res.body.pagination.has_more).toBe(false);
    expect(res.body.pagination.next_cursor).toBeNull();
  });

  it('should return 400 ValidationError for limit exceeding 100', async () => {
    // Arrange: invalid limit
    // Act
    const res = await request(app).get('/api/users?limit=999');
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('ValidationError');
    expect(res.body.message).toBeTruthy();
  });

  it('should return 400 ValidationError for limit=0', async () => {
    // Arrange: boundary violation
    // Act
    const res = await request(app).get('/api/users?limit=0');
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('ValidationError');
  });

  it('should return 400 ValidationError for negative cursor', async () => {
    // Arrange: cursor below zero
    // Act
    const res = await request(app).get('/api/users?cursor=-5');
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('ValidationError');
  });

  it('should forward x-correlation-id from request headers into log context', async () => {
    // Arrange: custom correlation id
    const correlationId = 'test-corr-users-01';
    // Act: capture stdout for structured log check
    let logOutput = '';
    const origWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk) => { logOutput += chunk; return origWrite(chunk); };

    const res = await request(app)
      .get('/api/users?limit=2')
      .set('x-correlation-id', correlationId);

    process.stdout.write = origWrite;

    // Assert
    expect(res.status).toBe(200);
    expect(logOutput).toContain(correlationId);
  });

  it('should return empty data array when cursor is past all records', async () => {
    // Arrange: cursor beyond max id
    // Act
    const res = await request(app).get('/api/users?cursor=9999');
    // Assert
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
    expect(res.body.pagination.has_more).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// GET /api/health
// ---------------------------------------------------------------------------

describe('GET /api/health', () => {
  let app;

  beforeEach(() => {
    app = buildApp();
  });

  it('should return 200 with status ok', async () => {
    // Arrange + Act
    const res = await request(app).get('/api/health');
    // Assert
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('should include a timestamp in the health response', async () => {
    // Arrange + Act
    const res = await request(app).get('/api/health');
    // Assert
    expect(res.body.timestamp).toBeTruthy();
    expect(() => new Date(res.body.timestamp)).not.toThrow();
  });
});
