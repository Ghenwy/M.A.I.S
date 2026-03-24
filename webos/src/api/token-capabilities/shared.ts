import * as path from 'node:path';
import { createRequire } from 'node:module';
import type { IncomingMessage, ServerResponse } from 'node:http';

const require = createRequire(import.meta.url);
const ALLOWED_ORIGINS = ['http://localhost', 'http://127.0.0.1', 'http://[::1]'];

export function tokenRequire(modulePath: string) {
  return require(modulePath);
}

export function tokenRequireResolve(modulePath: string): string {
  return require.resolve(modulePath);
}

export function getTokenScriptsRoot(): string {
  return path.resolve(process.cwd(), '..');
}

export function resolveTokenProjectModule(...segments: string[]): string {
  return path.resolve(getTokenScriptsRoot(), ...segments);
}

export function sendJSON<T>(res: ServerResponse, data: T, status = 200): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

// C-06 fix: 1 MB body size limit to prevent DoS via unbounded accumulation.
const MAX_BODY_SIZE = 1024 * 1024;

export function parseBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_SIZE) {
        req.destroy();
        reject(Object.assign(new Error('Request body too large'), { code: 'BODY_TOO_LARGE' }));
        return;
      }
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        // Malformed JSON in request body: reject with explicit error
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

export function setupTokenCors(req: IncomingMessage, res: ServerResponse): void {
  const origin = req.headers.origin || '';
  const isAllowed = ALLOWED_ORIGINS.some(
    (candidate) => origin === candidate || origin.startsWith(`${candidate}:`)
  );
  res.setHeader('Access-Control-Allow-Origin', isAllowed ? origin : 'http://localhost:5173');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
