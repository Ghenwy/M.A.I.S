/**
 * The /api route modules the WebOS server serves itself, in front of Vite.
 *
 * Phase 3 of the own-backend spec moved them here out of the Vite plugins.
 * Order only matters within a route family: each module answers its own /api
 * prefix and passes anything else on, last of all to Vite.
 */
import { registerTokenRoutes } from '../api/token-routes.ts';
import { registerAuditRoutes } from './audit-routes.ts';
import { registerCleanCodeRoutes } from './cleancode-routes.ts';
import { registerFsRoutes } from './fs-routes.ts';
import { registerGithubRoutes } from './github-routes.ts';
import { registerHealthRoutes } from './health-routes.ts';
import type { RouteApp } from './route-app.ts';

export interface ServerRoutesOptions {
  /** MAIS root the capabilities work in (the parent of webos/). */
  maisRoot: string;
}

export function registerServerRoutes(app: RouteApp, options: ServerRoutesOptions): void {
  registerHealthRoutes(app);
  registerFsRoutes(app, { maisRoot: options.maisRoot });
  registerGithubRoutes(app);
  registerCleanCodeRoutes(app);
  registerTokenRoutes(app);
  registerAuditRoutes(app);
}
