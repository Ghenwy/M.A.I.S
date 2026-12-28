import type { IncomingMessage, ServerResponse } from 'node:http';
import type { RouteApp } from '../server/route-app.ts';
import { handleAuditStatus } from './token-capabilities/audit-status.ts';
import { handleFileAges } from './token-capabilities/file-ages.ts';
import { handleRunNow } from './token-capabilities/schedule-run-now.ts';
import { handleSnapshot } from './token-capabilities/snapshot.ts';
import { sendJSON } from './token-capabilities/shared.ts';
import { rawPathOf } from '../server/capabilities/_shared/api-path.ts';
import { handleUsageTrends } from './token-capabilities/usage-trends.ts';

// H-09 fix: use typed IncomingMessage/ServerResponse instead of any.
type TokenHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

const routes = new Map<string, { method: 'GET' | 'POST'; handler: TokenHandler }>([
  ['/api/token/usage-trends', { method: 'GET', handler: handleUsageTrends }],
  ['/api/token/audit-status', { method: 'GET', handler: handleAuditStatus }],
  ['/api/token/snapshot', { method: 'POST', handler: handleSnapshot }],
  ['/api/token/file-ages', { method: 'GET', handler: handleFileAges }],
  ['/api/token/schedule/run-now', { method: 'POST', handler: handleRunNow }],
]);

/**
 * Registers the /api/token routes on the WebOS server. Canonical path, Origin,
 * preflight and auth are decided before, by the guard (src/server/api-guard.ts).
 */
export function registerTokenRoutes(app: RouteApp): void {
  app.use((req, res, next) => {
    const pathname = rawPathOf(req.url);
    if (!pathname.startsWith('/api/token/')) {
      return next();
    }

    const route = routes.get(pathname);
    if (!route) {
      sendJSON(res, { ok: false, error: 'Not found' }, 404);
      return;
    }

    if (req.method !== route.method) {
      sendJSON(res, { ok: false, error: 'Method not allowed' }, 405);
      return;
    }

    route.handler(req, res).catch((error: unknown) => {
      console.error('[TokenRoutes] Error:', error);
      sendJSON(res, { ok: false, error: 'Internal server error' }, 500);
    });
  });
}
