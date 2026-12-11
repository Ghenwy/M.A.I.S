/**
 * Acceptance tests for mais-rag-health (Sprint 5 — CP-006)
 * AT-HLT-001..005: self-healing health check acceptance criteria.
 */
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

function buildGenDispatch(): AgentDispatchPort {
  const analystFiles: Record<string, unknown[]> = {
    [SHELL_PATH]: [
      { path: resolve(SHELL_PATH, 'Boot.ts'), startLine: 1, endLine: 45, summary: 'Boot initializes shell app loaders dock and desktop on startup', importance: 'critical', sections: ['APP_LOADERS'], see_also: [] },
    ],
    [SERVICES_PATH]: [
      { path: resolve(SERVICES_PATH, 'SettingsService.ts'), startLine: 1, endLine: 40, summary: 'SettingsService reads and writes user preferences with reactive subscriptions', importance: 'high', sections: ['getSync'], see_also: [] },
    ],
  };

  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      const r = await this.dispatchParallel([input]);
      return r[0] as AgentOutput;
    },
    async dispatchParallel(inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]> {
      return inputs.map((input): AgentOutput => {
        if (input.role === 'analyst') {
          const sp = String(input.context['sourcePath'] ?? '');
          return { success: true, agentRole: 'analyst', result: { domain: basename(sp), files: analystFiles[sp] ?? [] } };
        }
        if (input.role === 'verifier') {
          const entries = (input.context['entries'] ?? []) as Array<{ location: string }>;
          return { success: true, agentRole: 'verifier', result: { entries: entries.map(e => ({ location: e.location, verified: true, status: 'OK' })) } };
        }
        return { success: false, agentRole: input.role, result: {} };
      });
    },
  };
}

function buildHealDispatch(): AgentDispatchPort {
  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      if (input.role === 'updater') {
        return { success: true, agentRole: 'updater', result: { updated: true, changed_fields: ['lines.end', 'summary'] } };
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

let tempDir: string;
let ragOutputDir: string;
let orphanResult: HealthCheckOutput;
let staleResult: HealthCheckOutput;
let lineDriftResult: HealthCheckOutput;
let invalidYamlResult: HealthCheckOutput;
let healedLineEnd = 0;
let healedStaleLastVerified = '';

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'mais-rag-hlt-at-'));
  const tempSettings = join(tempDir, 'settings.json');
  ragOutputDir = join(tempDir, 'MaisRag_HLT');

  const fileSystem = new NodeFsAdapter();
  const yamlAdapter = new JsYamlAdapter();
  const registry = new SettingsJsonRegistryAdapter(tempSettings);
  const healDispatch = buildHealDispatch();

  const genService = new GenerationService({
    fileSystem,
    yamlWriter: yamlAdapter,
    agentDispatch: buildGenDispatch(),
    registry,
  });

  await genService.generate({
    ragName: 'HLTRAG',
    outputPath: ragOutputDir,
    sourcePaths: [SHELL_PATH, SERVICES_PATH],
    dryRun: false,
  });

  const healthService = new HealthService({
    fileSystem,
    yamlReader: yamlAdapter,
    yamlWriter: yamlAdapter,
    agentDispatch: healDispatch,
    registry,
  });

  const shellIndex = join(ragOutputDir, 'shell/_index.yaml');

  // ── AT-HLT-001: ORPHAN ────────────────────────────────────────────────
  const raw1 = await readFile(shellIndex, 'utf8');
  const doc1 = yaml.load(raw1) as Record<string, unknown>;
  const ch1 = (doc1['children'] ?? []) as Array<{ location?: string }>;
  const originalLoc = ch1.length > 0 ? ch1[0].location : undefined;

  if (ch1.length > 0) {
    ch1[0] = { ...ch1[0], location: join(ragOutputDir, 'phantom.ts') };
    doc1['children'] = ch1;
    await writeFile(shellIndex, yaml.dump(doc1));
  }

  orphanResult = await healthService.check({});

  // Restore
  if (ch1.length > 0 && originalLoc) {
    ch1[0] = { ...ch1[0], location: originalLoc };
    doc1['children'] = ch1;
    await writeFile(shellIndex, yaml.dump(doc1));
  }

  // ── AT-HLT-002: STALE ─────────────────────────────────────────────────
  const rawStale = await readFile(shellIndex, 'utf8');
  const docStale = yaml.load(rawStale) as Record<string, unknown>;
  const chStale = (docStale['children'] ?? []) as Array<Record<string, unknown>>;
  const originalChildLastVerified = typeof chStale[0]?.last_verified === 'string'
    ? String(chStale[0].last_verified)
    : undefined;

  if (chStale.length > 0) {
    chStale[0] = { ...chStale[0], last_verified: '2000-01-01T00:00:00.000Z' };
    docStale['children'] = chStale;
    await writeFile(shellIndex, yaml.dump(docStale));
  }

  staleResult = await healthService.check({});
  const healedStaleDoc = yaml.load(await readFile(shellIndex, 'utf8')) as Record<string, unknown>;
  const healedStaleChildren = (healedStaleDoc['children'] ?? []) as Array<{ last_verified?: string }>;
  healedStaleLastVerified = healedStaleChildren[0]?.last_verified ?? '';

  if (chStale.length > 0) {
    if (originalChildLastVerified) {
      chStale[0] = { ...chStale[0], last_verified: originalChildLastVerified };
    } else {
      delete chStale[0].last_verified;
    }
    docStale['children'] = chStale;
    await writeFile(shellIndex, yaml.dump(docStale));
  }

  // ── AT-HLT-003: LINE_DRIFT ────────────────────────────────────────────
  const raw2 = await readFile(shellIndex, 'utf8');
  const doc2 = yaml.load(raw2) as Record<string, unknown>;
  const ch2 = (doc2['children'] ?? []) as Array<{ lines?: { start: number; end: number } }>;
  const originalEnd = ch2.length > 0 ? ch2[0].lines?.end : undefined;

  if (ch2.length > 0 && ch2[0].lines) {
    ch2[0] = { ...ch2[0], lines: { start: 1, end: 99999 } };
    doc2['children'] = ch2;
    await writeFile(shellIndex, yaml.dump(doc2));
  }

  lineDriftResult = await healthService.check({});
  const healedLineDoc = yaml.load(await readFile(shellIndex, 'utf8')) as Record<string, unknown>;
  const healedLineChildren = (healedLineDoc['children'] ?? []) as Array<{ lines?: { end?: number } }>;
  healedLineEnd = healedLineChildren[0]?.lines?.end ?? 0;

  // Restore
  if (ch2.length > 0 && originalEnd !== undefined && ch2[0].lines) {
    ch2[0] = { ...ch2[0], lines: { start: 1, end: originalEnd } };
    doc2['children'] = ch2;
    await writeFile(shellIndex, yaml.dump(doc2));
  }

  // ── AT-HLT-004: INVALID_YAML ──────────────────────────────────────────
  const validShellYaml = await readFile(shellIndex, 'utf8');
  await writeFile(shellIndex, 'rag_meta: [broken\ndomain: shell\nchildren: [\n', 'utf8');
  invalidYamlResult = await healthService.check({});
  await writeFile(shellIndex, validShellYaml, 'utf8');
}, 30_000);

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

