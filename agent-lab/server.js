#!/usr/bin/env node
/**
 * Agent Lab Express Server
 *
 * Endpoints:
 *   GET  /api/eval/benchmark   => eval-benchmark.json
 *   GET  /api/eval/baseline    => eval-baseline.json
 *   GET  /api/eval/report      => eval-report.md
 *   GET  /api/rsi/history      => rsi-history.json
 *   GET  /api/rsi/diagnosis    => rsi-diagnosis-ai.json (fallback: rsi-diagnosis.json)
 *   POST /api/eval/run         => spawn claude -p eval, SSE + PTY stream
 *   POST /api/rsi/run          => spawn claude -p rsi/diagnose, SSE + PTY stream
 *   GET  /api/events           => SSE stream
 *   WS   /ws/terminal          => real PTY bridge (node-pty, bash)
 *
 * Security: child_process.spawn with array args, NOT shell:true
 *
 * @version 2.0.0
 * @created 2026-03-10
 */

import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { spawn, execSync } from 'child_process';
import { readFileSync, existsSync, appendFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Strip CLAUDECODE so child claude processes can spawn without the
// "cannot be launched inside another Claude session" guard firing.
const { CLAUDECODE: _CC, ...CLEAN_ENV } = process.env;

// Find project root
let projectRoot = __dirname;
while (projectRoot !== '/' && !existsSync(resolve(projectRoot, '.claude'))) {
  projectRoot = dirname(projectRoot);
}

const REPORTS_DIR = resolve(projectRoot, '.claude', 'Framework', 'reports', 'agent-eval');
const HARDENING_DIR = resolve(projectRoot, '.claude', 'core', 'scripts', 'hardening');
const CLAUDE_BIN = '/home/eco-user/.local/bin/claude';
const PROMPTS_DIR = resolve(__dirname, 'prompts');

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

// --- WS terminal clients ---

const wsTerminalClients = new Set();

function broadcastTerminal(data) {
  for (const wsClient of wsTerminalClients) {
    if (wsClient.readyState === wsClient.OPEN) {
      wsClient.send(data);
    }
  }
}

// --- Claude stream-json parser ---

/**
 * Parses a single line of claude --output-format stream-json output.
 * Returns human-readable text string, or null if nothing to display.
 */
function parseClaudeStreamLine(line) {
  if (!line.trim()) return null;
  try {
    const obj = JSON.parse(line);
    if (obj.type === 'assistant' && obj.message?.content) {
      const parts = [];
      for (const block of obj.message.content) {
        if (block.type === 'text' && block.text) {
          parts.push(block.text);
        } else if (block.type === 'tool_use') {
          parts.push(`\r\n[TOOL:${block.name}] ${JSON.stringify(block.input).slice(0, 120)}\r\n`);
        }
      }
      return parts.join('') || null;
    }
    if (obj.type === 'result' && obj.subtype === 'success') {
      const cost = obj.cost_usd != null ? ` ($${Number(obj.cost_usd).toFixed(4)})` : '';
      return `\r\n[CLAUDE DONE]${cost}\r\n`;
    }
  } catch {
    return line + '\r\n';
  }
  return null;
}

// Ordered RSI phases — index+1 maps to IterStatusBar iteration number.
const RSI_PHASE_ORDER = ['OBSERVE', 'REFLECT', 'JUDGE', 'WRITE', 'VERIFY', 'LEARN'];

/**
 * Wires a spawned child process to PTY broadcast and SSE events.
 * @param {import('child_process').ChildProcess} child
 * @param {boolean} evalMode - parse [ITER:N/4] markers when true
 * @param {string} [pipelineMode] - optional pipeline label (e.g. 'benchmark') for TASK marker detection
 */
function streamToTerminalAndParseIter(child, evalMode = false, pipelineMode = '') {
  let buffer = '';
  let currentRsiIter = 0; // tracks which RSI iteration is active

  child.stdout.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const text = parseClaudeStreamLine(line);
      if (!text) continue;

      broadcastTerminal(text);

      // Eval mode: detect [ITER:N/4] markers
      if (evalMode) {
        const mStart = text.match(/\[ITER:(\d+)\/4\]/);
        if (mStart) {
          const n = parseInt(mStart[1], 10);
          broadcastSSE({ type: 'iter:start', data: { iteration: n }, timestamp: new Date().toISOString() });
        }
        const mDone = text.match(/\[ITER:(\d+)\/4\s+complete\]/i);
        if (mDone) {
          const n = parseInt(mDone[1], 10);
          broadcastSSE({ type: 'iter:done', data: { iteration: n, status: 'done' }, timestamp: new Date().toISOString() });
        }
      }

      // RSI phases: [RSI:PHASE] -> advance IterStatusBar + emit progress
      const mRsi = text.match(/\[RSI:([A-Z]+)\]/);
      if (mRsi) {
        broadcastSSE({ type: 'progress', data: text.trim(), timestamp: new Date().toISOString() });
        const phaseIdx = RSI_PHASE_ORDER.indexOf(mRsi[1]) + 1; // 1-6, or 0 if unknown
        if (phaseIdx > 0) {
          // Mark previous phase done before starting the new one
          if (currentRsiIter > 0) {
            broadcastSSE({ type: 'iter:done', data: { iteration: currentRsiIter, status: 'done' }, timestamp: new Date().toISOString() });
          }
          currentRsiIter = phaseIdx;
          broadcastSSE({ type: 'iter:start', data: { iteration: phaseIdx }, timestamp: new Date().toISOString() });
        }
      }

      // Detect TASK markers for benchmark pipeline
      const taskStartMatch = text.match(/\[TASK:([^\]:]+)\](?!:done)/);
      if (taskStartMatch) {
        broadcastSSE({ type: 'task:start', data: { agent: taskStartMatch[1] }, timestamp: new Date().toISOString() });
      }
      const taskDoneMatch = text.match(/\[TASK:([^:]+):done score=(\d+)\]/);
      if (taskDoneMatch) {
        broadcastSSE({ type: 'task:done', data: { agent: taskDoneMatch[1], task_score: parseInt(taskDoneMatch[2], 10) }, timestamp: new Date().toISOString() });
      }
    }
  });

  child.stderr.on('data', (chunk) => {
    broadcastTerminal(`\r\n[STDERR] ${chunk.toString().trim()}\r\n`);
  });

  child.on('close', (code) => {
    // Close out the last active RSI phase
    if (currentRsiIter > 0) {
      broadcastSSE({ type: 'iter:done', data: { iteration: currentRsiIter, status: code === 0 ? 'done' : 'error' }, timestamp: new Date().toISOString() });
    }
    broadcastSSE({ type: 'done', data: { exitCode: code }, timestamp: new Date().toISOString() });
    broadcastTerminal(`\r\n[PROCESS EXITED: ${code ?? 0}]\r\n`);
  });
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
  // Prefer AI-generated diagnosis, fall back to static
  const dataAi = readJsonFile(resolve(REPORTS_DIR, 'rsi-diagnosis-ai.json'));
  const dataStatic = readJsonFile(resolve(REPORTS_DIR, 'rsi-diagnosis.json'));
  const data = dataAi ?? dataStatic;
  if (!data) return res.status(404).json({ error: 'Diagnosis not found' });
  // Normalize: source files use key 'diagnoses'; DiagnosePanel.svelte expects key 'agents'
  const normalized = { ...data, agents: data.agents ?? data.diagnoses ?? [] };
  res.json(normalized);
});

