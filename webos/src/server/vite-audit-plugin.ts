/**
 * Vite plugin - Audit API endpoints for MAIS+ Audit App
 *
 * Endpoints:
 *   POST /api/audit/run              -> Start unified audit
 *   GET  /api/audit/run/:runId       -> Get audit status/progress
 *   GET  /api/audit/report/:runId    -> Get full report
 *   WS   /api/audit/progress         -> Real-time progress updates
 *   GET  /api/audit/scheduler/status  -> Real scheduler status
 *   POST /api/audit/scheduler/run-now -> Trigger immediate audit run
 *   PATCH /api/audit/scheduler/config -> Configure scheduler
 *
 * @version 1.0.0
 */
import type { Plugin, ViteDevServer } from 'vite';
import type { IncomingMessage } from 'node:http';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { z } from 'zod';
import { WebSocketServer, WebSocket } from 'ws';
import { correlationMiddleware, getCorrelationId } from './middleware/correlation.ts';
import { loggingMiddleware } from './middleware/logging.ts';
import { createLogger } from './capabilities/_shared/logger.ts';
import { authorizeWebSocketUpgrade, rejectUpgrade } from './capabilities/_shared/trust.ts';

// H-03/H-04 fix: 1 MB body size limit (DoS prevention).
const MAX_BODY_SIZE = 1024 * 1024;

function readLimitedBody(req: IncomingMessage): Promise<string> {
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

// H-03 fix: Zod schema for POST /api/audit/run body validation.
const auditRunSchema = z.object({
  scope: z.object({
    type: z.enum(['webos', 'mais', 'full', 'custom']),
    paths: z.array(z.string()).max(50),
    excludePatterns: z.array(z.string()).max(50).optional(),
  }),
  options: z.object({
    deepAnalysis: z.boolean(),
    llmAnalysis: z.boolean(),
    generateReport: z.boolean(),
    format: z.enum(['json', 'markdown', 'html']),
  }),
});

// H-04 fix: Zod schema for PATCH /api/audit/scheduler/config body validation.
const schedulerConfigSchema = z.object({
  enabled: z.boolean(),
  interval: z.enum(['hourly', 'daily', 'weekly']).optional(),
  time: z.string().max(10).optional(),
});

const logger = createLogger('vite-audit-plugin');

const SCHEDULE_CONFIG_PATH = path.resolve(
  process.cwd(),
  '../.claude/Framework/config/mais-audit-schedule.json'
);

const REPORTS_DIR = path.resolve(
  process.cwd(),
  '../.claude/Framework/reports/mais-audit'
);

function readSchedulerConfig(): { enabled: boolean; interval?: string; time?: string } {
  try {
    const raw = fs.readFileSync(SCHEDULE_CONFIG_PATH, 'utf8');
    return JSON.parse(raw) as { enabled: boolean; interval?: string; time?: string };
  } catch {
    return { enabled: false };
  }
}

function writeSchedulerConfig(config: unknown): void {
  const dir = path.dirname(SCHEDULE_CONFIG_PATH);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(SCHEDULE_CONFIG_PATH, JSON.stringify(config, null, 2), 'utf8');
}

// Types
interface AuditRunRequest {
  scope: {
    type: 'webos' | 'mais' | 'full' | 'custom';
    paths: string[];
    excludePatterns?: string[];
  };
  options: {
    deepAnalysis: boolean;
    llmAnalysis: boolean;
    generateReport: boolean;
    format: 'json' | 'markdown' | 'html';
  };
}

/** State of an in-progress or recently completed audit run (in-memory). */
interface AuditRunState {
  runId: string;
  status: 'initiated' | 'running' | 'completed' | 'failed';
  progress: number;
  startedAt: string;
  error?: string;
}

/**
 * In-memory registry of active audit runs.
 * Populated by POST /api/audit/run; read by WS subscribe handler and GET /api/audit/run/:runId.
 * Entries are cleaned up after TTL_MS to prevent memory leaks in long-running servers.
 */
const TTL_MS = 30 * 60 * 1000; // 30 minutes
const activeRuns = new Map<string, AuditRunState>();

/** Remove stale entries older than TTL_MS. Called on each new run to keep the Map bounded. */
function pruneActiveRuns(): void {
  const now = Date.now();
  for (const [id, run] of activeRuns) {
    if (now - new Date(run.startedAt).getTime() > TTL_MS) {
      activeRuns.delete(id);
    }
  }
}

/**
 * In-memory scheduler state for tracking run timestamps.
 * lastRunTimestamp: updated when a run-now is triggered.
 * schedulerInterval: in-memory copy of the interval setting, kept in sync with PATCH config.
 */
let lastRunTimestamp: string | null = null;
let schedulerInterval: 'hourly' | 'daily' | 'weekly' = 'daily';

/** Interval durations in milliseconds. */
const INTERVAL_MS: Record<string, number> = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
};

