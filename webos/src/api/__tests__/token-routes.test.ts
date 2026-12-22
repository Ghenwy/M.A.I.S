// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { resolveTokenProjectModule } from '../token-capabilities/shared.ts';

function makeReq(method: string, url: string, headers: Record<string, string> = {}): IncomingMessage {
  return { method, url, headers, socket: { remoteAddress: '127.0.0.1', localPort: 5173 } } as unknown as IncomingMessage;
}

type MiddlewareFn = (req: IncomingMessage, res: ServerResponse, next: () => void) => void | Promise<void>;
type ConfigureServerArg = Parameters<NonNullable<Plugin['configureServer']>>[0];
type MockResponse = ServerResponse & {
  writeHead: (code: number) => void;
  setHeader: ReturnType<typeof vi.fn>;
  end: (data?: string) => void;
  statusCode: number;
};

function expectHandler(handler: MiddlewareFn | null): MiddlewareFn {
  expect(handler).not.toBeNull();
  return handler as MiddlewareFn;
}

function createRes() {
  let statusCode = 200;
  const chunks: string[] = [];
  return {
    res: {
      writeHead(code: number) { statusCode = code; },
      setHeader: vi.fn(),
      end(data?: string) { if (data) chunks.push(data); },
      statusCode: 200,
    } as unknown as MockResponse,
    read<T>() {
      return { statusCode, body: chunks.join('') ? JSON.parse(chunks.join('')) as T : null };
    },
  };
}

describe('viteTokenRoutesPlugin', () => {
  it('resolves token scripts against project root instead of webos cwd', () => {
    const resolved = resolveTokenProjectModule('.claude', 'core', 'scripts', 'token-audit', 'trends', 'trends-store');
    expect(resolved).toContain('/.claude/core/scripts/token-audit/trends/trends-store');
    expect(resolved).not.toContain('/webos/.claude/');
  });

  it('preserves audit-status stub mode and non-wildcard CORS policy', async () => {
    const { viteTokenRoutesPlugin } = await import('../token-routes.ts');
    const plugin = viteTokenRoutesPlugin();
    let handler: MiddlewareFn | null = null;
    if (!plugin.configureServer) throw new Error('configureServer missing');
    plugin.configureServer({
      middlewares: { use: vi.fn((fn: MiddlewareFn) => { handler = fn; }) },
    } as unknown as ConfigureServerArg);

    const { res, read } = createRes();
    const req = makeReq('GET', '/api/token/audit-status', { host: 'localhost:5173', origin: 'http://localhost:5173' });
    await expectHandler(handler)(req, res, vi.fn());
    const result = read<{ ok: boolean; data: { mode: string } }>();

    expect(result.statusCode).toBe(200);
    expect(result.body?.ok).toBe(true);
    expect(result.body?.data.mode).toBe('stub_compat');
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://localhost:5173');
  });

  it('returns method not allowed for POST on usage-trends', async () => {
    const { viteTokenRoutesPlugin } = await import('../token-routes.ts');
    const plugin = viteTokenRoutesPlugin();
    let handler: MiddlewareFn | null = null;
    if (!plugin.configureServer) throw new Error('configureServer missing');
    plugin.configureServer({
      middlewares: { use: vi.fn((fn: MiddlewareFn) => { handler = fn; }) },
    } as unknown as ConfigureServerArg);

    const { res, read } = createRes();
    const req = makeReq('POST', '/api/token/usage-trends', { host: 'localhost:5173' });
    await expectHandler(handler)(req, res, vi.fn());
    const result = read<{ ok: boolean }>();

    expect(result.statusCode).toBe(405);
    expect(result.body?.ok).toBe(false);
  });
});
