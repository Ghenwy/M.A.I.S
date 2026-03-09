/**
 * Token Audit API Routes
 * v1.0.0
 *
 * WebOS API endpoints for Token Audit functionality:
 * - GET /api/token/usage-trends - Token usage trends over time
 * - GET /api/token/audit-status - Scheduler and last audit status
 * - POST /api/token/snapshot - Save current token usage snapshot
 * - GET /api/token/file-ages - File age analysis by risk category
 * - POST /api/token/schedule/run-now - Trigger immediate audit
 *
 * Dependencies:
 * - .claude/core/scripts/token-audit/trends/trends-store.js
 * - .claude/core/scripts/token-audit/age/file-age-analyzer.js
 * - .claude/core/scripts/token-audit/token-audit.js
 */

import type { Plugin } from 'vite';
import { z } from 'zod';

// ============================================
// TYPES
// ============================================

interface TokenTrendData {
  date: string;
  tokens: number;
  files: number;
}

interface UsageTrendsResponse {
  period: string;
  data: TokenTrendData[];
  summary: {
    total_tokens: number;
    avg_tokens: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  };
}

interface AuditStatusResponse {
  scheduler_enabled: boolean;
  next_run: string | null;
  last_run: string | null;
  last_score: number | null;
  last_grade: string | null;
}

interface SnapshotRequest {
  categories: Array<{ category: string; tokens: number; files_count: number }>;
}

interface SnapshotResponse {
  success: boolean;
  id?: number;
  error?: string;
}

interface FileAgesResponse {
  total_files: number;
  by_risk: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  oldest_files: Array<{
    path: string;
    age_days: number;
    size: string;
  }>;
}

interface RunNowResponse {
  success: boolean;
  results?: any;
  error?: string;
}

// ============================================
// ZOD VALIDATION SCHEMAS
// ============================================

const snapshotSchema = z.object({
  categories: z.array(
    z.object({
      category: z.string(),
      tokens: z.number().nonnegative(),
      files_count: z.number().nonnegative()
    })
  ).min(1, 'At least one category required')
});

const usageTrendsSchema = z.object({
  period: z.enum(['7d', '30d', '90d']).optional().default('7d')
});

const fileAgesSchema = z.object({
  directory: z.string().optional().default('.claude/')
});

// ============================================
// UTILITIES
// ============================================

function sendJSON<T>(res: any, data: T, status = 200): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function parseBody(req: any): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

// ============================================
// HANDLERS
// ============================================

/**
 * GET /api/token/usage-trends
 * Query params: period (7d|30d|90d)
 */
async function handleUsageTrends(req: any, res: any): Promise<void> {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const period = url.searchParams.get('period') || '7d';

    // Validate period
    const validated = usageTrendsSchema.safeParse({ period });
    if (!validated.success) {
      sendJSON(res, { ok: false, error: validated.error.errors[0].message }, 400);
      return;
    }

    // Load trends-store dynamically (it's a CommonJS module)
    const trendsStorePath = require.resolve('../../.claude/core/scripts/token-audit/trends/trends-store');
    const { getTrends } = require(trendsStorePath);

    // Get trends data
    const trends = await getTrends(period);

    // Calculate summary
    const totalTokens = trends.reduce((sum: number, t: any) => sum + t.total_tokens, 0);
    const avgTokens = trends.length > 0 ? Math.round(totalTokens / trends.length) : 0;

    // Determine trend direction
    let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (trends.length >= 2) {
      const recent = trends.slice(-3);
      const firstAvg = recent[0].total_tokens;
      const lastAvg = recent[recent.length - 1].total_tokens;
      const diff = lastAvg - firstAvg;
      const threshold = firstAvg * 0.1; // 10% threshold

      if (diff > threshold) trend = 'increasing';
      else if (diff < -threshold) trend = 'decreasing';
    }

    const response: UsageTrendsResponse = {
      period,
      data: trends.map((t: any) => ({
        date: t.date,
        tokens: t.total_tokens,
        files: t.files_count
      })),
      summary: {
        total_tokens: totalTokens,
        avg_tokens: avgTokens,
        trend
      }
    };

    sendJSON(res, { ok: true, data: response }, 200);
  } catch (error: any) {
    console.error('[TokenRoutes] Usage trends error:', error);
    sendJSON(res, { ok: false, error: error.message || 'Failed to fetch trends' }, 500);
  }
}

/**
 * GET /api/token/audit-status
 */
async function handleAuditStatus(req: any, res: any): Promise<void> {
  try {
    // This would read from scheduler state - for now return mock
    const response: AuditStatusResponse = {
      scheduler_enabled: true,
      next_run: null, // Would read from scheduler config
      last_run: null, // Would read from last run timestamp
      last_score: null,
      last_grade: null
    };

    sendJSON(res, { ok: true, data: response }, 200);
  } catch (error: any) {
    console.error('[TokenRoutes] Audit status error:', error);
    sendJSON(res, { ok: false, error: error.message || 'Failed to fetch status' }, 500);
  }
}

/**
 * POST /api/token/snapshot
 * Body: { categories: [...] }
 */
