/**
 * Acceptance tests for mais_rag_query MCP tool (Sprint 5 -- CP-007)
 * AT-MCP-001..003: MCP tool integration with RAG registry.
 *
 * Uses createRequire to load CJS MaisMcp modules from ESM Vitest context.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'module';
import { mkdtemp, mkdir, rm, writeFile } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load CJS MaisMcp modules via createRequire
const cjsRequire = createRequire(import.meta.url);

const MAIS_MCP_ROOT = resolve(__dirname, '../../../.claude/core/software/MaisMcp');
const RAG_ADAPTER_PATH = join(MAIS_MCP_ROOT, 'src/adapters/rag/rag-adapter.js');
const RAG_SERVICE_PATH = join(MAIS_MCP_ROOT, 'src/domain/services/rag-query-service.js');

const { RagAdapter } = cjsRequire(RAG_ADAPTER_PATH);
const { RagQueryService } = cjsRequire(RAG_SERVICE_PATH);

// ── Test state ──────────────────────────────────────────────────────────────

let tempDir: string;
let emptySettingsPath: string;
let populatedSettingsPath: string;

// ── Setup ───────────────────────────────────────────────────────────────────

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'mais-mcp-at-'));

  // Create TestRAG fixture: directory + minimal valid _index.yaml
  const ragFixturePath = join(tempDir, 'TestRAG');
  const ragFixtureIndexPath = join(ragFixturePath, '_index.yaml');
  await mkdir(ragFixturePath, { recursive: true });

  const minimalIndexYaml = [
    'domains:',
    '  - name: boot',
    '    summary: Boot sequence and initialization',
    "    last_verified: '2026-03-25'",
    '    path: boot',
  ].join('\n');
  await writeFile(ragFixtureIndexPath, minimalIndexYaml);

  emptySettingsPath = join(tempDir, 'empty-settings.json');
  await writeFile(emptySettingsPath, JSON.stringify({}));

  const ragEntry = {
    name: 'TestRAG',
    path: ragFixturePath,
    index: ragFixtureIndexPath,
    registered_at: '2026-03-25T00:00:00.000Z',
    active: true,
  };

  populatedSettingsPath = join(tempDir, 'populated-settings.json');
  await writeFile(populatedSettingsPath, JSON.stringify({
    mais_rag: {
      registrations: [ragEntry],
    },
  }));
});

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

// ── AT-MCP-001 ───────────────────────────────────────────────────────────────

describe('AT-MCP-001: No RAGs registered -> RAG_NOT_CONFIGURED', () => {
  it('Given empty settings, When mais_rag_query invoked, Then returns RAG_NOT_CONFIGURED', async () => {
    const adapter = new RagAdapter({ settingsPath: emptySettingsPath });
    const service = new RagQueryService(adapter);

    const result = await service.query({ query: 'how does the boot sequence work?' });
    expect(result.status).toBe('RAG_NOT_CONFIGURED');
  });

  it('Given RAG_NOT_CONFIGURED, Then no ragName or findings in response', async () => {
    const adapter = new RagAdapter({ settingsPath: emptySettingsPath });
    const service = new RagQueryService(adapter);

    const result = await service.query({ query: 'test query' });
    expect(result.ragName).toBeUndefined();
    expect(result.findings).toBeUndefined();
  });
});

// ── AT-MCP-002 ───────────────────────────────────────────────────────────────

describe('AT-MCP-002: RAG registered -> returns findings via chain navigation', () => {
  it('Given registered RAG, When mais_rag_query invoked, Then status is OK', async () => {
    const adapter = new RagAdapter({ settingsPath: populatedSettingsPath });
    const service = new RagQueryService(adapter);

    const result = await service.query({ query: 'how does the boot sequence work?' });
    expect(result.status).toBe('OK');
  });

  it('Given status OK, Then ragName matches registered entry', async () => {
    const adapter = new RagAdapter({ settingsPath: populatedSettingsPath });
    const service = new RagQueryService(adapter);

    const result = await service.query({ query: 'how does the boot sequence work?' });
    expect(result.ragName).toBe('TestRAG');
  });

  it('Given status OK, Then findings is an array', async () => {
    const adapter = new RagAdapter({ settingsPath: populatedSettingsPath });
    const service = new RagQueryService(adapter);

    const result = await service.query({ query: 'how does the boot sequence work?' });
    expect(Array.isArray(result.findings)).toBe(true);
  });
});

// ── AT-MCP-003 ───────────────────────────────────────────────────────────────

describe('AT-MCP-003: rag_name for non-existent RAG -> RAG_NOT_FOUND', () => {
  it('Given registered RAG, When rag_name does not match, Then returns RAG_NOT_FOUND', async () => {
    const adapter = new RagAdapter({ settingsPath: populatedSettingsPath });
    const service = new RagQueryService(adapter);

    const result = await service.query({ query: 'test', rag_name: 'NonExistentRAG' });
    expect(result.status).toBe('RAG_NOT_FOUND');
  });

  it('Given RAG_NOT_FOUND, Then response contains the requested ragName', async () => {
    const adapter = new RagAdapter({ settingsPath: populatedSettingsPath });
    const service = new RagQueryService(adapter);

    const result = await service.query({ query: 'test', rag_name: 'NonExistentRAG' });
    expect(result.ragName).toBe('NonExistentRAG');
  });
});

// ── Validation ───────────────────────────────────────────────────────────────

describe('AT-MCP: RagQueryService input validation', () => {
  it('Given empty query string, Then throws validation error', async () => {
    const adapter = new RagAdapter({ settingsPath: emptySettingsPath });
    const service = new RagQueryService(adapter);

    await expect(service.query({ query: '   ' })).rejects.toThrow();
  });

  it('Given missing query field, Then throws validation error', async () => {
    const adapter = new RagAdapter({ settingsPath: emptySettingsPath });
    const service = new RagQueryService(adapter);

    await expect(service.query({})).rejects.toThrow();
  });
});
