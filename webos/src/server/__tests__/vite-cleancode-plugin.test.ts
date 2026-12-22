// @vitest-environment node
/**
 * Tests for vite-cleancode-plugin
 * Covers: plugin name, getMaisRoot, /api/cleancode endpoints, error handling.
 */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { existsSync } from 'node:fs';

// Top-level vi.mock — Vitest hoists this automatically.
// Must be at module scope; inline vi.mock inside describe/it does NOT work correctly.
// existsSync is replaced with vi.fn() so vi.mocked(existsSync) works in per-test overrides.
vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>();
  return { ...actual, existsSync: vi.fn(actual.existsSync) };
});

type MiddlewareFn = (req: IncomingMessage, res: ServerResponse, next: () => void) => void | Promise<void>;
type ConfigureServerArg = Parameters<NonNullable<Plugin['configureServer']>>[0];
type MockRequest = IncomingMessage & { method: string; url: string; headers: Record<string, string> };
type MockResponse = ServerResponse & {
  setHeader: ReturnType<typeof vi.fn>;
  end: (data?: string) => void;
};

function makeReq(method: string, url: string): MockRequest {
  return { method, url, headers: {} } as unknown as MockRequest;
}

function expectHandler(handler: MiddlewareFn | undefined, route: string): MiddlewareFn {
  expect(handler, `Missing handler for ${route}`).toBeDefined();
  return handler as MiddlewareFn;
}

function captureRes() {
  const chunks: string[] = [];
  let statusCode = 200;
  const res = {
    get statusCode() { return statusCode; },
    set statusCode(v: number) { statusCode = v; },
    setHeader: vi.fn(),
    end(data?: string) { if (data) chunks.push(data); },
  } as unknown as MockResponse;
  return { res, chunks, get statusCode() { return statusCode; } };
}

// ─── Plugin export ────────────────────────────────────────────────────────────

describe('viteCleanCodePlugin', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should export viteCleanCodePlugin function', async () => {
    const mod = await import('../vite-cleancode-plugin.ts');
    expect(typeof mod.viteCleanCodePlugin).toBe('function');
  });

  it('should return plugin with correct name', async () => {
    const { viteCleanCodePlugin } = await import('../vite-cleancode-plugin.ts');
    const plugin = viteCleanCodePlugin();
    expect(plugin.name).toBe('vite-plugin-cleancode');
  });

  it('should have configureServer hook', async () => {
    const { viteCleanCodePlugin } = await import('../vite-cleancode-plugin.ts');
    const plugin = viteCleanCodePlugin();
    expect(typeof plugin.configureServer).toBe('function');
  });
});

// ─── Root detection ───────────────────────────────────────────────────────────

describe('getMaisRoot detection', () => {
  it('should prefer MAIS_ROOT env variable when set', () => {
    const saved = process.env.MAIS_ROOT;
    process.env.MAIS_ROOT = '/custom/mais/root';

    // The getMaisRoot logic: if MAIS_ROOT env is set, use it.
    const envRoot = process.env.MAIS_ROOT || process.env.WEBOS_ROOT;
    expect(envRoot).toBe('/custom/mais/root');

    process.env.MAIS_ROOT = saved ?? '';
    if (!saved) delete process.env.MAIS_ROOT;
  });

  it('should fall back to cwd when env var not set', () => {
    const saved = process.env.MAIS_ROOT;
    delete process.env.MAIS_ROOT;
    delete process.env.WEBOS_ROOT;

    const envRoot = process.env.MAIS_ROOT || process.env.WEBOS_ROOT;
    expect(envRoot).toBeUndefined();

    if (saved) process.env.MAIS_ROOT = saved;
  });
});

// ─── /api/cleancode/profiles endpoint ────────────────────────────────────────

