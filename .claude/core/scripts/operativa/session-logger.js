#!/usr/bin/env node
/**
 * MAIS+ Session Logger (DS-11)
 * Genera session_metrics.jsonl para el dashboard F-GC-04
 *
 * Uso:
 *   node session-logger.js [--session <id>] [--write]
 *
 * Opciones:
 *   --session <id>  ID de sesion especifico (default: ultima)
 *   --write         Escribir a session_metrics.jsonl
 *   --verbose       Mostrar salida detallada
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const MAIS_ROOT = path.resolve(__dirname, '../../../../..');
const PROJECT_SLUG = '-home-eco-user-projects-M-A-I-S';
const SESSIONS_DIR = path.join(os.homedir(), '.claude', 'projects', PROJECT_SLUG);
const OUTPUT_PATH = path.join(MAIS_ROOT, '.claude', 'Framework', 'logs', 'session_metrics.jsonl');

function parseArgs() {
  const args = process.argv.slice(2);
  return {
    session: args.includes('--session') ? args[args.indexOf('--session') + 1] : null,
    write: args.includes('--write'),
    verbose: args.includes('--verbose'),
    help: args.includes('--help') || args.includes('-h'),
  };
}

function showHelp() {
  console.log(`
MAIS+ Session Logger (DS-11)
Genera métricas de sesión para el dashboard F-GC-04

Uso:
  node session-logger.js [opciones]

Opciones:
  --session <id>  ID de sesión específico (default: última)
  --write         Escribir a session_metrics.jsonl
  --verbose       Mostrar salida detallada
  -h, --help      Mostrar esta ayuda

Ejemplos:
  node session-logger.js --write           # Registrar última sesión
  node session-logger.js --write --verbose # Con salida detallada
`);
}

function findLatestSession() {
  const files = fs.readdirSync(SESSIONS_DIR)
    .filter(f => f.endsWith('.jsonl'))
    .map(f => ({
      name: f,
      path: path.join(SESSIONS_DIR, f),
      mtime: fs.statSync(path.join(SESSIONS_DIR, f)).mtimeMs,
    }))
    .sort((a, b) => b.mtime - a.mtime);

  return files[0] || null;
}

function analyzeSession(sessionPath) {
  const content = fs.readFileSync(sessionPath, 'utf-8');
  const lines = content.trim().split('\n').filter(Boolean);

  const metrics = {
    timestamp: new Date().toISOString(),
    session_id: path.basename(sessionPath, '.jsonl'),
    turns: 0,
    user_turns: 0,
    assistant_turns: 0,
    tool_calls: 0,
    tokens_in: 0,
    tokens_out: 0,
    duration_ms: 0,
    models_used: new Set(),
    tools_used: new Set(),
    errors: 0,
  };

  let firstTs = null;
  let lastTs = null;

  for (const line of lines) {
    try {
      const obj = JSON.parse(line);

      // Count turns
      if (obj.type === 'user') {
        metrics.user_turns++;
        metrics.turns++;
      } else if (obj.type === 'assistant') {
        metrics.assistant_turns++;
        metrics.turns++;
      }

      // Extract tokens from usage data
      if (obj.usage) {
        metrics.tokens_in += obj.usage.input_tokens || 0;
        metrics.tokens_out += obj.usage.output_tokens || 0;
      }

      // Track models
      if (obj.model) {
        metrics.models_used.add(obj.model);
      }

      // Count tool calls
      if (obj.message?.content) {
        for (const block of obj.message.content) {
          if (block.type === 'tool_use') {
            metrics.tool_calls++;
            if (block.name) metrics.tools_used.add(block.name);
          }
        }
      }

      // Track errors
      if (obj.type === 'error' || (obj.message?.role === 'assistant' && obj.message?.content?.some?.(b => b.type === 'error'))) {
        metrics.errors++;
      }

      // Track timestamps
      if (obj.timestamp) {
        const ts = new Date(obj.timestamp).getTime();
        if (!firstTs || ts < firstTs) firstTs = ts;
        if (!lastTs || ts > lastTs) lastTs = ts;
      }

    } catch {
      // Skip malformed lines
    }
  }

  // Calculate duration
  if (firstTs && lastTs) {
    metrics.duration_ms = lastTs - firstTs;
  }

  // Convert sets to arrays for JSON
  metrics.models_used = Array.from(metrics.models_used);
  metrics.tools_used = Array.from(metrics.tools_used);
  metrics.duration_min = Math.round(metrics.duration_ms / 60000);
  metrics.tokens_total = metrics.tokens_in + metrics.tokens_out;

  return metrics;
}

function loadExistingMetrics() {
  if (!fs.existsSync(OUTPUT_PATH)) {
    return [];
  }
  const content = fs.readFileSync(OUTPUT_PATH, 'utf-8');
  return content.trim().split('\n').filter(Boolean).map(line => {
    try { return JSON.parse(line); }
    catch { return null; }
  }).filter(Boolean);
}

function appendMetric(metrics, verbose) {
  const existing = loadExistingMetrics();

  // Check if session already logged
  const existingIds = new Set(existing.map(m => m.session_id));
  if (existingIds.has(metrics.session_id)) {
    if (verbose) console.log(`Session ${metrics.session_id} already logged, updating...`);
    // Remove existing entry for this session
    const filtered = existing.filter(m => m.session_id !== metrics.session_id);
    filtered.push(metrics);
    const output = filtered.map(m => JSON.stringify(m)).join('\n') + '\n';
    fs.writeFileSync(OUTPUT_PATH, output);
  } else {
    // Append new entry
    fs.appendFileSync(OUTPUT_PATH, JSON.stringify(metrics) + '\n');
  }

  if (verbose) {
    console.log(`\nSession metrics logged to: ${OUTPUT_PATH}`);
    console.log(JSON.stringify(metrics, null, 2));
  }
}

function main() {
  const opts = parseArgs();

  if (opts.help) {
    showHelp();
    process.exit(0);
  }

  // Find session to analyze
  let sessionFile;
  if (opts.session) {
    sessionFile = {
      name: `${opts.session}.jsonl`,
      path: path.join(SESSIONS_DIR, `${opts.session}.jsonl`),
    };
    if (!fs.existsSync(sessionFile.path)) {
      console.error(`Session not found: ${opts.session}`);
      process.exit(1);
    }
  } else {
    sessionFile = findLatestSession();
    if (!sessionFile) {
      console.error('No sessions found');
      process.exit(1);
    }
  }

  if (opts.verbose) {
    console.log(`Analyzing session: ${sessionFile.name}`);
  }

  const metrics = analyzeSession(sessionFile.path);

  if (opts.write) {
    // Ensure directory exists
    const dir = path.dirname(OUTPUT_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    appendMetric(metrics, opts.verbose);
    console.log(`\nOK: Session metrics written to DS-11`);
  } else {
    console.log(JSON.stringify(metrics, null, 2));
  }
}

main();
