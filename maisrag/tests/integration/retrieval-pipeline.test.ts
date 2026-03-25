import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { resolve, dirname, basename, join } from 'path';
import { fileURLToPath } from 'url';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { GenerationService } from '@services/generation-service.js';
import { RetrievalService } from '@services/retrieval-service.js';
import { NodeFsAdapter } from '@adapters/outbound/node-fs-adapter.js';
import { JsYamlAdapter } from '@adapters/outbound/js-yaml-adapter.js';
import { SettingsJsonRegistryAdapter } from '@adapters/outbound/settings-json-registry-adapter.js';
import type { AgentDispatchPort, AgentInput, AgentOutput } from '@ports/outbound/AgentDispatchPort.js';
import type { QueryRagOutput } from '@ports/inbound/QueryRagPort.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const FIXTURE_ROOT = resolve(__dirname, '../fixtures/sample-project');
const SHELL_PATH = resolve(FIXTURE_ROOT, 'src/shell');
const SERVICES_PATH = resolve(FIXTURE_ROOT, 'src/services');

// ── Mock dispatch for generation ──────────────────────────────────────────

const MOCK_ANALYST_FILES: Record<string, unknown[]> = {
  [SHELL_PATH]: [
    { path: resolve(SHELL_PATH, 'Boot.ts'), startLine: 1, endLine: 45, summary: 'Boot initializes shell app loaders dock and desktop on startup', importance: 'critical', sections: ['APP_LOADERS'], see_also: [] },
    { path: resolve(SHELL_PATH, 'Dock.ts'), startLine: 1, endLine: 38, summary: 'Dock renders pinned application icons and handles app launch events', importance: 'high', sections: ['BUILT_IN_APPS'], see_also: [] },
  ],
  [SERVICES_PATH]: [
    { path: resolve(SERVICES_PATH, 'SettingsService.ts'), startLine: 1, endLine: 40, summary: 'SettingsService reads and writes user preferences with reactive subscriptions', importance: 'high', sections: ['getSync', 'subscribe'], see_also: [] },
  ],
};

function buildGenMockDispatch(): AgentDispatchPort {
  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      const results = await buildGenMockDispatch().dispatchParallel([input]);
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
          const verifiedEntries = entries.map(e => ({ location: e.location, verified: true, status: 'OK' }));
          return { success: true, agentRole: 'verifier', result: { entries: verifiedEntries } };
        }
        return { success: false, agentRole: input.role, result: { error: 'MOCK_UNKNOWN_ROLE' } };
      });
    },
  };
}

// ── Mock dispatch for retrieval ────────────────────────────────────────────

function buildRetrievalMockDispatch(ragOutputDir: string): AgentDispatchPort {
  // Explorer returns findings referencing fixture files
  const bootFile = resolve(SHELL_PATH, 'Boot.ts');
  const dockFile = resolve(SHELL_PATH, 'Dock.ts');
  const settingsFile = resolve(SERVICES_PATH, 'SettingsService.ts');
  const fakeFile = join(ragOutputDir, 'nonexistent-file.ts');

  const explorerFindings = [
    {
      breadcrumb_chain: [{ level: 0, domain: 'root', path: ragOutputDir, summary: 'root index' }],
      file: bootFile,
      lines: { start: 1, end: 10 },
      importance: 'critical',
      extract_hint: 'Boot initializes shell',
      yaml_origin: join(ragOutputDir, 'shell/_index.yaml'),
    },
    {
      breadcrumb_chain: [{ level: 0, domain: 'root', path: ragOutputDir, summary: 'root index' }],
      file: dockFile,
      lines: { start: 1, end: 10 },
      importance: 'high',
      extract_hint: 'Dock renders apps',
      yaml_origin: join(ragOutputDir, 'shell/_index.yaml'),
    },
    {
      breadcrumb_chain: [{ level: 0, domain: 'root', path: ragOutputDir, summary: 'root index' }],
      file: settingsFile,
      lines: { start: 1, end: 10 },
      importance: 'high',
      extract_hint: 'SettingsService reads preferences',
      yaml_origin: join(ragOutputDir, 'services/_index.yaml'),
    },
  ];

  // Validator confirms Boot + Settings, discards fake file
  const validatedFindings = [
    {
      breadcrumb_chain: explorerFindings[0].breadcrumb_chain,
      file: bootFile,
      lines: { start: 1, end: 5 },
      importance: 'critical' as const,
      extract: 'import { AppLoader } from',
      validated: true,
      yaml_origin: explorerFindings[0].yaml_origin,
    },
    {
      breadcrumb_chain: explorerFindings[2].breadcrumb_chain,
      file: settingsFile,
      lines: { start: 1, end: 5 },
      importance: 'high' as const,
      extract: 'export class SettingsService',
      validated: true,
      yaml_origin: explorerFindings[2].yaml_origin,
    },
  ];

  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      if (input.role === 'explorer') {
        return {
          success: true,
          agentRole: 'explorer',
          result: {
            route_type: 'fast',
            rationale: 'query matches shell domain directly',
            findings: explorerFindings.slice(0, 2),
          },
        };
      }
      if (input.role === 'validator') {
        return {
          success: true,
          agentRole: 'validator',
          result: {
            validated: validatedFindings,
            discarded: [{ file: fakeFile, reason: 'VALIDATOR_FILE_MISSING' }],
          },
        };
      }
      if (input.role === 'updater') {
        return { success: true, agentRole: 'updater', result: { updated: true } };
      }
      return { success: false, agentRole: input.role, result: { error: 'MOCK_UNKNOWN_ROLE' } };
    },
    async dispatchParallel(inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]> {
      const dispatches = inputs.map((i) => this.dispatch(i));
      return Promise.all(dispatches);
    },
  };
}