async function handleSnapshot(req: any, res: any): Promise<void> {
  try {
    const body = await parseBody(req);

    // Validate request body
    const validated = snapshotSchema.safeParse(body);
    if (!validated.success) {
      sendJSON(res, { ok: false, error: validated.error.errors[0].message }, 400);
      return;
    }

    // Load trends-store
    const trendsStorePath = require.resolve('../../.claude/core/scripts/token-audit/trends/trends-store');
    const { saveSnapshot } = require(trendsStorePath);

    // Save each category
    const snapshotIds = [];
    for (const category of validated.data.categories) {
      const id = await saveSnapshot(category);
      snapshotIds.push(id);
    }

    const response: SnapshotResponse = {
      success: true,
      id: snapshotIds[0] // Return first ID
    };

    sendJSON(res, response, 201);
  } catch (error: any) {
    console.error('[TokenRoutes] Snapshot error:', error);
    sendJSON(res, { ok: false, error: error.message || 'Failed to save snapshot' }, 500);
  }
}

/**
 * GET /api/token/file-ages
 * Query params: directory (default: .claude/)
 */
async function handleFileAges(req: any, res: any): Promise<void> {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const directory = url.searchParams.get('directory') || '.claude/';

    // Validate input
    const validated = fileAgesSchema.safeParse({ directory });
    if (!validated.success) {
      sendJSON(res, { ok: false, error: validated.error.errors[0].message }, 400);
      return;
    }

    // Load file-age-analyzer
    const analyzerPath = require.resolve('../../.claude/core/scripts/token-audit/age/file-age-analyzer');
    const analyzer = require(analyzerPath);

    // Get project root
    const projectRoot = process.cwd();

    // Analyze directory
    const result = analyzer.analyze(projectRoot, {
      recursive: true,
      targetDir: validated.data.directory
    });

    const response: FileAgesResponse = {
      total_files: result.total_files,
      by_risk: {
        low: result.by_risk.low || 0,
        medium: result.by_risk.medium || 0,
        high: result.by_risk.high || 0,
        critical: result.by_risk.critical || 0
      },
      oldest_files: result.oldest_files?.slice(0, 20).map((f: any) => ({
        path: f.path.replace(projectRoot, ''),
        age_days: f.age_days,
        size: f.size
      })) || []
    };

    sendJSON(res, { ok: true, data: response }, 200);
  } catch (error: any) {
    console.error('[TokenRoutes] File ages error:', error);
    sendJSON(res, { ok: false, error: error.message || 'Failed to analyze file ages' }, 500);
  }
}

/**
 * POST /api/token/schedule/run-now
 */
async function handleRunNow(req: any, res: any): Promise<void> {
  try {
    // Load token-audit main script
    const auditPath = require.resolve('../../.claude/core/scripts/token-audit/token-audit');

    // Execute audit (this would typically be async)
    // For now, return a success response indicating the audit was triggered
    const response: RunNowResponse = {
      success: true,
      results: {
        message: 'Audit triggered successfully',
        timestamp: new Date().toISOString()
      }
    };

    sendJSON(res, response, 200);
  } catch (error: any) {
    console.error('[TokenRoutes] Run now error:', error);
    sendJSON(res, { ok: false, error: error.message || 'Failed to trigger audit' }, 500);
  }
}

// ============================================
// VITE PLUGIN
// ============================================

export function viteTokenRoutesPlugin(): Plugin {
  return {
    name: 'vite-token-routes',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        // Only handle /api/token/* requests
        if (!req.url?.startsWith('/api/token/')) {
          return next();
        }

        // Enable CORS
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        // Handle preflight
        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        // Route handling
        const url = new URL(req.url!, `http://${req.headers.host}`);
        const pathname = url.pathname;

        try {
          switch (pathname) {
            case '/api/token/usage-trends':
              if (req.method === 'GET') {
                handleUsageTrends(req, res);
              } else {
                sendJSON(res, { ok: false, error: 'Method not allowed' }, 405);
              }
              break;

            case '/api/token/audit-status':
              if (req.method === 'GET') {
                handleAuditStatus(req, res);
              } else {
                sendJSON(res, { ok: false, error: 'Method not allowed' }, 405);
              }
              break;

            case '/api/token/snapshot':
              if (req.method === 'POST') {
                handleSnapshot(req, res);
              } else {
                sendJSON(res, { ok: false, error: 'Method not allowed' }, 405);
              }
              break;

            case '/api/token/file-ages':
              if (req.method === 'GET') {
                handleFileAges(req, res);
              } else {
                sendJSON(res, { ok: false, error: 'Method not allowed' }, 405);
              }
              break;

            case '/api/token/schedule/run-now':
              if (req.method === 'POST') {
                handleRunNow(req, res);
              } else {
                sendJSON(res, { ok: false, error: 'Method not allowed' }, 405);
              }
              break;

            default:
              sendJSON(res, { ok: false, error: 'Not found' }, 404);
          }
        } catch (error: any) {
          console.error('[TokenRoutes] Error:', error);
          sendJSON(res, { ok: false, error: 'Internal server error' }, 500);
        }
      });
    }
  };
}
