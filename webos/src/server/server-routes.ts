/**
 * The /api route modules the WebOS server serves itself, in front of Vite.
 *
 * Phase 3 of the own-backend spec moves the Vite plugins here one by one; the
 * ones not moved yet still run inside Vite, behind these. Order only matters
 * within a route family: each module answers its own /api prefix.
 */
import { registerAuditRoutes } from './audit-routes.ts';
import { registerCleanCodeRoutes } from './cleancode-routes.ts';
import { registerGithubRoutes } from './github-routes.ts';
import { registerHealthRoutes } from './health-routes.ts';
import type { RouteApp } from './route-app.ts';
import { registerTokenRoutes } from '../api/token-routes.ts';

export function registerServerRoutes(app: RouteApp): void {
  registerHealthRoutes(app);
  registerCleanCodeRoutes(app);
  registerTokenRoutes(app);
  registerGithubRoutes(app);
  registerAuditRoutes(app);
}
