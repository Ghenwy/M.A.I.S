/**
 * Vite plugin — exposes GitHub API as local endpoints on the dev server.
 *
 * Endpoints (all prefixed /api/github/):
 *   GET  /api/github/ci              -> last 10 workflow runs
 *   GET  /api/github/workflows       -> list workflows
 *   GET  /api/github/issues          -> last 20 open issues
 *   GET  /api/github/prs             -> last 20 open PRs
 *   GET  /api/github/branches        -> list branches
 *   GET  /api/github/milestones      -> list milestones
 *   GET  /api/github/health-score    -> vitality score
 *   GET  /api/github/dora            -> DORA metrics
 *   GET  /api/github/velocity        -> alias for dora
 *   GET  /api/github/issue-velocity  -> issue open/close velocity
 *   POST /api/github/issues          -> create issue
 *   POST /api/github/ci/:id/rerun    -> rerun workflow
 *
 * SEC-TOKEN-001: token value NEVER logged or returned in responses.
 * AP-BACK-002: all network calls delegate to github-client (15s timeout).
 * Cache: in-memory Map with 5-minute TTL on all GET endpoints.
 */

import type { Plugin } from 'vite';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { z } from 'zod';
import { createCsrfProtection } from './capabilities/_shared/http.ts';
import { isTrustedLocalRequest } from './capabilities/_shared/trust.ts';

// Use createRequire so TypeScript ESM can load CJS github modules.
const require = createRequire(import.meta.url);

// Resolve the github scripts directory relative to this plugin file.
// Plugin path: webos/src/server/vite-github-plugin.ts
// Target:      .claude/core/scripts/github/
const PLUGIN_FILE = fileURLToPath(import.meta.url);
const GITHUB_DIR = path.resolve(PLUGIN_FILE, '..', '..', '..', '..', '.claude', 'core', 'scripts', 'github');

// Lazy-load modules at first request to avoid startup failures when
// the github dir is unavailable during build.
let client: {
  getToken: () => string | null;
  githubRequest: (path: string, method?: string, body?: unknown) => Promise<{ status: number; data: unknown }>;
};
let workflows: {
  listRuns: (owner: string, repo: string, opts?: { limit?: number }) => Promise<{ workflow_runs?: unknown[] }>;
  listWorkflows: (owner: string, repo: string) => Promise<unknown>;
  rerunWorkflow: (owner: string, repo: string, runId: string) => Promise<boolean>;
};
let issues: {
  listIssues: (owner: string, repo: string, opts?: { limit?: number; state?: string }) => Promise<unknown[]>;
  createIssue: (owner: string, repo: string, title: string, body: string, opts?: { labels?: string[] }) => Promise<unknown>;
};
let prs: {
  listPRs: (owner: string, repo: string, opts?: { limit?: number }) => Promise<unknown[]>;
};
let branches: {
  listBranches: (owner: string, repo: string) => Promise<unknown[]>;
};
let milestones: {
  listMilestones: (owner: string, repo: string) => Promise<unknown[]>;
};
let healthScore: {
  computeVitalityScore: (owner: string, repo: string) => Promise<unknown>;
};
let velocity: {
  computeDORA: (owner: string, repo: string) => Promise<unknown>;
  computeIssueVelocity: (owner: string, repo: string) => Promise<unknown>;
};

function loadModules(): void {
  if (client) return;
  client = require(path.join(GITHUB_DIR, 'github-client.js'));
  workflows = require(path.join(GITHUB_DIR, 'github-workflows.js'));
  issues = require(path.join(GITHUB_DIR, 'github-issues.js'));
  prs = require(path.join(GITHUB_DIR, 'github-prs.js'));
  branches = require(path.join(GITHUB_DIR, 'github-branches.js'));
  milestones = require(path.join(GITHUB_DIR, 'github-milestones.js'));
  healthScore = require(path.join(GITHUB_DIR, 'health-score.js'));
  velocity = require(path.join(GITHUB_DIR, 'velocity-calculator.js'));
}

// ============================================================
// IN-MEMORY CACHE — 5 minute TTL
// ============================================================

interface CacheEntry {
  data: unknown;
  expires: number;
}

const cache = new Map<string, CacheEntry>();
const TTL = 5 * 60 * 1000;

function getCached(key: string): unknown | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key: string, data: unknown): void {
  cache.set(key, { data, expires: Date.now() + TTL });
}

// ============================================================
// HELPERS
// ============================================================

