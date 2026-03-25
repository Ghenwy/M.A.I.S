import { describe, it, expect, beforeAll } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PATH_RESOLVER_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-health/scripts/path-resolver.js');

type ResolveResult = { resolved: string; method: 'alias' | 'fallback' };

describe('path-resolver', () => {
  let resolveDomainPath: (input: { domainName: string; basePaths: object }) => Promise<ResolveResult>;

  beforeAll(async () => {
    const mod = await import(PATH_RESOLVER_PATH);
    resolveDomainPath = mod.resolveDomainPath;
  });

  it('returns alias path with method=alias when alias defined', async () => {
    const result = await resolveDomainPath({
      domainName: 'shell',
      basePaths: { aliases: { shell: '/home/user/project/src/shell' } },
    });
    expect(result.resolved).toBe('/home/user/project/src/shell');
    expect(result.method).toBe('alias');
  });

  it('returns fallback+domainName with method=fallback when no alias but fallback defined', async () => {
    const result = await resolveDomainPath({
      domainName: 'auth',
      basePaths: { absolute_fallback: '/home/user/project/src' },
    });
    expect(result.resolved).toBe('/home/user/project/src/auth');
    expect(result.method).toBe('fallback');
  });

  it('prefers alias over fallback when both defined', async () => {
    const result = await resolveDomainPath({
      domainName: 'shell',
      basePaths: {
        aliases: { shell: '/explicit/path' },
        absolute_fallback: '/fallback/base',
      },
    });
    expect(result.method).toBe('alias');
    expect(result.resolved).toBe('/explicit/path');
  });

  it('throws RAG_PATH_ERR_001 when no alias and no fallback', async () => {
    const err = await resolveDomainPath({
      domainName: 'unknown',
      basePaths: {},
    }).catch((e: Error & { code?: string }) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error & { code?: string }).code).toBe('RAG_PATH_ERR_001');
  });

  it('rejects invalid input with empty domainName', async () => {
    await expect(resolveDomainPath({ domainName: '', basePaths: {} })).rejects.toThrow();
  });
});
