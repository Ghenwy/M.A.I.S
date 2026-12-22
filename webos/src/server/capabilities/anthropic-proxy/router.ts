// Anthropic proxy -- avoids CORS by calling api.anthropic.com from Node server-side.
// POST /api/anthropic/messages -- proxies SSE stream from Anthropic messages API.
// GET  /api/anthropic/health   -- health probe (GET /v1/models with x-api-key).

import type { RouteHandler } from '../_shared/context.ts';
import { sendJSON } from '../_shared/http.ts';
import { createLogger } from '../_shared/logger.ts';

const logger = createLogger('anthropic-proxy');

// Anthropic API base URL -- override via ANTHROPIC_API_URL env var.
const ANTHROPIC_API_URL = process.env.ANTHROPIC_API_URL ?? 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_MODELS_URL = 'https://api.anthropic.com/v1/models';
const ANTHROPIC_VERSION = '2023-06-01';

const CONNECT_TIMEOUT_MS = 5_000;
const READ_TIMEOUT_MS = 90_000;

// 1 MB body size limit to prevent DoS via unbounded accumulation.
const MAX_BODY_SIZE = 1024 * 1024;

// API key length bounds (same validation pattern as zai-proxy).
const API_KEY_MIN_LEN = 8;
const API_KEY_MAX_LEN = 512;

function readBody(req: Parameters<RouteHandler>[0]['req']): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_SIZE) {
        req.destroy();
        reject(Object.assign(new Error('Request body too large'), { code: 'BODY_TOO_LARGE' }));
        return;
      }
      data += chunk.toString();
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function isValidApiKey(key: unknown): key is string {
  if (typeof key !== 'string') return false;
  const trimmed = key.trim();
  return trimmed.length >= API_KEY_MIN_LEN && trimmed.length <= API_KEY_MAX_LEN;
}

export const handleAnthropicMessages: RouteHandler = async (ctx) => {
  let body: {
    apiKey?: unknown;
    model?: unknown;
    messages?: unknown;
    system?: unknown;
    max_tokens?: unknown;
    stream?: unknown;
  };

  try {
    body = JSON.parse(await readBody(ctx.req)) as typeof body;
  } catch {
    sendJSON(ctx.res, { error: 'Invalid JSON body' }, 400);
    return;
  }

  if (!isValidApiKey(body.apiKey)) {
    sendJSON(ctx.res, { error: 'Missing or invalid apiKey (8-512 printable chars)' }, 400);
    return;
  }

  const apiKey = (body.apiKey as string).trim();

  // Build upstream payload -- only forward known, safe fields.
  const upstreamPayload: Record<string, unknown> = {
    model: typeof body.model === 'string' ? body.model : 'claude-3-5-sonnet-20241022',
    messages: body.messages,
    max_tokens: typeof body.max_tokens === 'number' ? body.max_tokens : 8096,
    stream: body.stream !== false,
  };

  if (typeof body.system === 'string' && body.system.length > 0) {
    upstreamPayload['system'] = body.system;
  }

  const controller = new AbortController();
  const connectTimer = setTimeout(() => controller.abort(), CONNECT_TIMEOUT_MS);
  const readTimer = setTimeout(() => controller.abort(), READ_TIMEOUT_MS);

  try {
    const upstream = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      body: JSON.stringify(upstreamPayload),
      signal: controller.signal,
    });

    clearTimeout(connectTimer);

    if (!upstream.ok) {
      clearTimeout(readTimer);
      const errText = await upstream.text().catch(() => upstream.statusText);
      logger.warn({ correlation_id: ctx.capability.correlation_id, message: `Anthropic HTTP ${upstream.status}` });
      sendJSON(ctx.res, { error: `Anthropic HTTP ${upstream.status}: ${errText}` }, upstream.status);
      return;
    }

    if (!upstream.body) {
      clearTimeout(readTimer);
      sendJSON(ctx.res, { error: 'No body from Anthropic API' }, 502);
      return;
    }

    // Pipe raw SSE bytes from Anthropic directly to the client.
    ctx.res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    (ctx.res as { flushHeaders?: () => void }).flushHeaders?.();

    const reader = upstream.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        ctx.res.write(value);
      }
    } finally {
      reader.releaseLock();
    }

    ctx.res.end();
  } catch (err: unknown) {
    clearTimeout(readTimer);
    const msg = err instanceof Error ? err.message : String(err);
    logger.error({ correlation_id: ctx.capability.correlation_id, message: `Anthropic proxy error: ${msg}` });
    if (!ctx.res.headersSent) {
      sendJSON(ctx.res, { error: msg }, 502);
    }
  } finally {
    clearTimeout(connectTimer);
    clearTimeout(readTimer);
  }
};

export const handleAnthropicHealth: RouteHandler = async (ctx) => {
  // Accept apiKey from POST body or GET query param.
  let apiKey: string | null = null;

  if (ctx.req.method === 'POST') {
    let body: { apiKey?: unknown };
    try {
      body = JSON.parse(await readBody(ctx.req)) as typeof body;
      apiKey = isValidApiKey(body.apiKey) ? (body.apiKey as string).trim() : null;
    } catch {
      sendJSON(ctx.res, { ok: false, error: 'Invalid JSON body' }, 400);
      return;
    }
  } else {
    const rawKey = ctx.url.searchParams.get('apiKey');
    apiKey = rawKey && isValidApiKey(rawKey) ? rawKey.trim() : null;
  }

  if (!apiKey) {
    sendJSON(ctx.res, { ok: false, error: 'Missing or invalid apiKey' }, 400);
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONNECT_TIMEOUT_MS);
  const start = Date.now();

  try {
    const res = await fetch(ANTHROPIC_MODELS_URL, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      signal: controller.signal,
    });

    clearTimeout(timer);
    const latencyMs = Date.now() - start;

    if (!res.ok) {
      sendJSON(ctx.res, { ok: false, latencyMs, error: `HTTP ${res.status}` });
      return;
    }

    sendJSON(ctx.res, { ok: true, latencyMs });
  } catch (err: unknown) {
    clearTimeout(timer);
    const latencyMs = Date.now() - start;
    const msg = err instanceof Error ? err.message : String(err);
    sendJSON(ctx.res, { ok: false, latencyMs, error: msg });
  }
};