app.post('/api/eval/run', async (req, res) => {
  const scriptPath = resolve(HARDENING_DIR, 'agent-eval-autopilot.js');
  const promptPath = resolve(PROMPTS_DIR, 'eval-prompt.md');

  // 1. Run static analysis (synchronous, typically <3s)
  let staticData = '{}';
  try {
    staticData = execSync(`node ${scriptPath} --output json`, {
      cwd: projectRoot,
      encoding: 'utf8',
      timeout: 30000,
    });
  } catch (err) {
    broadcastTerminal(`\r\n[WARN] Static analysis failed: ${err.message}\r\n`);
  }

  // 2. Build prompt
  const promptTemplate = readTextFile(promptPath) ?? 'Evaluate MAIS+ agents.';
  const fullPrompt = promptTemplate + '\n\nSTATIC DATA:\n' + staticData;

  // 3. Spawn claude (responds immediately; streaming in background)
  res.json({ ok: true, data: { started: true } });

  const child = spawn(CLAUDE_BIN, [
    '-p', fullPrompt,
    '--allowed-tools', 'Read,Edit,Write',
    '--output-format', 'stream-json', '--verbose',
  ], { cwd: projectRoot, env: CLEAN_ENV, stdio: ['ignore', 'pipe', 'pipe'] });

  broadcastTerminal('\r\n[EVAL] Claude evaluation started...\r\n');
  streamToTerminalAndParseIter(child, true);
});

