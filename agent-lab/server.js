#!/usr/bin/env node
/**
 * Agent Lab Express Server
 *
 * Endpoints:
 *   GET  /api/eval/benchmark   => eval-benchmark.json
 *   GET  /api/eval/baseline    => eval-baseline.json
 *   GET  /api/eval/report      => eval-report.md
 *   GET  /api/rsi/history      => rsi-history.json
 *   GET  /api/rsi/diagnosis    => rsi-diagnosis.json
 *   POST /api/eval/run         => spawn autopilot, SSE
 *   POST /api/rsi/run          => spawn rsi-loop, SSE
 *   GET  /api/events           => SSE stream
 *   WS   /ws/terminal          => PTY bridge
 *
 * Security: child_process.spawn with array args, NOT shell:true
 *
 * @version 1.0.0
 * @created 2026-03-10
 */

import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { spawn } from 'child_process';
import { readFileSync, existsSync, appendFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Find project root
let projectRoot = __dirname;
while (projectRoot !== '/' && !existsSync(resolve(projectRoot, '.claude'))) {
  projectRoot = dirname(projectRoot);
}

const REPORTS_DIR = resolve(projectRoot, '.claude', 'Framework', 'reports', 'agent-eval');
const HARDENING_DIR = resolve(projectRoot, '.claude', 'core', 'scripts', 'hardening');

// UC-10: Append-only history for trend visualization
const HISTORY_PATH = resolve(REPORTS_DIR, 'history.jsonl');

/** Appends one eval snapshot to history.jsonl (append-only, never overwrites). */
function appendHistory(benchmarkData) {
  if (!benchmarkData || !Array.isArray(benchmarkData.agents)) return;
  const entry = {
    timestamp: new Date().toISOString(),
    session_id: Date.now().toString(36),
    agents: benchmarkData.agents.map(a => ({
      agent: a.agent,
      tier: a.tier,
      scores: {
        sc: a.sc ?? 0,
        cq: a.cq ?? 0,
        td: a.td ?? 0,
        total: a.total ?? (a.sc ?? 0) + (a.cq ?? 0) + (a.td ?? 0)
      }
    }))
  };
  try {
    if (!existsSync(REPORTS_DIR)) mkdirSync(REPORTS_DIR, { recursive: true });
    appendFileSync(HISTORY_PATH, JSON.stringify(entry) + '\n', 'utf8');
  } catch {
    // Non-fatal: history append failure must not break the benchmark endpoint
  }
}

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 4175;

// --- Helpers ---

function readJsonFile(filePath) {
  try {
    if (!existsSync(filePath)) return null;
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function readTextFile(filePath) {
  try {
    if (!existsSync(filePath)) return null;
    return readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

// --- SSE clients ---

const sseClients = new Set();

function broadcastSSE(event) {
  const data = JSON.stringify(event);
  for (const res of sseClients) {
    res.write(`data: ${data}\n\n`);
  }
}

// --- API Routes ---

app.get('/api/eval/benchmark', (_req, res) => {
  const data = readJsonFile(resolve(REPORTS_DIR, 'eval-benchmark.json'));
  if (!data) return res.status(404).json({ error: 'Benchmark not found' });
  // UC-10: persist snapshot for trend tracking
  appendHistory(data);
  res.json(data);
});

app.get('/api/eval/baseline', (_req, res) => {
  const data = readJsonFile(resolve(REPORTS_DIR, 'eval-baseline.json'));
  if (!data) return res.status(404).json({ error: 'Baseline not found' });
  res.json(data);
});

app.get('/api/eval/report', (_req, res) => {
  const text = readTextFile(resolve(REPORTS_DIR, 'eval-report.md'));
  if (!text) return res.status(404).json({ error: 'Report not found' });
  res.type('text/markdown').send(text);
});

// UC-10: Per-agent sparkline data + sustained improvement detection
app.get('/api/rsi/history/trends', (_req, res) => {
  try {
    if (!existsSync(HISTORY_PATH)) return res.json({ sessions: 0, agents: {}, improvements: {} });

    const raw = readFileSync(HISTORY_PATH, 'utf8').trim();
    if (!raw) return res.json({ sessions: 0, agents: {}, improvements: {} });

    const sessions = raw.split('\n').filter(Boolean).map(l => JSON.parse(l));

    // Build per-agent history arrays keyed by dimension
    const agentTrends = {};
    for (const session of sessions) {
      for (const a of session.agents) {
        if (!agentTrends[a.agent]) agentTrends[a.agent] = [];
        agentTrends[a.agent].push({
          ts: session.timestamp,
          sc: a.scores.sc,
          cq: a.scores.cq,
          td: a.scores.td,
          total: a.scores.total
        });
      }
    }

    // Detect sustained improvement: 3+ consecutive sessions strictly ascending
    const improvements = {};
    for (const [agent, history] of Object.entries(agentTrends)) {
      improvements[agent] = {};
      for (const dim of ['sc', 'cq', 'td', 'total']) {
        const vals = history.map(h => h[dim]).filter(v => v != null);
        if (vals.length >= 3) {
          const last3 = vals.slice(-3);
          improvements[agent][dim] = last3[0] < last3[1] && last3[1] < last3[2];
        } else {
          improvements[agent][dim] = false;
        }
      }
    }

    res.json({ sessions: sessions.length, agents: agentTrends, improvements });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/rsi/history', (_req, res) => {
  const data = readJsonFile(resolve(REPORTS_DIR, 'rsi-history.json'));
  res.json(data || { entries: [] });
});

app.get('/api/rsi/diagnosis', (_req, res) => {
  const data = readJsonFile(resolve(REPORTS_DIR, 'rsi-diagnosis.json'));
  if (!data) return res.status(404).json({ error: 'Diagnosis not found' });
  res.json(data);
});

app.post('/api/eval/run', (req, res) => {
  const scriptPath = resolve(HARDENING_DIR, 'agent-eval-autopilot.js');
  const ITER_LABELS = ['Static Analysis', 'Contract Compliance', 'Content Quality', 'Benchmark + Regression'];
  let iterNum = 0;

  function runNext() {
    if (iterNum >= 4) {
      broadcastSSE({ type: 'done', data: { exitCode: 0 }, timestamp: new Date().toISOString() });
      return res.json({ ok: true, data: { iterations: 4 } });
    }
    iterNum++;
    const n = iterNum;
    const label = ITER_LABELS[n - 1];

    broadcastSSE({ type: 'iter:start', data: { iteration: n, label, status: 'running' }, timestamp: new Date().toISOString() });
    broadcastSSE({ type: 'progress', data: `[EVAL] Iteration ${n}/4: ${label}...`, timestamp: new Date().toISOString() });

    const child = spawn('node', [scriptPath, '--iteration', String(n)], {
      cwd: projectRoot,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    child.stdout.on('data', (chunk) => {
      broadcastSSE({ type: 'progress', data: chunk.toString().trim(), timestamp: new Date().toISOString() });
    });

    child.stderr.on('data', (chunk) => {
      broadcastSSE({ type: 'progress', data: chunk.toString().trim(), timestamp: new Date().toISOString() });
    });

    child.on('close', (code) => {
      if (code !== 0) {
        broadcastSSE({ type: 'iter:done', data: { iteration: n, status: 'error' }, timestamp: new Date().toISOString() });
        broadcastSSE({ type: 'done', data: { exitCode: code }, timestamp: new Date().toISOString() });
        return res.json({ ok: false, data: { error: `Iteration ${n} failed (exit ${code})` } });
      }
      broadcastSSE({ type: 'iter:done', data: { iteration: n, status: 'done', label }, timestamp: new Date().toISOString() });
      broadcastSSE({ type: 'progress', data: `[EVAL] Iteration ${n}/4 complete: ${label}`, timestamp: new Date().toISOString() });
      runNext();
    });
  }

  runNext();
});

app.post('/api/rsi/run', (req, res) => {
  const { mode, agent } = req.body || {};
  const scriptPath = resolve(HARDENING_DIR, 'rsi-loop.js');
  const args = [];

  if (mode === 'diagnose') {
    args.push('--diagnose-only');
    if (agent) args.push('--agent', agent);
    else args.push('--all-eligible');
  } else {
    // Batch mode emits per-agent progress: [BATCH] [N/N] Processing mais_xxx...
    args.push('--batch');
    if (agent) args.push('--agent', agent);
    // batch mode handles all-eligible by default
  }

  const child = spawn('node', [scriptPath, ...args], {
    cwd: projectRoot,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';
  child.stdout.on('data', (chunk) => {
    output += chunk.toString();
    broadcastSSE({ type: 'progress', data: chunk.toString().trim(), timestamp: new Date().toISOString() });
  });

  child.stderr.on('data', (chunk) => {
    broadcastSSE({ type: 'progress', data: chunk.toString().trim(), timestamp: new Date().toISOString() });
  });

  child.on('close', (code) => {
    broadcastSSE({ type: 'done', data: { exitCode: code }, timestamp: new Date().toISOString() });
    res.json({ ok: code === 0, data: output });
  });
});

app.post('/api/rsi/patch/review', async (req, res) => {
  // AP-RSI-REVIEW: Stub pending xterm.js integration
  // Accepts: { agentName, proposedPatch, dryRun }
  // Returns: { approved: false, reason, proposedPatch }
  const { agentName, proposedPatch, dryRun = true } = req.body || {};
  res.json({
    approved: false,
    reason: 'Manual review required -- automated approval not yet implemented',
    agentName,
    proposedPatch,
    dryRun,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/events', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });
  res.write('data: {"type":"connected"}\n\n');
  sseClients.add(res);
  req.on('close', () => sseClients.delete(res));
});

// --- Static Frontend (SPA) ---
// Serve built Vite dist/ so that port 4175 delivers both API and UI.
// Must come AFTER all /api routes.
const DIST_DIR = resolve(__dirname, 'dist');
if (existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  // SPA catch-all: unknown routes return index.html
  app.get('*', (_req, res) => {
    res.sendFile(resolve(DIST_DIR, 'index.html'));
  });
}

// --- HTTP + WebSocket Server ---

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/terminal' });

wss.on('connection', (ws) => {
  // PTY bridge placeholder - requires node-pty
  ws.on('message', (msg) => {
    try {
      const parsed = JSON.parse(msg.toString());
      if (parsed.type === 'input') {
        // In production, forward to pty
        ws.send(JSON.stringify({ type: 'output', data: parsed.data }));
      }
    } catch {
      // Ignore malformed messages
    }
  });

  ws.send(JSON.stringify({ type: 'output', data: 'Agent Lab Terminal connected.\r\n' }));
});

server.listen(PORT, () => {
  console.log(`[Agent Lab] Server running on http://localhost:${PORT}`);
});

export default app;
