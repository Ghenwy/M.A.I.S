/**
 * Smoke test -- AT-E2E-001..005 (Sprint 6, CP-008)
 *
 * Generates RAG against real webos/src/shell/ + webos/src/services/ sources.
 * Mock AgentDispatchPort returns realistic webOS-based entries with real line counts.
 * Verifies: hierarchy YAML exists, max 3 levels, schemas valid, all locations real.
 * Executes 5 retrieval queries + health check + MCP smoke against generated RAG.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { resolve, dirname, join, basename } from 'path';
import { fileURLToPath } from 'url';
import { mkdtemp, rm, readFile } from 'fs/promises';
import { tmpdir } from 'os';
import { existsSync } from 'fs';
import { createRequire } from 'module';
import * as yaml from 'js-yaml';
import { GenerationService } from '@services/generation-service.js';
import { RetrievalService } from '@services/retrieval-service.js';
import { HealthService } from '@services/health-service.js';
import { NodeFsAdapter } from '@adapters/outbound/node-fs-adapter.js';
import { JsYamlAdapter } from '@adapters/outbound/js-yaml-adapter.js';
import { SettingsJsonRegistryAdapter } from '@adapters/outbound/settings-json-registry-adapter.js';
import { Level0Schema } from '@domain/schemas/level-0.js';
import { Level2Schema } from '@domain/schemas/level-2.js';
import type { AgentDispatchPort, AgentInput, AgentOutput } from '@ports/outbound/AgentDispatchPort.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// maisrag/tests/smoke/ -> ../../../ = M.A.I.S project root
const PROJECT_ROOT = resolve(__dirname, '../../../');
const WEBOS_SHELL_PATH = resolve(PROJECT_ROOT, 'webos/src/shell');
const WEBOS_SERVICES_PATH = resolve(PROJECT_ROOT, 'webos/src/services');

// MaisMcp paths for AT-E2E-005
const MAIS_MCP_ROOT = resolve(PROJECT_ROOT, '.claude/core/software/MaisMcp');
const RAG_ADAPTER_PATH = join(MAIS_MCP_ROOT, 'src/adapters/rag/rag-adapter.js');
const RAG_SERVICE_PATH = join(MAIS_MCP_ROOT, 'src/domain/services/rag-query-service.js');
const cjsRequire = createRequire(import.meta.url);

// ── Mock analyst output — real webos file paths with real line counts ────────

const MOCK_ANALYST_FILES: Record<string, unknown[]> = {
  [WEBOS_SHELL_PATH]: [
    {
      path: resolve(WEBOS_SHELL_PATH, 'Boot.ts'),
      startLine: 1,
      endLine: 342,
      summary: 'Boot wires APP_LOADERS lazy imports and buildAppProps for all registered webOS applications on startup',
      importance: 'critical',
      sections: ['APP_LOADERS', 'buildAppProps', 'DESKTOP_SHORTCUTS'],
      see_also: ['Dock.ts'],
    },
    {
      path: resolve(WEBOS_SHELL_PATH, 'Dock.ts'),
      startLine: 1,
      endLine: 507,
      summary: 'Dock holds BUILT_IN_APPS source of truth and ICON_SVG map for pinned application icons and autohide',
      importance: 'critical',
      sections: ['BUILT_IN_APPS', 'ICON_SVG', 'setupAutohide'],
      see_also: ['Boot.ts'],
    },
    {
      path: resolve(WEBOS_SHELL_PATH, 'TopPanel.ts'),
      startLine: 1,
      endLine: 243,
      summary: 'TopPanel renders clock cpu ring wifi volume bell avatar and theme toggle button in right section',
      importance: 'high',
      sections: ['cpuPollTimer', 'cpuProgressCircle', 'cpuTextEl'],
      see_also: ['Wallpaper.ts'],
    },
    {
      path: resolve(WEBOS_SHELL_PATH, 'AppRegistry.ts'),
      startLine: 1,
      endLine: 114,
      summary: 'AppRegistry manages runtime application registration lookup and window slot allocation',
      importance: 'high',
      sections: ['register', 'lookup'],
      see_also: ['Boot.ts'],
    },
    {
      path: resolve(WEBOS_SHELL_PATH, 'DesktopIcons.ts'),
      startLine: 1,
      endLine: 209,
      summary: 'DesktopIcons renders the desktop grid of application shortcuts using DESKTOP_SHORTCUTS manifest',
      importance: 'medium',
      sections: ['DESKTOP_SHORTCUTS'],
      see_also: ['Boot.ts', 'Dock.ts'],
    },
  ],
  [WEBOS_SERVICES_PATH]: [
    {
      path: resolve(WEBOS_SERVICES_PATH, 'SettingsService.ts'),
      startLine: 1,
      endLine: 136,
      summary: 'SettingsService singleton reads and writes user preferences with reactive subscriptions via getSync and subscribe',
      importance: 'critical',
      sections: ['getSync', 'subscribe', 'set'],
      see_also: ['ThemeService.ts'],
    },
    {
      path: resolve(WEBOS_SERVICES_PATH, 'ThemeService.ts'),
      startLine: 1,
      endLine: 14,
      summary: 'ThemeService applies document class and setAttribute theme changes and syncs with SettingsService',
      importance: 'high',
      sections: ['setTheme'],
      see_also: ['SettingsService.ts'],
    },
    {
      path: resolve(WEBOS_SERVICES_PATH, 'MetricsService.ts'),
      startLine: 1,
      endLine: 73,
      summary: 'MetricsService polls GET api system metrics every 3s and emits cpu and memory events',
      importance: 'medium',
      sections: ['poll', 'stopPolling'],
      see_also: [],
    },
    {
      path: resolve(WEBOS_SERVICES_PATH, 'AudioService.ts'),
      startLine: 1,
      endLine: 173,
      summary: 'AudioService controls system volume via Web Audio API and emits volume change events',
      importance: 'medium',
      sections: ['setVolume', 'mute'],
      see_also: [],
    },
    {
      path: resolve(WEBOS_SERVICES_PATH, 'LauncherService.ts'),
      startLine: 1,
      endLine: 72,
      summary: 'LauncherService coordinates application window lifecycle launch minimize close and focus',
      importance: 'high',
      sections: ['launch', 'minimize', 'close'],
      see_also: ['AppRegistry.ts'],
    },
  ],
};

// ── Mock dispatch factories ────────────────────────────────────────────────

function buildGenDispatch(): AgentDispatchPort {
  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      const results = await this.dispatchParallel([input]);
      return results[0] as AgentOutput;
    },
    async dispatchParallel(inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]> {
      return inputs.map((input): AgentOutput => {
        if (input.role === 'analyst') {
          const sp = String(input.context['sourcePath'] ?? '');
          const files = MOCK_ANALYST_FILES[sp] ?? [];
          return { success: true, agentRole: 'analyst', result: { domain: basename(sp), files } };
        }
        if (input.role === 'verifier') {
          const entries = (input.context['entries'] ?? []) as Array<{ location: string }>;
          const verified = entries.map(e => ({ location: e.location, verified: true, status: 'OK' }));
          return { success: true, agentRole: 'verifier', result: { entries: verified } };
        }
        return { success: false, agentRole: input.role, result: { error: 'MOCK_UNKNOWN_ROLE' } };
      });
    },
  };
}

function buildRetrievalDispatch(ragOutputDir: string): AgentDispatchPort {
  const bootPath = resolve(WEBOS_SHELL_PATH, 'Boot.ts');
  const dockPath = resolve(WEBOS_SHELL_PATH, 'Dock.ts');
  const settingsPath = resolve(WEBOS_SERVICES_PATH, 'SettingsService.ts');
  const themePath = resolve(WEBOS_SERVICES_PATH, 'ThemeService.ts');
  const metricsPath = resolve(WEBOS_SERVICES_PATH, 'MetricsService.ts');
  const rootCrumb = { level: 0, domain: 'root', path: ragOutputDir, summary: 'WebOS root index' };

  const validatedFindings = [
    {
      breadcrumb_chain: [rootCrumb],
      file: bootPath,
      lines: { start: 1, end: 20 },
      importance: 'critical' as const,
      extract: "import { AppLoader } from './Dock';",
      validated: true,
      yaml_origin: join(ragOutputDir, 'shell/_index.yaml'),
    },
    {
      breadcrumb_chain: [rootCrumb],
      file: dockPath,
      lines: { start: 1, end: 20 },
      importance: 'critical' as const,
      extract: 'export const BUILT_IN_APPS',
      validated: true,
      yaml_origin: join(ragOutputDir, 'shell/_index.yaml'),
    },
    {
      breadcrumb_chain: [rootCrumb],
      file: settingsPath,
      lines: { start: 1, end: 20 },
      importance: 'critical' as const,
      extract: 'class SettingsService {',
      validated: true,
      yaml_origin: join(ragOutputDir, 'services/_index.yaml'),
    },
    {
      breadcrumb_chain: [rootCrumb],
      file: themePath,
      lines: { start: 1, end: 14 },
      importance: 'high' as const,
      extract: 'export function setTheme',
      validated: true,
      yaml_origin: join(ragOutputDir, 'services/_index.yaml'),
    },
    {
      breadcrumb_chain: [rootCrumb],
      file: metricsPath,
      lines: { start: 1, end: 20 },
      importance: 'medium' as const,
      extract: 'class MetricsService {',
      validated: true,
      yaml_origin: join(ragOutputDir, 'services/_index.yaml'),
    },
  ];

  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      if (input.role === 'explorer') {
        return {
          success: true,
          agentRole: 'explorer',
          result: { route_type: 'fast', rationale: 'query matches shell domain', findings: validatedFindings.slice(0, 3) },
        };
      }
      if (input.role === 'validator') {
        return {
          success: true,
          agentRole: 'validator',
          result: { validated: validatedFindings, discarded: [] },
        };
      }
      if (input.role === 'updater') {
        return { success: true, agentRole: 'updater', result: { updated: true } };
      }
      return { success: false, agentRole: input.role, result: { error: 'MOCK_UNKNOWN_ROLE' } };
    },
    async dispatchParallel(inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]> {
      return Promise.all(inputs.map((i) => this.dispatch(i)));
    },
  };
}

function buildHealthDispatch(): AgentDispatchPort {
  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      if (input.role === 'updater') {
        return { success: true, agentRole: 'updater', result: { updated: true, changed_fields: ['lines.end'] } };
      }
      if (input.role === 'verifier') {
        return { success: true, agentRole: 'verifier', result: { verified: true } };
      }
      return { success: false, agentRole: input.role, result: {} };
    },
    async dispatchParallel(inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]> {
      return Promise.all(inputs.map((i) => this.dispatch(i)));
    },
  };
}

// ── Test state ────────────────────────────────────────────────────────────

let tempDir: string;
let tempSettings: string;
let ragOutputDir: string;

// ── Setup: generate real WebOS RAG once ──────────────────────────────────

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'mais-rag-webos-smoke-'));
  tempSettings = join(tempDir, 'settings-smoke.json');
  ragOutputDir = join(tempDir, 'MaisRag_WebOS');

  const fileSystem = new NodeFsAdapter();
  const yamlAdapter = new JsYamlAdapter();
  const registry = new SettingsJsonRegistryAdapter(tempSettings);

  const genService = new GenerationService({
    fileSystem,
    yamlWriter: yamlAdapter,
    agentDispatch: buildGenDispatch(),
    registry,
  });

  await genService.generate({
    ragName: 'MaisRag_WebOS',
    outputPath: ragOutputDir,
    sourcePaths: [WEBOS_SHELL_PATH, WEBOS_SERVICES_PATH],
    dryRun: false,
  });
}, 30_000);

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

// ── AT-E2E-001: Generation hierarchy ─────────────────────────────────────

describe('AT-E2E-001: RAG generation from real webos/src/shell + webos/src/services', () => {
  it('Root _index.yaml exists', () => {
    expect(existsSync(join(ragOutputDir, '_index.yaml'))).toBe(true);
  });

  it('Domain _index.yaml exists for shell', () => {
    expect(existsSync(join(ragOutputDir, 'shell/_index.yaml'))).toBe(true);
  });

  it('Domain _index.yaml exists for services', () => {
    expect(existsSync(join(ragOutputDir, 'services/_index.yaml'))).toBe(true);
  });

  it('Root _index.yaml passes Level0 Zod schema', async () => {
    const raw = await readFile(join(ragOutputDir, '_index.yaml'), 'utf8');
    const parsed = yaml.load(raw);
    const result = Level0Schema.safeParse(parsed);
    expect(result.success).toBe(true);
  });

  it('Shell domain _index.yaml passes Level2 Zod schema', async () => {
    const raw = await readFile(join(ragOutputDir, 'shell/_index.yaml'), 'utf8');
    const parsed = yaml.load(raw);
    const result = Level2Schema.safeParse(parsed);
    expect(result.success).toBe(true);
  });

  it('Services domain _index.yaml passes Level2 Zod schema', async () => {
    const raw = await readFile(join(ragOutputDir, 'services/_index.yaml'), 'utf8');
    const parsed = yaml.load(raw);
    const result = Level2Schema.safeParse(parsed);
    expect(result.success).toBe(true);
  });

  it('Max 3 levels in hierarchy (no nested sub/_index.yaml)', () => {
    const deepShell = join(ragOutputDir, 'shell/sub/_index.yaml');
    const deepServices = join(ragOutputDir, 'services/sub/_index.yaml');
    expect(existsSync(deepShell)).toBe(false);
    expect(existsSync(deepServices)).toBe(false);
  });

  it('All shell entry.location point to real existing webos files', async () => {
    const raw = await readFile(join(ragOutputDir, 'shell/_index.yaml'), 'utf8');
    const parsed = yaml.load(raw) as Record<string, unknown>;
    const children = (parsed['children'] ?? []) as Array<{ location: string }>;
    expect(children.length).toBeGreaterThanOrEqual(1);
    for (const child of children) {
      expect(existsSync(child.location), `location missing: ${child.location}`).toBe(true);
    }
  });

  it('All shell entry.lines.end <= real file line count', async () => {
    const raw = await readFile(join(ragOutputDir, 'shell/_index.yaml'), 'utf8');
    const parsed = yaml.load(raw) as Record<string, unknown>;
    const children = (parsed['children'] ?? []) as Array<{ location: string; lines: { end: number } }>;
    for (const child of children) {
      const fileRaw = await readFile(child.location, 'utf8');
      const lineCount = fileRaw.split('\n').length;
      expect(child.lines.end, `lines.end too large for ${child.location}`).toBeLessThanOrEqual(lineCount);
    }
  });
});

// ── AT-E2E-002: TopPanel styles query ────────────────────────────────────

describe('AT-E2E-002: Query "what styles does TopPanel use" returns shell findings', () => {
  it('Given WebOS RAG, When query runs, Then findings reference shell or services files', async () => {
    const fileSystem = new NodeFsAdapter();
    const yamlAdapter = new JsYamlAdapter();
    const registry = new SettingsJsonRegistryAdapter(tempSettings);
    const service = new RetrievalService({
      fileSystem,
      yamlReader: yamlAdapter,
      agentDispatch: buildRetrievalDispatch(ragOutputDir),
      registry,
    });
    const result = await service.query({ query: 'what styles does TopPanel use' });
    expect(result.findings.length).toBeGreaterThanOrEqual(1);
    const hasWebosFile = result.findings.some(
      f => f.file.includes('/shell/') || f.file.includes('/services/')
    );
    expect(hasWebosFile).toBe(true);
  });
});

// ── AT-E2E-003: App registration query ───────────────────────────────────

describe('AT-E2E-003: Query "how are apps registered in the dock" returns Boot + Dock findings', () => {
  it('Given WebOS RAG, When query runs, Then finding references Boot.ts', async () => {
    const fileSystem = new NodeFsAdapter();
    const yamlAdapter = new JsYamlAdapter();
    const registry = new SettingsJsonRegistryAdapter(tempSettings);
    const service = new RetrievalService({
      fileSystem,
      yamlReader: yamlAdapter,
      agentDispatch: buildRetrievalDispatch(ragOutputDir),
      registry,
    });
    const result = await service.query({ query: 'how are apps registered in the dock' });
    expect(result.findings.length).toBeGreaterThanOrEqual(1);
    const hasBootTs = result.findings.some(f => f.file.endsWith('Boot.ts'));
    expect(hasBootTs).toBe(true);
  });

  it('Given WebOS RAG, When query runs, Then finding references Dock.ts', async () => {
    const fileSystem = new NodeFsAdapter();
    const yamlAdapter = new JsYamlAdapter();
    const registry = new SettingsJsonRegistryAdapter(tempSettings);
    const service = new RetrievalService({
      fileSystem,
      yamlReader: yamlAdapter,
      agentDispatch: buildRetrievalDispatch(ragOutputDir),
      registry,
    });
    const result = await service.query({ query: 'how are apps registered in the dock' });
    const hasDockTs = result.findings.some(f => f.file.endsWith('Dock.ts'));
    expect(hasDockTs).toBe(true);
  });
});

// ── AT-E2E-004: Theme system query ───────────────────────────────────────

describe('AT-E2E-004: Query "how does the theme system work" returns services findings with yaml_origin', () => {
  it('Given WebOS RAG, When query runs, Then all findings have yaml_origin', async () => {
    const fileSystem = new NodeFsAdapter();
    const yamlAdapter = new JsYamlAdapter();
    const registry = new SettingsJsonRegistryAdapter(tempSettings);
    const service = new RetrievalService({
      fileSystem,
      yamlReader: yamlAdapter,
      agentDispatch: buildRetrievalDispatch(ragOutputDir),
      registry,
    });
    const result = await service.query({ query: 'how does the theme system work' });
    expect(result.findings.length).toBeGreaterThanOrEqual(1);
    for (const f of result.findings) {
      expect(f.yaml_origin).toBeTruthy();
    }
  });

  it('Given WebOS RAG, When query runs, Then findings sorted critical before high before medium', async () => {
    const ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    const fileSystem = new NodeFsAdapter();
    const yamlAdapter = new JsYamlAdapter();
    const registry = new SettingsJsonRegistryAdapter(tempSettings);
    const service = new RetrievalService({
      fileSystem,
      yamlReader: yamlAdapter,
      agentDispatch: buildRetrievalDispatch(ragOutputDir),
      registry,
    });
    const result = await service.query({ query: 'how does the theme system work' });
    for (let i = 0; i < result.findings.length - 1; i++) {
      const curr = ORDER[result.findings[i].importance] ?? 99;
      const next = ORDER[result.findings[i + 1].importance] ?? 99;
      expect(curr).toBeLessThanOrEqual(next);
    }
  });
});

// ── AT-E2E (health): Health check exits 0 ────────────────────────────────

describe('AT-E2E health: Health check on generated WebOS RAG', () => {
  it('Given freshly generated WebOS RAG, When health check runs, Then exitCode is 0', async () => {
    const fileSystem = new NodeFsAdapter();
    const yamlAdapter = new JsYamlAdapter();
    const registry = new SettingsJsonRegistryAdapter(tempSettings);
    const healthService = new HealthService({
      fileSystem,
      yamlReader: yamlAdapter,
      yamlWriter: yamlAdapter,
      agentDispatch: buildHealthDispatch(),
      registry,
    });
    const result = await healthService.check({});
    expect(result.exitCode).toBe(0);
  });

  it('Given clean RAG, When health check runs, Then issues array is empty', async () => {
    const fileSystem = new NodeFsAdapter();
    const yamlAdapter = new JsYamlAdapter();
    const registry = new SettingsJsonRegistryAdapter(tempSettings);
    const healthService = new HealthService({
      fileSystem,
      yamlReader: yamlAdapter,
      yamlWriter: yamlAdapter,
      agentDispatch: buildHealthDispatch(),
      registry,
    });
    const result = await healthService.check({});
    expect(result.issues).toHaveLength(0);
  });
});

// ── AT-E2E-005: MCP smoke ─────────────────────────────────────────────────

describe('AT-E2E-005: MCP mais_rag_query smoke against registered WebOS RAG', () => {
  it('Given WebOS RAG registered in settings, When mais_rag_query invoked, Then status is OK', async () => {
    const { RagAdapter } = cjsRequire(RAG_ADAPTER_PATH);
    const { RagQueryService } = cjsRequire(RAG_SERVICE_PATH);

    const adapter = new RagAdapter({ settingsPath: tempSettings });
    const service = new RagQueryService(adapter);

    const result = await service.query({ query: 'how are apps registered in webOS' });
    expect(result.status).toBe('OK');
    expect(result.ragName).toBe('MaisRag_WebOS');
    expect(Array.isArray(result.findings)).toBe(true);
  });

  it('Given WebOS RAG registered, When query has wrong rag_name, Then status is RAG_NOT_FOUND', async () => {
    const { RagAdapter } = cjsRequire(RAG_ADAPTER_PATH);
    const { RagQueryService } = cjsRequire(RAG_SERVICE_PATH);

    const adapter = new RagAdapter({ settingsPath: tempSettings });
    const service = new RagQueryService(adapter);

    const result = await service.query({ query: 'test', rag_name: 'NonExistentRAG' });
    expect(result.status).toBe('RAG_NOT_FOUND');
  });
});
