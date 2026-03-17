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
import * as http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { correlationMiddleware, getCorrelationId } from './middleware/correlation';
import { loggingMiddleware } from './middleware/logging';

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

interface AuditProgress {
  runId: string;
  phase: 'init' | 'token' | 'cleancode' | 'quality' | 'llm' | 'report' | 'complete' | 'error';
  progress: number;
  message: string;
  timestamp: string;
}

interface ActiveRun {
  runId: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: AuditProgress;
  startedAt: string;
  scope: AuditRunRequest['scope'];
  options: AuditRunRequest['options'];
}

// In-memory store for active runs (cleared on server restart)
const activeRuns = new Map<string, ActiveRun>();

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
 * Broadcast progress to WebSocket clients
 */
function broadcastProgress(runId: string, progress: AuditProgress): void {
  const clients = wsClients.get(runId);
  if (!clients) return;

  const message = JSON.stringify({
    type: 'progress',
    runId,
    data: progress
  });

  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

/**
 * Simulate audit run (placeholder - real implementation would invoke AuditOrchestrator)
 * This provides immediate functionality while the full orchestrator integration is completed.
 */
async function executeAuditRun(
  runId: string,
  scope: AuditRunRequest['scope'],
  options: AuditRunRequest['options'],
  server: ViteDevServer
): Promise<void> {
  const run = activeRuns.get(runId);
  if (!run) return;

  const updateProgress = (phase: AuditProgress['phase'], progress: number, message: string) => {
    const progressData: AuditProgress = {
      runId,
      phase,
      progress,
      message,
      timestamp: new Date().toISOString()
    };
    run.progress = progressData;
    run.status = phase === 'complete' ? 'completed' : phase === 'error' ? 'failed' : 'running';
    broadcastProgress(runId, progressData);
  };

  try {
    // Phase 1: Init
    updateProgress('init', 5, 'Initializing audit...');
    await new Promise(r => setTimeout(r, 200));

    // Phase 2: Token analysis
    updateProgress('token', 15, 'Analyzing token health...');
    await new Promise(r => setTimeout(r, 300));

    // Phase 3: CleanCode analysis
    updateProgress('cleancode', 35, 'Checking CleanCode compliance...');
    await new Promise(r => setTimeout(r, 400));

    // Phase 4: Quality metrics
    updateProgress('quality', 55, 'Collecting quality metrics...');
    await new Promise(r => setTimeout(r, 300));

    // Phase 5: LLM analysis (if enabled)
    if (options.llmAnalysis) {
      updateProgress('llm', 70, 'Running LLM gap analysis...');
      await new Promise(r => setTimeout(r, 500));
      updateProgress('llm', 85, 'LLM analysis complete');
    }

    // Phase 6: Report generation (if enabled)
    if (options.generateReport) {
      updateProgress('report', 90, 'Generating report...');
      await new Promise(r => setTimeout(r, 200));
    }

    // Complete
    updateProgress('complete', 100, 'Audit completed successfully');

  } catch (error) {
    updateProgress('error', 0, `Audit failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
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
    console.log('[AuditPlugin] WebSocket client connected');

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

      // POST /api/audit/run - Start new audit (exact match, must be BEFORE prefix /api/audit/run/)
      server.middlewares.use('/api/audit/run', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', async () => {
          try {
            const request: AuditRunRequest = JSON.parse(body);
            const runId = generateRunId();

            // Create active run
            const run: ActiveRun = {
              runId,
              status: 'pending',
              progress: {
                runId,
                phase: 'init',
                progress: 0,
                message: 'Audit queued',
                timestamp: new Date().toISOString()
              },
              startedAt: new Date().toISOString(),
              scope: request.scope,
              options: request.options
            };
            activeRuns.set(runId, run);

            // Start audit execution (non-blocking)
            executeAuditRun(runId, request.scope, request.options, server)
              .catch(err => console.error('[AuditPlugin] Audit execution error:', err));

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              ok: true,
              data: { runId, status: 'pending', startedAt: run.startedAt }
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

      // GET /api/audit/run/:runId - Get run status (prefix match, registered AFTER exact match)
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
        const run = activeRuns.get(runId);

        if (!run) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: `Run '${runId}' not found`, correlation_id: getCorrelationId(req) }));
          return;
        }

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          ok: true,
          data: {
            runId: run.runId,
            status: run.status,
            progress: run.progress,
            startedAt: run.startedAt,
            scope: run.scope,
            options: run.options
          }
        }));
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

        // Try to load persisted report from disk first
        const reportFile = path.join(REPORTS_DIR, `audit-${runId}.json`);
        try {
          const raw = fs.readFileSync(reportFile, 'utf8');
          const reportData = JSON.parse(raw) as unknown;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, data: reportData }));
          return;
        } catch {
          // Report not on disk — fall back to in-memory run
        }

        const run = activeRuns.get(runId);
        if (!run) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: `Report '${runId}' not found`, correlation_id: getCorrelationId(req) }));
          return;
        }

        // Return in-memory run data while audit is still active
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          ok: true,
          data: {
            runId: run.runId,
            timestamp: run.startedAt,
            scope: run.scope,
            options: run.options,
            status: run.status,
            progress: run.progress.progress
          }
        }));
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

            console.log('[AuditPlugin] Scheduler config persisted');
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
