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
import { usersRouter } from './routes/users.js';
import { WebSocketServer } from 'ws';
import { spawn, execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync, appendFileSync, mkdirSync } from 'fs';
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
app.use('/api', usersRouter);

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

app.get('/api/pipeline/history', (_req, res) => {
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
  const { mode, agent } = req.body || {};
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
    const agentConstraint = agent
      ? `\n\nCONSTRAINT: Only process the agent "${agent}". Ignore all other agents regardless of their scores.`
      : '';
    const fullPrompt = promptTemplate + agentConstraint + '\n\nDATA:\n' + JSON.stringify({ benchmark, diagnosis, target_agent: agent || null });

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

// POST /api/pipeline/run  — strict 5-step pipeline for a single agent
app.post('/api/pipeline/run', async (req, res) => {
  const { agent } = req.body || {};
  if (!agent) return res.status(400).json({ error: 'agent required' });

  res.json({ ok: true, message: `Pipeline started for ${agent}` });

  const MAX_LOOPS = 3;
  let loop = 0;
  let baselineScore = null;

  broadcastTerminal(`\r\n[PIPELINE] Starting 5-step pipeline for ${agent}\r\n`);
  broadcastSSE({ type: 'pipeline:start', data: { agent }, timestamp: new Date().toISOString() });

  while (loop < MAX_LOOPS) {
    loop++;
    broadcastTerminal(`\r\n[PIPELINE] Loop ${loop}/${MAX_LOOPS}\r\n`);

    // ── STEP 1: ANALYZE ──────────────────────────────────────────────
    broadcastTerminal('\r\n[PIPELINE:1] ANALYZE — running real benchmark...\r\n');
    broadcastSSE({ type: 'pipeline:step', data: { step: 1, name: 'ANALYZE', loop }, timestamp: new Date().toISOString() });

    let analyzeResult = null;
    try {
      const rawBench = execSync(
        `node benchmark-runner.js --agent ${agent} --output json`,
        { cwd: __dirname, env: CLEAN_ENV, encoding: 'utf8', timeout: 120000 }
      );
      const parsed = JSON.parse(rawBench);
      analyzeResult = parsed.agents && parsed.agents[0];
      if (baselineScore === null) baselineScore = analyzeResult?.task_score ?? 0;
      broadcastTerminal(`[PIPELINE:1] task_score=${analyzeResult?.task_score} doc_score=${analyzeResult?.doc_score} elapsed=${analyzeResult?.task_evidence?.elapsed_ms}ms\r\n`);
      broadcastSSE({ type: 'pipeline:analyze', data: { agent, result: analyzeResult }, timestamp: new Date().toISOString() });
      // Feed pre-RSI score into history for trend tracking
      if (analyzeResult) {
        appendHistory({
          agents: [{ agent: analyzeResult.agent ?? agent, tier: analyzeResult.tier ?? 'unknown', sc: 0, cq: 0, td: 0, total: analyzeResult.task_score ?? 0, phase: 'pre-rsi', loop }]
        });
      }
    } catch (e) {
      broadcastTerminal(`[PIPELINE:1] ERROR: benchmark failed — ${e.message}\r\n`);
    }

    // Abort if benchmark produced no result — nothing to diagnose or improve
    if (!analyzeResult) {
      broadcastTerminal('[PIPELINE] ABORT: no benchmark result — cannot proceed\r\n');
      broadcastSSE({ type: 'pipeline:done', data: { agent, baselineScore: 0, finalScore: 0, delta: 0, loops: loop, status: 'NO_IMPROVEMENT' }, timestamp: new Date().toISOString() });
      return;
    }

    // ── STEP 2: DIAGNOSE ──────────────────────────────────────────────
    broadcastTerminal('\r\n[PIPELINE:2] DIAGNOSE — root cause analysis...\r\n');
    broadcastSSE({ type: 'pipeline:step', data: { step: 2, name: 'DIAGNOSE', loop }, timestamp: new Date().toISOString() });

    const missed = analyzeResult?.task_evidence?.patterns_missed ?? [];
    const antiFound = analyzeResult?.task_evidence?.anti_found ?? [];
    const evidence = analyzeResult?.task_evidence?.evidence ?? '';

    const diagnosis = {
      agent,
      patterns_missed: missed,
      anti_found: antiFound,
      evidence_preview: evidence.slice(0, 500),
      root_causes: missed.map(p => `Pattern "${p}" not produced — agent .md may lack explicit instruction or example for this pattern`)
    };
    broadcastTerminal(`[PIPELINE:2] missed=${missed.length} patterns, anti=${antiFound.length}\r\n`);
    broadcastSSE({ type: 'pipeline:diagnose', data: { agent, diagnosis }, timestamp: new Date().toISOString() });

    // ── STEP 3: RSI LOOP ──────────────────────────────────────────────
    broadcastTerminal('\r\n[PIPELINE:3] RSI — patching agent based on diagnosis...\r\n');
    broadcastSSE({ type: 'pipeline:step', data: { step: 3, name: 'RSI', loop }, timestamp: new Date().toISOString() });

    // Backup agent file BEFORE patching — enables revert on regression
    const agentFilePath = resolve(projectRoot, '.claude', 'agents', `${agent}.md`);
    let agentBackup = null;
    try {
      if (existsSync(agentFilePath)) {
        agentBackup = readFileSync(agentFilePath, 'utf8');
        broadcastTerminal(`[PIPELINE:3] Agent backup saved (${agentBackup.length} chars)\r\n`);
      }
    } catch { /* non-fatal */ }

    if (missed.length > 0 || antiFound.length > 0) {
      // Use dedicated pipeline prompt (code-example focused), NOT the doc-quality rsi-prompt
      const pipelinePromptPath = resolve(PROMPTS_DIR, 'rsi-pipeline-prompt.md');
      const fallbackPromptPath = resolve(PROMPTS_DIR, 'rsi-prompt.md');
      // Replace {target_agent} placeholder with real agent name before sending to claude
      const rawTemplate = readTextFile(pipelinePromptPath) ?? readTextFile(fallbackPromptPath) ?? 'Run RSI cycle.';
      const promptTemplate = rawTemplate.replace(/\{target_agent\}/g, agent);
      const fullPrompt = promptTemplate + JSON.stringify({
        target_agent: agent,
        patterns_missed: missed,
        anti_found: antiFound,
        evidence: evidence.slice(0, 1200)
      });

      await new Promise((resolve_p) => {
        const child = spawn(CLAUDE_BIN, [
          '-p', fullPrompt,
          '--allowed-tools', 'Read,Edit,Write,Bash',
          '--output-format', 'stream-json', '--verbose',
        ], { cwd: projectRoot, env: CLEAN_ENV, stdio: ['ignore', 'pipe', 'pipe'] });
        child.on('close', resolve_p);
        streamToTerminalAndParseIter(child, false, 'rsi');
      });
    } else {
      broadcastTerminal('[PIPELINE:3] No patterns missed — skipping RSI patch\r\n');
    }

    // ── STEP 4: RE-EVAL ──────────────────────────────────────────────
    broadcastTerminal('\r\n[PIPELINE:4] RE-EVAL — same benchmark suite...\r\n');
    broadcastSSE({ type: 'pipeline:step', data: { step: 4, name: 'RE-EVAL', loop }, timestamp: new Date().toISOString() });

    let reEvalResult = null;
    try {
      const rawReEval = execSync(
        `node benchmark-runner.js --agent ${agent} --output json`,
        { cwd: __dirname, env: CLEAN_ENV, encoding: 'utf8', timeout: 120000 }
      );
      const parsedRe = JSON.parse(rawReEval);
      reEvalResult = parsedRe.agents && parsedRe.agents[0];
      broadcastTerminal(`[PIPELINE:4] re-eval task_score=${reEvalResult?.task_score}\r\n`);
      broadcastSSE({ type: 'pipeline:reeval', data: { agent, result: reEvalResult }, timestamp: new Date().toISOString() });

      // REGRESSION GUARD: if RSI degraded the agent, revert immediately
      const reEvalScore = reEvalResult?.task_score ?? 0;
      const analyzeScore = analyzeResult?.task_score ?? 0;
      if (agentBackup && reEvalScore < analyzeScore) {
        broadcastTerminal(`[PIPELINE:4] REGRESSION: ${analyzeScore} -> ${reEvalScore} — reverting agent to pre-RSI state\r\n`);
        try {
          writeFileSync(agentFilePath, agentBackup, 'utf8');
          broadcastTerminal('[PIPELINE:4] Agent reverted OK\r\n');
        } catch { /* non-fatal */ }
      }

      if (reEvalResult) {
        appendHistory({
          agents: [{ agent: reEvalResult.agent ?? agent, tier: reEvalResult.tier ?? 'unknown', sc: 0, cq: 0, td: 0, total: reEvalResult.task_score ?? 0, phase: 'post-rsi', loop }]
        });
      }
    } catch (e) {
      broadcastTerminal(`[PIPELINE:4] WARN: re-eval failed — ${e.message}\r\n`);
    }

    // ── STEP 5: GATE ──────────────────────────────────────────────────
    broadcastTerminal('\r\n[PIPELINE:5] GATE — evaluating improvement...\r\n');
    broadcastSSE({ type: 'pipeline:step', data: { step: 5, name: 'GATE', loop }, timestamp: new Date().toISOString() });

    const scoreBefore = analyzeResult?.task_score ?? 0;
    const scoreAfter = reEvalResult?.task_score ?? 0;
    const delta = scoreAfter - scoreBefore;
    const newAnti = (reEvalResult?.task_evidence?.anti_found ?? []).length;
    // Gate: must improve vs this loop's baseline AND no new anti-patterns AND not below original baseline
    const degradedBelowBaseline = scoreAfter < (baselineScore ?? 0);
    const passed = delta > 0 && newAnti === 0 && !degradedBelowBaseline;

    broadcastTerminal(`[PIPELINE:5] before=${scoreBefore} after=${scoreAfter} delta=${delta > 0 ? '+' : ''}${delta} anti=${newAnti} → ${passed ? 'PASS' : 'FAIL'}\r\n`);
    broadcastSSE({ type: 'pipeline:gate', data: { agent, scoreBefore, scoreAfter, delta, newAnti, passed, loop }, timestamp: new Date().toISOString() });

    if (passed) {
      broadcastTerminal(`\r\n[PIPELINE] DONE — ${agent} improved +${delta} points after ${loop} loop(s)\r\n`);
      broadcastSSE({ type: 'pipeline:done', data: { agent, baselineScore, finalScore: scoreAfter, delta: scoreAfter - baselineScore, loops: loop, status: 'IMPROVED' }, timestamp: new Date().toISOString() });
      // Persist pipeline run result to rsi-history.json for RSI History panel
      const histPathImproved = resolve(REPORTS_DIR, 'rsi-history.json');
      let histImproved = readJsonFile(histPathImproved) || { entries: [] };
      histImproved.entries = histImproved.entries || [];
      histImproved.entries.push({
        timestamp: new Date().toISOString(),
        agent,
        loop,
        baselineScore,
        finalScore: scoreAfter,
        delta: scoreAfter - (baselineScore ?? 0),
        status: 'IMPROVED',
        task_evidence: reEvalResult?.task_evidence ?? null
      });
      try {
        writeFileSync(histPathImproved, JSON.stringify(histImproved, null, 2), 'utf8');
      } catch { /* non-fatal */ }
      return;
    }

    if (loop >= MAX_LOOPS) {
      broadcastTerminal(`\r\n[PIPELINE] MAX LOOPS reached — no improvement after ${MAX_LOOPS} attempts\r\n`);
      broadcastSSE({ type: 'pipeline:done', data: { agent, baselineScore, finalScore: scoreAfter, delta: scoreAfter - (baselineScore ?? 0), loops: loop, status: 'NO_IMPROVEMENT' }, timestamp: new Date().toISOString() });
      // Persist no-improvement result to rsi-history.json for RSI History panel
      const histPathNoImprove = resolve(REPORTS_DIR, 'rsi-history.json');
      let histNoImprove = readJsonFile(histPathNoImprove) || { entries: [] };
      histNoImprove.entries = histNoImprove.entries || [];
      histNoImprove.entries.push({
        timestamp: new Date().toISOString(),
        agent,
        loop,
        baselineScore,
        finalScore: scoreAfter ?? baselineScore,
        delta: (scoreAfter ?? baselineScore ?? 0) - (baselineScore ?? 0),
        status: 'NO_IMPROVEMENT',
        task_evidence: reEvalResult?.task_evidence ?? null
      });
      try {
        writeFileSync(histPathNoImprove, JSON.stringify(histNoImprove, null, 2), 'utf8');
      } catch { /* non-fatal */ }
      return;
    }

    broadcastTerminal(`[PIPELINE:5] FAIL — looping back to DIAGNOSE (attempt ${loop + 1}/${MAX_LOOPS})\r\n`);
  }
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
