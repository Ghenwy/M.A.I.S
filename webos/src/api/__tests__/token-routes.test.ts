// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolveTokenProjectModule } from '../token-capabilities/shared';

function makeReq(method: string, url: string, headers: Record<string, string> = {}): IncomingMessage {
  return { method, url, headers } as unknown as IncomingMessage;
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
    } as unknown as ServerResponse,
    read() {
      return { statusCode, body: chunks.join('') ? JSON.parse(chunks.join('')) : null };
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
    const { viteTokenRoutesPlugin } = await import('../token-routes');
    const plugin = viteTokenRoutesPlugin();
    let handler: Function | null = null;
    (plugin.configureServer as Function)({
      middlewares: { use: vi.fn((fn: Function) => { handler = fn; }) },
    });

    const { res, read } = createRes();
    const req = makeReq('GET', '/api/token/audit-status', { host: 'localhost:5173', origin: 'http://localhost:5173' });
    await handler!(req, res, vi.fn());
    const result = read();

    expect(result.statusCode).toBe(200);
    expect(result.body.ok).toBe(true);
    expect(result.body.data.mode).toBe('stub_compat');
    expect((res.setHeader as any)).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://localhost:5173');
  });

  it('returns method not allowed for POST on usage-trends', async () => {
    const { viteTokenRoutesPlugin } = await import('../token-routes');
    const plugin = viteTokenRoutesPlugin();
    let handler: Function | null = null;
    (plugin.configureServer as Function)({
      middlewares: { use: vi.fn((fn: Function) => { handler = fn; }) },
    });

    const { res, read } = createRes();
    const req = makeReq('POST', '/api/token/usage-trends', { host: 'localhost:5173' });
    await handler!(req, res, vi.fn());
    const result = read();

    expect(result.statusCode).toBe(405);
    expect(result.body.ok).toBe(false);
  });
});