// ── AT-HLT-001 ─────────────────────────────────────────────────────────────

describe('AT-HLT-001: YAML entry pointing to deleted file → orphan:true in report', () => {
  it('Given YAML entry for phantom.ts, When health check runs, Then ORPHAN issue detected', () => {
    const orphans = orphanResult.issues.filter((i) => i.type === 'ORPHAN');
    expect(orphans.length).toBeGreaterThanOrEqual(1);
  });

  it('Given ORPHAN detected, Then orphan evidence contains the phantom path', () => {
    const orphan = orphanResult.issues.find((i) => i.type === 'ORPHAN');
    expect(orphan?.evidence).toContain('phantom.ts');
  });
});

// ── AT-HLT-002 ─────────────────────────────────────────────────────────────

describe('AT-HLT-002: Stale domain triggers updater agent', () => {
  it('Given stale child last_verified, When health check runs, Then STALE issue is detected', () => {
    const staleIssue = staleResult.issues.find((i) => i.type === 'STALE');
    expect(staleIssue).toBeDefined();
  });

  it('Given STALE issue type exists, When updater heals it, Then healed count reflects it', () => {
    expect(staleResult.healed).toBeGreaterThanOrEqual(1);
  });

  it('Given STALE issue healed, Then child last_verified is rewritten on disk', () => {
    expect(healedStaleLastVerified).not.toBe('2000-01-01T00:00:00.000Z');
    expect(healedStaleLastVerified.length).toBeGreaterThan(0);
  });
});

// ── AT-HLT-003 ─────────────────────────────────────────────────────────────

describe('AT-HLT-003: LINE_DRIFT detected and recalculated', () => {
  it('Given lines.end > actual file length, When health check runs, Then LINE_DRIFT issue detected', () => {
    const drifts = lineDriftResult.issues.filter((i) => i.type === 'LINE_DRIFT');
    expect(drifts.length).toBeGreaterThanOrEqual(1);
  });

  it('Given LINE_DRIFT issue, Then evidence contains lines.end > actual', () => {
    const drift = lineDriftResult.issues.find((i) => i.type === 'LINE_DRIFT');
    expect(drift?.evidence).toContain('99999');
  });

  it('Given LINE_DRIFT issue healed, Then YAML entry is recalculated on disk', () => {
    expect(healedLineEnd).toBeGreaterThan(0);
    expect(healedLineEnd).toBeLessThan(99999);
  });
});

// ── AT-HLT-004 ─────────────────────────────────────────────────────────────

describe('AT-HLT-004: Exit codes — 0 for healed, 1 for orphans, 2 for structural failures', () => {
  it('Given LINE_DRIFT healed successfully, Then exitCode is 0', () => {
    expect(lineDriftResult.exitCode).toBe(0);
  });

  it('Given ORPHAN not resolvable, Then exitCode is 1', () => {
    expect(orphanResult.exitCode).toBe(1);
  });

  it('Given INVALID_YAML detected, Then exitCode is 2', () => {
    expect(invalidYamlResult.exitCode).toBe(2);
  });
});

// ── AT-HLT-005 ─────────────────────────────────────────────────────────────

describe('AT-HLT-005: Report is ASCII table with domain | checks | healed | orphans', () => {
  it('Given any health check result, Then report contains column headers', () => {
    expect(orphanResult.report).toContain('Domain');
    expect(orphanResult.report).toContain('Checks');
    expect(orphanResult.report).toContain('Healed');
    expect(orphanResult.report).toContain('Orphans');
  });

  it('Given orphan result, Then report contains ORPHANS status text', () => {
    expect(orphanResult.report).toContain('ORPHANS');
  });

  it('Given line drift healed, Then report contains HEALED status text', () => {
    expect(lineDriftResult.report).toContain('HEALED');
  });

  it('Given invalid YAML result, Then report contains STRUCTURAL status text', () => {
    expect(invalidYamlResult.report).toContain('STRUCTURAL');
  });
});
