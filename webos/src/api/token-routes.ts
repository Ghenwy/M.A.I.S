import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { handleAuditStatus } from './token-capabilities/audit-status.ts';
import { handleFileAges } from './token-capabilities/file-ages.ts';
import { handleRunNow } from './token-capabilities/schedule-run-now.ts';
import { handleSnapshot } from './token-capabilities/snapshot.ts';
import { setupTokenCors, sendJSON } from './token-capabilities/shared.ts';
import { classifyApiPath, NON_CANONICAL_API_STATUS, rawPathOf } from '../server/capabilities/_shared/api-path.ts';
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

export function viteTokenRoutesPlugin(): Plugin {
  return {
    name: 'vite-token-routes',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        // W.1.0a (M1): mismo criterio que la guardia de vite-fs-plugin. Se
        // decide sobre la URL cruda sin distinguir mayúsculas y una ruta
        // /api/token no canónica (/API/token, /../, %2f…) da 400.
        const apiPath = classifyApiPath(req.url);
        if (apiPath.kind === 'non-canonical') {
          const lower = rawPathOf(req.url).toLowerCase();
          if (lower.startsWith('/api/token/') || lower.startsWith('/api/token%')) {
            sendJSON(res, { ok: false, error: 'Non-canonical API path' }, NON_CANONICAL_API_STATUS);
            return;
          }
          return next();
        }
        if (apiPath.kind !== 'canonical' || !apiPath.pathname.startsWith('/api/token/')) {
          return next();
        }

        setupTokenCors(req, res);
        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        // Ruta canónica ya validada: no depende de la cabecera Host.
        const route = routes.get(apiPath.pathname);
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
    },
  };
}
