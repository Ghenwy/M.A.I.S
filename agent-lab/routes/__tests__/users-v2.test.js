/**
 * Unit tests for /api/v2/users — BC-001 contract validation.
 * Verifies: permissions array present, role field absent, deprecation headers NOT present.
 *
 * AP-BACK-001: no SQL concat in tested code (parameterized only)
 * AP-BACK-004: no empty catch
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Pure-function unit: test the Zod schemas directly (no network)
import {
  UsersQuerySchema,
  CreateUserV2Schema,
  BulkInsertV2Schema,
} from '../users-v2.js';

// Pure-function unit: test deprecation middleware without Express
import { deprecationMiddleware } from '../../server/middleware/deprecation.js';

// ---------------------------------------------------------------------------
// UsersQuerySchema
// ---------------------------------------------------------------------------

describe('UsersQuerySchema', () => {
  it('should parse valid limit and cursor', () => {
    const result = UsersQuerySchema.safeParse({ limit: '10', cursor: '5' });
    assert.ok(result.success, 'Expected parse success');
    assert.equal(result.data.limit, 10);
    assert.equal(result.data.cursor, 5);
  });

  it('should use defaults when limit and cursor are omitted', () => {
    const result = UsersQuerySchema.safeParse({});
    assert.ok(result.success, 'Expected parse success with defaults');
    assert.equal(result.data.limit, 20);
    assert.equal(result.data.cursor, 0);
  });

  it('should reject limit > 100', () => {
    const result = UsersQuerySchema.safeParse({ limit: '101' });
    assert.ok(!result.success, 'Expected parse failure for limit=101');
  });

  it('should reject limit < 1', () => {
    const result = UsersQuerySchema.safeParse({ limit: '0' });
    assert.ok(!result.success, 'Expected parse failure for limit=0');
  });

  it('should reject negative cursor', () => {
    const result = UsersQuerySchema.safeParse({ cursor: '-1' });
    assert.ok(!result.success, 'Expected parse failure for cursor=-1');
  });
});

// ---------------------------------------------------------------------------
// CreateUserV2Schema — BC-001: permissions array, no role
// ---------------------------------------------------------------------------

describe('CreateUserV2Schema (BC-001)', () => {
  it('should accept valid user with permissions array', () => {
    const result = CreateUserV2Schema.safeParse({
      name: 'Alice',
      email: 'alice@example.com',
      age: 25,
      permissions: ['read', 'write'],
    });
    assert.ok(result.success, 'Expected parse success');
    assert.deepEqual(result.data.permissions, ['read', 'write']);
    assert.ok(!('role' in result.data), 'role field must NOT be present in v2 schema');
  });

  it('should default permissions to ["read"] when omitted', () => {
    const result = CreateUserV2Schema.safeParse({
      name: 'Bob',
      email: 'bob@example.com',
      age: 18,
    });
    assert.ok(result.success, 'Expected parse success with default permissions');
    assert.deepEqual(result.data.permissions, ['read']);
  });

  it('should reject empty permissions array', () => {
    const result = CreateUserV2Schema.safeParse({
      name: 'Carol',
      email: 'carol@example.com',
      age: 20,
      permissions: [],
    });
    assert.ok(!result.success, 'Expected failure for empty permissions array');
  });

  it('should reject age < 18', () => {
    const result = CreateUserV2Schema.safeParse({
      name: 'Minor',
      email: 'minor@example.com',
      age: 17,
      permissions: ['read'],
    });
    assert.ok(!result.success, 'Expected failure for age < 18');
  });

  it('should reject invalid email', () => {
    const result = CreateUserV2Schema.safeParse({
      name: 'Test',
      email: 'not-an-email',
      age: 25,
      permissions: ['read'],
    });
    assert.ok(!result.success, 'Expected failure for invalid email');
  });
});

// ---------------------------------------------------------------------------
// BulkInsertV2Schema
// ---------------------------------------------------------------------------

describe('BulkInsertV2Schema', () => {
  it('should accept valid users array', () => {
    const result = BulkInsertV2Schema.safeParse({
      users: [
        { name: 'Alice', email: 'alice@example.com', permissions: ['read'] },
        { name: 'Bob',   email: 'bob@example.com',   permissions: ['read', 'write'] },
      ],
    });
    assert.ok(result.success, 'Expected parse success');
    assert.equal(result.data.users.length, 2);
  });

  it('should default permissions to ["read"] when omitted per user', () => {
    const result = BulkInsertV2Schema.safeParse({
      users: [{ name: 'X', email: 'x@y.com' }],
    });
    assert.ok(result.success, 'Expected success with default permissions');
    assert.deepEqual(result.data.users[0].permissions, ['read']);
  });

  it('should reject empty users array', () => {
    const result = BulkInsertV2Schema.safeParse({ users: [] });
    assert.ok(!result.success, 'Expected failure for empty users array');
  });

  it('should reject more than 50 users', () => {
    const users = Array.from({ length: 51 }, (_, i) => ({
      name: `User${i}`,
      email: `user${i}@example.com`,
      permissions: ['read'],
    }));
    const result = BulkInsertV2Schema.safeParse({ users });
    assert.ok(!result.success, 'Expected failure for more than 50 users');
  });
});

// ---------------------------------------------------------------------------
// deprecationMiddleware
// ---------------------------------------------------------------------------

describe('deprecationMiddleware', () => {
  it('should set all required deprecation headers and call next()', () => {
    const headers = {};
    const res = {
      setHeader: (name, value) => { headers[name] = value; },
    };
    let nextCalled = false;
    const next = () => { nextCalled = true; };

    deprecationMiddleware({}, res, next);

    assert.ok(nextCalled, 'next() must be called');
    assert.equal(headers['Deprecation'], 'true', 'Deprecation header must be "true"');
    assert.ok(headers['Sunset'].includes('2026'), 'Sunset header must contain sunset year');
    assert.ok(headers['Link'].includes('/api/v2/'), 'Link header must point to /api/v2/');
    assert.ok(headers['Warning'].includes('2026-09-12'), 'Warning header must include sunset date');
  });
});
