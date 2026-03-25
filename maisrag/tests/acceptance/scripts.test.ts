import { describe, it, expect } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, writeFileSync, unlinkSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MAISRAG_ROOT = resolve(__dirname, '../../');
const FIXTURES = resolve(__dirname, '../fixtures');
const SCRIPTS_GEN = resolve(MAISRAG_ROOT, '.claude/skills/mais-rag-gen/scripts');
const SCRIPTS_USE = resolve(MAISRAG_ROOT, '.claude/skills/mais-rag-use/scripts');
const SCRIPTS_HEALTH = resolve(MAISRAG_ROOT, '.claude/skills/mais-rag-health/scripts');

describe('AT-SCR-001: fs-scanner returns correct structure', () => {
  it('Given directory with .ts files, When fs-scanner runs, Then returns JSON with name/path/size/mtime/extension per file', async () => {
    const { scanDir } = await import(resolve(SCRIPTS_GEN, 'fs-scanner.js'));
    const result = await scanDir({ dirPath: resolve(FIXTURES, 'sample-project/src') });
    expect(result.files.length).toBeGreaterThan(3);
    const tsFiles = result.files.filter((f: { extension: string }) => f.extension === '.ts');
    expect(tsFiles.length).toBeGreaterThan(0);
    const file = result.files[0];
    expect(typeof file.name).toBe('string');
    expect(typeof file.path).toBe('string');
    expect(typeof file.size).toBe('number');
    expect(typeof file.mtime).toBe('number');
    expect(typeof file.extension).toBe('string');
  });
});

describe('AT-SCR-002: yaml-io write+read roundtrip', () => {
  it('Given level-1 valid data, When yaml-io write+read, Then data read == data written and passes Zod', async () => {
    const { writeYaml, readYaml } = await import(resolve(SCRIPTS_GEN, 'yaml-io.js'));
    const tmpPath = resolve(FIXTURES, 'tmp-roundtrip-test.yaml');
    const testData = {
      rag_meta: { rag_version: '1.0.0', level: 1, parent: 'root/_index.yaml', last_verified: '2026-01-01T00:00:00Z' },
      domain: 'test',
      source_path: 'src/test',
      summary: 'Test domain for roundtrip validation',
    };
    try {
      await writeYaml(tmpPath, testData, 1);
      const readResult = await readYaml(tmpPath, 1);
      expect(readResult.data.domain).toBe('test');
      expect(readResult.data.summary).toBe(testData.summary);
    } finally {
      if (existsSync(tmpPath)) unlinkSync(tmpPath);
    }
  });
});

describe('AT-SCR-003: zero-config detects candidates', () => {
  it('Given directory with 5+ code files and src/, When zero-config runs, Then returns candidates excluding passive dirs', async () => {
    const { findCandidates } = await import(resolve(SCRIPTS_GEN, 'zero-config.js'));
    const result = await findCandidates({ dirPath: resolve(FIXTURES, 'sample-project') });
    expect(Array.isArray(result.candidates)).toBe(true);
    const hasNodeModules = result.candidates.some((c: { path: string }) => c.path.includes('node_modules'));
    expect(hasNodeModules).toBe(false);
    const hasSrc = result.candidates.some((c: { path: string }) => c.path.endsWith('/src') || c.path.endsWith('\\src'));
    expect(hasSrc).toBe(true);
  });
});

describe('AT-SCR-005: registry.register creates entry in settings', () => {
  it('Given tmp settings file without mais_rag, When registry.register runs, Then mais_rag.registrations created', async () => {
    const { register, list } = await import(resolve(SCRIPTS_GEN, 'registry.js'));
    const tmpSettings = resolve(FIXTURES, 'tmp-settings-test.json');
    try {
      writeFileSync(tmpSettings, JSON.stringify({ secrets: {} }), 'utf8');
      await register('/tmp/test-rag', 'TestRag', tmpSettings);
      const entries = await list(tmpSettings);
      expect(entries.length).toBe(1);
      expect(entries[0].name).toBe('TestRag');
    } finally {
      if (existsSync(tmpSettings)) unlinkSync(tmpSettings);
    }
  });
});

describe('AT-SCR-006: health-scanner detects ORPHAN', () => {
  it('Given YAML entry pointing to non-existent file, When health-scanner runs, Then returns issue {type: ORPHAN}', async () => {
    const { scanHealth } = await import(resolve(SCRIPTS_HEALTH, 'health-scanner.js'));
    const result = await scanHealth({ ragRootPath: resolve(FIXTURES, 'broken-yaml/orphan') });
    expect(Array.isArray(result.issues)).toBe(true);
    const orphan = result.issues.find((i: { type: string }) => i.type === 'ORPHAN');
    expect(orphan).toBeDefined();
  });
});

describe('AT-SCR-007: path-resolver resolves domain path', () => {
  it('Given domain alias, When path-resolver runs, Then returns resolved absolute path', async () => {
    const { resolveDomainPath } = await import(resolve(SCRIPTS_HEALTH, 'path-resolver.js'));
    const result = await resolveDomainPath({
      domainName: 'shell',
      basePaths: { aliases: { shell: '/home/user/project/src/shell' } },
    });
    expect(result.resolved).toBe('/home/user/project/src/shell');
    expect(result.method).toBe('alias');
  });
});

describe('AT-SCR-008: staleness detects stale domain', () => {
  it('Given entry with last_verified older than staleness_hours, When staleness runs, Then returns stale: true', async () => {
    const { checkStaleness } = await import(resolve(SCRIPTS_USE, 'staleness.js'));
    const oldDate = new Date(Date.now() - 100 * 60 * 60 * 1000).toISOString(); // 100 hours ago
    const indexData = {
      domains: [{ name: 'shell', last_verified: oldDate, staleness_hours: 72 }],
    };
    const result = await checkStaleness({ indexData });
    expect(result.domains[0].stale).toBe(true);
    expect(result.domains[0].hoursSinceVerified).toBeGreaterThan(72);
  });
});
