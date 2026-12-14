import { z } from 'zod';
import fs from 'fs';
import * as yaml from 'js-yaml';
import path from 'path';

const InputSchema = z.object({
  childYamlPath: z.string().min(1),
  changeSummary: z.string().min(1),
});

/**
 * Updates parent YAML files up the cascade chain when a child YAML changes.
 * Sets last_verified on parent's children array entry pointing to this child.
 * Does NOT rewrite summaries (agent responsibility).
 * @param {object} input - { childYamlPath, changeSummary }
 * @returns {Promise<{ updated: string[], count: number }>}
 */
export async function cascadeUpdate(input) {
  const parsed = InputSchema.parse(input);
  const updated = [];
  let currentChildPath = parsed.childYamlPath;

  while (true) {
    const childDoc = await loadYamlRaw(currentChildPath);
    const parentRelPath = childDoc?.rag_meta?.parent;

    if (!parentRelPath || typeof parentRelPath !== 'string') break;

    const parentPath = resolveParentPath(currentChildPath, parentRelPath);

    let parentExists;
    try {
      await fs.promises.access(parentPath);
      parentExists = true;
    } catch {
      parentExists = false;
    }

    if (!parentExists) break;

    const parentDoc = await loadYamlRaw(parentPath);
    if (!parentDoc) break;

    const nowIso = new Date().toISOString();
    const childName = path.basename(path.dirname(currentChildPath));

    // Update matching child entry in parent
    if (Array.isArray(parentDoc.children)) {
      for (const child of parentDoc.children) {
        if (child.name === childName || child.path?.includes(childName) || child.index?.includes(childName)) {
          child.last_verified = nowIso;
        }
      }
    }

    // Update parent's own rag_meta.last_verified
    if (parentDoc.rag_meta) {
      parentDoc.rag_meta.last_verified = nowIso;
    }

    await writeYamlRaw(parentPath, parentDoc);
    updated.push(parentPath);

    const parentLevel = parentDoc?.rag_meta?.level;
    if (parentLevel === 0 || !parentDoc?.rag_meta?.parent) break;

    currentChildPath = parentPath;
  }

  return { updated, count: updated.length };
}

async function loadYamlRaw(filePath) {
  try {
    const raw = await fs.promises.readFile(filePath, 'utf8');
    return yaml.load(raw);
  } catch {
    return null;
  }
}

async function writeYamlRaw(filePath, doc) {
  const content = yaml.dump(doc, { lineWidth: 120 });
  const tmpPath = filePath + '.tmp';
  await fs.promises.writeFile(tmpPath, content, 'utf8');
  await fs.promises.rename(tmpPath, filePath);
}

function resolveParentPath(childPath, parentRelPath) {
  // parentRelPath is relative to the rag root, not the child dir
  // Try resolving from child's directory first, then walk up to find common ancestor
  const childDir = path.dirname(childPath);
  const candidate = path.resolve(childDir, '..', parentRelPath);
  return candidate;
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const childYamlPath = process.argv[2];
  const changeSummary = process.argv[3] ?? 'Updated';
  cascadeUpdate({ childYamlPath, changeSummary })
    .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
    .catch(err => {
      console.error(JSON.stringify({ error: err.message, code: err.code ?? 'UNKNOWN' }));
      process.exit(1);
    });
}
