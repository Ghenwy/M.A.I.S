/**
 * Vite plugin - Audit API endpoints for MAIS+ Audit App
 *
 * Endpoints:
 *   POST /api/audit/run              -> Start unified audit
 *   GET  /api/audit/run/:runId       -> Get audit status/progress
 *   GET  /api/audit/report/:runId    -> Get full report
 *   WS   /api/audit/progress         -> Real-time progress updates
 *   GET  /api/audit/scheduler/status -> Real scheduler status
 *   PATCH /api/audit/scheduler/config -> Configure scheduler
 *
 * @version 1.0.0
 */
import type { Plugin, ViteDevServer } from 'vite';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { correlationMiddleware, getCorrelationId } from './middleware/correlation';
import { loggingMiddleware } from './middleware/logging';
import { createLogger } from './capabilities/_shared/logger';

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
 * Setup WebSocket server for real-time progress
 */
function setupWebSocket(server: ViteDevServer): void {
  if (wss) return; // Already setup

  const httpServer = server.httpServer;
  if (!httpServer) return;

  wss = new WebSocketServer({ noServer: true });

  // Handle upgrade requests for /api/audit/progress
  httpServer.on('upgrade', (request, socket, head) => {
    if (request.url === '/api/audit/progress') {
      wss!.handleUpgrade(request, socket, head, (ws) => {
        wss!.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws, request) => {
    logger.info({ message: 'WebSocket client connected' });

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());

        if (message.type === 'subscribe' && message.runId) {
          // Subscribe to run updates
          if (!wsClients.has(message.runId)) {
            wsClients.set(message.runId, new Set());
          }
          wsClients.get(message.runId)!.add(ws);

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
    configureServer(server) {
      // Setup WebSocket on first request
      let wsSetupDone = false;
      server.middlewares.use('/api/audit', (req, res, next) => {
        if (!wsSetupDone) {
          setupWebSocket(server);
          wsSetupDone = true;
        }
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

        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
          try {
            // Validate request shape (body must be parseable AuditRunRequest)
            JSON.parse(body) as AuditRunRequest;
            const runId = generateRunId();
            const startedAt = new Date().toISOString();

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              ok: true,
              data: { runId, status: 'initiated', startedAt, message: 'Audit initiated client-side' }
            }));
          } catch (error) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              ok: false,
              error: `Invalid request: ${error instanceof Error ? error.message : 'Unknown error'}`,
              correlation_id: getCorrelationId(req)
            }));
          }
        });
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
          // Report not on disk — audit may still be running client-side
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

        // Extract runId from URL
        const match = req.url?.match(/^\/api\/audit\/report\/([a-zA-Z0-9-]+)$/);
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
          // Report not on disk — audit may still be running or runId is unknown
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
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          ok: true,
          data: {
            enabled: schedulerConfig.enabled,
            mode: schedulerConfig.enabled ? 'active' : 'disabled',
            nextRun: null,
            lastRun: null,
            interval: schedulerConfig.interval ?? 'daily',
            scope: { type: 'mais', paths: ['.claude/'] }
          }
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

        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', async () => {
          try {
            const config = JSON.parse(body) as unknown;

            // Persist config to disk
            writeSchedulerConfig(config);

            logger.info({ message: 'Scheduler config persisted' });
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, data: config }));
          } catch (error) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              ok: false,
              error: `Invalid config: ${error instanceof Error ? error.message : 'Unknown error'}`,
              correlation_id: getCorrelationId(req)
            }));
          }
        });
      });
    }
  };
}

export default viteAuditPlugin;
