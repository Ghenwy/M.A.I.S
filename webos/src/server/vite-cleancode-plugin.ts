/**
 * Vite plugin - CleanCode API endpoints for MAIS+ Dashboard
 *
 * Endpoints:
 *   GET /api/cleancode/health          -> score global + dimensiones
 *   GET /api/cleancode/violations      -> lista paginada con filtros
 *   GET /api/cleancode/profiles        -> lista todos los perfiles
 *   GET /api/cleancode/profiles/:stack -> metadatos del perfil
 *   GET /api/cleancode/trend           -> datos historicos
 *
 * @version 1.0.1 - P4: Added correlation IDs and structured logging
 */
import type { Plugin } from 'vite';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawn } from 'node:child_process';
import { correlationMiddleware, getCorrelationId } from './middleware/correlation.ts';
import { loggingMiddleware } from './middleware/logging.ts';

// Project root detection
let MAIS_ROOT: string | null = null;

function getMaisRoot(): string {
  if (MAIS_ROOT) return MAIS_ROOT;
  // Try env first
  const envRoot = process.env.MAIS_ROOT || process.env.WEBOS_ROOT;
  if (envRoot) {
    MAIS_ROOT = envRoot;
    return MAIS_ROOT;
  }
  // Detect if running from webos/ subdirectory
  let cwd = process.cwd();
  if (cwd.endsWith('/webos') || cwd.endsWith('\\webos')) {
    cwd = path.dirname(cwd);  // Go up to MAIS root
  }
  // Verify .claude exists
  const claudePath = path.join(cwd, '.claude');
  if (fs.existsSync(claudePath)) {
    MAIS_ROOT = cwd;
    return MAIS_ROOT;
  }
  // Last resort: use cwd as-is
  MAIS_ROOT = process.cwd();
  return MAIS_ROOT;
}

// Paths to CleanCode data
function getCleanCodeDir(): string {
  return path.join(getMaisRoot(), '.claude/core/cleanCode');
}

function getReportsDir(): string {
  return path.join(getMaisRoot(), '.claude/Framework/reports/cleancode');
}

function getLogsDir(): string {
  return path.join(getMaisRoot(), '.claude/Framework/logs');
}

// Execute Node script and return JSON output
function execScript(scriptPath: string, args: string[] = []): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const proc = spawn('node', [scriptPath, ...args], {
      cwd: getMaisRoot(),
      timeout: 10000,
    });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => { stdout += d; });
    proc.stderr.on('data', (d) => { stderr += d; });
    proc.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Script exited ${code}: ${stderr}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout));
      } catch {
        reject(new Error(`Invalid JSON output: ${stdout.slice(0, 200)}`));
      }
    });
    proc.on('error', reject);
  });
}

