import { z } from 'zod';
import fs from 'fs';
import path from 'path';

const PASSIVE_DIRS = new Set([
  'node_modules', 'dist', '.git', 'coverage', 'build',
  '__pycache__', '.venv', 'venv', '.cache', 'tmp', 'temp',
]);

const CODE_EXTENSIONS = new Set([
  '.ts', '.js', '.mjs', '.cjs', '.svelte', '.vue',
  '.py', '.go', '.rs', '.java',
]);

const InputSchema = z.object({
  dirPath: z.string().min(1),
  maxDepth: z.number().int().min(0).optional(),
});

/**
 * Recursively scans a directory for code files.
 * @param {object} input - { dirPath, maxDepth? }
 * @returns {Promise<{ files: Array<{name,path,size,mtime,extension}>, scanned: number }>}
 */
export async function scanDir(input) {
  const parsed = InputSchema.parse(input);
  const maxDepth = parsed.maxDepth ?? 8;
  const files = [];
  await walk(parsed.dirPath, 0, maxDepth, files);
  return { files, scanned: files.length };
}

async function walk(dirPath, currentDepth, maxDepth, files) {
  if (currentDepth > maxDepth) return;

  let entries;
  try {
    entries = await fs.promises.readdir(dirPath);
  } catch {
    return;
  }

  for (const entry of entries) {
    if (PASSIVE_DIRS.has(entry)) continue;

    const fullPath = path.join(dirPath, entry);

    let stat;
    try {
      stat = await fs.promises.stat(fullPath);
    } catch {
      continue;
    }

    if (stat.isDirectory()) {
      await walk(fullPath, currentDepth + 1, maxDepth, files);
    } else if (stat.isFile()) {
      const extension = path.extname(entry);
      if (CODE_EXTENSIONS.has(extension)) {
        files.push({
          name: entry,
          path: fullPath,
          size: stat.size,
          mtime: stat.mtimeMs,
          extension,
        });
      }
    }
  }
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const dirPath = process.argv[2];
  const maxDepth = process.argv[3] ? parseInt(process.argv[3], 10) : undefined;
  scanDir({ dirPath, maxDepth })
    .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
    .catch(err => {
      const code = err.code ?? 'UNKNOWN';
      console.error(JSON.stringify({ error: err.message, code }));
      process.exit(1);
    });
}
