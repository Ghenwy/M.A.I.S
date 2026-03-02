#!/usr/bin/env node
/**
 * Status Line v3.0.0 - Claude Code native status bar
 *
 * Data sources (NO external API calls):
 *   - stdin JSON : model, context window %, cost, tokens  (official Claude Code protocol)
 *   - local state: 5h session timer + weekly cost accumulation
 *   - git        : current branch
 *
 * Target execution: <200ms
 *
 * Stdin schema (Claude Code injects this automatically):
 *   model.display_name / model.id
 *   context_window.used_percentage          (0-100, null before first call)
 *   context_window.total_output_tokens
 *   cost.total_cost_usd
 *   cost.total_api_duration_ms
 *   session_id
 */
'use strict';

const fs   = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// ─── Project root ─────────────────────────────────────────────────────────────
function findRoot() {
  const env = process.env.CLAUDE_PROJECT_DIR;
  if (env) return path.resolve(env);
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, '.claude'))) return cwd;
  const up5 = path.resolve(__dirname, '../../../../..');
  if (fs.existsSync(path.join(up5, '.claude'))) return up5;
  return cwd;
}

const ROOT       = findRoot();
const STATE_FILE = path.join(ROOT, '.claude', 'Framework', 'temp', 'status-line-state.json');
const SESSION_5H = 5 * 60 * 60 * 1000; // 18 000 000 ms

// ─── ANSI colors ──────────────────────────────────────────────────────────────
const C = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  cyan:   '\x1b[36m',
  blue:   '\x1b[34m',
};

// ─── State ────────────────────────────────────────────────────────────────────
function readState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    }
  } catch {}
  return {
    session_id:              null,
    session_start_ms:        null,   // 5h window start (epoch ms)
    today_date:              null,   // 'YYYY-MM-DD'
    today_accumulated_cost:  0,      // sum of completed sessions today
    last_seen_cost:          0,      // current session running cost
    weekly:                  [],     // [{date:'YYYY-MM-DD', cost:number}]
  };
}

function writeState(state) {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state), 'utf8');
  } catch {}
}

// ─── Git branch ───────────────────────────────────────────────────────────────
function getBranch() {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', {
      cwd: ROOT, encoding: 'utf8', timeout: 1000,
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim() || '?';
  } catch { return '?'; }
}

// ─── Stdin reader ─────────────────────────────────────────────────────────────
function readStdin() {
  if (process.stdin.isTTY) return Promise.resolve({});
  return new Promise(resolve => {
    let raw = '';
    const done = () => { try { resolve(JSON.parse(raw)); } catch { resolve({}); } };
    const timer = setTimeout(done, 500);
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', c => { raw += c; });
    process.stdin.on('end', () => { clearTimeout(timer); done(); });
  });
}

// ─── Formatters ───────────────────────────────────────────────────────────────
function shortModel(d) {
  const raw = d?.model?.display_name || d?.model?.id
            || process.env.CLAUDE_CODE_MODEL || '';
  if (!raw) return '?';
  // 'Sonnet' / 'Opus' -> use as-is (short display names)
  if (raw.length <= 12) return raw;
  // 'claude-sonnet-4-6' -> 'sonnet-4.6'
  return raw.replace(/^claude-/, '').replace(/-(\d+)-(\d+)$/, '-$1.$2');
}

function fmtCtx(pct) {
  if (pct == null) return null;
  const p = Math.round(pct);
  const col = p < 50 ? C.green : p < 80 ? C.yellow : C.red;
  return `Ctx:${col}${p}%${C.reset}`;
}

function fmtTps(d) {
  const tokens = d?.context_window?.total_output_tokens;
  const apiMs  = d?.cost?.total_api_duration_ms;
  if (!tokens || !apiMs || apiMs < 500) return null;
  const tps = Math.round(tokens / (apiMs / 1000));
  const col = tps < 20 ? C.red : tps < 40 ? C.yellow : C.green;
  return `${col}${tps}t/s${C.reset}`;
}