// Load profiles-summary.json
function loadProfilesSummary(): Record<string, unknown> | null {
  const summaryPath = path.join(getCleanCodeDir(), 'profiles-summary.json');
  if (!fs.existsSync(summaryPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  } catch {
    return null;
  }
}

// Load violations-aggregate.json
function loadViolationsAggregate(): Record<string, unknown> | null {
  const aggPath = path.join(getReportsDir(), 'violations-aggregate.json');
  if (!fs.existsSync(aggPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(aggPath, 'utf8'));
  } catch {
    return null;
  }
}

// Load single profile YAML (simplified - just metadata)
function loadProfileMetadata(stack: string): Record<string, unknown> | null {
  const profilePath = path.join(getCleanCodeDir(), `${stack}.yaml`);
  if (!fs.existsSync(profilePath)) return null;
  try {
    const content = fs.readFileSync(profilePath, 'utf8');
    // Extract basic metadata from YAML
    const versionMatch = content.match(/^version:\s*["']?([^"'\n]+)["']?/m);
    const stackMatch = content.match(/^stack:\s*\{[^}]*domain:\s*["']([^"']+)["']/m);
    return {
      id: stack,
      version: versionMatch ? versionMatch[1] : 'unknown',
      domain: stackMatch ? stackMatch[1] : 'unknown',
      path: profilePath,
      exists: true,
    };
  } catch {
    return null;
  }
}

// Calculate health score (4 dimensions x 25 points)
function calculateHealthScore(
  profileCount: number,
  enrichedCount: number,
  violationsCount: number,
  agentComplianceAvg: number
): { score: number; dimensions: Record<string, number>; grade: string } {
  // Dimension 1: Profile Coverage (0-25)
  const profileScore = Math.min(25, profileCount * 1);

  // Dimension 2: Enrichment Level (0-25)
  const enrichmentRatio = profileCount > 0 ? enrichedCount / profileCount : 0;
  const enrichmentScore = enrichmentRatio * 25;

  // Dimension 3: Violation Rate (0-25) - inverse, fewer is better
  const violationRate = violationsCount / Math.max(profileCount, 1);
  const violationScore = Math.max(0, 25 - violationRate * 5);

  // Dimension 4: Agent Compliance (0-25)
  const complianceScore = (agentComplianceAvg / 100) * 25;

  const total = Math.round(profileScore + enrichmentScore + violationScore + complianceScore);

  let grade = 'F';
  if (total >= 90) grade = 'A';
  else if (total >= 80) grade = 'B';
  else if (total >= 70) grade = 'C';
  else if (total >= 60) grade = 'D';

  return {
    score: total,
    dimensions: {
      profileCoverage: Math.round(profileScore),
      enrichmentLevel: Math.round(enrichmentScore),
      violationRate: Math.round(violationScore),
      agentCompliance: Math.round(complianceScore),
    },
    grade,
  };
}

// Plugin factory
export function viteCleanCodePlugin(): Plugin {
  return {
    name: 'vite-plugin-cleancode',
    configureServer(server) {
      // Apply correlation and logging middleware to all cleancode endpoints
      server.middlewares.use('/api/cleancode', correlationMiddleware);
      server.middlewares.use('/api/cleancode', loggingMiddleware);

      // GET /api/cleancode/health
      server.middlewares.use('/api/cleancode/health', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }

        try {
          const summary = loadProfilesSummary();
          const violations = loadViolationsAggregate();

          const profiles = (summary?.profiles as Array<Record<string, unknown>>) || [];
          const profileCount = profiles.length;
          const enrichedCount = profiles.filter(
            (p) => (p.completeness_score as number) >= 80
          ).length;
          const violationsCount = (violations?.summary as Record<string, number>)?.total || 0;

          // Default compliance avg (would be calculated from agent-compliance in real impl)
          const complianceAvg = 85;

          const health = calculateHealthScore(
            profileCount,
            enrichedCount,
            violationsCount,
            complianceAvg
          );

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            ok: true,
            data: {
              ...health,
              profileCount,
              enrichedCount,
              violationsCount,
              generated: new Date().toISOString(),
            },
          }));
        } catch (err) {
          const correlationId = getCorrelationId(req);
          res.statusCode = 500;
          console.error(JSON.stringify({
            timestamp_utc: new Date().toISOString(),
            level: 'error',
            correlation_id: correlationId,
            message: 'Health endpoint error',
            error: err instanceof Error ? err.message : 'Unknown error'
          }));
          res.end(JSON.stringify({
            ok: false,
            error: err instanceof Error ? err.message : 'Unknown error',
            correlation_id: correlationId
          }));
        }
      });

      // GET /api/cleancode/violations
      server.middlewares.use('/api/cleancode/violations', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        try {
          const agg = loadViolationsAggregate();
          if (!agg) {
            res.end(JSON.stringify({ ok: true, data: { violations: [], summary: { total: 0 } } }));
            return;
          }

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, data: agg }));
        } catch (err) {
          const correlationId = getCorrelationId(req);
          res.statusCode = 500;
          console.error(JSON.stringify({
            timestamp_utc: new Date().toISOString(),
            level: 'error',
            correlation_id: correlationId,
            message: 'Violations endpoint error',
            error: err instanceof Error ? err.message : 'Unknown error'
          }));
          res.end(JSON.stringify({
            ok: false,
            error: err instanceof Error ? err.message : 'Unknown error',
            correlation_id: correlationId
          }));
        }
      });

      // GET /api/cleancode/profiles
      server.middlewares.use('/api/cleancode/profiles', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        try {
          const summary = loadProfilesSummary();
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            ok: true,
            data: summary || { profiles: [], generated: new Date().toISOString() },
          }));
        } catch (err) {
          const correlationId = getCorrelationId(req);
          res.statusCode = 500;
          console.error(JSON.stringify({
            timestamp_utc: new Date().toISOString(),
            level: 'error',
            correlation_id: correlationId,
            message: 'Profiles endpoint error',
            error: err instanceof Error ? err.message : 'Unknown error'
          }));
          res.end(JSON.stringify({
            ok: false,
            error: err instanceof Error ? err.message : 'Unknown error',
            correlation_id: correlationId
          }));
        }
      });

      // GET /api/cleancode/profiles/:stack
      server.middlewares.use('/api/cleancode/profiles/', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        // Extract stack from URL path
        const match = req.url?.match(/^\/api\/cleancode\/profiles\/([a-z0-9_-]+)$/);
        if (!match) {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, error: 'Invalid profile path', correlation_id: getCorrelationId(req) }));
          return;
        }

        const stack = match[1];
        const meta = loadProfileMetadata(stack);

        if (!meta) {
          res.statusCode = 404;
          res.end(JSON.stringify({ ok: false, error: `Profile '${stack}' not found`, correlation_id: getCorrelationId(req) }));
          return;
        }

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: true, data: meta }));
      });

      // GET /api/cleancode/trend
      server.middlewares.use('/api/cleancode/trend', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed', correlation_id: getCorrelationId(req) }));
          return;
        }

        try {
          // For now, return trend from violations aggregate
          // In future, this would read historical data
          const agg = loadViolationsAggregate();
          const trends = (agg?.trends as Record<string, unknown>) || { status: 'no_data' };

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            ok: true,
            data: {
              ...trends,
              generated: new Date().toISOString(),
            },
          }));
        } catch (err) {
          const correlationId = getCorrelationId(req);
          res.statusCode = 500;
          console.error(JSON.stringify({
            timestamp_utc: new Date().toISOString(),
            level: 'error',
            correlation_id: correlationId,
            message: 'Trend endpoint error',
            error: err instanceof Error ? err.message : 'Unknown error'
          }));
          res.end(JSON.stringify({
            ok: false,
            error: err instanceof Error ? err.message : 'Unknown error',
            correlation_id: correlationId
          }));
        }
      });
    },
  };
}

export default viteCleanCodePlugin;