/** Calculate nextRun from lastRun + interval. Returns null if no lastRun. */
function calculateNextRun(lastRun: string | null, interval: string): string | null {
  if (lastRun === null) {
    return null;
  }
  const lastRunMs = new Date(lastRun).getTime();
  const intervalMs = INTERVAL_MS[interval] ?? INTERVAL_MS['daily'];
  const nextRunMs = lastRunMs + intervalMs;
  return new Date(nextRunMs).toISOString();
}

// WebSocket clients subscribed to runs
const wsClients = new Map<string, Set<WebSocket>>();

// WebSocket server reference
let wss: WebSocketServer | null = null;

/**
 * Generate unique run ID
 */
function generateRunId(): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const random = Math.random().toString(36).substring(2, 8);
  return `audit-${timestamp}-${random}`;
}

/**
 * Attach the /api/audit/progress WebSocket to an HTTP server.
 * Under plain `vite dev` the plugin calls it with Vite's server;
 * webos/server/main.ts calls it through the plugin's `api`, so the WebSocket
 * reads the same activeRuns map as the HTTP handlers.
 */
export function attachAuditWebSocket(httpServer: NonNullable<ViteDevServer['httpServer']>): void {
  if (wss) return; // Already setup

  wss = new WebSocketServer({ noServer: true });
  const wsServer = wss;

  // Handle upgrade requests for /api/audit/progress
  httpServer.on('upgrade', (request, socket, head) => {
    if (request.url === '/api/audit/progress') {
      // W.1.0a: Origin EXACTO del propio servidor o, sin Origin, token local.
      // Sin Origin y sin credencial, o con un Origin ajeno: 403.
      if (!authorizeWebSocketUpgrade(request).ok) {
        rejectUpgrade(socket);
        return;
      }
      wsServer.handleUpgrade(request, socket, head, (ws) => {
        wsServer.emit('connection', ws, request);
      });
    }
  });

  wsServer.on('connection', (ws, request) => {
    logger.info({ message: 'WebSocket client connected' });

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());

        if (message.type === 'subscribe' && message.runId) {
          // Subscribe to run updates
          const clients = wsClients.get(message.runId) ?? new Set<WebSocket>();
          wsClients.set(message.runId, clients);
          clients.add(ws);

          // Send current progress if run exists
          const run = activeRuns.get(message.runId);
          if (run) {
            ws.send(JSON.stringify({
              type: 'progress',
              runId: message.runId,
              data: run.progress
            }));
          }
        } else if (message.type === 'unsubscribe' && message.runId) {
          // Unsubscribe from run updates
          const clients = wsClients.get(message.runId);
          if (clients) {
            clients.delete(ws);
          }
        }
      } catch (error) {
        console.error('[AuditPlugin] WebSocket message parse error:', error);
      }
    });

    ws.on('close', () => {
      // Remove from all subscriptions
      for (const [runId, clients] of wsClients) {
        clients.delete(ws);
        if (clients.size === 0) {
          wsClients.delete(runId);
        }
      }
    });
  });
}

