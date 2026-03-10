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
import { readFileSync, existsSync } from 'fs';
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
  const args = ['--output', 'json'];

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
    broadcastSSE({ type: 'error', data: chunk.toString().trim(), timestamp: new Date().toISOString() });
  });

  child.on('close', (code) => {
    broadcastSSE({ type: 'done', data: { exitCode: code }, timestamp: new Date().toISOString() });
    try {
      res.json({ ok: code === 0, data: JSON.parse(output) });
    } catch {
      res.json({ ok: code === 0, data: output });
    }
  });
});

app.post('/api/rsi/run', (req, res) => {
  const { mode, agent, allEligible } = req.body || {};
  const scriptPath = resolve(HARDENING_DIR, 'rsi-loop.js');
  const args = [];

  if (mode === 'diagnose') args.push('--diagnose-only');
  if (agent) args.push('--agent', agent);
  else if (allEligible) args.push('--all-eligible');
  else args.push('--all-eligible');

  const child = spawn('node', [scriptPath, ...args], {
    cwd: projectRoot,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';
  child.stdout.on('data', (chunk) => {
    output += chunk.toString();
    broadcastSSE({ type: 'progress', data: chunk.toString().trim(), timestamp: new Date().toISOString() });
  });

  child.on('close', (code) => {
    broadcastSSE({ type: 'done', data: { exitCode: code }, timestamp: new Date().toISOString() });
    try {
      res.json({ ok: code === 0, data: JSON.parse(output) });
    } catch {
      res.json({ ok: code === 0, data: output });
    }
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
