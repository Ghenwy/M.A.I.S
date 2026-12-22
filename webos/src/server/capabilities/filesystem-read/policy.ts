import * as fs from 'node:fs';
import * as path from 'node:path';
import { capabilityError } from '../_shared/errors.ts';

// Security boundary: restrict reads/writes to user-owned data and temp space only.
// /etc, /usr, /opt, /root excluded — filesystem-write capability inherits this policy,
// so allowing them would permit recursive deletes on system directories.
export const ALLOWED_ROOTS = ['/home', '/tmp'];

/**
 * Resolve the canonical path with symlink expansion (C-03 fix).
 * Uses fs.realpathSync when the path exists so that symlinks pointing outside
 * ALLOWED_ROOTS are caught.  Falls back to path.resolve for non-existent paths
 * (they still undergo ALLOWED_ROOTS validation; they simply cannot exploit a
 * symlink that does not exist yet).
 */
function resolveCanonical(targetPath: string): string {
  try {
    return fs.realpathSync(targetPath);
  } catch {
    // Path does not exist — resolve lexically.  This is safe: a non-existent
    // path cannot be a symlink, so the ALLOWED_ROOTS check is sufficient.
    return path.resolve(targetPath);
  }
}

export function isPathAllowed(targetPath: string): boolean {
  // C-02 fix: removed `|| resolved === '/'`.  The root filesystem is NOT in
  // ALLOWED_ROOTS and must never be reachable via the policy.
  // C-03 fix: resolveCanonical expands symlinks before the prefix check so that
  // a symlink under /home or /tmp pointing to /etc/... is correctly rejected.
  const resolved = resolveCanonical(targetPath);
  return ALLOWED_ROOTS.some((root) => resolved.startsWith(root + '/') || resolved === root);
}

export function ensurePathAllowed(targetPath: string) {
  if (isPathAllowed(targetPath)) {
    return null;
  }
  return capabilityError('FS_PATH_FORBIDDEN', 403, 'Path not allowed', { path: targetPath });
}
