#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Status Line v3.2.0 - Claude Code native status bar
 *
 * Fields: model | ctx-bar | tokens | cache-eff | t/s | $session | $weekly | git-status | branch
 *
 * Stdin schema (Claude Code injects this automatically):
 *   model.display_name / model.id
 *   context_window.used_percentage / total_input_tokens / total_output_tokens
 *   context_window.current_usage.{input_tokens, cache_creation_input_tokens, cache_read_input_tokens}
 *   cost.total_cost_usd / total_api_duration_ms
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
  const up4 = path.resolve(__dirname, '../../../..');
  if (fs.existsSync(path.join(up4, '.claude'))) return up4;
  return cwd;
}

const ROOT       = findRoot();
const STATE_FILE = path.join(ROOT, '.claude', 'Framework', 'temp', 'status-line-state.json');

// ─── ANSI colors ──────────────────────────────────────────────────────────────
const C = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  orange: '\x1b[38;5;208m',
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
  } catch { /* unreadable state file: start from defaults */ }
  return {
    session_id:             null,
    today_date:             null,
    today_accumulated_cost: 0,
    last_seen_cost:         0,
    weekly:                 [],
  };
}

function writeState(state) {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state), 'utf8');
  } catch { /* the status line must never fail because its state cannot be saved */ }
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
  if (raw.length <= 12) return raw;
  return raw.replace(/^claude-/, '').replace(/-(\d+)-(\d+)$/, '-$1.$2');
}

// Context progress bar — green <60% | orange 60-80% | red >=80%
function fmtCtxBar(pct) {
  if (pct == null) return null;
  const p   = Math.round(pct);
  const col = p < 60 ? C.green : p < 80 ? C.orange : C.red;
  const W   = 10;
  const filled = Math.min(W, Math.round(p * W / 100));
  const empty  = W - filled;
  const bar = `${col}${'█'.repeat(filled)}${C.dim}${'░'.repeat(empty)}${C.reset}`;
  return `${C.dim}Ctx${C.reset}[${bar}]${col}${p}%${C.reset}`;
}

// Total tokens (input + output) for the session
function fmtTotalTokens(d) {
  const inp = d?.context_window?.total_input_tokens  ?? 0;
  const out = d?.context_window?.total_output_tokens ?? 0;
  const t   = inp + out;
  if (t < 200) return null;
  const s = t >= 1e6 ? `${(t / 1e6).toFixed(1)}M`
          : t >= 1e3 ? `${(t / 1e3).toFixed(1)}K`
          : String(t);
  return `${C.dim}T:${C.reset}${s}`;
}

// Cache efficiency: cache_read / (cache_read + cache_write + raw_input)
function fmtCacheEff(d) {
  const cu = d?.context_window?.current_usage;
  if (!cu) return null;
  const cr  = cu.cache_read_input_tokens      ?? 0;
  const cw  = cu.cache_creation_input_tokens  ?? 0;
  const raw = cu.input_tokens                 ?? 0;
  const tot = cr + cw + raw;
  if (tot < 500) return null;
  const eff = Math.round(cr / tot * 100);
  const col = eff >= 70 ? C.green : eff >= 40 ? C.yellow : C.dim;
  return `${C.dim}Cache:${C.reset}${col}${eff}%${C.reset}`;
}

// Tokens per second (mean over session)
function fmtTps(d) {
  const tokens = d?.context_window?.total_output_tokens;
  const apiMs  = d?.cost?.total_api_duration_ms;
  if (!tokens || !apiMs || apiMs < 500) return null;
  const tps = Math.round(tokens / (apiMs / 1000));
  const col = tps < 20 ? C.red : tps < 40 ? C.yellow : C.green;
  return `${col}${tps}t/s${C.reset}`;
}

// Session cost
function fmtCost(usd) {
  if (!usd || usd < 0.0001) return null;
  const s = usd < 0.01 ? usd.toFixed(4) : usd.toFixed(3);
  return `${C.cyan}$${s}${C.reset}`;
}

// Weekly cost
function fmtWeekly(total) {
  if (!total || total < 0.0001) return null;
  const s = total < 1 ? total.toFixed(3) : total.toFixed(2);
  return `Wk:${C.yellow}$${s}${C.reset}`;
}

// Git working tree status
function fmtGitStatus() {
  try {
    const out   = execSync('git status --porcelain', {
      cwd: ROOT, encoding: 'utf8', timeout: 1000,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const files = out.trim().split('\n').filter(Boolean).length;
    return files === 0
      ? `${C.green}clean${C.reset}`
      : `${C.yellow}~${files}${C.reset}`;
  } catch { return null; }
}

// Branch with color by type
function fmtBranch(b) {
  const col = b.startsWith('feature/') ? C.blue
            : b.startsWith('fix/')     ? C.yellow
            : (b === 'master' || b === 'main') ? C.red
            : C.dim;
  return `${col}${b}${C.reset}`;
}

function getBranch() {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', {
      cwd: ROOT, encoding: 'utf8', timeout: 1000,
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim() || '?';
  } catch { return '?'; }
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  const d       = await readStdin();
  const state   = readState();
  const now     = Date.now();
  const today   = new Date().toISOString().slice(0, 10);
  const curCost = d?.cost?.total_cost_usd ?? 0;
  const sid     = d?.session_id ?? null;

  // ── Day rollover ──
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

  // ── Session change ──
  if (sid && sid !== state.session_id) {
    if (state.last_seen_cost > 0) state.today_accumulated_cost += state.last_seen_cost;
    state.session_id     = sid;
    state.last_seen_cost = 0;
  }

  if (curCost > state.last_seen_cost) state.last_seen_cost = curCost;

  // ── Weekly total ──
  const cutoff = new Date(now - 7 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  state.weekly = state.weekly.filter(e => e.date >= cutoff);
  const weekTotal = state.weekly.reduce((s, e) => s + e.cost, 0)
                  + state.today_accumulated_cost + state.last_seen_cost;

  writeState(state);

  // ── Assemble ──
  const parts = [
    `${C.bold}${shortModel(d)}${C.reset}`,
  ];

  const ctx = fmtCtxBar(d?.context_window?.used_percentage);
  if (ctx)  parts.push(ctx);

  const tok = fmtTotalTokens(d);
  if (tok)  parts.push(tok);

  const eff = fmtCacheEff(d);
  if (eff)  parts.push(eff);

  const tps = fmtTps(d);
  if (tps)  parts.push(tps);

  const cost = fmtCost(curCost);
  if (cost) parts.push(cost);

  const wk = fmtWeekly(weekTotal);
  if (wk)   parts.push(wk);

  const gs = fmtGitStatus();
  if (gs)   parts.push(gs);

  parts.push(fmtBranch(getBranch()));

  process.stdout.write(parts.join(' | ') + '\n');
}

main().catch(() => {});
