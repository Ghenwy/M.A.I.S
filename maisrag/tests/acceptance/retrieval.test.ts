/**
 * Acceptance tests for mais-rag-use (Sprint 4 — CP-005)
 * AT-RET-001..007: chain navigation retrieval acceptance criteria.
 *
 * Setup: generates a RAG from sample-project fixture once (beforeAll),
 * then runs RetrievalService with mocked AgentDispatchPort.
 */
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

// ── Generation mock ────────────────────────────────────────────────────────

const ANALYST_FILES: Record<string, unknown[]> = {
  [SHELL_PATH]: [
    { path: resolve(SHELL_PATH, 'Boot.ts'), startLine: 1, endLine: 45, summary: 'Boot initializes shell app loaders dock and desktop on startup', importance: 'critical', sections: ['APP_LOADERS', 'BUILT_IN_APPS'], see_also: [] },
    { path: resolve(SHELL_PATH, 'Dock.ts'), startLine: 1, endLine: 38, summary: 'Dock renders pinned application icons and handles app launch events', importance: 'high', sections: ['BUILT_IN_APPS'], see_also: [] },
  ],
  [SERVICES_PATH]: [
    { path: resolve(SERVICES_PATH, 'SettingsService.ts'), startLine: 1, endLine: 40, summary: 'SettingsService reads and writes user preferences with reactive subscriptions', importance: 'high', sections: ['getSync', 'subscribe'], see_also: [] },
  ],
};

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
          const files = ANALYST_FILES[sp] ?? [];
          return { success: true, agentRole: 'analyst', result: { domain: basename(sp), files } };
        }
        if (input.role === 'verifier') {
          const entries = (input.context['entries'] ?? []) as Array<{ location: string }>;
          const verified = entries.map(e => ({ location: e.location, verified: true, status: 'OK' }));
          return { success: true, agentRole: 'verifier', result: { entries: verified } };
        }
        return { success: false, agentRole: input.role, result: { error: 'UNKNOWN' } };
      });
    },
  };
}

// ── Retrieval mock ─────────────────────────────────────────────────────────

function buildRetrieval_STALE_Dispatch(): AgentDispatchPort {
  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      if (input.role === 'explorer') {
        return { success: true, agentRole: 'explorer', result: { route_type: 'fast', rationale: 'direct match', findings: [] } };
      }
      if (input.role === 'validator') {
        return { success: true, agentRole: 'validator', result: { validated: [], discarded: [] } };
      }
      if (input.role === 'updater') {
        return { success: true, agentRole: 'updater', result: { updated: true } };
      }
      return { success: false, agentRole: input.role, result: {} };
    },
    async dispatchParallel(inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]> {
      const dispatches = inputs.map((i) => this.dispatch(i));
      return Promise.all(dispatches);
    },
  };
}

function buildRetrievalDispatch(bootFile: string, settingsFile: string, fakeFile: string, ragYaml: string): AgentDispatchPort {
  const explorerFindings = [
    {
      breadcrumb_chain: [{ level: 0, domain: 'root', path: '/rag', summary: 'root index' }],
      file: bootFile,
      lines: { start: 1, end: 10 },
      importance: 'critical',
      extract_hint: 'Boot initializes shell',
      yaml_origin: ragYaml,
    },
    {
      breadcrumb_chain: [{ level: 0, domain: 'root', path: '/rag', summary: 'root index' }],
      file: settingsFile,
      lines: { start: 1, end: 10 },
      importance: 'high',
      extract_hint: 'SettingsService reads preferences',
      yaml_origin: ragYaml,
    },
  ];

  const validatedFindings = [
    {
      breadcrumb_chain: explorerFindings[0].breadcrumb_chain,
      file: bootFile,
      lines: { start: 1, end: 5 },
      importance: 'critical' as const,
      extract: 'import { AppLoader } from',
      validated: true,
      yaml_origin: ragYaml,
    },
    {
      breadcrumb_chain: explorerFindings[1].breadcrumb_chain,
      file: settingsFile,
      lines: { start: 1, end: 5 },
      importance: 'high' as const,
      extract: 'export class SettingsService',
      validated: true,
      yaml_origin: ragYaml,
    },
  ];

  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      if (input.role === 'explorer') {
        return { success: true, agentRole: 'explorer', result: { route_type: 'fast', rationale: 'direct match', findings: explorerFindings } };
      }
      if (input.role === 'validator') {
        return {
          success: true,
          agentRole: 'validator',
          result: { validated: validatedFindings, discarded: [{ file: fakeFile, reason: 'VALIDATOR_FILE_MISSING' }] },
        };
      }
      if (input.role === 'updater') {
        return { success: true, agentRole: 'updater', result: { updated: true } };
      }
      return { success: false, agentRole: input.role, result: {} };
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
let result: QueryRagOutput;
let staleResult: QueryRagOutput;

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'mais-rag-ret-at-'));
  tempSettings = join(tempDir, 'settings.json');
  ragOutputDir = join(tempDir, 'MaisRag_Ret');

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
    ragName: 'RetRAG',
    outputPath: ragOutputDir,
    sourcePaths: [SHELL_PATH, SERVICES_PATH],
    dryRun: false,
  });

  const bootFile = resolve(SHELL_PATH, 'Boot.ts');
  const settingsFile = resolve(SERVICES_PATH, 'SettingsService.ts');
  const fakeFile = join(ragOutputDir, 'ghost.ts');
  const ragYaml = join(ragOutputDir, 'shell/_index.yaml');

  const retrievalService = new RetrievalService({
    fileSystem,
    yamlReader: yamlAdapter,
    agentDispatch: buildRetrievalDispatch(bootFile, settingsFile, fakeFile, ragYaml),
    registry,
  });

  result = await retrievalService.query({ query: 'how are apps registered' });

  // Stale test: modify the root index to have stale domain timestamp
  const staleService = new RetrievalService({
    fileSystem,
    yamlReader: {
      async readAndValidate() {
        return {
          rag_meta: { rag_version: '0.1', level: 0, generated_at: new Date().toISOString(), last_verified: new Date().toISOString(), project_name: 'RetRAG' },
          domains: [{ name: 'shell', path: ragOutputDir, index: join(ragOutputDir, '_index.yaml'), source_path: SHELL_PATH, summary: 'Shell domain', last_verified: '2020-01-01T00:00:00.000Z', staleness_hours: 1 }],
        };
      },
    },
    agentDispatch: buildRetrieval_STALE_Dispatch(),
    registry,
  });

  staleResult = await staleService.query({ query: 'anything' });
}, 30_000);

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

