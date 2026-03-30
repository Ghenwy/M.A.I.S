import { describe, it, expect, beforeAll } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const INTENT_ROUTER_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-use/scripts/intent-router.js');

type RouterResult = {
  domainSummaries: Array<{ domain: string; summary: string; last_verified: string }>;
  keyAreas: string[];
  queryTerms: string[];
};

describe('intent-router', () => {
  let routeIntent: (input: { query: string; indexData: object }) => Promise<RouterResult>;

  beforeAll(async () => {
    const mod = await import(INTENT_ROUTER_PATH);
    routeIntent = mod.routeIntent;
  });

  it('returns domainSummaries, keyAreas, queryTerms for valid input', async () => {
    const indexData = {
      domains: [
        { name: 'shell', summary: 'Shell components', last_verified: '2026-01-01T00:00:00Z' },
        { name: 'services', summary: 'Service layer', last_verified: '2026-01-01T00:00:00Z' },
      ],
    };
    const result = await routeIntent({ query: 'shell boot component', indexData });
    expect(Array.isArray(result.domainSummaries)).toBe(true);
    expect(Array.isArray(result.keyAreas)).toBe(true);
    expect(Array.isArray(result.queryTerms)).toBe(true);
    expect(result.domainSummaries.length).toBe(2);
  });

  it('filters stopwords from queryTerms', async () => {
    const indexData = { domains: [] };
    const result = await routeIntent({ query: 'the boot for the shell', indexData });
    expect(result.queryTerms).not.toContain('the');
    expect(result.queryTerms).not.toContain('for');
    expect(result.queryTerms).toContain('boot');
    expect(result.queryTerms).toContain('shell');
  });

  it('identifies keyAreas matching queryTerms in domain names', async () => {
    const indexData = {
      domains: [
        { name: 'shell', summary: 'Shell', last_verified: '2026-01-01T00:00:00Z' },
        { name: 'auth', summary: 'Auth', last_verified: '2026-01-01T00:00:00Z' },
      ],
    };
    const result = await routeIntent({ query: 'shell layout', indexData });
    expect(result.keyAreas).toContain('shell');
    expect(result.keyAreas).not.toContain('auth');
  });

  it('handles empty domains gracefully', async () => {
    const result = await routeIntent({ query: 'anything', indexData: { domains: [] } });
    expect(result.domainSummaries.length).toBe(0);
    expect(result.keyAreas.length).toBe(0);
  });

  it('rejects invalid input with empty query', async () => {
    await expect(routeIntent({ query: '', indexData: {} })).rejects.toThrow();
  });
});
