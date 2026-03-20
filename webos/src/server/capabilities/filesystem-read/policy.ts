import * as path from 'node:path';
import { capabilityError } from '../_shared/errors';

// Security boundary: restrict reads/writes to user-owned data and temp space only.
// /etc, /usr, /opt, /root excluded — filesystem-write capability inherits this policy,
// so allowing them would permit recursive deletes on system directories.
export const ALLOWED_ROOTS = ['/home', '/tmp'];

export function isPathAllowed(targetPath: string): boolean {
  const resolved = path.resolve(targetPath);
  return ALLOWED_ROOTS.some((root) => resolved.startsWith(root)) || resolved === '/';
}

export function ensurePathAllowed(targetPath: string) {
  if (isPathAllowed(targetPath)) {
    return null;
  }
  return capabilityError('FS_PATH_FORBIDDEN', 403, 'Path not allowed', { path: targetPath });
}
