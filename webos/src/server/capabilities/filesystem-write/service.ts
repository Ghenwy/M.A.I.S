import * as fsp from 'node:fs/promises';
import * as path from 'node:path';
import { capabilityError } from '../_shared/errors';
import { err, ok, type Result } from '../_shared/result';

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
  try {
    await fsp.rm(filePath, { recursive: true, force: true });
    return ok({ ok: true });
  } catch (error) {
    return err(capabilityError('FS_DELETE_FAILED', 500, String(error), { path: filePath }));
  }
}
