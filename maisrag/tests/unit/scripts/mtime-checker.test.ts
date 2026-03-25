import { describe, it, expect, beforeAll } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_ROOT = resolve(__dirname, '../../fixtures');
const MTIME_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-health/scripts/mtime-checker.js');

type MtimeResult = { changed: boolean; fileMtime: string; lastVerified: string; deltaHours: number };

describe('mtime-checker', () => {
  let checkMtime: (input: { filePath: string; lastVerified: string }) => Promise<MtimeResult>;

  beforeAll(async () => {
    const mod = await import(MTIME_PATH);
    checkMtime = mod.checkMtime;
  });

  it('returns changed=true when lastVerified is very old', async () => {
    const filePath = resolve(FIXTURES_ROOT, 'sample-project/src/shell/Boot.ts');
    const result = await checkMtime({ filePath, lastVerified: '2020-01-01T00:00:00Z' });
    expect(result.changed).toBe(true);
    expect(result).toHaveProperty('fileMtime');
    expect(result).toHaveProperty('lastVerified');
    expect(result).toHaveProperty('deltaHours');
    expect(typeof result.deltaHours).toBe('number');
  });

  it('returns changed=false when lastVerified is far future', async () => {
    const filePath = resolve(FIXTURES_ROOT, 'sample-project/src/shell/Boot.ts');
    const futureDate = new Date(Date.now() + 100 * 3_600_000).toISOString();
    const result = await checkMtime({ filePath, lastVerified: futureDate });
    expect(result.changed).toBe(false);
    expect(result.deltaHours).toBeLessThan(0);
  });

  it('throws MTIME_FILE_NOT_FOUND for nonexistent file', async () => {
    const err = await checkMtime({ filePath: '/nonexistent/file.ts', lastVerified: '2026-01-01T00:00:00Z' })
      .catch((e: Error & { code?: string }) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error & { code?: string }).code).toBe('MTIME_FILE_NOT_FOUND');
  });

  it('rejects invalid input with empty filePath', async () => {
    await expect(checkMtime({ filePath: '', lastVerified: '2026-01-01T00:00:00Z' })).rejects.toThrow();
  });
});
