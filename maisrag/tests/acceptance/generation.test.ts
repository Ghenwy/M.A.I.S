/**
 * Sprint 3 Acceptance Tests: AT-AGT-001..002 + AT-GEN-001..008
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { resolve, dirname, basename, join } from 'path';
import { fileURLToPath } from 'url';
import { mkdtemp, rm, readFile } from 'fs/promises';
import { tmpdir } from 'os';
import { existsSync } from 'fs';
import * as yaml from 'js-yaml';
import { GenerationService } from '@services/generation-service.js';
import { NodeFsAdapter } from '@adapters/outbound/node-fs-adapter.js';
import { JsYamlAdapter } from '@adapters/outbound/js-yaml-adapter.js';
import { SettingsJsonRegistryAdapter } from '@adapters/outbound/settings-json-registry-adapter.js';
import { Level0Schema } from '@domain/schemas/level-0.js';
import { Level2Schema } from '@domain/schemas/level-2.js';
import type { AgentDispatchPort, AgentInput, AgentOutput } from '@ports/outbound/AgentDispatchPort.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const AGENTS_DIR = resolve(__dirname, '../../.claude/agents');
const AGENT_FILES = [
  'mais_rag_analyst.md',
  'mais_rag_verifier.md',
  'mais_rag_updater.md',
  'mais_rag_explorer.md',
  'mais_rag_validator.md',
];
const CANONICAL_FIELDS = ['name', 'description', 'model', 'color', 'memory', 'background', 'tools', 'skills'];

const FIXTURE_ROOT = resolve(__dirname, '../fixtures/sample-project');
const SHELL_PATH = resolve(FIXTURE_ROOT, 'src/shell');
const SERVICES_PATH = resolve(FIXTURE_ROOT, 'src/services');

function parseFrontmatter(content: string): Record<string, unknown> | null {
  const match = /^---\n([\s\S]*?)\n---/.exec(content);
  if (!match) return null;
  return yaml.load(match[1] as string) as Record<string, unknown>;
}

const MOCK_FILES: Record<string, unknown[]> = {
  [SHELL_PATH]: [
    { path: resolve(SHELL_PATH, 'Boot.ts'), startLine: 1, endLine: 45, summary: 'Boot initializes shell app loaders dock and desktop on startup', importance: 'critical', sections: ['APP_LOADERS'], see_also: [] },
    { path: resolve(SHELL_PATH, 'Dock.ts'), startLine: 1, endLine: 38, summary: 'Dock renders pinned application icons and handles app launch events', importance: 'high', sections: ['BUILT_IN_APPS'], see_also: [] },
    { path: resolve(SHELL_PATH, 'TopPanel.ts'), startLine: 1, endLine: 57, summary: 'TopPanel renders clock cpu ring wifi volume and theme toggle button', importance: 'high', sections: ['cpuPollTimer'], see_also: [] },
  ],
  [SERVICES_PATH]: [
    { path: resolve(SERVICES_PATH, 'MetricsService.ts'), startLine: 1, endLine: 33, summary: 'MetricsService polls system metrics endpoint and emits cpu and memory events', importance: 'medium', sections: [], see_also: [] },
    { path: resolve(SERVICES_PATH, 'SettingsService.ts'), startLine: 1, endLine: 40, summary: 'SettingsService reads and writes user preferences with reactive subscriptions', importance: 'high', sections: ['getSync', 'subscribe'], see_also: [] },
  ],
};

function buildMockDispatch(): AgentDispatchPort {
  const mock: AgentDispatchPort = {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      const results = await mock.dispatchParallel([input]);
      return results[0] as AgentOutput;
    },
    async dispatchParallel(inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]> {
      return inputs.map((input): AgentOutput => {
        if (input.role === 'analyst') {
          const sp = String(input.context['sourcePath'] ?? '');
          const files = MOCK_FILES[sp] ?? [];
          return { success: true, agentRole: 'analyst', result: { domain: basename(sp), files } };
        }
        if (input.role === 'verifier') {
          const entries = (input.context['entries'] ?? []) as Array<{ location: string }>;
          const verifiedEntries = entries.map(e => ({ location: e.location, verified: true, status: 'OK' }));
          return { success: true, agentRole: 'verifier', result: { entries: verifiedEntries } };
        }
        return { success: false, agentRole: input.role, result: { error: 'MOCK_UNKNOWN_ROLE' } };
      });
    },
  };
  return mock;
}

let tempDir: string;
let tempSettings: string;
let ragRoot: string;

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'maisrag-acceptance-'));
  tempSettings = join(tempDir, 'settings-acceptance.json');
  ragRoot = resolve(tempDir, 'MaisRag_TestFixture');

  const svc = new GenerationService({
    fileSystem: new NodeFsAdapter(),
    yamlWriter: new JsYamlAdapter(),
    agentDispatch: buildMockDispatch(),
    registry: new SettingsJsonRegistryAdapter(tempSettings),
  });

  await svc.generate({
    sourcePaths: [SHELL_PATH, SERVICES_PATH],
    outputPath: ragRoot,
    ragName: 'MaisRag_TestFixture',
  });
});

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

// ── AT-AGT-001 ─────────────────────────────────────────────────────────────

describe('AT-AGT-001: Agent frontmatter canonical fields', () => {
  for (const file of AGENT_FILES) {
    it(`Given ${file}, When parsed, Then has exactly 8 canonical fields, model=haiku, color=green`, async () => {
      const content = await readFile(resolve(AGENTS_DIR, file), 'utf8');
      const fm = parseFrontmatter(content);
      expect(fm, 'frontmatter missing').not.toBeNull();
      const keys = Object.keys(fm as object);
      expect(keys).toHaveLength(8);
      for (const field of CANONICAL_FIELDS) {
        expect(keys, `missing field: ${field}`).toContain(field);
      }
      expect((fm as Record<string, unknown>)['model']).toBe('haiku');
      expect((fm as Record<string, unknown>)['color']).toBe('green');
    });
  }
});

// ── AT-AGT-002 ─────────────────────────────────────────────────────────────

// TOKEN_HARD_BLOCK for emerald: { min: 850, max: 1200 } (source: agent-eval-lib-config.js)
// Soft range 950-1100 triggers WARN penalty; hard block at 850/1200 blocks agent loading.
describe('AT-AGT-002: Agent token budget (Emerald hard block 850-1200)', () => {
  for (const file of AGENT_FILES) {
    it(`Given ${file}, When token budget checked, Then within hard block 850-1200`, async () => {
      const content = await readFile(resolve(AGENTS_DIR, file), 'utf8');
      const tokens = Math.round(content.length / 4);
      expect(tokens, `${file} tokens=${tokens} below hard block min`).toBeGreaterThanOrEqual(850);
      expect(tokens, `${file} tokens=${tokens} above hard block max`).toBeLessThanOrEqual(1200);
    });
  }
});

// ── AT-GEN-001 ─────────────────────────────────────────────────────────────

describe('AT-GEN-001: RAG directory created with valid _index.yaml', () => {
  it('Given fixture source paths, When generate invoked, Then MaisRag_TestFixture/ exists with _index.yaml', () => {
    expect(existsSync(ragRoot)).toBe(true);
    expect(existsSync(resolve(ragRoot, '_index.yaml'))).toBe(true);
  });
});

// ── AT-GEN-002 ─────────────────────────────────────────────────────────────

describe('AT-GEN-002: YAML hierarchy max 3 levels', () => {
  it('Given generated YAML, Then max 3 levels in hierarchy', () => {
    const rootExists = existsSync(resolve(ragRoot, '_index.yaml'));
    const shellExists = existsSync(resolve(ragRoot, 'shell', '_index.yaml'));
    expect(rootExists).toBe(true);
    expect(shellExists).toBe(true);
    // No 3rd level should be created for flat domains
    const thirdLevelCandidate = resolve(ragRoot, 'shell', 'sub', '_index.yaml');
    expect(existsSync(thirdLevelCandidate)).toBe(false);
  });
});

// ── AT-GEN-003 ─────────────────────────────────────────────────────────────

describe('AT-GEN-003: entry.location points to existing file', () => {
  it('Given generated YAML entries, Then each location points to an existing file', async () => {
    const shellContent = await readFile(resolve(ragRoot, 'shell', '_index.yaml'), 'utf8');
    const shellYaml = yaml.load(shellContent) as Record<string, unknown>;
    const children = (shellYaml['children'] ?? []) as Array<{ location: string }>;
    expect(children.length).toBeGreaterThan(0);
    for (const child of children) {
      expect(existsSync(child.location), `missing: ${child.location}`).toBe(true);
    }
  });
});

// ── AT-GEN-004 ─────────────────────────────────────────────────────────────

describe('AT-GEN-004: entry.lines.end <= real file line count', () => {
  it('Given generated YAML entries, Then lines.end <= actual line count', async () => {
    const shellContent = await readFile(resolve(ragRoot, 'shell', '_index.yaml'), 'utf8');
    const shellYaml = yaml.load(shellContent) as Record<string, unknown>;
    const children = (shellYaml['children'] ?? []) as Array<{ location: string; lines: { end: number } }>;
    for (const child of children) {
      const fileContent = await readFile(child.location, 'utf8');
      const realCount = fileContent.split('\n').length;
      expect(child.lines.end, `${child.location} end=${child.lines.end} > real=${realCount}`).toBeLessThanOrEqual(realCount);
    }
  });
});

// ── AT-GEN-005 ─────────────────────────────────────────────────────────────

describe('AT-GEN-005: All YAML data passes Zod validation per level', () => {
  it('Given root _index.yaml, Then passes Level0Schema', async () => {
    const content = await readFile(resolve(ragRoot, '_index.yaml'), 'utf8');
    const result = Level0Schema.safeParse(yaml.load(content));
    expect(result.success).toBe(true);
  });

  it('Given shell/_index.yaml, Then passes Level2Schema', async () => {
    const content = await readFile(resolve(ragRoot, 'shell', '_index.yaml'), 'utf8');
    const result = Level2Schema.safeParse(yaml.load(content));
    expect(result.success).toBe(true);
  });

  it('Given shell/_index.yaml, Then source_path matches the real source directory', async () => {
    const content = await readFile(resolve(ragRoot, 'shell', '_index.yaml'), 'utf8');
    const parsed = yaml.load(content) as Record<string, unknown>;
    expect(parsed['source_path']).toBe(SHELL_PATH);
  });

  it('Given shell/_index.yaml, Then child entries persist last_verified timestamps', async () => {
    const content = await readFile(resolve(ragRoot, 'shell', '_index.yaml'), 'utf8');
    const parsed = yaml.load(content) as Record<string, unknown>;
    const children = (parsed['children'] ?? []) as Array<{ last_verified?: string }>;
    expect(children.length).toBeGreaterThan(0);
    expect(typeof children[0]?.last_verified).toBe('string');
  });
});

// ── AT-GEN-006 ─────────────────────────────────────────────────────────────

describe('AT-GEN-006: RAG registered in settings mais_rag.registrations', () => {
  it('Given generated RAG, Then entry in settings.local.json mais_rag.registrations', async () => {
    const raw = await readFile(tempSettings, 'utf8');
    const settings = JSON.parse(raw) as Record<string, unknown>;
    const maisRag = settings['mais_rag'] as {
      registrations: Array<{ name: string; active: boolean; index: string; registered_at: string }>;
    };
    const entry = maisRag.registrations.find((r) => r.name === 'MaisRag_TestFixture');
    expect(entry?.active).toBe(true);
    expect(entry?.index).toBe(resolve(ragRoot, '_index.yaml'));
    expect(typeof entry?.registered_at).toBe('string');
  });
});

// ── AT-GEN-007 ─────────────────────────────────────────────────────────────

describe('AT-GEN-007: _changelog.yaml exists with generation event', () => {
  it('Given generated RAG, Then _changelog.yaml exists with generate action', async () => {
    const changelogPath = resolve(ragRoot, '_changelog.yaml');
    expect(existsSync(changelogPath)).toBe(true);
    const parsed = yaml.load(await readFile(changelogPath, 'utf8')) as Record<string, unknown>;
    const events = parsed['events'] as Array<{ action: string }>;
    expect(events[0]?.action).toBe('generate');
  });
});

// ── AT-GEN-008 ─────────────────────────────────────────────────────────────

describe('AT-GEN-008: --dry-run flag produces zero filesystem writes', () => {
  it('Given --dry-run, Then no output directory created', async () => {
    const dryTemp = await mkdtemp(join(tmpdir(), 'maisrag-dryrun-'));
    const dryOutput = resolve(dryTemp, 'MaisRag_DryRun');
    const drySettings = join(dryTemp, 'dry-settings.json');

    const svc = new GenerationService({
      fileSystem: new NodeFsAdapter(),
      yamlWriter: new JsYamlAdapter(),
      agentDispatch: buildMockDispatch(),
      registry: new SettingsJsonRegistryAdapter(drySettings),
    });

    const result = await svc.generate({
      sourcePaths: [SHELL_PATH],
      outputPath: dryOutput,
      ragName: 'MaisRag_DryRun',
      dryRun: true,
    });

    expect(result.success).toBe(true);
    expect(existsSync(dryOutput)).toBe(false);
    expect(existsSync(drySettings)).toBe(false);

    await rm(dryTemp, { recursive: true, force: true });
  });
});