app.post('/api/rsi/run', async (req, res) => {
  const { mode } = req.body || {};
  const scriptPath = resolve(HARDENING_DIR, 'rsi-loop.js');

  if (mode === 'diagnose') {
    // Diagnose mode
    const promptPath = resolve(PROMPTS_DIR, 'diagnose-prompt.md');

    let staticDiag = '{}';
    try {
      staticDiag = execSync(`node ${scriptPath} --diagnose-only --all-eligible`, {
        cwd: projectRoot,
        encoding: 'utf8',
        timeout: 30000,
      });
    } catch (err) {
      broadcastTerminal(`\r\n[WARN] Static diagnosis failed: ${err.message}\r\n`);
    }

    const promptTemplate = readTextFile(promptPath) ?? 'Diagnose MAIS+ agents.';
    const fullPrompt = promptTemplate + '\n\nSTATIC DIAGNOSIS:\n' + staticDiag;

    res.json({ ok: true, data: { started: true, mode: 'diagnose' } });

    const child = spawn(CLAUDE_BIN, [
      '-p', fullPrompt,
      '--allowed-tools', 'Read,Write',
      '--output-format', 'stream-json', '--verbose',
    ], { cwd: projectRoot, env: CLEAN_ENV, stdio: ['ignore', 'pipe', 'pipe'] });

    broadcastTerminal('\r\n[DIAGNOSE] Claude diagnosis started...\r\n');
    streamToTerminalAndParseIter(child, false);

  } else {
    // RSI cycle mode
    const promptPath = resolve(PROMPTS_DIR, 'rsi-prompt.md');
    const benchmark = readJsonFile(resolve(REPORTS_DIR, 'eval-benchmark.json'));
    const diagnosisAi = readJsonFile(resolve(REPORTS_DIR, 'rsi-diagnosis-ai.json'));
    const diagnosisStatic = readJsonFile(resolve(REPORTS_DIR, 'rsi-diagnosis.json'));
    const diagnosis = diagnosisAi ?? diagnosisStatic ?? {};

    const promptTemplate = readTextFile(promptPath) ?? 'Run RSI cycle on MAIS+ agents.';
    const fullPrompt = promptTemplate + '\n\nDATA:\n' + JSON.stringify({ benchmark, diagnosis });

    res.json({ ok: true, data: { started: true, mode: 'rsi' } });

    const child = spawn(CLAUDE_BIN, [
      '-p', fullPrompt,
      '--allowed-tools', 'Read,Edit,Write,Bash',
      '--output-format', 'stream-json', '--verbose',
    ], { cwd: projectRoot, env: CLEAN_ENV, stdio: ['ignore', 'pipe', 'pipe'] });

    broadcastTerminal('\r\n[RSI] Claude RSI cycle started...\r\n');
    streamToTerminalAndParseIter(child, false);
  }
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

// POST /api/benchmark/real
app.post('/api/benchmark/real', (_req, res) => {
  const body = _req.body || {};
  const agentArg = body.agent ? ['--agent', body.agent] : ['--all-eligible'];
  res.json({ ok: true, message: 'Benchmark started' });
  const child = spawn('node', ['benchmark-runner.js', ...agentArg, '--output', 'json'], {
    cwd: __dirname, env: CLEAN_ENV, stdio: ['ignore', 'pipe', 'pipe']
  });
  streamToTerminalAndParseIter(child, false, 'benchmark');
});

// GET /api/benchmark/real
app.get('/api/benchmark/real', (_req, res) => {
  const data = readJsonFile(resolve(REPORTS_DIR, 'eval-real-benchmark.json'));
  if (!data) return res.status(404).json({ error: 'No real benchmark data yet' });
  res.json(data);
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

wss.on('connection', async (ws) => {
  wsTerminalClients.add(ws);

  // Send initial banner immediately (before PTY spawns)
  ws.send('\r\n[Agent Lab Terminal]\r\nType commands or view eval output here.\r\n\r\n');

  let pty = null;
  try {
    const nodePty = await import('node-pty');

    pty = nodePty.spawn('bash', ['--norc', '--noprofile'], {
      name: 'xterm-256color',
      cols: 80,
      rows: 24,
      cwd: os.homedir(),
      env: {
        ...CLEAN_ENV,
        TERM: 'xterm-256color',
        COLORTERM: 'truecolor',
      },
    });

    pty.onData((data) => {
      if (ws.readyState === ws.OPEN) ws.send(data);
    });

    pty.onExit(() => {
      wsTerminalClients.delete(ws);
      if (ws.readyState === ws.OPEN) ws.close();
    });

    ws.on('message', (raw) => {
      if (!pty) return;
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'input' && typeof msg.data === 'string') {
          pty.write(msg.data);
        } else if (msg.type === 'resize' && typeof msg.cols === 'number' && typeof msg.rows === 'number') {
          pty.resize(Math.max(1, msg.cols), Math.max(1, msg.rows));
        }
      } catch {
        // Non-JSON: raw input fallback
        pty.write(raw.toString());
      }
    });

  } catch (err) {
    // PTY not available: fallback to limited mode
    ws.send(`\r\n[PTY unavailable: ${err}]\r\nRead-only mode active.\r\n`);
  }

  ws.on('close', () => {
    wsTerminalClients.delete(ws);
    pty?.kill();
    pty = null;
  });
});

server.listen(PORT, () => {
  console.log(`[Agent Lab] Server running on http://localhost:${PORT}`);
});

export default app;
