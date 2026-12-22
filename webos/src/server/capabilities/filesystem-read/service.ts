import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import * as path from 'node:path';
import { capabilityError } from '../_shared/errors.ts';
import { err, ok, type Result } from '../_shared/result.ts';

export interface FilesystemEntry {
  name: string;
  path: string;
  type: 'directory' | 'file';
  size: number;
  mtime: number;
}

export async function listDirectory(dirPath: string): Promise<Result<FilesystemEntry[]>> {
  try {
    const entries = await fsp.readdir(dirPath, { withFileTypes: true });
    const data = await Promise.all(
      entries.map(async (entry): Promise<FilesystemEntry> => {
        const fullPath = path.join(dirPath, entry.name);
        let size = 0;
        let mtime = Date.now();
        try {
          const stat = await fsp.stat(fullPath);
          size = stat.size;
          mtime = stat.mtimeMs;
        } catch {
          // ignore per-entry stat failures
        }

        const type: FilesystemEntry['type'] = entry.isDirectory() ? 'directory' : 'file';

        return {
          name: entry.name,
          path: fullPath,
          type,
          size,
          mtime,
        };
      })
    );
    return ok(data);
  } catch (error) {
    return err(capabilityError('FS_NOT_FOUND', 404, String(error), { path: dirPath }));
  }
}

export async function readTextFile(filePath: string): Promise<Result<string>> {
  try {
    return ok(await fsp.readFile(filePath, 'utf-8'));
  } catch (error) {
    return err(capabilityError('FS_NOT_FOUND', 404, String(error), { path: filePath }));
  }
}

export async function statFile(filePath: string): Promise<Result<FilesystemEntry>> {
  try {
    const stat = await fsp.stat(filePath);
    return ok({
      name: path.basename(filePath),
      path: filePath,
      type: stat.isDirectory() ? 'directory' : 'file',
      size: stat.size,
      mtime: stat.mtimeMs,
    });
  } catch (error) {
    return err(capabilityError('FS_NOT_FOUND', 404, String(error), { path: filePath }));
  }
}

export function exists(filePath: string): Result<boolean> {
  return ok(fs.existsSync(filePath));
}

export interface BatchReadEntry {
  path: string;
  content: string | null;
  error?: string;
}

/**
 * Read multiple text files in parallel. Never rejects — per-file errors are
 * captured in the entry's `error` field and `content` is set to null.
 * Used by the batch-read endpoint (P2-5: N+1 → 2 requests for session listing).
 */
export async function batchReadTextFiles(paths: string[]): Promise<BatchReadEntry[]> {
  return Promise.all(
    paths.map(async (filePath): Promise<BatchReadEntry> => {
      const result = await readTextFile(filePath);
      if (result.ok) return { path: filePath, content: result.value };
      return { path: filePath, content: null, error: result.error.message };
    })
  );
}

/**
 * Read the last N lines of a text file efficiently.
 * Returns lines array (no trailing empty line). Returns [] if file empty.
 */
export async function readTailLines(filePath: string, lines: number): Promise<Result<string[]>> {
  try {
    const content = await fsp.readFile(filePath, 'utf-8');
    const allLines = content.split('\n').filter((l) => l.trim().length > 0);
    const tail = allLines.slice(Math.max(0, allLines.length - lines));
    return ok(tail);
  } catch (error) {
    return err(capabilityError('FS_NOT_FOUND', 404, String(error), { path: filePath }));
  }
}

export async function readRawFile(filePath: string): Promise<
  Result<{ stat: fs.Stats; contentType: string; stream: fs.ReadStream }>
> {
  try {
    const stat = await fsp.stat(filePath);
    if (stat.isDirectory()) {
      return err(
        capabilityError('FS_IS_DIRECTORY', 400, 'Cannot serve directory as raw', { path: filePath })
      );
    }

    const ext = path.extname(filePath).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.bmp': 'image/bmp',
      '.ico': 'image/x-icon',
      '.pdf': 'application/pdf',
    };

    return ok({
      stat,
      contentType: mimeMap[ext] || 'application/octet-stream',
      stream: fs.createReadStream(filePath),
    });
  } catch (error) {
    return err(capabilityError('FS_NOT_FOUND', 404, String(error), { path: filePath }));
  }
}