function fmtCost(usd) {
  if (!usd || usd < 0.0001) return null;
  const s = usd < 0.01 ? usd.toFixed(4) : usd.toFixed(3);
  return `${C.cyan}$${s}${C.reset}`;
}

function fmtCountdown(ms) {
  if (ms <= 0) return 'NOW';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h${String(m).padStart(2, '0')}m` : `${m}m`;
}

function fmt5h(remainMs) {
  if (remainMs == null) return `${C.dim}5h:--${C.reset}`;
  const col = remainMs < 15 * 60 * 1000 ? C.red
            : remainMs <  1 * 60 * 60 * 1000 ? C.yellow : C.green;
  return `5h:${col}${fmtCountdown(remainMs)}${C.reset}`;
}

function fmtWeekly(total) {
  if (!total || total < 0.0001) return null;
  const s = total < 1 ? total.toFixed(3) : total.toFixed(2);
  return `Wk:${C.yellow}$${s}${C.reset}`;
}

function fmtBranch(b) {
  const col = b.startsWith('feature/') ? C.blue
            : b.startsWith('fix/')     ? C.yellow
            : (b === 'master' || b === 'main') ? C.red
            : C.dim;
  return `${col}${b}${C.reset}`;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  const d        = await readStdin();
  const state    = readState();
  const now      = Date.now();
  const today    = new Date().toISOString().slice(0, 10);
  const curCost  = d?.cost?.total_cost_usd ?? 0;
  const sid      = d?.session_id ?? null;

  // ── New day: archive yesterday → weekly, reset daily counters ──
  if (state.today_date !== today) {
    if (state.today_date) {
      const yest = state.today_accumulated_cost + state.last_seen_cost;
      if (yest > 0) {
        const ex = state.weekly.find(e => e.date === state.today_date);
        if (ex) ex.cost = yest; else state.weekly.push({ date: state.today_date, cost: yest });
      }
    }
    state.today_date             = today;
    state.today_accumulated_cost = 0;
    state.last_seen_cost         = 0;
    state.session_id             = null;
  }

  // ── New session detected ──
  if (sid && sid !== state.session_id) {
    if (state.last_seen_cost > 0) {
      state.today_accumulated_cost += state.last_seen_cost;
    }
    state.session_id      = sid;
    state.last_seen_cost  = 0;
    state.session_start_ms = now;  // restart 5h window on new session
  }

  // ── Track current session cost (monotonically increasing) ──
  if (curCost > state.last_seen_cost) state.last_seen_cost = curCost;

  // ── Fallback 5h start if no session_id in payload ──
  if (!state.session_start_ms && curCost > 0) state.session_start_ms = now;

  // ── 5h countdown ──
  let remain5h = null;
  if (state.session_start_ms) {
    const elapsed = now - state.session_start_ms;
    remain5h = Math.max(0, SESSION_5H - elapsed);
    if (remain5h === 0) { state.session_start_ms = now; remain5h = SESSION_5H; }
  }

  // ── Weekly total (last 7 days) ──
  const cutoff = new Date(now - 7 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  state.weekly = state.weekly.filter(e => e.date >= cutoff);
  const weekTotal = state.weekly.reduce((s, e) => s + e.cost, 0)
                  + state.today_accumulated_cost
                  + state.last_seen_cost;

  writeState(state);

  // ── Assemble ──
  const parts = [];

  parts.push(`${C.bold}${shortModel(d)}${C.reset}`);

  const ctx = fmtCtx(d?.context_window?.used_percentage);
  if (ctx) parts.push(ctx);

  const tps = fmtTps(d);
  if (tps) parts.push(tps);

  parts.push(fmt5h(remain5h));

  const cost = fmtCost(curCost);
  if (cost) parts.push(cost);

  const wk = fmtWeekly(weekTotal);
  if (wk) parts.push(wk);

  parts.push(fmtBranch(getBranch()));

  process.stdout.write(parts.join(' | ') + '\n');
}

main().catch(() => {});
