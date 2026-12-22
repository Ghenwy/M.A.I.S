import * as fsp from 'node:fs/promises';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { capabilityError } from '../_shared/errors.ts';
import { err, ok, type Result } from '../_shared/result.ts';
import { ALLOWED_ROOTS } from '../filesystem-read/policy.ts';

/**
 * Returns true when the resolved path must never be deleted:
 *  - filesystem root /
 *  - any ALLOWED_ROOT itself (/home, /tmp)
 *  - paths with fewer than 3 segments (/root/dir/item minimum)
 *  - symlinks whose real target resolves to a protected path
 *
 * Why separate from isPathAllowed: the read policy intentionally permits
 * resolved === '/' as a passthrough. The delete guard must be stricter —
 * recursive rm with force=true on / or /home would wipe the filesystem.
 */
function isDeleteProtected(filePath: string): boolean {
  const resolved = path.resolve(filePath);

  // Block filesystem root
  if (resolved === '/') return true;

  // Block ALLOWED_ROOTS themselves
  if (ALLOWED_ROOTS.some((r) => resolved === r)) return true;

  // Block shallow paths (minimum depth: /root/dir/item = 3 non-empty segments)
  const segments = resolved.split('/').filter((s) => s.length > 0);
  if (segments.length < 3) return true;

  // Resolve symlinks with a try/catch — the file may not yet exist
  try {
    const real = fs.realpathSync(resolved);
    if (real === '/') return true;
    if (ALLOWED_ROOTS.some((r) => real === r)) return true;
    const realSegments = real.split('/').filter((s) => s.length > 0);
    if (realSegments.length < 3) return true;
  } catch {
    // realpathSync throws if the path does not exist; treat as non-symlink and continue
  }

  return false;
}

export async function writeFile(
  filePath: string,
  content: string
): Promise<Result<{ ok: true }>> {
  try {
    const dir = path.dirname(filePath);
    await fsp.mkdir(dir, { recursive: true });
    await fsp.writeFile(filePath, content);
    return ok({ ok: true });
  } catch (error) {
    return err(capabilityError('FS_WRITE_FAILED', 500, String(error), { path: filePath }));
  }
}

export async function mkdir(dirPath: string): Promise<Result<{ ok: true }>> {
  try {
    await fsp.mkdir(dirPath, { recursive: true });
    return ok({ ok: true });
  } catch (error) {
    return err(capabilityError('FS_MKDIR_FAILED', 500, String(error), { path: dirPath }));
  }
}

export async function appendFile(
  filePath: string,
  content: string
): Promise<Result<{ ok: true }>> {
  try {
    const dir = path.dirname(filePath);
    await fsp.mkdir(dir, { recursive: true });
    await fsp.appendFile(filePath, content);
    return ok({ ok: true });
  } catch (error) {
    return err(capabilityError('FS_APPEND_FAILED', 500, String(error), { path: filePath }));
  }
}

export async function remove(filePath: string): Promise<Result<{ ok: true }>> {
  if (isDeleteProtected(filePath)) {
    return err(
      capabilityError('FS_DELETE_FORBIDDEN', 403, 'Cannot delete protected path', {
        path: filePath,
      })
    );
  }
  try {
    await fsp.rm(filePath, { recursive: true, force: true });
    return ok({ ok: true });
  } catch (error) {
    return err(capabilityError('FS_DELETE_FAILED', 500, String(error), { path: filePath }));
  }
}

export async function renameItem(
  oldPath: string,
  newPath: string
): Promise<Result<{ ok: true }>> {
  try {
    const dir = path.dirname(newPath);
    await fsp.mkdir(dir, { recursive: true });
    await fsp.rename(oldPath, newPath);
    return ok({ ok: true });
  } catch (error) {
    return err(capabilityError('FS_RENAME_FAILED', 500, String(error), { oldPath, newPath }));
  }
}

export async function copyItem(
  srcPath: string,
  destPath: string
): Promise<Result<{ ok: true }>> {
  try {
    const dir = path.dirname(destPath);
    await fsp.mkdir(dir, { recursive: true });
    await fsp.cp(srcPath, destPath, { recursive: true });
    return ok({ ok: true });
  } catch (error) {
    return err(capabilityError('FS_COPY_FAILED', 500, String(error), { srcPath, destPath }));
  }
}
