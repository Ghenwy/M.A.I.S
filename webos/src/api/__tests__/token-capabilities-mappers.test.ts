// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const tokenRequire = vi.fn();
const resolveTokenProjectModule = vi.fn((...segments: string[]) => segments.join('/'));

vi.mock('../token-capabilities/shared', async () => {
  const actual = await vi.importActual<typeof import('../token-capabilities/shared.ts')>('../token-capabilities/shared');

  return {
    ...actual,
    tokenRequire,
    resolveTokenProjectModule,
  };
});

function createRes() {
  let statusCode = 200;
  let body = '';
  return {
    res: {
      writeHead(code: number) {
        statusCode = code;
      },
      end(chunk?: string) {
        if (chunk) body += chunk;
      },
    },
    read() {
      return {
        statusCode,
        body: body ? JSON.parse(body) : null,
      };
    },
  };
}

describe('token capability mappers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('aggregates usage trends into daily points with numeric summaries', async () => {
    tokenRequire.mockReturnValueOnce({
      getTrends: vi.fn().mockResolvedValue([
        { timestamp: '2026-03-10T10:00:00Z', tokens: 100, files_count: 2 },
        { timestamp: '2026-03-10T14:00:00Z', tokens: 150, files_count: 3 },
        { timestamp: '2026-03-11T09:00:00Z', tokens: 400, files_count: 4 },
      ]),
    });

    const { handleUsageTrends } = await import('../token-capabilities/usage-trends.ts');
    const { res, read } = createRes();

    await handleUsageTrends(
      { url: '/api/token/usage-trends?period=7d', headers: { host: 'localhost:4173' } },
      res
    );

    const result = read();
    expect(result.statusCode).toBe(200);
    expect(result.body.ok).toBe(true);
    expect(result.body.data.data).toEqual([
      { date: '2026-03-10', tokens: 250, files: 5 },
      { date: '2026-03-11', tokens: 400, files: 4 },
    ]);
    expect(result.body.data.summary).toEqual({
      total_tokens: 650,
      avg_tokens: 325,
      trend: 'increasing',
    });
  });

  it('maps file ages to public by_risk and oldest_files contract', async () => {
    tokenRequire
      .mockReturnValueOnce({
        analyze: vi.fn().mockReturnValue({
          total_files: 3,
          files_by_category: {
            fresh: [{ path: '/repo/.claude/fresh.md', age_days: 2, size: 100, size_formatted: '100 B' }],
            recent: [{ path: '/repo/.claude/recent.md', age_days: 12, size: 200, size_formatted: '200 B' }],
            aged: [{ path: '/repo/.claude/aged.md', age_days: 70, size: 300, size_formatted: '300 B' }],
            stale: [],
          },
        }),
        identifyOldest: vi.fn().mockReturnValue([
          { path: '/repo/.claude/aged.md', age_days: 70, size_formatted: '300 B' },
          { path: '/repo/.claude/recent.md', age_days: 12, size_formatted: '200 B' },
        ]),
      })
      .mockReturnValueOnce({
        getRiskReport: vi.fn().mockReturnValue({
          by_risk: { low: 1, medium: 1, high: 1, critical: 0 },
        }),
      });
    resolveTokenProjectModule.mockImplementation((...segments: string[]) => {
      if (segments.length === 0) return '/repo';
      return `/repo/${segments.join('/')}`;
    });

    const { handleFileAges } = await import('../token-capabilities/file-ages.ts');
    const { res, read } = createRes();

    await handleFileAges(
      { url: '/api/token/file-ages?directory=.claude/', headers: { host: 'localhost:4173' } },
      res
    );

    const result = read();
    expect(result.statusCode).toBe(200);
    expect(result.body.ok).toBe(true);
    expect(result.body.data.total_files).toBe(3);
    expect(result.body.data.by_risk).toEqual({
      low: 1,
      medium: 1,
      high: 1,
      critical: 0,
    });
    expect(result.body.data.oldest_files).toEqual([
      { path: '/.claude/aged.md', age_days: 70, size: '300 B' },
      { path: '/.claude/recent.md', age_days: 12, size: '200 B' },
    ]);
  });
});
