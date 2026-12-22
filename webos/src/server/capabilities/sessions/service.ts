import * as path from 'node:path';
import * as os from 'node:os';
import * as fsp from 'node:fs/promises';
import { ok, type Result } from '../_shared/result.ts';
import {
  parseVersionedJsonText,
  normalizeAgentMemoryEntries,
  normalizeFrameworkMemoryEntries,
  normalizeMaisSections
} from '../../../lib/persistence/versioned-data.ts';

async function countMemoryEntries(filePath: string, keyPath: string): Promise<number> {
  try {
    const raw = await fsp.readFile(filePath, 'utf-8');
    const parsed = parseVersionedJsonText(raw);
    if (keyPath === 'memory_bank.entries') {
      return normalizeAgentMemoryEntries(parsed).length;
    }
    if (keyPath === 'knowledge_base.entries') {
      return normalizeFrameworkMemoryEntries(parsed).length;
    }
    if (keyPath === 'behaviors.positive' || keyPath === 'behaviors.negative') {
      const sections = normalizeMaisSections(parsed);
      let total = 0;
      for (const section of Object.values(sections)) {
        total += keyPath.endsWith('positive') ? section.positive.length : section.negative.length;
      }
      return total;
    }
    let obj: unknown = parsed;
    for (const key of keyPath.split('.')) {
      obj = (obj as Record<string, unknown>)?.[key];
    }
    if (Array.isArray(obj)) {
      return obj.length;
    }
    if (obj && typeof obj === 'object') {
      return Object.keys(obj as object).length;
    }
    return 0;
  } catch {
    return 0;
  }
}

/**
 * Claude Code stores each project's sessions under ~/.claude/projects/<slug>,
 * where the slug is the absolute project path with every non-alphanumeric
 * character replaced by a dash.
 */
export function toClaudeProjectSlug(projectRoot: string): string {
  return projectRoot.replace(/[^a-zA-Z0-9]/g, '-');
}

export async function getSessionIntelligence(
  maisRoot: string = path.resolve('..')
): Promise<Result<Record<string, unknown>>> {
  const homeDir = os.homedir();
  const projectSlug = toClaudeProjectSlug(maisRoot);
  const sessionDir = path.join(homeDir, '.claude', 'projects', projectSlug);
  const memoryDir = path.join(maisRoot, '.claude', 'Memory');

  let sessionMessages = 0;
  let userTurns = 0;
  let assistantTurns = 0;
  let sessionId = '';
  let sessionAge = 0;

  try {
    const files = (await fsp.readdir(sessionDir))
      .filter((file) => file.endsWith('.jsonl'))
      .map((file) => ({ name: file, full: path.join(sessionDir, file) }));
    const stats = await Promise.all(
      files.map(async (file) => ({ ...file, mtime: (await fsp.stat(file.full)).mtimeMs }))
    );
    const latest = stats.sort((a, b) => b.mtime - a.mtime)[0];
    if (latest) {
      sessionId = latest.name.replace('.jsonl', '');
      sessionAge = Date.now() - latest.mtime;
      const raw = await fsp.readFile(latest.full, 'utf-8');
      const lines = raw.trim().split('\n').filter(Boolean);
      sessionMessages = lines.length;
      for (const line of lines) {
        try {
          const parsed = JSON.parse(line);
          if (parsed.type === 'user') {
            userTurns += 1;
          } else if (parsed.type === 'assistant') {
            assistantTurns += 1;
          }
        } catch {
          // skip malformed line
        }
      }
    }
  } catch {
    // keep default values
  }

  const [agentEntries, frameworkEntries, maisPositive, maisNegative] = await Promise.all([
    countMemoryEntries(path.join(memoryDir, 'agentMemory.json'), 'memory_bank.entries'),
    countMemoryEntries(path.join(memoryDir, 'frameworkMemory.json'), 'knowledge_base.entries'),
    countMemoryEntries(path.join(memoryDir, 'maisMemory.json'), 'behaviors.positive'),
    countMemoryEntries(path.join(memoryDir, 'maisMemory.json'), 'behaviors.negative'),
  ]);

  return ok({
    sessionId,
    sessionAgeMs: sessionAge,
    sessionMessages,
    userTurns,
    assistantTurns,
    memory: {
      agentEntries,
      frameworkEntries,
      maisPositive,
      maisNegative,
    },
    resolvedAt: new Date().toISOString(),
  });
}