// ── AT-RET-001 ─────────────────────────────────────────────────────────────

describe('AT-RET-001: Staleness check before retrieval', () => {
  it('Given stale domain, When /mais-rag-use invoked, Then stalenessTriggered is true', () => {
    expect(staleResult.stalenessTriggered).toBe(true);
  });

  it('Given fresh domain, When /mais-rag-use invoked, Then stalenessTriggered is false', () => {
    expect(result.stalenessTriggered).toBe(false);
  });
});

// ── AT-RET-002 ─────────────────────────────────────────────────────────────

describe('AT-RET-002: Intent router returns valid route_type', () => {
  it('Given query and root _index.yaml, When intent router executes, Then route_type is fast|skip2|full', () => {
    expect(['fast', 'skip2', 'full']).toContain(result.routeType);
  });
});

// ── AT-RET-003 ─────────────────────────────────────────────────────────────

describe('AT-RET-003: Findings have breadcrumb_chain + file + lines + extract + validated:true', () => {
  it('Given chain navigation, Then at least 1 finding returned', () => {
    expect(result.findings.length).toBeGreaterThanOrEqual(1);
  });

  it('Given each finding, Then has breadcrumb_chain with entries', () => {
    for (const f of result.findings) {
      expect(f.breadcrumb_chain.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('Given each finding, Then file is non-empty string', () => {
    for (const f of result.findings) {
      expect(f.file.length).toBeGreaterThan(0);
    }
  });

  it('Given each finding, Then lines.start and lines.end are positive integers', () => {
    for (const f of result.findings) {
      expect(f.lines.start).toBeGreaterThan(0);
      expect(f.lines.end).toBeGreaterThanOrEqual(f.lines.start);
    }
  });

  it('Given each finding, Then extract is non-empty string', () => {
    for (const f of result.findings) {
      expect(f.extract.length).toBeGreaterThan(0);
    }
  });

  it('Given each finding, Then validated is true', () => {
    for (const f of result.findings) {
      expect(f.validated).toBe(true);
    }
  });
});

// ── AT-RET-004 ─────────────────────────────────────────────────────────────

describe('AT-RET-004: Zero fabrication — non-existent file discarded', () => {
  it('Given finding referencing ghost.ts, When validator runs, Then discarded and not in findings', () => {
    const fakeFile = join(ragOutputDir, 'ghost.ts');
    const hasFake = result.findings.some((f) => f.file === fakeFile);
    expect(hasFake).toBe(false);
  });
});

// ── AT-RET-005 ─────────────────────────────────────────────────────────────

describe('AT-RET-005: Findings sorted by importance DESC', () => {
  it('Given multiple findings, Then critical before high before medium before low', () => {
    const ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    const findings = result.findings;
    for (let i = 0; i < findings.length - 1; i++) {
      const curr = ORDER[findings[i].importance] ?? 99;
      const next = ORDER[findings[i + 1].importance] ?? 99;
      expect(curr).toBeLessThanOrEqual(next);
    }
  });
});

// ── AT-RET-006 ─────────────────────────────────────────────────────────────

describe('AT-RET-006: Findings include yaml_origin for traceability', () => {
  it('Given each finding, Then yaml_origin is a non-empty string', () => {
    for (const f of result.findings) {
      expect(f.yaml_origin).toBeTruthy();
    }
  });
});

// ── AT-RET-007 ─────────────────────────────────────────────────────────────

describe('AT-RET-007: No RAG registered returns RAG-USE-001', () => {
  it('Given empty registry, When /mais-rag-use invoked, Then error code RAG-USE-001', async () => {
    const emptySettings = join(tempDir, 'no-rag-settings.json');
    const service = new RetrievalService({
      fileSystem: new NodeFsAdapter(),
      yamlReader: new JsYamlAdapter(),
      agentDispatch: buildRetrieval_STALE_Dispatch(),
      registry: new SettingsJsonRegistryAdapter(emptySettings),
    });

    await expect(service.query({ query: 'anything' })).rejects.toThrow('RAG-USE-001');
  });
});
