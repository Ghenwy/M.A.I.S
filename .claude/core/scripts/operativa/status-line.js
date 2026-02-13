#!/usr/bin/env node
/**
 * Status Line v2.2.0 - ZhipuAI quota monitor for Claude Code
 * Cross-platform: Works on Windows, Linux, macOS without external dependencies
 * - Uses native https module instead of curl
 * - BOM-safe JSON parsing
 * - Cross-platform project root detection
 * - No hardcoded credentials
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const { execSync } = require('child_process');

// ============================================================================
// PROJECT ROOT DETECTION (Cross-platform)
// ============================================================================
function _projectRoot() {
  // Priority 1: Environment variable
  const envRoot = process.env.CLAUDE_PROJECT_DIR;
  if (envRoot) return path.resolve(envRoot);

  // Priority 2: Check if cwd has .claude folder
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, '.claude'))) {
    return cwd;
  }

  // Priority 3: Go up from script location
  // __dirname is .claude/core/scripts/operativa, go up 4 levels to project root
  const scriptBasedRoot = path.resolve(__dirname, '../../../../..');
  if (fs.existsSync(path.join(scriptBasedRoot, '.claude'))) {
    return scriptBasedRoot;
  }

  // Fallback: use cwd
  return cwd;
}

const PROJECT_ROOT = _projectRoot();
const FRAMEWORK_TEMP = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp');

// ============================================================================
// CONFIG
// ============================================================================
const CONFIG = {
  VERSION: '2.2.0',
  OVERLOAD_THRESHOLD: 30,
  CACHE_TTL: 300000, // 5 min in ms
  BAR_WIDTH: 10,
  TIMEZONE: 'Europe/Madrid',
  STATE_FILE: path.join(FRAMEWORK_TEMP, 'zhipuai_state.json'),
  API_TIMEOUT: 10000, // 10 seconds
};

// ============================================================================
// CREDENTIALS (read from settings, NEVER hardcoded)
// ============================================================================
function getCredentials() {
  try {
    const settingsPath = path.join(PROJECT_ROOT, '.claude', 'settings.local.json');
    let content = fs.readFileSync(settingsPath, 'utf8');
    // Handle BOM (Byte Order Mark) - common in Windows editors
    if (content.charCodeAt(0) === 0xFEFF) {
      content = content.slice(1);
    }
    const settings = JSON.parse(content);
    return {
      token: settings?.env?.ANTHROPIC_AUTH_TOKEN || null,
      baseUrl: settings?.env?.ANTHROPIC_BASE_URL || null,
    };
  } catch {
    return { token: null, baseUrl: null };
  }
}

// Cache credentials to avoid repeated file reads
let _credentialsCache = null;
function getCachedCredentials() {
  if (!_credentialsCache) {
    _credentialsCache = getCredentials();
  }
  return _credentialsCache;
}

function getToken() {
  return getCachedCredentials().token;
}

function getApiHost() {
  const { baseUrl } = getCachedCredentials();
  if (!baseUrl) return null;
  try {
    const url = new URL(baseUrl);
    return url.host;
  } catch {
    return null;
  }
}

// ============================================================================
// ANSI COLORS
// ============================================================================
const C = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  redBold: '\x1b[1;31m',
  cyan: '\x1b[36m',
  orange: '\x1b[38;5;208m',
};

// ============================================================================
// CACHE (simple in-memory with TTL)
// ============================================================================
const cache = {
  quota: { data: null, ts: 0 },
  usage: { data: null, ts: 0 },
  perf: { data: null, ts: 0 },

  get(key) {
    const entry = this[key];
    if (!entry?.data) return null;
    if (Date.now() - entry.ts > CONFIG.CACHE_TTL) {
      entry.data = null;
      return null;
    }
    return entry.data;
  },

  set(key, data) {
    this[key] = { data, ts: Date.now() };
  },
};

// ============================================================================
// STATE PERSISTENCE
// ============================================================================
function ensureStateDir() {
  const dir = path.dirname(CONFIG.STATE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function loadState() {
  try {
    if (fs.existsSync(CONFIG.STATE_FILE)) {
      let content = fs.readFileSync(CONFIG.STATE_FILE, 'utf8');
      if (content.charCodeAt(0) === 0xFEFF) content = content.slice(1);
      return JSON.parse(content);
    }
  } catch {}
  return {
    was_overload: false,
    last_reset_time: null,
    yesterday_tokens: null,
    yesterday_date: null,
    last_day_tokens: null,
    last_day_date: null,
  };
}

function saveState(state) {
  try {
    ensureStateDir();
    fs.writeFileSync(CONFIG.STATE_FILE, JSON.stringify(state));
  } catch {}
}

// ============================================================================
// HELPERS (Cross-platform)
// ============================================================================
function getBranch() {
  try {
    // Git command works on all platforms if git is installed
    const result = execSync('git rev-parse --abbrev-ref HEAD', {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      timeout: 2000,
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
    return result || 'no-git';
  } catch {
    return 'no-git';
  }
}

function getModel(payload) {
  // Check payload first
  for (const key of ['model', 'current_model', 'default_model']) {
    const val = payload[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (val?.display_name) return val.display_name;
    if (val?.name) return val.name;
  }
  // Check env
  for (const key of ['CLAUDE_CODE_MODEL', 'ANTHROPIC_DEFAULT_MODEL']) {
    const val = process.env[key];
    if (val?.trim()) return val.trim();
  }
  return 'model?';
}

function getContext(payload) {
  const ctx = payload?.context_window?.used_percentage;
  return (typeof ctx === 'number' && ctx > 0) ? `${Math.round(ctx)}%` : 'N/A';
}

// ============================================================================
// API CLIENT (Cross-platform using native https)
// ============================================================================
function fetchAPI(endpoint, token) {
  return new Promise((resolve) => {
    if (!token) {
      resolve(null);
      return;
    }

    const host = getApiHost();
    if (!host) {
      resolve(null);
      return;
    }

    const options = {
      hostname: host,
      path: endpoint,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      timeout: CONFIG.API_TIMEOUT,
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed?.success ? parsed.data : null);
        } catch {
          resolve(null);
        }
      });
    });

    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });

    req.end();
  });
}

async function getQuotaData() {
  let data = cache.get('quota');
  if (!data) {
    data = await fetchAPI('/api/monitor/usage/quota/limit', getToken());
    if (data) cache.set('quota', data);
  }

  const result = { hourlyPct: null, monthlyPct: null, resetTs: null };
  if (!data?.limits) return result;

  for (const limit of data.limits) {
    if (limit.type === 'TIME_LIMIT' && limit.unit === 5) {
      result.monthlyPct = limit.percentage;
    } else if (limit.type === 'TOKENS_LIMIT' && limit.unit === 3) {
      result.hourlyPct = limit.percentage;
      result.resetTs = limit.nextResetTime ? limit.nextResetTime / 1000 : null;
    }
  }
  return result;
}

async function getUsageData() {
  let data = cache.get('usage');
  if (!data) {
    const today = new Date().toISOString().split('T')[0];
    const endpoint = `/api/monitor/usage/model-usage?startTime=${today}+00:00:00&endTime=${today}+23:59:59`;
    data = await fetchAPI(endpoint, getToken());
    if (data) cache.set('usage', data);
  }

  const total = data?.totalUsage || {};
  return {
    tokensToday: total.totalTokensUsage ?? null,
    callsToday: total.totalModelCallCount ?? null,
  };
}

async function getPerformanceData() {
  let data = cache.get('perf');
  if (!data) {
    const end = new Date();
    const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fmt = d => d.toISOString().split('T')[0];
    const endpoint = `/api/monitor/usage/model-performance-day?startTime=${fmt(start)}+00:00:00&endTime=${fmt(end)}+23:59:59`;
    data = await fetchAPI(endpoint, getToken());
    if (data) cache.set('perf', data);
  }

  const speeds = data?.proMaxDecodeSpeed || [];
  for (let i = speeds.length - 1; i >= 0; i--) {
    if (speeds[i] != null) return { speed: speeds[i] };
  }
  return { speed: null };
}

// ============================================================================
// FORMATTERS
// ============================================================================
function formatTokens(n) {
  if (n == null) return '?';
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
}

function formatSpeed(s) {
  if (s == null) return '?t/s';
  const color = s < 40 ? C.red : s < 60 ? C.orange : C.green;
  return `${color}${Math.round(s)}t/s${C.reset}`;
}

function formatResetInfo(ts) {
  if (!ts) return { time: '', countdown: '' };

  const remaining = ts - Date.now() / 1000;
  if (remaining <= 0) return { time: 'NOW', countdown: '0m' };

  const hours = Math.floor(remaining / 3600);
  const mins = Math.floor((remaining % 3600) / 60);

  // Convert to target timezone (cross-platform)
  const date = new Date(ts * 1000);
  let timeStr;
  try {
    timeStr = date.toLocaleTimeString('es-ES', {
      timeZone: CONFIG.TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    // Fallback if timezone not supported
    timeStr = date.toTimeString().slice(0, 5);
  }

  return { time: timeStr, countdown: `${hours}h:${mins.toString().padStart(2, '0')}m` };
}

function getQuotaColor(pct) {
  if (pct < 15) return C.green;
  if (pct < 22) return C.yellow;
  return pct <= CONFIG.OVERLOAD_THRESHOLD ? C.red : C.redBold;
}

function makeQuotaBar(pct) {
  const color = getQuotaColor(pct);
  const filled = pct > CONFIG.OVERLOAD_THRESHOLD
    ? CONFIG.BAR_WIDTH
    : Math.floor(pct * CONFIG.BAR_WIDTH / CONFIG.OVERLOAD_THRESHOLD);
  const bar = '>'.repeat(filled) + '-'.repeat(CONFIG.BAR_WIDTH - filled);
  return `${color}[${bar}]${C.reset}`;
}

function getQuotaStatus(pct) {
  if (pct == null) return '?';
  const c = getQuotaColor(pct);
  const sym = pct < 15 ? '+' : pct < 22 ? '~' : pct <= CONFIG.OVERLOAD_THRESHOLD ? '!' : 'X';
  return `${c}${sym}${C.reset}`;
}

function getQuotaLabel(pct) {
  if (pct == null) return '?%';
  if (pct > CONFIG.OVERLOAD_THRESHOLD) return `${C.redBold}OVERLOAD${C.reset}`;
  return `${getQuotaColor(pct)}${pct}%${C.reset}`;
}

// ============================================================================
// DAILY COMPARISON
// ============================================================================
function getDailyComparison(tokensToday) {
  if (tokensToday == null) return { arrow: '-', prevTokens: null };

  const today = new Date().toISOString().split('T')[0];
  const state = loadState();

  // First time ever
  if (!state.yesterday_date) {
    state.yesterday_date = today;
    state.yesterday_tokens = tokensToday;
    saveState(state);
    return { arrow: '-', prevTokens: null };
  }

  // New day - rotate
  if (state.yesterday_date !== today) {
    state.last_day_tokens = state.yesterday_tokens;
    state.last_day_date = state.yesterday_date;
    state.yesterday_date = today;
    state.yesterday_tokens = tokensToday;
    saveState(state);

    return compareTokens(tokensToday, state.last_day_tokens);
  }

  // Same day - compare with last_day
  return compareTokens(tokensToday, state.last_day_tokens);
}

function compareTokens(today, yesterday) {
  if (yesterday == null) return { arrow: '-', prevTokens: null };
  if (today > yesterday) return { arrow: `${C.red}^${C.reset}`, prevTokens: yesterday };
  if (today < yesterday) return { arrow: `${C.green}v${C.reset}`, prevTokens: yesterday };
  return { arrow: '-', prevTokens: yesterday };
}

// ============================================================================
// ALERTS
// ============================================================================
function checkAlerts(hourlyPct, resetTime) {
  const alerts = [];
  const state = loadState();

  // OVERLOAD alert (once per period)
  const isOverload = hourlyPct != null && hourlyPct > CONFIG.OVERLOAD_THRESHOLD;
  if (isOverload && !state.was_overload) {
    alerts.push(`[ALERT] 5H_QUOTA_OVERLOAD - Quota exceeded ${CONFIG.OVERLOAD_THRESHOLD}%!`);
  }
  state.was_overload = isOverload;

  // RESET alert
  if (resetTime && state.last_reset_time && state.last_reset_time !== resetTime) {
    alerts.push('[ALERT] 5H_QUOTA_RESET - 5H quota has been reset!');
  }
  state.last_reset_time = resetTime || state.last_reset_time;

  saveState(state);
  return alerts;
}

// ============================================================================
// MAIN
// ============================================================================
async function main() {
  // Read stdin payload
  let payload = {};
  try {
    if (!process.stdin.isTTY) {
      const input = await new Promise(resolve => {
        let data = '';
        process.stdin.on('data', chunk => data += chunk);
        process.stdin.on('end', () => resolve(data));
        setTimeout(() => resolve(data), 100);
      });
      if (input.trim()) payload = JSON.parse(input);
    }
  } catch {}

  // Gather data (parallel where possible)
  const [quota, usage, perf] = await Promise.all([
    getQuotaData(),
    getUsageData(),
    getPerformanceData(),
  ]);

  const { time: resetTime, countdown } = formatResetInfo(quota.resetTs);
  const { arrow } = getDailyComparison(usage.tokensToday);

  // Build status line
  const parts = [];

  // Model
  parts.push(`<${getModel(payload)}>`);

  // Context
  const ctx = getContext(payload);
  if (ctx !== 'N/A') parts.push(`Ctx:${ctx}`);

  // 5H Quota
  if (quota.hourlyPct != null) {
    parts.push(`5H${getQuotaStatus(quota.hourlyPct)}${makeQuotaBar(quota.hourlyPct)}${getQuotaLabel(quota.hourlyPct)}`);
  }

  // Reset countdown
  if (resetTime && countdown) {
    parts.push(`Reset 5H:${resetTime}`);
    parts.push(`In ${countdown}`);
  }

  // Today's usage
  if (usage.tokensToday != null || usage.callsToday != null) {
    const todayParts = [];
    if (usage.tokensToday != null) {
      todayParts.push(`T:${formatTokens(usage.tokensToday)} ${arrow}`);
    }
    if (usage.callsToday != null) {
      todayParts.push(`C:${usage.callsToday}`);
    }
    parts.push(`${C.cyan}Today:${todayParts.join(' ')}${C.reset}`);
  }

  // Speed
  if (perf.speed != null) {
    parts.push(`Spd:${formatSpeed(perf.speed)}`);
  }

  // Branch
  parts.push(`B:${getBranch()}`);

  // Output
  console.log(parts.join(' || '));

  // Alerts
  const alerts = checkAlerts(quota.hourlyPct, resetTime);
  for (const alert of alerts) {
    console.log(`### ${alert} ###`);
  }
}

main().catch(() => process.exit(1));
