import type { IncomingMessage, ServerResponse } from 'node:http';
import * as crypto from 'node:crypto';
import type { RequestContext } from './context';
import type { CapabilityError } from './errors';

const DEFAULT_ALLOWED_ORIGINS = ['http://localhost', 'http://127.0.0.1', 'http://[::1]'];

export function parseBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

export function sendJSON(res: ServerResponse, data: unknown, status = 200): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

export function sendCapabilityError(res: ServerResponse, error: CapabilityError): void {
  sendJSON(
    res,
    {
      ok: false,
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    },
    error.http_status
  );
}

export function setupCors(
  ctx: RequestContext,
  allowedMethods = 'GET, POST, PATCH, DELETE, OPTIONS',
  allowedHeaders = 'Content-Type, x-csrf-token, x-correlation-id'
): void {
  const origin = ctx.req.headers.origin || '';
  const isAllowed = DEFAULT_ALLOWED_ORIGINS.some(
    (candidate) => origin === candidate || origin.startsWith(`${candidate}:`)
  );
  ctx.res.setHeader(
    'Access-Control-Allow-Origin',
    isAllowed ? origin : 'http://localhost:5173'
  );
  ctx.res.setHeader('Access-Control-Allow-Methods', allowedMethods);
  ctx.res.setHeader('Access-Control-Allow-Headers', allowedHeaders);
}

export function handleOptions(ctx: RequestContext): boolean {
  if (ctx.req.method !== 'OPTIONS') {
    return false;
  }
  ctx.res.writeHead(204);
  ctx.res.end();
  return true;
}

export function createRateLimiter(limit: number, windowMs: number) {
  const rateLimitMap = new Map<string, { count: number; reset: number }>();

  return (ctx: RequestContext): boolean => {
    const clientIp = ctx.req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = rateLimitMap.get(clientIp);
    if (!entry || now > entry.reset) {
      entry = { count: 0, reset: now + windowMs };
    }
    entry.count += 1;
    rateLimitMap.set(clientIp, entry);
    if (entry.count > limit) {
      sendJSON(ctx.res, { ok: false, error: 'Rate limit exceeded' }, 429);
      return false;
    }
    return true;
  };
}

export function createCsrfProtection(headerName = 'x-csrf-token') {
  const token = crypto.randomBytes(32).toString('hex');

  return {
    headerName,
    token,
    validate(req: IncomingMessage): boolean {
      const headerToken = req.headers[headerName];
      if (Array.isArray(headerToken)) {
        return headerToken.some((candidate) => candidate === token);
      }
      return headerToken === token;
    },
  };
}
