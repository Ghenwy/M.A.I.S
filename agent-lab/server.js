#!/usr/bin/env node
/**
 * Agent Lab server composition root.
 *
 * Runtime responsibilities:
 * - create Express app
 * - mount capability routers under /api/v2/ (current) and /api/ (deprecated v1)
 * - attach SSE / WS gateways
 * - serve static dist build
 *
 * Versioning strategy:
 *   /api/v2/  — current stable surface (launched 2026-03-12)
 *   /api/     — deprecated v1, sunset 2026-09-12 (6-month window)
 *               All v1 responses carry Deprecation + Sunset headers.
 *
 * Breaking changes in v2:
 *   BC-001: user.role (string) removed -> user.permissions (array) added.
 *           Consumers MUST replace data.role checks with data.permissions.includes().
 *
 * Rollback: remove /api/v2/ mount lines and redeploy. v1 remains intact.
 */

import express from 'express';
import { createServer } from 'http';
import { realpathSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { usersRouter } from './routes/users.js';
import { usersV2Router } from './routes/users-v2.js';
import { RUNTIME } from './server/runtime.js';
import { createBenchmarkRouter } from './server/capabilities/benchmark-api/router.js';
import { createEvalRouter } from './server/capabilities/eval-api/router.js';
import { createEventsGateway } from './server/capabilities/events-gateway/service.js';
import { createPipelineRouter } from './server/capabilities/pipeline-api/router.js';
import { createRsiRouter } from './server/capabilities/rsi-api/router.js';
import { mountStaticApp } from './server/capabilities/static-app/router.js';
import { createTerminalGateway } from './server/capabilities/terminal-gateway/gateway.js';
import { deprecationMiddleware } from './server/middleware/deprecation.js';
import { createOAuthApiRouter } from './server/capabilities/oauth-api/router.js';
import {
  LISTEN_HOST,
  assertAllowedOriginsConfig,
  exactHostMiddleware,
  requireLocalTrust,
  trustedCorsMiddleware,
} from './server/capabilities/_shared/trust.js';

const app = express();
// HF-SEC-2b-01b: Host exacto en todas las rutas (API, SSE y estáticos).
app.use(exactHostMiddleware);
// HF-SEC-2b-01b: ACAO solo para el Origin exacto del propio servidor.
app.use(trustedCorsMiddleware);
app.use(express.json());

const terminalGateway = createTerminalGateway(RUNTIME.cleanEnv);
const eventsGateway = createEventsGateway(terminalGateway.broadcastTerminal);

// ---------------------------------------------------------------------------
// v2 routes — current stable surface (no deprecation headers)
// ---------------------------------------------------------------------------
app.use('/api/v2/oauth', createOAuthApiRouter());
// HF-SEC-2b-01b: crear usuarios pasa por la guardia local (Origin exacto o token).
// Primera capa; la que cuenta está dentro de routes/users-v2.js (H1: `//users`).
app.post(['/api/v2/users', '/api/v2/users/bulk'], requireLocalTrust);
app.use('/api/v2', usersV2Router);
app.use('/api/v2/eval', createEvalRouter(RUNTIME, eventsGateway, terminalGateway));
app.use('/api/v2/rsi', createRsiRouter(RUNTIME, eventsGateway, terminalGateway));
app.use('/api/v2/benchmark', createBenchmarkRouter(RUNTIME, eventsGateway));
app.use('/api/v2/pipeline', createPipelineRouter(RUNTIME, eventsGateway, terminalGateway));
app.get('/api/v2/events', eventsGateway.handleEventsRoute);

// ---------------------------------------------------------------------------
// v1 routes — DEPRECATED, sunset 2026-09-12
// All responses carry Deprecation + Sunset + Link + Warning headers.
// ---------------------------------------------------------------------------
app.use('/api', deprecationMiddleware, usersRouter);
app.use('/api/eval', deprecationMiddleware, createEvalRouter(RUNTIME, eventsGateway, terminalGateway));
app.use('/api/rsi', deprecationMiddleware, createRsiRouter(RUNTIME, eventsGateway, terminalGateway));
app.use('/api/benchmark', deprecationMiddleware, createBenchmarkRouter(RUNTIME, eventsGateway));
app.use('/api/pipeline', deprecationMiddleware, createPipelineRouter(RUNTIME, eventsGateway, terminalGateway));
app.get('/api/events', deprecationMiddleware, eventsGateway.handleEventsRoute);

const server = createServer(app);
terminalGateway.attach(server);

mountStaticApp(app, resolve(RUNTIME.appRoot, 'dist'));

/**
 * HF-SEC-2b-01b: escucha solo en 127.0.0.1 (nunca en todas las interfaces).
 * Importar este módulo no abre el puerto; lo abre `node server.js`.
 */
export function startAgentLab(port = RUNTIME.port) {
  // R1: AGENT_LAB_ALLOWED_ORIGINS solo loopback; si no, error y sin abrir el puerto.
  assertAllowedOriginsConfig();
  return server.listen(port, LISTEN_HOST, () => {
    console.log(`[Agent Lab] Server running on http://${LISTEN_HOST}:${port}`);
  });
}

function isMainModule() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  startAgentLab();
}

export { server };
export default app;
