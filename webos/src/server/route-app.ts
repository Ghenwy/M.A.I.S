/**
 * What a route module of the WebOS server registers its routes on: a connect
 * app (connect 3.7, the router Vite itself uses). connect matches mount paths
 * on the raw URL, case-insensitively, and strips the mount from `req.url`;
 * the route modules and the guard's canonical-path rules were written for
 * exactly that, so the server keeps the same router.
 */
import type { Server } from 'connect';

export type RouteApp = Pick<Server, 'use'>;