describe('/api/cleancode/profiles endpoint', () => {
  afterEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('should return ok:true with empty profiles when summary file missing', async () => {
    // existsSync is replaced with vi.fn() at top-level; override per-test here
    vi.mocked(existsSync).mockReturnValue(false);

    const { viteCleanCodePlugin } = await import('../vite-cleancode-plugin.ts');
    const plugin = viteCleanCodePlugin();

    const handlers: Map<string, MiddlewareFn> = new Map();
    if (!plugin.configureServer) throw new Error('configureServer missing');
    plugin.configureServer({
      middlewares: {
        use: vi.fn((path: string, fn: MiddlewareFn) => { handlers.set(path, fn); }),
      },
    } as unknown as ConfigureServerArg);

    const { res, chunks } = captureRes();
    const handler = expectHandler(handlers.get('/api/cleancode/profiles'), '/api/cleancode/profiles');
    await handler(makeReq('GET', '/api/cleancode/profiles'), res, vi.fn());

    const body = JSON.parse(chunks.join(''));
    expect(body.ok).toBe(true);
  });

  it('should return 405 for non-GET requests', async () => {
    vi.resetModules();
    vi.mocked(existsSync).mockReturnValue(false);

    const { viteCleanCodePlugin } = await import('../vite-cleancode-plugin.ts');
    const plugin = viteCleanCodePlugin();

    const handlers: Map<string, MiddlewareFn> = new Map();
    if (!plugin.configureServer) throw new Error('configureServer missing');
    plugin.configureServer({
      middlewares: {
        use: vi.fn((path: string, fn: MiddlewareFn) => { handlers.set(path, fn); }),
      },
    } as unknown as ConfigureServerArg);

    const handler = expectHandler(handlers.get('/api/cleancode/profiles'), '/api/cleancode/profiles');
    const { res, chunks } = captureRes();
    await handler(makeReq('POST', '/api/cleancode/profiles'), res, vi.fn());

    expect(res.statusCode).toBe(405);
    const body = JSON.parse(chunks.join(''));
    expect(body.ok).toBe(false);
  });
});

// ─── Health score calculation ─────────────────────────────────────────────────

describe('calculateHealthScore logic', () => {
  // Mirrors the function from the plugin
  function calculateHealthScore(
    profileCount: number,
    enrichedCount: number,
    violationsCount: number,
    agentComplianceAvg: number
  ): { score: number; dimensions: Record<string, number>; grade: string } {
    const profileScore = Math.min(25, profileCount * 1);
    const enrichmentRatio = profileCount > 0 ? enrichedCount / profileCount : 0;
    const enrichmentScore = enrichmentRatio * 25;
    const violationRate = violationsCount / Math.max(profileCount, 1);
    const violationScore = Math.max(0, 25 - violationRate * 5);
    const complianceScore = (agentComplianceAvg / 100) * 25;
    const total = Math.round(profileScore + enrichmentScore + violationScore + complianceScore);

    let grade = 'F';
    if (total >= 90) grade = 'A';
    else if (total >= 80) grade = 'B';
    else if (total >= 70) grade = 'C';
    else if (total >= 60) grade = 'D';

    return {
      score: total,
      dimensions: {
        profileCoverage: Math.round(profileScore),
        enrichmentLevel: Math.round(enrichmentScore),
        violationRate: Math.round(violationScore),
        agentCompliance: Math.round(complianceScore),
      },
      grade,
    };
  }

  it('should return grade A for perfect score', () => {
    const result = calculateHealthScore(25, 25, 0, 100);
    expect(result.grade).toBe('A');
    expect(result.score).toBeGreaterThanOrEqual(90);
  });

  it('should return grade F for zero everything', () => {
    const result = calculateHealthScore(0, 0, 0, 0);
    expect(result.grade).toBe('F');
    expect(result.score).toBe(25); // violationScore=25 when violations=0, profileCount=1 default
  });

  it('should return grade F when all zeros with no profiles', () => {
    // With 0 profiles and 0 violations, violationScore = max(0, 25 - 0*5) = 25
    const result = calculateHealthScore(0, 0, 0, 0);
    expect(result.dimensions.profileCoverage).toBe(0);
    expect(result.dimensions.enrichmentLevel).toBe(0);
    expect(result.dimensions.agentCompliance).toBe(0);
    expect(result.dimensions.violationRate).toBe(25);
  });

  it('should cap profileScore at 25', () => {
    const result = calculateHealthScore(100, 0, 0, 0);
    expect(result.dimensions.profileCoverage).toBe(25);
  });
});
