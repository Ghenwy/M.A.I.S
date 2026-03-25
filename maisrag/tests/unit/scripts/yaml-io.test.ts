import { describe, it, expect, afterEach } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, unlinkSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_ROOT = resolve(__dirname, '../../fixtures');
const YAML_IO_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-gen/scripts/yaml-io.js');

type ReadResult = { success: true; data: Record<string, unknown> };

describe('yaml-io', () => {
  const tmpFiles: string[] = [];

  afterEach(() => {
    for (const f of tmpFiles) {
      if (existsSync(f)) unlinkSync(f);
    }
    tmpFiles.length = 0;
  });

  it('reads a valid level-0 YAML and returns validated data', async () => {
    const { readYaml } = await import(YAML_IO_PATH);
    const result = await readYaml(resolve(FIXTURES_ROOT, 'sample-yaml/_index.yaml'), 0) as ReadResult;
    expect(result.success).toBe(true);
    expect(result.data).toHaveProperty('rag_meta');
    expect(result.data).toHaveProperty('domains');
  });

  it('reads a valid level-1 YAML and returns validated data', async () => {
    const { readYaml } = await import(YAML_IO_PATH);
    const result = await readYaml(resolve(FIXTURES_ROOT, 'sample-yaml/shell/_index.yaml'), 1) as ReadResult;
    expect(result.success).toBe(true);
    const data = result.data as { domain: string };
    expect(data.domain).toBe('shell');
  });

  it('write+read roundtrip preserves data for level-1', async () => {
    const { readYaml, writeYaml } = await import(YAML_IO_PATH);
    const tmpPath = resolve(FIXTURES_ROOT, 'tmp-yaml-io-test.yaml');
    tmpFiles.push(tmpPath);

    const testData = {
      rag_meta: { rag_version: '1.0.0', level: 1, parent: 'root/_index.yaml', last_verified: '2026-01-01T00:00:00Z' },
      domain: 'test-domain',
      source_path: 'src/test',
      summary: 'Test domain for yaml-io roundtrip',
    };

    await writeYaml(tmpPath, testData, 1);
    const readResult = await readYaml(tmpPath, 1) as ReadResult;
    const readData = readResult.data as { domain: string; summary: string };
    expect(readData.domain).toBe('test-domain');
    expect(readData.summary).toBe('Test domain for yaml-io roundtrip');
  });

  it('throws on missing file with YAML_IO_ERR_001 code', async () => {
    const { readYaml } = await import(YAML_IO_PATH);
    const err = await readYaml('/nonexistent/path/_index.yaml', 0).catch((e: Error & { code?: string }) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error & { code?: string }).code).toBe('YAML_IO_ERR_001');
  });

  it('throws on invalid schema data when writing', async () => {
    const { writeYaml } = await import(YAML_IO_PATH);
    const tmpPath = resolve(FIXTURES_ROOT, 'tmp-invalid-write.yaml');
    tmpFiles.push(tmpPath);
    const badData = { not_valid: true };
    await expect(writeYaml(tmpPath, badData, 1)).rejects.toThrow();
  });
});