function sendJSON(res: import('http').ServerResponse, data: unknown, status = 200): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function parseBody(req: import('http').IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const csrf = createCsrfProtection();

// AP-SEC-010: Zod input validation schemas for POST endpoints
const createIssueSchema = z.object({
  title: z.string().min(1, 'title is required').max(256, 'title too long'),
  body: z.string().max(65536, 'body too long').optional(),
  labels: z.union([
    z.array(z.string().max(64)),
    z.string().max(256)
  ]).optional(),
});

function validateCsrfToken(req: import('http').IncomingMessage): boolean {
  return csrf.validate(req, 'webos-local').valid;
}

/**
 * Read .git/config from project root (4 levels up from plugin file) to
 * detect owner/repo. Falls back to hardcoded defaults.
 */
function detectOwnerRepo(): { owner: string; repo: string } {
  const DEFAULT = { owner: 'Ghenwy', repo: 'M.A.I.S' };
  try {
    const projectRoot = path.resolve(PLUGIN_FILE, '..', '..', '..', '..', '..');
    const gitConfigPath = path.join(projectRoot, '.git', 'config');
    if (!fs.existsSync(gitConfigPath)) return DEFAULT;

    const content = fs.readFileSync(gitConfigPath, 'utf-8');
    // Match lines like: url = https://github.com/owner/repo.git
    const match = content.match(/url\s*=\s*(?:https?:\/\/github\.com\/|git@github\.com:)([^/\n]+)\/([^/\n.]+?)(?:\.git)?\s*$/m);
    if (!match) return DEFAULT;
    return { owner: match[1].trim(), repo: match[2].trim() };
  } catch {
    return DEFAULT;
  }
}

/**
 * Check if a GitHub token is configured.
 * Returns null if missing (without exposing the token value — SEC-TOKEN-001).
 */
function checkToken(): boolean {
  try {
    loadModules();
    const tok = client.getToken();
    return Boolean(tok);
  } catch {
    return false;
  }
}

// ============================================================
// ROUTE HANDLERS
// ============================================================

async function handleGetCI(owner: string, repo: string): Promise<unknown> {
  const data = await workflows.listRuns(owner, repo, { limit: 10 });
  const runs = (data && data.workflow_runs) ? data.workflow_runs : data;
  return runs;
}

async function handleGetWorkflows(owner: string, repo: string): Promise<unknown> {
  return workflows.listWorkflows(owner, repo);
}

async function handleGetIssues(owner: string, repo: string): Promise<unknown> {
  return issues.listIssues(owner, repo, { limit: 20, state: 'open' });
}

async function handleGetPRs(owner: string, repo: string): Promise<unknown> {
  return prs.listPRs(owner, repo, { limit: 20 });
}

async function handleGetBranches(owner: string, repo: string): Promise<unknown> {
  return branches.listBranches(owner, repo);
}

async function handleGetMilestones(owner: string, repo: string): Promise<unknown> {
  return milestones.listMilestones(owner, repo);
}

async function handleGetHealthScore(owner: string, repo: string): Promise<unknown> {
  return healthScore.computeVitalityScore(owner, repo);
}

async function handleGetDORA(owner: string, repo: string): Promise<unknown> {
  return velocity.computeDORA(owner, repo);
}

async function handleGetIssueVelocity(owner: string, repo: string): Promise<unknown> {
  return velocity.computeIssueVelocity(owner, repo);
}

async function handleGetAnalytics(owner: string, repo: string): Promise<unknown> {
  const [doraResult, velocityResult] = await Promise.allSettled([
    velocity.computeDORA(owner, repo),
    velocity.computeIssueVelocity(owner, repo)
  ]);
  const dora = doraResult.status === 'fulfilled' ? doraResult.value : null;
  const issueVelocity = velocityResult.status === 'fulfilled' ? velocityResult.value : null;
  const rows: Record<string, unknown>[] = [];
  if (dora && typeof dora === 'object') {
    rows.push({ metric: 'deploymentFrequency', value: (dora as Record<string, unknown>).deploymentFrequency });
    rows.push({ metric: 'leadTime', value: (dora as Record<string, unknown>).leadTime });
    rows.push({ metric: 'changeFailureRate', value: (dora as Record<string, unknown>).changeFailureRate });
    rows.push({ metric: 'mttr', value: (dora as Record<string, unknown>).mttr });
    rows.push({ metric: 'grade', value: (dora as Record<string, unknown>).grade });
  }
  if (issueVelocity && typeof issueVelocity === 'object') {
    rows.push({ metric: 'avgResolutionDays', value: (issueVelocity as Record<string, unknown>).avgResolutionDays });
  }
  return { dora, issueVelocity, rows };
}

// POST handler map: pathname -> handler returning data
const GET_HANDLERS: Record<string, (o: string, r: string) => Promise<unknown>> = {
  '/api/github/ci':             handleGetCI,
  '/api/github/workflows':      handleGetWorkflows,
  '/api/github/issues':         handleGetIssues,
  '/api/github/prs':            handleGetPRs,
  '/api/github/branches':       handleGetBranches,
  '/api/github/milestones':     handleGetMilestones,
  '/api/github/health-score':   handleGetHealthScore,
  '/api/github/dora':           handleGetDORA,
  '/api/github/velocity':       handleGetDORA,
  '/api/github/issue-velocity': handleGetIssueVelocity,
  '/api/github/analytics':      handleGetAnalytics,
};

// ============================================================
// PLUGIN EXPORT
// ============================================================

export function viteGithubPlugin(): Plugin {
  return {
    name: 'mais-webos-github-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', `http://${req.headers.host}`);

        if (!url.pathname.startsWith('/api/github/')) {
          return next();
        }

        // CORS headers for CSRF support
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-csrf-token');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        if (!isTrustedLocalRequest(req)) {
          return sendJSON(res, {
            ok: false,
            error: 'Privileged GitHub routes require a trusted local request',
          }, 401);
        }

        // Load CJS modules on first github request
        try {
          loadModules();
        } catch (loadErr) {
          return sendJSON(res, {
            ok: false,
            error: 'Failed to load GitHub modules: ' + String(loadErr)
          }, 500);
        }

        // Token guard — SEC-TOKEN-001: never expose the token value itself
        if (!checkToken()) {
          return sendJSON(res, {
            ok: false,
            error: 'Configure GitHub token in settings.local.json secrets.github_token',
            configured: false
          }, 503);
        }

        const { owner, repo } = detectOwnerRepo();

        try {
          // ===== POST: Create issue =====
          if (req.method === 'POST' && url.pathname === '/api/github/issues') {
            // AP-SEC-006: CSRF validation
            if (!validateCsrfToken(req)) {
              return sendJSON(res, { ok: false, error: 'Invalid CSRF token' }, 403);
            }
            // AP-SEC-010: Zod validation
            const body = await parseBody(req);
            const validated = createIssueSchema.safeParse(body);
            if (!validated.success) {
              return sendJSON(res, { ok: false, error: 'Validation failed', details: validated.error.issues }, 400);
            }

            const { title, body: bodyText, labels: labelInput } = validated.data;
            const labelArr = Array.isArray(labelInput)
              ? labelInput
              : (typeof labelInput === 'string' ? labelInput.split(',').map(l => l.trim()) : []);

            const created = await issues.createIssue(owner, repo, title, bodyText || '', {
              labels: labelArr.length ? labelArr : undefined
            });
            return sendJSON(res, { ok: true, data: created }, 201);
          }

          // ===== POST: Rerun workflow run =====
          const rerunMatch = url.pathname.match(/^\/api\/github\/ci\/([^/]+)\/rerun$/);
          if (req.method === 'POST' && rerunMatch) {
            if (!validateCsrfToken(req)) {
              return sendJSON(res, { ok: false, error: 'Invalid CSRF token' }, 403);
            }
            const runId = rerunMatch[1];
            const success = await workflows.rerunWorkflow(owner, repo, runId);
            return sendJSON(res, { ok: success }, success ? 202 : 500);
          }

          // ===== GET: registered route handlers =====
          if (req.method === 'GET') {
            const handler = GET_HANDLERS[url.pathname];
            if (handler) {
              const cacheKey = `${url.pathname}:${owner}/${repo}`;
              const cached = getCached(cacheKey);
              if (cached !== null) {
                return sendJSON(res, { ok: true, data: cached, cached: true });
              }

              const data = await handler(owner, repo);
              setCache(cacheKey, data);
              return sendJSON(res, { ok: true, data });
            }
          }

          // ===== Unmatched /api/github/* =====
          sendJSON(res, { ok: false, error: 'Not found' }, 404);

        } catch (err) {
          // AP-BACK-004: never swallow errors — log and return 500
          // H-06 fix: sanitize error details — never expose stack traces to clients.
          console.error('[github-plugin]', err);
          sendJSON(res, { ok: false, error: 'Internal server error' }, 500);
        }
      });
    },
  };
}