// ── Test state ─────────────────────────────────────────────────────────────

let tempDir: string;
let tempSettings: string;
let ragOutputDir: string;
let queryResult: QueryRagOutput;

// ── Setup: generate RAG from fixture, then retrieve ────────────────────────

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'mais-rag-retrieval-'));
  tempSettings = join(tempDir, 'settings-retrieval.json');
  ragOutputDir = join(tempDir, 'MaisRag_Test');

  const fileSystem = new NodeFsAdapter();
  const yamlAdapter = new JsYamlAdapter();
  const registry = new SettingsJsonRegistryAdapter(tempSettings);

  // Generate RAG first
  const genService = new GenerationService({
    fileSystem,
    yamlWriter: yamlAdapter,
    agentDispatch: buildGenMockDispatch(),
    registry,
  });

  await genService.generate({
    ragName: 'TestRAG',
    outputPath: ragOutputDir,
    sourcePaths: [SHELL_PATH, SERVICES_PATH],
    dryRun: false,
  });

  // Retrieve against the generated RAG
  const retrievalService = new RetrievalService({
    fileSystem,
    yamlReader: yamlAdapter,
    agentDispatch: buildRetrievalMockDispatch(ragOutputDir),
    registry,
  });

  queryResult = await retrievalService.query({ query: 'how are apps registered' });
}, 30_000);

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

// ── AT-RET-001 ─────────────────────────────────────────────────────────────

describe('AT-RET-001: Staleness check resolves before retrieval', () => {
  it('Given fresh RAG, When query runs, Then stalenessTriggered is boolean', () => {
    expect(typeof queryResult.stalenessTriggered).toBe('boolean');
  });
});

// ── AT-RET-002 ─────────────────────────────────────────────────────────────

describe('AT-RET-002: Intent router returns valid route_type', () => {
  it('Given chain navigation, When route_type returned, Then is valid enum value', () => {
    const valid = ['fast', 'skip2', 'full'];
    expect(valid).toContain(queryResult.routeType);
  });
});

// ── AT-RET-003 ─────────────────────────────────────────────────────────────

describe('AT-RET-003: Findings have required fields', () => {
  it('Given chain navigation result, Then at least 1 finding with all required fields', () => {
    expect(queryResult.findings.length).toBeGreaterThanOrEqual(1);
  });

  it('Given each finding, Then has breadcrumb_chain + file + lines + extract + validated:true', () => {
    for (const finding of queryResult.findings) {
      expect(finding.breadcrumb_chain.length).toBeGreaterThanOrEqual(1);
      expect(finding.file).toBeTruthy();
      expect(finding.lines.start).toBeGreaterThan(0);
      expect(finding.lines.end).toBeGreaterThanOrEqual(finding.lines.start);
      expect(finding.extract.length).toBeGreaterThan(0);
      expect(finding.validated).toBe(true);
    }
  });
});

// ── AT-RET-004 ─────────────────────────────────────────────────────────────

describe('AT-RET-004: Zero fabrication — non-existent files discarded', () => {
  it('Given validator discards missing files, Then no finding references fakeFile', () => {
    const fakeFile = join(ragOutputDir, 'nonexistent-file.ts');
    const hasFake = queryResult.findings.some((f) => f.file === fakeFile);
    expect(hasFake).toBe(false);
  });
});

// ── AT-RET-005 ─────────────────────────────────────────────────────────────

describe('AT-RET-005: Findings sorted by importance DESC', () => {
  it('Given multiple findings, When sorted, Then critical before high before medium before low', () => {
    const ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    const findings = queryResult.findings;
    for (let i = 0; i < findings.length - 1; i++) {
      const current = ORDER[findings[i].importance] ?? 99;
      const next = ORDER[findings[i + 1].importance] ?? 99;
      expect(current).toBeLessThanOrEqual(next);
    }
  });
});

// ── AT-RET-006 ─────────────────────────────────────────────────────────────

describe('AT-RET-006: Findings include yaml_origin for traceability', () => {
  it('Given each finding, Then yaml_origin is a non-empty string', () => {
    for (const finding of queryResult.findings) {
      expect(finding.yaml_origin).toBeTruthy();
      expect(finding.yaml_origin.length).toBeGreaterThan(0);
    }
  });
});

// ── AT-RET-007 ─────────────────────────────────────────────────────────────

describe('AT-RET-007: No RAG registered returns RAG-USE-001', () => {
  it('Given empty registry, When query invoked, Then error code RAG-USE-001', async () => {
    const emptySettingsPath = join(tempDir, 'empty-settings.json');
    const fileSystem = new NodeFsAdapter();
    const yamlAdapter = new JsYamlAdapter();
    const emptyRegistry = new SettingsJsonRegistryAdapter(emptySettingsPath);

    const service = new RetrievalService({
      fileSystem,
      yamlReader: yamlAdapter,
      agentDispatch: buildRetrievalMockDispatch(ragOutputDir),
      registry: emptyRegistry,
    });

    await expect(service.query({ query: 'anything' })).rejects.toThrow('RAG-USE-001');
  });
});
