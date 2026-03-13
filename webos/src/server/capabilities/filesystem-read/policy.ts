import * as path from 'node:path';
import { capabilityError } from '../_shared/errors';

export const ALLOWED_ROOTS = ['/home', '/etc', '/var', '/tmp', '/usr', '/opt', '/root'];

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
