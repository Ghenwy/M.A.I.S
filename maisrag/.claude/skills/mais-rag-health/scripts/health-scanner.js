import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import * as yaml from 'js-yaml';

const InputSchema = z.object({
  ragRootPath: z.string().min(1),
});

/**
 * Recursively finds all _index.yaml files and detects ORPHAN/STALE/LINE_DRIFT issues.
 * Only checks level-2 and level-3 indexes (which have direct file references).
 * Detection only -- never writes.
 * @param {object} input - { ragRootPath }
 * @returns {Promise<{ issues: Array<{type, yamlPath, entryKey, location, evidence}> }>}
 */
export async function scanHealth(input) {
  const parsed = InputSchema.parse(input);
  const yamlFiles = [];
  await findIndexYamls(parsed.ragRootPath, yamlFiles);

  const issues = [];

  for (const yamlPath of yamlFiles) {
    let doc;
    try {
      const raw = await fs.promises.readFile(yamlPath, 'utf8');
      doc = yaml.load(raw);
    } catch {
      continue;
    }

    const level = doc?.rag_meta?.level;
    if (level !== 2 && level !== 3) continue;

    const children = Array.isArray(doc.children) ? doc.children : [];

    for (const child of children) {
      const location = child.location;
      const childName = child.name ?? 'unknown';
      const lastVerified = child.last_verified;

      if (!location) continue;

      // Resolve location relative to ragRootPath
      const resolvedPath = path.isAbsolute(location)
        ? location
        : path.join(parsed.ragRootPath, location);

      let stat;
      try {
        stat = await fs.promises.stat(resolvedPath);
      } catch {
        issues.push({
          type: 'ORPHAN',
          yamlPath,
          entryKey: childName,
          location,
          evidence: `File does not exist on filesystem: ${resolvedPath}`,
        });
        continue;
      }

      // STALE: mtime of source file > last_verified
      if (lastVerified && stat.isFile()) {
        const lastVerifiedMs = new Date(lastVerified).getTime();
        if (stat.mtimeMs > lastVerifiedMs) {
          issues.push({
            type: 'STALE',
            yamlPath,
            entryKey: childName,
            location,
            evidence: `File mtime ${new Date(stat.mtimeMs).toISOString()} > last_verified ${lastVerified}`,
          });
        }
      }

      // LINE_DRIFT: actual line count < lines.end
      if (child.lines?.end && stat.isFile()) {
        const lineCount = await countLines(resolvedPath);
        if (lineCount < child.lines.end) {
          issues.push({
            type: 'LINE_DRIFT',
            yamlPath,
            entryKey: childName,
            location,
            evidence: `Actual line count ${lineCount} < declared lines.end ${child.lines.end}`,
          });
        }
      }
    }
  }

  return { issues };
}

async function findIndexYamls(dirPath, results) {
  let entries;
  try {
    entries = await fs.promises.readdir(dirPath);
  } catch {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry);
    let stat;
    try {
      stat = await fs.promises.stat(fullPath);
    } catch {
      continue;
    }

    if (stat.isDirectory()) {
      await findIndexYamls(fullPath, results);
    } else if (entry === '_index.yaml') {
      results.push(fullPath);
    }
  }
}

async function countLines(filePath) {
  try {
    const content = await fs.promises.readFile(filePath, 'utf8');
    return content.split('\n').length;
  } catch {
    return 0;
  }
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const ragRootPath = process.argv[2];
  scanHealth({ ragRootPath })
    .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
    .catch(err => {
      console.error(JSON.stringify({ error: err.message, code: err.code ?? 'UNKNOWN' }));
      process.exit(1);
    });
}
