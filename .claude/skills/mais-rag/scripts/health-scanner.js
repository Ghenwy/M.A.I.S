import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import * as yaml from 'js-yaml';

const InputSchema = z.object({
  ragRootPath: z.string().min(1),
  projectRoot: z.string().min(1).optional(),
});

/**
 * A `location` is written relative to the project root (what build.js emits).
 * Older indexes wrote it relative to the RAG root, so that is the fallback.
 * @param {string} location
 * @param {string} projectRoot
 * @param {string} ragRootPath
 * @returns {Promise<{ resolvedPath: string, stat: fs.Stats|null }>}
 */
async function statLocation(location, projectRoot, ragRootPath) {
  if (path.isAbsolute(location)) {
    const absoluteStat = await statOrNull(location);
    return { resolvedPath: location, stat: absoluteStat };
  }
  const fromProject = path.join(projectRoot, location);
  const projectStat = await statOrNull(fromProject);
  if (projectStat) {
    return { resolvedPath: fromProject, stat: projectStat };
  }
  const fromRagRoot = path.join(ragRootPath, location);
  const ragRootStat = await statOrNull(fromRagRoot);
  if (ragRootStat) {
    return { resolvedPath: fromRagRoot, stat: ragRootStat };
  }
  return { resolvedPath: fromProject, stat: null };
}

async function statOrNull(targetPath) {
  try {
    const stat = await fs.promises.stat(targetPath);
    return stat;
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return null;
    }
    throw error;
  }
}

/**
 * Recursively finds all _index.yaml files and detects ORPHAN/STALE/LINE_DRIFT issues.
 * Only checks level-2 and level-3 indexes (which have direct file references).
 * Detection only -- never writes.
 * @param {object} input - { ragRootPath, projectRoot? } projectRoot defaults to the cwd
 * @returns {Promise<{ issues: Array<{type, yamlPath, entryKey, location, evidence}> }>}
 */
export async function scanHealth(input) {
  const parsed = InputSchema.parse(input);
  const projectRoot = parsed.projectRoot ?? process.cwd();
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

      const located = await statLocation(location, projectRoot, parsed.ragRootPath);
      const resolvedPath = located.resolvedPath;
      const stat = located.stat;
      if (!stat) {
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
