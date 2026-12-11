import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import * as yaml from 'js-yaml';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_ROOT = resolve(__dirname, '../../fixtures');
const CASCADE_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-gen/scripts/cascade-updater.js');

type CascadeResult = { updated: string[]; count: number };

describe('cascade-updater', () => {
  const tmpDir = resolve(FIXTURES_ROOT, 'tmp-cascade');
  const parentPath = resolve(tmpDir, 'parent', '_index.yaml');
  const childPath = resolve(tmpDir, 'parent', 'child', '_index.yaml');

  beforeEach(() => {
    fs.mkdirSync(resolve(tmpDir, 'parent', 'child'), { recursive: true });

    const parentDoc = {
      rag_meta: { rag_version: '1.0.0', level: 0, generated_at: '2026-01-01T00:00:00Z', last_verified: '2026-01-01T00:00:00Z', project_name: 'test' },
      domains: [{ name: 'child', path: 'parent/child', index: 'parent/child/_index.yaml', source_path: 'src/child', summary: 'child domain', last_verified: '2026-01-01T00:00:00Z' }],
    };
    fs.writeFileSync(parentPath, yaml.dump(parentDoc), 'utf8');

    const childDoc = {
      rag_meta: { rag_version: '1.0.0', level: 1, parent: '../_index.yaml', last_verified: '2026-01-01T00:00:00Z' },
      domain: 'child',
      source_path: 'src/child',
      summary: 'child domain',
    };
    fs.writeFileSync(childPath, yaml.dump(childDoc), 'utf8');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('cascadeUpdate returns updated array and count', async () => {
    const { cascadeUpdate } = await import(CASCADE_PATH + '?t=' + Date.now());
    const result = await cascadeUpdate({ childYamlPath: childPath, changeSummary: 'Updated child' }) as CascadeResult;
    expect(Array.isArray(result.updated)).toBe(true);
    expect(typeof result.count).toBe('number');
  });

  it('returns count=0 when child has no parent path in rag_meta', async () => {
    const { cascadeUpdate } = await import(CASCADE_PATH + '?t=' + Date.now() + '1');
    // Write child with no parent
    const noParentDoc = {
      rag_meta: { rag_version: '1.0.0', level: 0, generated_at: '2026-01-01T00:00:00Z', last_verified: '2026-01-01T00:00:00Z', project_name: 'test' },
      domains: [],
    };
    const isolatedPath = resolve(tmpDir, 'isolated', '_index.yaml');
    fs.mkdirSync(resolve(tmpDir, 'isolated'), { recursive: true });
    fs.writeFileSync(isolatedPath, yaml.dump(noParentDoc), 'utf8');
    const result = await cascadeUpdate({ childYamlPath: isolatedPath, changeSummary: 'test' }) as CascadeResult;
    expect(result.count).toBe(0);
  });

  it('rejects invalid input missing changeSummary', async () => {
    const { cascadeUpdate } = await import(CASCADE_PATH + '?t=' + Date.now() + '2');
    await expect(cascadeUpdate({ childYamlPath: childPath, changeSummary: '' })).rejects.toThrow();
  });
});
