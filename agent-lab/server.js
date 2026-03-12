#!/usr/bin/env node
/**
 * Agent Lab server composition root.
 *
 * Runtime responsibilities:
 * - create Express app
 * - mount capability routers
 * - attach SSE / WS gateways
 * - serve static dist build
 */

import express from 'express';
import { createServer } from 'http';
import { resolve } from 'path';
import { usersRouter } from './routes/users.js';
import { RUNTIME } from './server/runtime.js';
import { createBenchmarkRouter } from './server/capabilities/benchmark-api/router.js';
import { createEvalRouter } from './server/capabilities/eval-api/router.js';
import { createEventsGateway } from './server/capabilities/events-gateway/service.js';
import { createPipelineRouter } from './server/capabilities/pipeline-api/router.js';
import { createRsiRouter } from './server/capabilities/rsi-api/router.js';
import { mountStaticApp } from './server/capabilities/static-app/router.js';
import { createTerminalGateway } from './server/capabilities/terminal-gateway/gateway.js';

const app = express();
app.use(express.json());
app.use('/api', usersRouter);

const terminalGateway = createTerminalGateway(RUNTIME.cleanEnv);
const eventsGateway = createEventsGateway(terminalGateway.broadcastTerminal);

app.use('/api/eval', createEvalRouter(RUNTIME, eventsGateway, terminalGateway));
app.use('/api/rsi', createRsiRouter(RUNTIME, eventsGateway, terminalGateway));
app.use('/api/benchmark', createBenchmarkRouter(RUNTIME, eventsGateway));
app.use('/api/pipeline', createPipelineRouter(RUNTIME, eventsGateway, terminalGateway));
app.get('/api/events', eventsGateway.handleEventsRoute);

const server = createServer(app);
terminalGateway.attach(server);

mountStaticApp(app, resolve(RUNTIME.appRoot, 'dist'));

server.listen(RUNTIME.port, () => {
  console.log(`[Agent Lab] Server running on http://localhost:${RUNTIME.port}`);
});

export default app;
