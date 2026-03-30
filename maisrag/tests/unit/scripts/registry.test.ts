import { describe, it, expect, afterEach } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, unlinkSync, writeFileSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_ROOT = resolve(__dirname, '../../fixtures');
const REGISTRY_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-gen/scripts/registry.js');

describe('registry', () => {
  const tmpSettings = resolve(FIXTURES_ROOT, 'tmp-registry-settings.json');
  const tmpFiles: string[] = [tmpSettings];

  afterEach(() => {
    for (const f of tmpFiles) {
      if (existsSync(f)) unlinkSync(f);
    }
  });

  it('register creates mais_rag.registrations when section missing', async () => {
    const { register, list } = await import(REGISTRY_PATH);
    writeFileSync(tmpSettings, JSON.stringify({ secrets: {} }), 'utf8');
    await register('/tmp/test-rag', 'TestRag', tmpSettings);
    const entries = await list(tmpSettings);
    expect(entries.length).toBe(1);
    expect(entries[0].name).toBe('TestRag');
    expect(entries[0].path).toBe('/tmp/test-rag');
    expect(entries[0].index).toBe('/tmp/test-rag/_index.yaml');
    expect(typeof entries[0].registered_at).toBe('string');
  });

  it('register multiple entries accumulates them', async () => {
    const { register, list } = await import(REGISTRY_PATH);
    writeFileSync(tmpSettings, JSON.stringify({}), 'utf8');
    await register('/tmp/rag-a', 'RagA', tmpSettings);
    await register('/tmp/rag-b', 'RagB', tmpSettings);
    const entries = await list(tmpSettings);
    expect(entries.length).toBe(2);
  });

  it('unregister removes entry by name', async () => {
    const { register, unregister, list } = await import(REGISTRY_PATH);
    writeFileSync(tmpSettings, JSON.stringify({}), 'utf8');
    await register('/tmp/rag-x', 'RagX', tmpSettings);
    const before = await list(tmpSettings);
    expect(before.length).toBe(1);
    await unregister('RagX', tmpSettings);
    const after = await list(tmpSettings);
    expect(after.length).toBe(0);
  });

  it('getDefault returns first active entry', async () => {
    const { register, getDefault } = await import(REGISTRY_PATH);
    writeFileSync(tmpSettings, JSON.stringify({}), 'utf8');
    await register('/tmp/rag-default', 'DefaultRag', tmpSettings);
    const entry = await getDefault(tmpSettings);
    expect(entry).not.toBeNull();
    expect(entry.name).toBe('DefaultRag');
    expect(entry.index).toBe('/tmp/rag-default/_index.yaml');
  });

  it('list returns empty array when settings file missing', async () => {
    const { list } = await import(REGISTRY_PATH);
    const nonexistent = resolve(FIXTURES_ROOT, 'nonexistent-settings.json');
    const entries = await list(nonexistent);
    expect(Array.isArray(entries)).toBe(true);
    expect(entries.length).toBe(0);
  });
});
