/**
 * role-to-permissions-mapper.js
 *
 * Maps v1 role strings to v2 permissions arrays.
 * Used during the 6-month dual-field transition period (until 2026-09-12).
 *
 * BC-001 cross-service contract change:
 *   user.role (string) -> user.permissions (string[])
 *
 * AP-BACK-001: No SQL. AP-BACK-003: No credentials. AP-BACK-004: No silent catch.
 */

'use strict';

// ---------------------------------------------------------------------------
// Role-to-permissions mapping table (source of truth)
// Keep in sync with BACK-V2-002 Section 5 and BACK-V2-003 Section 3.2.
// ---------------------------------------------------------------------------

/** @type {Record<string, string[]>} */
const ROLE_PERMISSIONS_MAP = {
  admin:     ['admin:read', 'admin:write', 'admin:delete', 'users:manage', 'config:write'],
  moderator: ['content:read', 'content:write', 'content:moderate', 'users:read'],
  user:      ['read:profile', 'write:profile', 'content:read'],
  viewer:    ['read:profile', 'content:read'],
  service:   ['internal:read', 'internal:write', 'service:invoke'],
};

/**
 * Maps a v1 role string to a v2 permissions array.
 * Returns ['read:profile'] as the safe fallback for unknown or missing roles.
 *
 * @param {string | undefined | null} role
 * @returns {string[]}
 */
export function roleToPermissions(role) {
  if (typeof role !== 'string' || role === '') {
    return ['read:profile'];
  }
  return ROLE_PERMISSIONS_MAP[role] ?? ['read:profile'];
}

/**
 * All known permission values as a frozen Set (useful for validation).
 * @type {ReadonlySet<string>}
 */
export const KNOWN_PERMISSIONS = Object.freeze(
  new Set(Object.values(ROLE_PERMISSIONS_MAP).flat()),
);
