/**
 * Unit tests for role-to-permissions-mapper.js (BC-001)
 *
 * Verifies the canonical role -> permissions mapping used during the
 * 6-month deprecation window (2026-03-12 to 2026-09-12).
 *
 * AP-BACK-001: no SQL. AP-BACK-004: no empty catch.
 * Coverage: all known roles, unknown roles, null/undefined input.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  roleToPermissions,
  KNOWN_PERMISSIONS,
} from '../role-to-permissions-mapper.js';

// ---------------------------------------------------------------------------
// Known role mappings
// ---------------------------------------------------------------------------

describe('roleToPermissions — known roles', () => {
  it('maps admin to full admin permission set', () => {
    const perms = roleToPermissions('admin');
    assert.ok(perms.includes('admin:read'), 'admin:read expected');
    assert.ok(perms.includes('admin:write'), 'admin:write expected');
    assert.ok(perms.includes('admin:delete'), 'admin:delete expected');
    assert.ok(perms.includes('users:manage'), 'users:manage expected');
    assert.ok(perms.includes('config:write'), 'config:write expected');
    assert.equal(perms.length, 5, 'admin must have exactly 5 permissions');
  });

  it('maps moderator to moderation permission set', () => {
    const perms = roleToPermissions('moderator');
    assert.ok(perms.includes('content:read'), 'content:read expected');
    assert.ok(perms.includes('content:write'), 'content:write expected');
    assert.ok(perms.includes('content:moderate'), 'content:moderate expected');
    assert.ok(perms.includes('users:read'), 'users:read expected');
    assert.equal(perms.length, 4, 'moderator must have exactly 4 permissions');
  });

  it('maps user to basic user permission set', () => {
    const perms = roleToPermissions('user');
    assert.ok(perms.includes('read:profile'), 'read:profile expected');
    assert.ok(perms.includes('write:profile'), 'write:profile expected');
    assert.ok(perms.includes('content:read'), 'content:read expected');
    assert.equal(perms.length, 3, 'user must have exactly 3 permissions');
  });

  it('maps viewer to read-only permission set', () => {
    const perms = roleToPermissions('viewer');
    assert.ok(perms.includes('read:profile'), 'read:profile expected');
    assert.ok(perms.includes('content:read'), 'content:read expected');
    assert.equal(perms.length, 2, 'viewer must have exactly 2 permissions');
  });

  it('maps service to internal service permission set', () => {
    const perms = roleToPermissions('service');
    assert.ok(perms.includes('internal:read'), 'internal:read expected');
    assert.ok(perms.includes('internal:write'), 'internal:write expected');
    assert.ok(perms.includes('service:invoke'), 'service:invoke expected');
    assert.equal(perms.length, 3, 'service must have exactly 3 permissions');
  });
});

// ---------------------------------------------------------------------------
// Unknown / missing roles — safe fallback
// ---------------------------------------------------------------------------

describe('roleToPermissions — unknown and missing input', () => {
  it('returns ["read:profile"] for an unknown role string', () => {
    const perms = roleToPermissions('superuser');
    assert.deepEqual(perms, ['read:profile'], 'unknown role must return safe fallback');
  });

  it('returns ["read:profile"] for undefined input', () => {
    const perms = roleToPermissions(undefined);
    assert.deepEqual(perms, ['read:profile'], 'undefined must return safe fallback');
  });

  it('returns ["read:profile"] for null input', () => {
    const perms = roleToPermissions(null);
    assert.deepEqual(perms, ['read:profile'], 'null must return safe fallback');
  });

  it('returns ["read:profile"] for empty string input', () => {
    const perms = roleToPermissions('');
    assert.deepEqual(perms, ['read:profile'], 'empty string must return safe fallback');
  });

  it('returns ["read:profile"] for numeric input coerced', () => {
    // @ts-ignore — intentional type mismatch to verify guard
    const perms = roleToPermissions(42);
    assert.deepEqual(perms, ['read:profile'], 'non-string input must return safe fallback');
  });
});

// ---------------------------------------------------------------------------
// Return type contract
// ---------------------------------------------------------------------------

describe('roleToPermissions — return type contract', () => {
  it('always returns an array', () => {
    for (const input of ['admin', 'viewer', undefined, null, '', 'unknown']) {
      // @ts-ignore
      const result = roleToPermissions(input);
      assert.ok(Array.isArray(result), `Expected array for input: ${input}`);
    }
  });

  it('never returns an empty array for any input', () => {
    for (const input of ['admin', 'viewer', undefined, null, '', 'unknown']) {
      // @ts-ignore
      const result = roleToPermissions(input);
      assert.ok(result.length > 0, `Empty array not allowed for input: ${input}`);
    }
  });

  it('always returns an array of non-empty strings', () => {
    const knownRoles = ['admin', 'moderator', 'user', 'viewer', 'service'];
    for (const role of knownRoles) {
      const result = roleToPermissions(role);
      for (const perm of result) {
        assert.equal(typeof perm, 'string', `Permission must be string, got ${typeof perm}`);
        assert.ok(perm.length > 0, `Permission string must not be empty`);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// KNOWN_PERMISSIONS set
// ---------------------------------------------------------------------------

describe('KNOWN_PERMISSIONS', () => {
  it('is a non-empty Set', () => {
    assert.ok(KNOWN_PERMISSIONS instanceof Set, 'Must be a Set');
    assert.ok(KNOWN_PERMISSIONS.size > 0, 'Must not be empty');
  });

  it('is frozen (immutable)', () => {
    assert.ok(Object.isFrozen(KNOWN_PERMISSIONS), 'KNOWN_PERMISSIONS must be frozen');
  });

  it('contains all permissions from all known roles', () => {
    const allExpected = [
      'admin:read', 'admin:write', 'admin:delete', 'users:manage', 'config:write',
      'content:read', 'content:write', 'content:moderate', 'users:read',
      'read:profile', 'write:profile',
      'internal:read', 'internal:write', 'service:invoke',
    ];
    for (const perm of allExpected) {
      assert.ok(KNOWN_PERMISSIONS.has(perm), `${perm} must be in KNOWN_PERMISSIONS`);
    }
  });

  it('includes all permissions returned by known role mappings', () => {
    const knownRoles = ['admin', 'moderator', 'user', 'viewer', 'service'];
    for (const role of knownRoles) {
      for (const perm of roleToPermissions(role)) {
        assert.ok(
          KNOWN_PERMISSIONS.has(perm),
          `Permission '${perm}' from role '${role}' must be in KNOWN_PERMISSIONS`,
        );
      }
    }
  });
});

// ---------------------------------------------------------------------------
// BC-001 contract check: no admin permissions for non-admin roles
// ---------------------------------------------------------------------------

describe('roleToPermissions — BC-001 privilege boundary', () => {
  it('moderator does not have admin:write permission', () => {
    const perms = roleToPermissions('moderator');
    assert.ok(!perms.includes('admin:write'), 'moderator must NOT have admin:write');
  });

  it('user does not have admin:write permission', () => {
    const perms = roleToPermissions('user');
    assert.ok(!perms.includes('admin:write'), 'user must NOT have admin:write');
  });

  it('viewer does not have write:profile permission', () => {
    const perms = roleToPermissions('viewer');
    assert.ok(!perms.includes('write:profile'), 'viewer must NOT have write:profile');
  });

  it('service does not have admin:write permission', () => {
    const perms = roleToPermissions('service');
    assert.ok(!perms.includes('admin:write'), 'service must NOT have admin:write');
  });
});
