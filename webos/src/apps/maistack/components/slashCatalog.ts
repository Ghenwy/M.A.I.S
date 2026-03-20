import { getNativeCommands } from '../domain/commands/NativeCommandRegistry';
import { initSkillRegistry } from '../domain/shared/SkillRegistry';

export type SlashItemType = 'skill' | 'command' | 'native';

export interface SlashCatalogItem {
  name: string;
  description: string;
  type: SlashItemType;
}

interface SkillIndexEntry {
  name: string;
  description?: string;
  purpose?: string;
  invocation?: {
    cli?: string;
  };
}

interface SkillsIndex {
  skills?: SkillIndexEntry[];
}

interface ContextTreeIndex {
  commands?: Array<{
    name: string;
    path?: string;
  }>;
}

interface FsReadResponse<T> {
  ok: boolean;
  data?: string | T;
}

const COMMAND_DESCRIPTIONS: Record<string, string> = {
  mais_start: 'Initialize the MAIS+ framework in the current workspace.',
  mais_prd_gen: 'Generate a PRD or specification from a user requirement.',
  mais_plan_creator: 'Create an implementation plan from an existing PRD.',
  mais_plan_creator_atdd: 'Create an ATDD-first implementation plan with acceptance criteria.',
  mais_plan_mode: 'Open the interactive planning workflow.',
  mais_executor: 'Execute an approved plan with the MAIS+ executor pipeline.',
  mais_analyst_debug: 'Analyze bugs, regressions, and code smells in depth.',
  mais_fixer: 'Apply fixes based on findings from analysis or review.',
  mais_dev_team: 'Run the end-to-end development pipeline.',
  mais_council: 'Launch a multi-agent council for debate and consensus.',
  mais_change: 'Switch the active AI provider between Claude and GLM.',
  mais_token_audit: 'Audit token hygiene and usage hotspots.',
  mais_webOS: 'Launch or work with the MAIS WebOS environment.',
  tui: 'Open the TUI dashboard for executor progress.',
};

let catalogPromise: Promise<SlashCatalogItem[]> | null = null;

function getMaisRoot(): string {
  return (window as unknown as { WEBOS_ROOT?: string }).WEBOS_ROOT ?? '';
}

function normalizeDescription(description: string | undefined, fallback: string): string {
  const text = description?.trim() || fallback;
  return text.replace(/\s+/g, ' ').trim();
}

function toSkillName(skill: SkillIndexEntry): string {
  const cli = skill.invocation?.cli?.trim();
  if (cli?.startsWith('/')) {
    return cli.slice(1);
  }
  return skill.name;
}

async function readJsonFile<T>(path: string, fetchImpl: typeof fetch): Promise<T | null> {
  const res = await fetchImpl(`/api/fs/read?path=${encodeURIComponent(path)}`);
  if (!res.ok) return null;

  const payload = await res.json() as FsReadResponse<T>;
  if (!payload.ok || payload.data == null) return null;

  if (typeof payload.data === 'string') {
    return JSON.parse(payload.data) as T;
  }

  return payload.data;
}

async function loadSlashCatalogInternal(fetchImpl: typeof fetch): Promise<SlashCatalogItem[]> {
  const maisRoot = getMaisRoot();
  const prefix = maisRoot ? `${maisRoot}/.claude/core/index` : '.claude/core/index';

  const [skillsIndex, contextTreeIndex] = await Promise.all([
    readJsonFile<SkillsIndex>(`${prefix}/skills.json`, fetchImpl),
    readJsonFile<ContextTreeIndex>(`${prefix}/context_tree.json`, fetchImpl),
  ]);

  const items = new Map<string, SlashCatalogItem>();

  const skillNames: string[] = [];

  for (const skill of skillsIndex?.skills ?? []) {
    const name = toSkillName(skill);
    if (!name) continue;

    items.set(`skill:${name}`, {
      name,
      description: normalizeDescription(skill.description || skill.purpose, 'Framework skill'),
      type: 'skill',
    });
    skillNames.push(name);
  }

  initSkillRegistry(skillNames);

  for (const command of contextTreeIndex?.commands ?? []) {
    const name = command.name?.trim();
    if (!name) continue;

    items.set(`command:${name}`, {
      name,
      description: normalizeDescription(COMMAND_DESCRIPTIONS[name], 'Framework command'),
      type: 'command',
    });
  }

  for (const native of getNativeCommands()) {
    items.set(`native:${native.name}`, {
      name: native.name,
      description: native.description,
      type: 'native',
    });
  }

  const TYPE_ORDER: Record<SlashItemType, number> = { command: -1, skill: 0, native: 1 };

  return Array.from(items.values()).sort((a, b) => {
    const orderDiff = TYPE_ORDER[a.type] - TYPE_ORDER[b.type];
    if (orderDiff !== 0) return orderDiff;
    return a.name.localeCompare(b.name);
  });
}

export function loadSlashCatalog(fetchImpl: typeof fetch = fetch, forceReload = false): Promise<SlashCatalogItem[]> {
  if (forceReload || catalogPromise === null) {
    catalogPromise = loadSlashCatalogInternal(fetchImpl);
  }

  return catalogPromise;
}
