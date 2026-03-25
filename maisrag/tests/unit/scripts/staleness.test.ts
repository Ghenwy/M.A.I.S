import { describe, it, expect, beforeAll } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const STALENESS_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-use/scripts/staleness.js');

type StalenessEntry = { domain: string; stale: boolean; hoursSinceVerified: number; stalenessHoursThreshold: number };
type StalenessResult = { domains: StalenessEntry[] };

describe('staleness', () => {
  let checkStaleness: (input: { indexData: object; now?: string }) => Promise<StalenessResult>;

  beforeAll(async () => {
    const mod = await import(STALENESS_PATH);
    checkStaleness = mod.checkStaleness;
  });

  it('returns domain entries with stale, hoursSinceVerified, stalenessHoursThreshold', async () => {
    const oldDate = new Date(Date.now() - 100 * 3_600_000).toISOString();
    const result = await checkStaleness({
      indexData: { domains: [{ name: 'shell', last_verified: oldDate, staleness_hours: 72 }] },
    });
    expect(Array.isArray(result.domains)).toBe(true);
    const entry = result.domains[0];
    expect(entry).toHaveProperty('domain', 'shell');
    expect(entry).toHaveProperty('stale');
    expect(entry).toHaveProperty('hoursSinceVerified');
    expect(entry).toHaveProperty('stalenessHoursThreshold');
  });

  it('marks stale=true when hours since verified exceeds threshold', async () => {
    const oldDate = new Date(Date.now() - 100 * 3_600_000).toISOString();
    const result = await checkStaleness({
      indexData: { domains: [{ name: 'shell', last_verified: oldDate, staleness_hours: 72 }] },
    });
    expect(result.domains[0].stale).toBe(true);
    expect(result.domains[0].hoursSinceVerified).toBeGreaterThan(72);
  });

  it('marks stale=false when recently verified', async () => {
    const recentDate = new Date(Date.now() - 1 * 3_600_000).toISOString();
    const result = await checkStaleness({
      indexData: { domains: [{ name: 'shell', last_verified: recentDate, staleness_hours: 72 }] },
    });
    expect(result.domains[0].stale).toBe(false);
  });

  it('uses default staleness_hours of 72 when not specified', async () => {
    const result = await checkStaleness({
      indexData: { domains: [{ name: 'auth', last_verified: '2020-01-01T00:00:00Z' }] },
    });
    expect(result.domains[0].stalenessHoursThreshold).toBe(72);
    expect(result.domains[0].stale).toBe(true);
  });

  it('accepts explicit now param for deterministic testing', async () => {
    const now = '2026-01-10T00:00:00Z';
    const lastVerified = '2026-01-09T00:00:00Z'; // 24 hours before
    const result = await checkStaleness({
      indexData: { domains: [{ name: 'test', last_verified: lastVerified, staleness_hours: 12 }] },
      now,
    });
    expect(result.domains[0].stale).toBe(true);
    expect(result.domains[0].hoursSinceVerified).toBeCloseTo(24, 0);
  });
});
