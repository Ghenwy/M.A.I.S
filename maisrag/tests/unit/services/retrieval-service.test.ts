import { describe, it, expect } from 'vitest';
import { RetrievalService } from '@services/retrieval-service.js';
import type { AgentDispatchPort, AgentInput, AgentOutput } from '@ports/outbound/AgentDispatchPort.js';
import type { FileSystemPort, FileStat } from '@ports/outbound/FileSystemPort.js';
import type { YamlReaderPort, ParsedYaml } from '@ports/outbound/YamlReaderPort.js';
import type { RegistryPort } from '@ports/outbound/RegistryPort.js';
import type { RegistryEntry } from '@domain/schemas/registry.js';

// ── Minimal stubs ──────────────────────────────────────────────────────────

const FAKE_REGISTRY_ENTRY: RegistryEntry = {
  name: 'TestRAG',
  path: '/fake/rag',
  index: '/fake/rag/_index.yaml',
  registered_at: '2026-01-01T00:00:00.000Z',
  active: true,
};

const FRESH_ROOT_DATA = {
  rag_meta: { rag_version: '0.1', level: 0, generated_at: new Date().toISOString(), last_verified: new Date().toISOString(), project_name: 'Test' },
  domains: [
    { name: 'shell', path: '/fake/rag/shell', index: '/fake/rag/shell/_index.yaml', source_path: '/src/shell', summary: 'Shell components', last_verified: new Date().toISOString() },
  ],
};

const STALE_ROOT_DATA = {
  ...FRESH_ROOT_DATA,
  domains: [
    { name: 'shell', path: '/fake/rag/shell', index: '/fake/rag/shell/_index.yaml', source_path: '/src/shell', summary: 'Shell components', last_verified: '2020-01-01T00:00:00.000Z', staleness_hours: 1 },
  ],
};

function makeRegistry(entry?: RegistryEntry): RegistryPort {
  return {
    async register() { return entry ?? FAKE_REGISTRY_ENTRY; },
    async unregister() { return true; },
    async findByName() { return entry; },
    async findAll() { return entry ? [entry] : []; },
    async getDefault() { return entry; },
  };
}

function makeFileSystem(existsResult = true): FileSystemPort {
  return {
    async readdir() { return []; },
    async stat() { return {} as FileStat; },
    existsSync() { return existsResult; },
    async readFile() { return ''; },
    async writeFile() { /* no-op */ },
    async mkdir() { /* no-op */ },
  };
}

function makeYamlReader(rootData: Record<string, unknown>): YamlReaderPort {
  return {
    async readAndValidate() { return rootData as ParsedYaml; },
  };
}

