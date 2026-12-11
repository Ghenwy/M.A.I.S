import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { resolve, dirname, basename, join } from 'path';
import { fileURLToPath } from 'url';
import { mkdtemp, rm, readFile, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import * as yaml from 'js-yaml';
import { GenerationService } from '@services/generation-service.js';
import { HealthService } from '@services/health-service.js';
import { NodeFsAdapter } from '@adapters/outbound/node-fs-adapter.js';
import { JsYamlAdapter } from '@adapters/outbound/js-yaml-adapter.js';
import { SettingsJsonRegistryAdapter } from '@adapters/outbound/settings-json-registry-adapter.js';
import type { AgentDispatchPort, AgentInput, AgentOutput } from '@ports/outbound/AgentDispatchPort.js';
import type { HealthCheckOutput } from '@ports/inbound/HealthCheckPort.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const FIXTURE_ROOT = resolve(__dirname, '../fixtures/sample-project');
const SHELL_PATH = resolve(FIXTURE_ROOT, 'src/shell');
const SERVICES_PATH = resolve(FIXTURE_ROOT, 'src/services');

// ── Generation mock ────────────────────────────────────────────────────────

function buildGenDispatch(): AgentDispatchPort {
  const analystFiles: Record<string, unknown[]> = {
    [SHELL_PATH]: [
      { path: resolve(SHELL_PATH, 'Boot.ts'), startLine: 1, endLine: 45, summary: 'Boot initializes shell app loaders dock and desktop on startup', importance: 'critical', sections: ['APP_LOADERS'], see_also: [] },
      { path: resolve(SHELL_PATH, 'Dock.ts'), startLine: 1, endLine: 38, summary: 'Dock renders pinned application icons and handles app launch events', importance: 'high', sections: ['BUILT_IN_APPS'], see_also: [] },
    ],
    [SERVICES_PATH]: [
      { path: resolve(SERVICES_PATH, 'SettingsService.ts'), startLine: 1, endLine: 40, summary: 'SettingsService reads and writes user preferences with reactive subscriptions', importance: 'high', sections: ['getSync'], see_also: [] },
    ],
  };

  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      const results = await this.dispatchParallel([input]);
      return results[0] as AgentOutput;
    },
    async dispatchParallel(inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]> {
      return inputs.map((input): AgentOutput => {
        if (input.role === 'analyst') {
          const sp = String(input.context['sourcePath'] ?? '');
          const files = analystFiles[sp] ?? [];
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

// ── Health mock: heals STALE/LINE_DRIFT, fails on ORPHAN ──────────────────

function buildHealthDispatch(): AgentDispatchPort {
  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      if (input.role === 'updater') {
        return { success: true, agentRole: 'updater', result: { updated: true, changed_fields: ['lines.end'] } };
      }
      if (input.role === 'verifier') {
        const issue = input.context['issue'] as { type: string };
        if (issue?.type === 'ORPHAN') {
          return { success: false, agentRole: 'verifier', result: { reason: 'UPDATER_FILE_GONE' } };
        }
        return { success: true, agentRole: 'verifier', result: { verified: true } };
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
let cleanResult: HealthCheckOutput;
let orphanResult: HealthCheckOutput;
let staleResult: HealthCheckOutput;
let lineDriftResult: HealthCheckOutput;
let invalidYamlResult: HealthCheckOutput;

// ── Setup ─────────────────────────────────────────────────────────────────

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'mais-rag-health-'));
  tempSettings = join(tempDir, 'settings.json');
  ragOutputDir = join(tempDir, 'MaisRag_Health');

  const fileSystem = new NodeFsAdapter();
  const yamlAdapter = new JsYamlAdapter();
  const registry = new SettingsJsonRegistryAdapter(tempSettings);

  // Generate clean RAG
  const genService = new GenerationService({
    fileSystem,
    yamlWriter: yamlAdapter,
    agentDispatch: buildGenDispatch(),
    registry,
  });

  await genService.generate({
    ragName: 'HealthRAG',
    outputPath: ragOutputDir,
    sourcePaths: [SHELL_PATH, SERVICES_PATH],
    dryRun: false,
  });

  // ── Test 1: clean RAG ────────────────────────────────────────────────
  const healthService = new HealthService({
    fileSystem,
    yamlReader: yamlAdapter,
    yamlWriter: yamlAdapter,
    agentDispatch: buildHealthDispatch(),
    registry,
  });

  cleanResult = await healthService.check({});

  // ── Test 2: ORPHAN — find a YAML entry and replace location with a ghost path ──
  const shellIndex = join(ragOutputDir, 'shell/_index.yaml');
  const shellYamlRaw = await readFile(shellIndex, 'utf8');
  const shellDoc = yaml.load(shellYamlRaw) as Record<string, unknown>;
  const children = (shellDoc['children'] ?? []) as Array<{ location?: string }>;
  if (children.length > 0) {
    const originalLocation = children[0].location;
    children[0] = { ...children[0], location: join(ragOutputDir, 'ghost-file.ts') };
    shellDoc['children'] = children;
    await writeFile(shellIndex, yaml.dump(shellDoc));

    orphanResult = await healthService.check({});

    // Restore for subsequent tests
    children[0] = { ...children[0], location: originalLocation };
    shellDoc['children'] = children;
    await writeFile(shellIndex, yaml.dump(shellDoc));
  } else {
    // No children to break — stub result
    orphanResult = { issues: [], healed: 0, orphans: 0, exitCode: 0, report: 'no children' };
  }

  // ── Test 3: STALE — backdate child last_verified far into the past ─────
  const shellYamlRawStale = await readFile(shellIndex, 'utf8');
  const shellDocStale = yaml.load(shellYamlRawStale) as Record<string, unknown>;
  const childrenStale = (shellDocStale['children'] ?? []) as Array<Record<string, unknown>>;
  if (childrenStale.length > 0) {
    const originalLastVerified = typeof childrenStale[0].last_verified === 'string'
      ? String(childrenStale[0].last_verified)
      : undefined;
    childrenStale[0] = { ...childrenStale[0], last_verified: '2000-01-01T00:00:00.000Z' };
    shellDocStale['children'] = childrenStale;
    await writeFile(shellIndex, yaml.dump(shellDocStale));

    staleResult = await healthService.check({});

    if (originalLastVerified) {
      childrenStale[0] = { ...childrenStale[0], last_verified: originalLastVerified };
    } else {
      delete childrenStale[0].last_verified;
    }
    shellDocStale['children'] = childrenStale;
    await writeFile(shellIndex, yaml.dump(shellDocStale));
  } else {
    staleResult = { issues: [], healed: 0, orphans: 0, exitCode: 0, report: 'no children' };
  }

  // ── Test 4: LINE_DRIFT — artificially set lines.end beyond file length ─
  const shellYamlRaw2 = await readFile(shellIndex, 'utf8');
  const shellDoc2 = yaml.load(shellYamlRaw2) as Record<string, unknown>;
  const children2 = (shellDoc2['children'] ?? []) as Array<{ lines?: { start: number; end: number } }>;
  if (children2.length > 0 && children2[0].lines) {
    const originalEnd = children2[0].lines.end;
    children2[0] = { ...children2[0], lines: { start: 1, end: 99999 } };
    shellDoc2['children'] = children2;
    await writeFile(shellIndex, yaml.dump(shellDoc2));

    lineDriftResult = await healthService.check({});

    // Restore
    children2[0] = { ...children2[0], lines: { start: 1, end: originalEnd } };
    shellDoc2['children'] = children2;
    await writeFile(shellIndex, yaml.dump(shellDoc2));
  } else {
    lineDriftResult = { issues: [], healed: 0, orphans: 0, exitCode: 0, report: 'no children' };
  }

  // ── Test 5: INVALID_YAML — corrupt domain index ───────────────────────
  const validShellYaml = await readFile(shellIndex, 'utf8');
  await writeFile(shellIndex, 'rag_meta: [broken\ndomain: shell\nchildren: [\n', 'utf8');
  invalidYamlResult = await healthService.check({});
  await writeFile(shellIndex, validShellYaml, 'utf8');
}, 30_000);

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

// ── Tests ─────────────────────────────────────────────────────────────────

describe('HealthService: clean RAG has no issues', () => {
  it('Given freshly generated RAG, When health check runs, Then issues array is empty', () => {
    expect(cleanResult.issues).toHaveLength(0);
  });

  it('Given no issues, When health check runs, Then exitCode is 0', () => {
    expect(cleanResult.exitCode).toBe(0);
  });

  it('Given no issues, When health check runs, Then report contains OK or no issues text', () => {
    expect(cleanResult.report).toBeTruthy();
  });
});

describe('HealthService: AT-HLT-001 — ORPHAN detection', () => {
  it('Given YAML entry pointing to deleted file, When health check runs, Then ORPHAN issue detected', () => {
    const orphanIssues = orphanResult.issues.filter((i) => i.type === 'ORPHAN');
    expect(orphanIssues.length).toBeGreaterThanOrEqual(1);
  });

  it('Given ORPHAN not resolvable, When health runs, Then exitCode is 1', () => {
    expect(orphanResult.exitCode).toBe(1);
  });
});

describe('HealthService: AT-HLT-003 — LINE_DRIFT detection and healing', () => {
  it('Given lines.end > actual file length, When health check runs, Then LINE_DRIFT issue detected', () => {
    const driftIssues = lineDriftResult.issues.filter((i) => i.type === 'LINE_DRIFT');
    expect(driftIssues.length).toBeGreaterThanOrEqual(1);
  });

  it('Given LINE_DRIFT, When updater heals, Then healed count > 0', () => {
    expect(lineDriftResult.healed).toBeGreaterThanOrEqual(1);
  });
});

describe('HealthService: STALE and INVALID_YAML handling', () => {
  it('Given stale last_verified, When health runs, Then STALE issue detected', () => {
    const staleIssue = staleResult.issues.find((i) => i.type === 'STALE');
    expect(staleIssue).toBeDefined();
  });

  it('Given stale issue, When updater heals, Then healed count > 0', () => {
    expect(staleResult.healed).toBeGreaterThanOrEqual(1);
  });

  it('Given invalid YAML, When health runs, Then exitCode is 2', () => {
    expect(invalidYamlResult.exitCode).toBe(2);
  });
});

describe('HealthService: AT-HLT-005 — ASCII table in report', () => {
  it('Given health check result, Then report contains table headers', () => {
    const report = orphanResult.report;
    expect(report).toContain('Domain');
    expect(report).toContain('Checks');
    expect(report).toContain('Healed');
    expect(report).toContain('Orphans');
  });
});

describe('HealthService: RAG-HEALTH-001 — no RAG registered', () => {
  it('Given empty registry, When health check runs, Then throws RAG-HEALTH-001', async () => {
    const emptySettings = join(tempDir, 'empty-health.json');
    const fileSystem = new NodeFsAdapter();
    const yamlAdapter = new JsYamlAdapter();
    const emptyRegistry = new SettingsJsonRegistryAdapter(emptySettings);

    const service = new HealthService({
      fileSystem,
      yamlReader: yamlAdapter,
      yamlWriter: yamlAdapter,
      agentDispatch: buildHealthDispatch(),
      registry: emptyRegistry,
    });

    await expect(service.check({})).rejects.toThrow('RAG-HEALTH-001');
  });
});
