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
import type { GenerateRagOutput } from '@ports/inbound/GenerateRagPort.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const FIXTURE_ROOT = resolve(__dirname, '../fixtures/sample-project');
const SHELL_PATH = resolve(FIXTURE_ROOT, 'src/shell');
const SERVICES_PATH = resolve(FIXTURE_ROOT, 'src/services');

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
  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      const results = await buildMockDispatch().dispatchParallel([input]);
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
}

let tempDir: string;
let tempSettings: string;
let genResult: GenerateRagOutput;
let service: GenerationService;

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'maisrag-gen-test-'));
  tempSettings = join(tempDir, 'settings-test.json');

  const fsAdapter = new NodeFsAdapter();
  const yamlAdapter = new JsYamlAdapter();
  const registryAdapter = new SettingsJsonRegistryAdapter(tempSettings);
  const mockDispatch = buildMockDispatch();

  service = new GenerationService({
    fileSystem: fsAdapter,
    yamlWriter: yamlAdapter,
    agentDispatch: mockDispatch,
    registry: registryAdapter,
  });

  genResult = await service.generate({
    sourcePaths: [SHELL_PATH, SERVICES_PATH],
    outputPath: resolve(tempDir, 'MaisRag_Test'),
    ragName: 'MaisRag_Test',
  });
});

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

describe('GenerationService pipeline', () => {
  it('should return success with ragPath and domain counts', () => {
    expect(genResult.success).toBe(true);
    expect(genResult.ragPath).toBe(resolve(tempDir, 'MaisRag_Test'));
    expect(genResult.domainsGenerated).toBe(2);
    expect(genResult.filesIndexed).toBe(5);
    expect(genResult.registryEntry).toBe('MaisRag_Test');
  });

  it('should create root _index.yaml', () => {
    const rootIndex = resolve(tempDir, 'MaisRag_Test', '_index.yaml');
    expect(existsSync(rootIndex)).toBe(true);
  });

  it('should create domain _index.yaml files', () => {
    const shellIndex = resolve(tempDir, 'MaisRag_Test', 'shell', '_index.yaml');
    const servicesIndex = resolve(tempDir, 'MaisRag_Test', 'services', '_index.yaml');
    expect(existsSync(shellIndex)).toBe(true);
    expect(existsSync(servicesIndex)).toBe(true);
  });

  it('should produce Level-0 YAML that passes Zod schema validation', async () => {
    const rootIndex = resolve(tempDir, 'MaisRag_Test', '_index.yaml');
    const content = await readFile(rootIndex, 'utf8');
    const parsed = yaml.load(content);
    const result = Level0Schema.safeParse(parsed);
    expect(result.success).toBe(true);
  });

  it('should produce Level-2 domain YAML that passes Zod schema validation', async () => {
    const shellIndex = resolve(tempDir, 'MaisRag_Test', 'shell', '_index.yaml');
    const content = await readFile(shellIndex, 'utf8');
    const parsed = yaml.load(content);
    const result = Level2Schema.safeParse(parsed);
    expect(result.success).toBe(true);
  });

  it('should persist real source_path metadata for generated domains', async () => {
    const shellIndex = resolve(tempDir, 'MaisRag_Test', 'shell', '_index.yaml');
    const content = await readFile(shellIndex, 'utf8');
    const parsed = yaml.load(content) as Record<string, unknown>;
    expect(parsed['source_path']).toBe(SHELL_PATH);
  });

  it('should have max 2 levels in hierarchy (L0 root + L2 domains)', () => {
    const rootExists = existsSync(resolve(tempDir, 'MaisRag_Test', '_index.yaml'));
    const shellExists = existsSync(resolve(tempDir, 'MaisRag_Test', 'shell', '_index.yaml'));
    const deepIndex = resolve(tempDir, 'MaisRag_Test', 'shell', 'sub', '_index.yaml');
    expect(rootExists).toBe(true);
    expect(shellExists).toBe(true);
    expect(existsSync(deepIndex)).toBe(false);
  });

  it('should have each entry.location pointing to an existing file', async () => {
    const shellIndex = resolve(tempDir, 'MaisRag_Test', 'shell', '_index.yaml');
    const content = await readFile(shellIndex, 'utf8');
    const parsed = yaml.load(content) as Record<string, unknown>;
    const children = (parsed['children'] ?? []) as Array<{ location: string }>;
    for (const child of children) {
      expect(existsSync(child.location), `location missing: ${child.location}`).toBe(true);
    }
  });

  it('should have each entry.lines.end <= real file line count', async () => {
    const shellIndex = resolve(tempDir, 'MaisRag_Test', 'shell', '_index.yaml');
    const content = await readFile(shellIndex, 'utf8');
    const parsed = yaml.load(content) as Record<string, unknown>;
    const children = (parsed['children'] ?? []) as Array<{ location: string; lines: { end: number } }>;
    for (const child of children) {
      const fileContent = await readFile(child.location, 'utf8');
      const realLineCount = fileContent.split('\n').length;
      expect(child.lines.end, `lines.end too large for ${child.location}`).toBeLessThanOrEqual(realLineCount);
    }
  });

  it('should register the RAG in the settings file', async () => {
    const raw = await readFile(tempSettings, 'utf8');
    const settings = JSON.parse(raw) as Record<string, unknown>;
    const maisRag = settings['mais_rag'] as {
      registrations: Array<{ name: string; active: boolean; index: string; registered_at: string }>;
    };
    expect(maisRag).toBeDefined();
    expect(maisRag.registrations).toHaveLength(1);
    expect(maisRag.registrations[0]?.name).toBe('MaisRag_Test');
    expect(maisRag.registrations[0]?.active).toBe(true);
    expect(maisRag.registrations[0]?.index).toBe(resolve(tempDir, 'MaisRag_Test', '_index.yaml'));
    expect(typeof maisRag.registrations[0]?.registered_at).toBe('string');
  });

  it('should create _changelog.yaml with generation event', async () => {
    const changelogPath = resolve(tempDir, 'MaisRag_Test', '_changelog.yaml');
    expect(existsSync(changelogPath)).toBe(true);
    const content = await readFile(changelogPath, 'utf8');
    const parsed = yaml.load(content) as Record<string, unknown>;
    expect(Array.isArray(parsed['events'])).toBe(true);
    const events = parsed['events'] as Array<{ action: string }>;
    expect(events[0]?.action).toBe('generate');
  });

  it('dry-run should return success without writing any files', async () => {
    const dryOutputPath = resolve(tempDir, 'MaisRag_DryRun');
    const dryResult = await service.generate({
      sourcePaths: [SHELL_PATH, SERVICES_PATH],
      outputPath: dryOutputPath,
      ragName: 'MaisRag_DryRun',
      dryRun: true,
    });
    expect(dryResult.success).toBe(true);
    expect(existsSync(dryOutputPath)).toBe(false);
  });
});
