import { describe, it, expect, beforeAll } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_ROOT = resolve(__dirname, '../../fixtures');
const ZERO_CONFIG_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-gen/scripts/zero-config.js');

type Candidate = { path: string; fileCount: number; extensions: string[] };
type CandidatesResult = { candidates: Candidate[] };

describe('zero-config', () => {
  let findCandidates: (input: { dirPath: string }) => Promise<CandidatesResult>;

  beforeAll(async () => {
    const mod = await import(ZERO_CONFIG_PATH);
    findCandidates = mod.findCandidates;
  });

  it('returns candidates with path, fileCount, extensions fields', async () => {
    const result = await findCandidates({ dirPath: resolve(FIXTURES_ROOT, 'sample-project') });
    expect(Array.isArray(result.candidates)).toBe(true);
    if (result.candidates.length > 0) {
      const c = result.candidates[0];
      expect(c).toHaveProperty('path');
      expect(c).toHaveProperty('fileCount');
      expect(c).toHaveProperty('extensions');
    }
  });

  it('detects src as a candidate (has 5 .ts files inside)', async () => {
    const result = await findCandidates({ dirPath: resolve(FIXTURES_ROOT, 'sample-project') });
    const hasSrc = result.candidates.some(c => c.path.endsWith('/src') || c.path.endsWith('\\src'));
    expect(hasSrc).toBe(true);
  });

  it('does not include passive directories in candidates', async () => {
    const result = await findCandidates({ dirPath: resolve(FIXTURES_ROOT, 'sample-project') });
    const hasPassive = result.candidates.some(
      c => c.path.includes('node_modules') || c.path.includes('/dist')
    );
    expect(hasPassive).toBe(false);
  });

  it('rejects invalid input with empty dirPath', async () => {
    await expect(findCandidates({ dirPath: '' })).rejects.toThrow();
  });
});