function makeDispatch(explorerResult?: Record<string, unknown>, validatorResult?: Record<string, unknown>): AgentDispatchPort {
  return {
    async dispatch(input: AgentInput): Promise<AgentOutput> {
      if (input.role === 'explorer') {
        return { success: true, agentRole: 'explorer', result: explorerResult ?? { route_type: 'fast', rationale: 'test', findings: [] } };
      }
      if (input.role === 'validator') {
        return { success: true, agentRole: 'validator', result: validatorResult ?? { validated: [], discarded: [] } };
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

// ── Tests ──────────────────────────────────────────────────────────────────

describe('RetrievalService: RAG-USE-001 (no RAG registered)', () => {
  it('Given empty registry, When query runs, Then throws RAG-USE-001', async () => {
    const service = new RetrievalService({
      fileSystem: makeFileSystem(),
      yamlReader: makeYamlReader(FRESH_ROOT_DATA),
      agentDispatch: makeDispatch(),
      registry: makeRegistry(undefined),
    });

    await expect(service.query({ query: 'test' })).rejects.toThrow('RAG-USE-001');
  });
});

describe('RetrievalService: RAG-USE-002 (named RAG not found)', () => {
  it('Given valid registry but wrong name, When query with --rag-name, Then throws RAG-USE-002', async () => {
    const service = new RetrievalService({
      fileSystem: makeFileSystem(),
      yamlReader: makeYamlReader(FRESH_ROOT_DATA),
      agentDispatch: makeDispatch(),
      registry: makeRegistry(undefined),
    });

    await expect(service.query({ query: 'test', ragName: 'NonExistent' })).rejects.toThrow('RAG-USE-002');
  });
});

describe('RetrievalService: RAG-USE-003 (index file missing)', () => {
  it('Given registry entry but missing _index.yaml, When query runs, Then throws RAG-USE-003', async () => {
    const service = new RetrievalService({
      fileSystem: makeFileSystem(false),
      yamlReader: makeYamlReader(FRESH_ROOT_DATA),
      agentDispatch: makeDispatch(),
      registry: makeRegistry(FAKE_REGISTRY_ENTRY),
    });

    await expect(service.query({ query: 'test' })).rejects.toThrow('RAG-USE-003');
  });
});

describe('RetrievalService: staleness detection', () => {
  it('Given stale domain, When query runs, Then stalenessTriggered is true', async () => {
    let updaterCalled = false;
    const dispatch = makeDispatch();
    const spyDispatch: AgentDispatchPort = {
      async dispatch(input) { return dispatch.dispatch(input); },
      async dispatchParallel(inputs) {
        const hasUpdater = inputs.some((i) => i.role === 'updater');
        if (hasUpdater) updaterCalled = true;
        return dispatch.dispatchParallel(inputs);
      },
    };

    const service = new RetrievalService({
      fileSystem: makeFileSystem(),
      yamlReader: makeYamlReader(STALE_ROOT_DATA),
      agentDispatch: spyDispatch,
      registry: makeRegistry(FAKE_REGISTRY_ENTRY),
    });

    const result = await service.query({ query: 'test' });
    expect(result.stalenessTriggered).toBe(true);
    expect(updaterCalled).toBe(true);
  });

  it('Given fresh domain, When query runs, Then stalenessTriggered is false', async () => {
    const service = new RetrievalService({
      fileSystem: makeFileSystem(),
      yamlReader: makeYamlReader(FRESH_ROOT_DATA),
      agentDispatch: makeDispatch(),
      registry: makeRegistry(FAKE_REGISTRY_ENTRY),
    });

    const result = await service.query({ query: 'test' });
    expect(result.stalenessTriggered).toBe(false);
  });
});

describe('RetrievalService: findings importance sorting', () => {
  it('Given findings with mixed importance, When returned, Then sorted critical first', async () => {
    const validatorResult = {
      validated: [
        { breadcrumb_chain: [{ level: 0, domain: 'd', path: '/p', summary: 's' }], file: '/f1.ts', lines: { start: 1, end: 5 }, importance: 'low', extract: 'low content', validated: true, yaml_origin: '/yaml' },
        { breadcrumb_chain: [{ level: 0, domain: 'd', path: '/p', summary: 's' }], file: '/f2.ts', lines: { start: 1, end: 5 }, importance: 'critical', extract: 'critical content', validated: true, yaml_origin: '/yaml' },
        { breadcrumb_chain: [{ level: 0, domain: 'd', path: '/p', summary: 's' }], file: '/f3.ts', lines: { start: 1, end: 5 }, importance: 'high', extract: 'high content', validated: true, yaml_origin: '/yaml' },
      ],
      discarded: [],
    };

    const service = new RetrievalService({
      fileSystem: makeFileSystem(),
      yamlReader: makeYamlReader(FRESH_ROOT_DATA),
      agentDispatch: makeDispatch(undefined, validatorResult),
      registry: makeRegistry(FAKE_REGISTRY_ENTRY),
    });

    const result = await service.query({ query: 'test' });
    const ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    for (let i = 0; i < result.findings.length - 1; i++) {
      const curr = ORDER[result.findings[i].importance] ?? 99;
      const next = ORDER[result.findings[i + 1].importance] ?? 99;
      expect(curr).toBeLessThanOrEqual(next);
    }
  });
});

describe('RetrievalService: empty findings edge case', () => {
  it('Given validator returns no findings, When query runs, Then findings array is empty', async () => {
    const service = new RetrievalService({
      fileSystem: makeFileSystem(),
      yamlReader: makeYamlReader(FRESH_ROOT_DATA),
      agentDispatch: makeDispatch(
        { route_type: 'fast', rationale: 'no match', findings: [] },
        { validated: [], discarded: [] },
      ),
      registry: makeRegistry(FAKE_REGISTRY_ENTRY),
    });

    const result = await service.query({ query: 'nothing matches' });
    expect(result.findings).toHaveLength(0);
  });
});

describe('RetrievalService: route_type propagated', () => {
  it('Given explorer returns skip2, When query runs, Then routeType is skip2', async () => {
    const service = new RetrievalService({
      fileSystem: makeFileSystem(),
      yamlReader: makeYamlReader(FRESH_ROOT_DATA),
      agentDispatch: makeDispatch({ route_type: 'skip2', rationale: 'domain clear', findings: [] }),
      registry: makeRegistry(FAKE_REGISTRY_ENTRY),
    });

    const result = await service.query({ query: 'domain specific query' });
    expect(result.routeType).toBe('skip2');
  });
});
