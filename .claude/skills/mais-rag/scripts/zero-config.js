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
});

/**
 * Scans one level deep and identifies candidate directories with enough code files.
 * @param {object} input - { dirPath }
 * @returns {Promise<{ candidates: Array<{path, fileCount, extensions}> }>}
 */
export async function findCandidates(input) {
  const parsed = InputSchema.parse(input);
  const candidates = [];

  let entries;
  try {
    entries = await fs.promises.readdir(parsed.dirPath);
  } catch (err) {
    const wrapped = new Error(`Cannot read directory: ${err.message}`);
    wrapped.code = 'ZERO_CONFIG_ERR_001';
    throw wrapped;
  }

  for (const entry of entries) {
    if (PASSIVE_DIRS.has(entry)) continue;

    const fullPath = path.join(parsed.dirPath, entry);

    let stat;
    try {
      stat = await fs.promises.stat(fullPath);
    } catch {
      continue;
    }

    if (!stat.isDirectory()) continue;

    const countResult = await countCodeFiles(fullPath);
    if (countResult.total > 3) {
      candidates.push({
        path: fullPath,
        fileCount: countResult.total,
        extensions: countResult.extensions,
      });
    }
  }

  return { candidates };
}

async function countCodeFiles(dirPath) {
  let total = 0;
  const extensionSet = new Set();

  let entries;
  try {
    entries = await fs.promises.readdir(dirPath);
  } catch {
    return { total: 0, extensions: [] };
  }

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry);

    let stat;
    try {
      stat = await fs.promises.stat(fullPath);
    } catch {
      continue;
    }

    if (stat.isFile()) {
      const ext = path.extname(entry);
      if (CODE_EXTENSIONS.has(ext)) {
        total++;
        extensionSet.add(ext);
      }
    } else if (stat.isDirectory() && !PASSIVE_DIRS.has(entry)) {
      const nested = await countCodeFiles(fullPath);
      total += nested.total;
      for (const ext of nested.extensions) extensionSet.add(ext);
    }
  }

  return { total, extensions: Array.from(extensionSet) };
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const dirPath = process.argv[2];
  findCandidates({ dirPath })
    .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
    .catch(err => {
      console.error(JSON.stringify({ error: err.message, code: err.code ?? 'UNKNOWN' }));
      process.exit(1);
    });
}