/**
 * Plugin factory
 */
export function viteAuditPlugin(): Plugin {
  return {
    name: 'vite-plugin-audit',
    api: { attachHttpServer: attachAuditWebSocket },
    configureServer(server) {
      // Setup WebSocket on first request
      let wsSetupDone = false;
      server.middlewares.use('/api/audit', (req, res, next) => {
        // Under the WebOS server (middlewareMode) there is no httpServer here:
        // webos/server/main.ts attaches the WebSocket itself.
        if (!wsSetupDone && server.httpServer) {
          attachAuditWebSocket(server.httpServer);
        }
        wsSetupDone = true;
        next();
      });

      // Apply middleware
      server.middlewares.use('/api/audit', correlationMiddleware);
      server.middlewares.use('/api/audit', loggingMiddleware);

      // POST /api/audit/run - Initiate audit (audit lifecycle runs client-side via AuditOrchestrator)
      // Server role: generate a runId and provide storage + status endpoints.
      // The actual audit phases (token, cleancode, quality, llm, report) are owned by the client orchestrator.
      server.middlewares.use('/api/audit/run', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        // H-03 fix: enforced body size limit + Zod schema validation.
        let rawBody: string;
        try {
          rawBody = await readLimitedBody(req);
        } catch (err) {
          const code = (err as { code?: string }).code;
          res.statusCode = code === 'BODY_TOO_LARGE' ? 413 : 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: code === 'BODY_TOO_LARGE' ? 'Request body too large' : 'Read error', correlation_id: getCorrelationId(req) }));
          return;
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(rawBody);
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Invalid JSON', correlation_id: getCorrelationId(req) }));
          return;
        }

        const validated = auditRunSchema.safeParse(parsed);
        if (!validated.success) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: validated.error.issues[0]?.message ?? 'Invalid request', correlation_id: getCorrelationId(req) }));
          return;
        }

        const runId = generateRunId();
        const startedAt = new Date().toISOString();

        // Populate activeRuns for WS progress tracking and in-memory status queries.
        pruneActiveRuns();
        activeRuns.set(runId, { runId, status: 'initiated', progress: 0, startedAt });

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          ok: true,
          data: { runId, status: 'initiated', startedAt, message: 'Audit initiated client-side' }
        }));
      });

      // GET /api/audit/run/:runId - Get run status
      // Reads from persisted VFS report when available (written by client orchestrator via StorageAdapter).
      // Returns 404 when report has not yet been saved (audit still in progress client-side).
      server.middlewares.use('/api/audit/run/', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        // Extract runId from URL path
        const match = req.url?.match(/\/([a-zA-Z0-9-]+)$/);
        if (!match) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Invalid run ID', correlation_id: getCorrelationId(req) }));
          return;
        }

        const runId = match[1];

        // Check in-memory activeRuns first (in-progress runs not yet persisted to disk).
        const activeRun = activeRuns.get(runId);
        if (activeRun) {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            ok: true,
            data: {
              runId: activeRun.runId,
              status: activeRun.status,
              progress: activeRun.progress
            }
          }));
          return;
        }

        // Try to read persisted report from VFS (written by StorageAdapter.saveReport)
        const reportFile = path.join(REPORTS_DIR, `audit-${runId}.json`);
        try {
          const raw = fs.readFileSync(reportFile, 'utf8');
          const report = JSON.parse(raw) as { status?: string; progress?: number };
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            ok: true,
            data: {
              runId,
              status: report.status ?? 'completed',
              progress: report.progress ?? 100
            }
          }));
        } catch {
          // Report not on disk and not in activeRuns — unknown run
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            ok: false,
            error: `Run '${runId}' not found`,
            correlation_id: getCorrelationId(req)
          }));
        }
      });

      // GET /api/audit/report/:runId - Get full report
      server.middlewares.use('/api/audit/report/', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        // Extract runId from URL (path is already stripped by middleware mount to /:runId).
        const match = req.url?.match(/\/([a-zA-Z0-9-]+)$/);
        if (!match) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Invalid run ID', correlation_id: getCorrelationId(req) }));
          return;
        }

        const runId = match[1];

        // Load persisted report from disk (written by client StorageAdapter.saveReport)
        const reportFile = path.join(REPORTS_DIR, `audit-${runId}.json`);
        try {
          const raw = fs.readFileSync(reportFile, 'utf8');
          const reportData = JSON.parse(raw) as unknown;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, data: reportData }));
          return;
        } catch {
          // Report not on disk -- check activeRuns for in-progress run data.
        }

        // P2-7: Fallback to activeRuns for in-progress runs not yet persisted to disk.
        const activeRun = activeRuns.get(runId);
        if (activeRun) {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            ok: true,
            data: {
              runId: activeRun.runId,
              status: activeRun.status,
              progress: activeRun.progress,
              startedAt: activeRun.startedAt,
            }
          }));
          return;
        }

        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: false, error: `Report '${runId}' not found`, correlation_id: getCorrelationId(req) }));
      });

      // GET /api/audit/scheduler/status - Get scheduler status
      server.middlewares.use('/api/audit/scheduler/status', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        const schedulerConfig = readSchedulerConfig();
        const effectiveInterval = schedulerInterval;
        const nextRun = calculateNextRun(lastRunTimestamp, effectiveInterval);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          ok: true,
          data: {
            enabled: schedulerConfig.enabled,
            mode: schedulerConfig.enabled ? 'active' : 'disabled',
            nextRun,
            lastRun: lastRunTimestamp,
            interval: effectiveInterval,
            scope: { type: 'mais', paths: ['.claude/'] }
          }
        }));
      });

      // POST /api/audit/scheduler/run-now - Trigger immediate audit run
      server.middlewares.use('/api/audit/scheduler/run-now', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        // Prevent concurrent runs: check if any run is currently active
        for (const [, run] of activeRuns) {
          if (run.status === 'running' || run.status === 'initiated') {
            res.statusCode = 429;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              ok: false,
              error: 'An audit run is already active',
              activeRunId: run.runId,
              correlation_id: getCorrelationId(req)
            }));
            return;
          }
        }

        pruneActiveRuns();

        const runId = generateRunId();
        const startedAt = new Date().toISOString();

        activeRuns.set(runId, {
          runId,
          status: 'running',
          progress: 0,
          startedAt,
        });

        // P2-1: Record last run timestamp for scheduler status tracking.
        lastRunTimestamp = startedAt;

        logger.info({ message: 'Audit run-now triggered', runId });

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          ok: true,
          data: { success: true, runId, status: 'running', startedAt }
        }));
      });

      // PATCH /api/audit/scheduler/config - Configure scheduler
      server.middlewares.use('/api/audit/scheduler/config', async (req, res) => {
        if (req.method !== 'PATCH') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        // H-04 fix: enforced body size limit + Zod schema validation before writing to disk.
        let rawBody: string;
        try {
          rawBody = await readLimitedBody(req);
        } catch (err) {
          const code = (err as { code?: string }).code;
          res.statusCode = code === 'BODY_TOO_LARGE' ? 413 : 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: code === 'BODY_TOO_LARGE' ? 'Request body too large' : 'Read error', correlation_id: getCorrelationId(req) }));
          return;
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(rawBody);
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Invalid JSON', correlation_id: getCorrelationId(req) }));
          return;
        }

        const validated = schedulerConfigSchema.safeParse(parsed);
        if (!validated.success) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: validated.error.issues[0]?.message ?? 'Invalid config', correlation_id: getCorrelationId(req) }));
          return;
        }

        writeSchedulerConfig(validated.data);

        // P2-1: Sync in-memory scheduler state with persisted config.
        if (validated.data.interval) {
          schedulerInterval = validated.data.interval;
        }

        logger.info({ message: 'Scheduler config persisted' });
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: true, data: validated.data }));
      });
    }
  };
}

export default viteAuditPlugin;
