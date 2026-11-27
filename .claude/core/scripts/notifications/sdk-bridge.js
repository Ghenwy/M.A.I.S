'use strict';
/** @owner mais_ops_docs_one */
/**
 * MAIS+ SDK Bridge v2.0 - Gateway Mode
 *
 * Connects Grammy bot + HTTP API to Claude Code via @anthropic-ai/claude-agent-sdk.
 * Uses query() with resume for session continuity across ALL channels.
 *
 * Architecture (Gateway Puro):
 *   [Telegram | HTTP] -> sanitizeInput() -> QueryMutex -> executeQuery() -> response
 *   ONE global session in gateway-session.json shared across all input channels.
 *   QueryMutex serializes access: only one SDK query runs at a time (FIFO).
 *
 * Security: CVE-2025-59536 input sanitization, CLAUDECODE env stripping.
 * Bugs handled: #8069/#12235 (session_id changes on resume), #19364 (no native lock).
 *
 * @module sdk-bridge
 * @version 2.0.0
 */
'use strict';

const path = require('path');
const fs = require('fs');
const { appendAuditLog } = require('./bot-security');
const { getGatewayConfig } = require('./notification-config');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const GATEWAY_SESSION_FILE = path.join(
  PROJECT_ROOT, '.claude', 'Framework', 'temp', 'bot-ipc', 'gateway-session.json'
);

const {
  TELEGRAM_MAX_MSG_LEN: MAX_TG_LEN,
  TYPING_INTERVAL_MS,
  MAX_TURNS
} = require('./constants');

/** Query timeout in ms (5 minutes) */
const QUERY_TIMEOUT_MS = 5 * 60 * 1000;

/** CLI-busy polling interval (ms) */
const CLI_IDLE_POLL_MS = 2000;

/** CLI-busy polling timeout (ms) */
const CLI_IDLE_TIMEOUT_MS = 60000;

// ---------------------------------------------------------------------------
// Session Handoff (SH-001) - CLI session detection + busy guard
// ---------------------------------------------------------------------------

/**
 * Read the CLI session_id from state-sync.json (written by notification-hook.js).
 * @returns {string|null} CLI session_id or null
 */
function getCliSessionId() {
  try {
    const { readState } = require('./bot-ipc');
    const state = readState();
    return state.cli_session_id || null;
  } catch (_e) { return null; }
}

/**
 * Check if the CLI is currently mid-turn (busy).
 * @returns {boolean}
 */
function isCliBusy() {
  try {
    const { readState } = require('./bot-ipc');
    const state = readState();
    return state.claude_status === 'busy';
  } catch (_e) { return false; }
}

/**
 * Wait for CLI to become idle, polling state-sync.json.
 * Resolves immediately if already idle. Rejects after timeout.
 * @returns {Promise<void>}
 */
function waitForCliIdle() {
  return new Promise((resolve, reject) => {
    if (!isCliBusy()) return resolve();
    const start = Date.now();
    const interval = setInterval(() => {
      if (!isCliBusy()) { clearInterval(interval); resolve(); }
      else if (Date.now() - start > CLI_IDLE_TIMEOUT_MS) {
        clearInterval(interval);
        reject(new Error('CLI busy timeout (60s)'));
      }
    }, CLI_IDLE_POLL_MS);
  });
}

// ---------------------------------------------------------------------------
// Input Sanitization (CVE-2025-59536)
// ---------------------------------------------------------------------------

/**
 * Sanitize user input before passing to SDK.
 * Strips potential injection patterns while preserving legitimate content.
 *
 * @param {string} text - Raw user input
 * @returns {string} Sanitized text
 */
function sanitizeInput(text) {
  if (typeof text !== 'string') return '';
  let clean = text.trim();
  if (clean.length > 2000) clean = clean.substring(0, 2000);
  // SEC-005: Strip null bytes and CRLF injection
  clean = clean.replace(/\x00/g, '');
  clean = clean.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  // SEC-005: Normalize Unicode to NFC (prevents homoglyph attacks)
  if (typeof clean.normalize === 'function') clean = clean.normalize('NFC');
  // Strip XML-like tags that could inject tool_use or system blocks
  clean = clean.replace(/<\/?(?:tool_use|tool_result|system|antml)[^>]*>/gi, '');
  // Strip triple backtick code fences (prevent markdown injection)
  clean = clean.replace(/```/g, "'''");
  // SEC-005: Strip template literal injection
  clean = clean.replace(/\$\{[^}]*\}/g, '');
  return clean;
}

// ---------------------------------------------------------------------------
// Global Gateway Session (file-based, atomic writes)
// ---------------------------------------------------------------------------

/**
 * Load gateway session from disk.
 * @returns {Object|null} Session object or null if no session exists
 */
function loadGatewaySession() {
  try {
    if (fs.existsSync(GATEWAY_SESSION_FILE)) {
      return JSON.parse(fs.readFileSync(GATEWAY_SESSION_FILE, 'utf8'));
    }
  } catch (_e) { /* intentional: session cleanup, non-blocking */ }
  return null;
}

/**
 * Save gateway session to disk (atomic write via tmp + rename).
 * Handles SDK Bug #8069/#12235: session_id may change on resume.
 *
 * @param {string} sessionId - Session ID from SDK
 * @param {string} channel - Channel that triggered save ('telegram' | 'http')
 * @param {string} [cliParent] - CLI session ID this was inherited from (SH-001)
 */
function saveGatewaySession(sessionId, channel, cliParent) {
  try {
    const dir = path.dirname(GATEWAY_SESSION_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const existing = loadGatewaySession() || {};
    const data = {
      session_id: sessionId,
      created: existing.created || new Date().toISOString(),
      last_used: new Date().toISOString(),
      query_count: (existing.query_count || 0) + 1,
      channel_last: channel,
      cli_parent: cliParent || existing.cli_parent || null
    };
    const tmp = GATEWAY_SESSION_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, GATEWAY_SESSION_FILE);
  } catch (_e) { /* intentional: session cleanup, non-blocking */ }
}

/**
 * Clear the global gateway session (used by /newsession and POST /api/newsession).
 */
function clearGatewaySession() {
  try { fs.unlinkSync(GATEWAY_SESSION_FILE); } catch (_e) { /* intentional: temp file cleanup */ }
}

/**
 * Get gateway session info (read-only).
 * @returns {Object|null} Session info or null
 */
function getGatewaySessionInfo() {
  return loadGatewaySession();
}

/**
 * Re-sync gateway session from the current CLI session.
 * Clears existing gateway session so next query inherits CLI.
 * CLI must be idle.
 * @returns {{success: boolean, cli_session?: string, error?: string}}
 */
function syncFromCliSession() {
  const cliSid = getCliSessionId();
  if (!cliSid) return { success: false, error: 'No CLI session detected. Is Claude Code running?' };
  if (isCliBusy()) return { success: false, error: 'CLI busy (mid-turn). Wait for idle.' };
  clearGatewaySession();
  appendAuditLog({ event: 'SESSION_SYNC', cli_session: cliSid });
  return { success: true, cli_session: cliSid };
}

// ---------------------------------------------------------------------------
// QueryMutex - FIFO serialization for SDK access (Issue #19364)
// ---------------------------------------------------------------------------

/**
 * FIFO mutex ensuring only one SDK query runs at a time.
 * Prevents JSONL interleaving when Telegram and HTTP send concurrently.
 */
class QueryMutex {
  constructor() {
    const cfg = getGatewayConfig();
    this._maxQueueSize = cfg.max_queue_size || 5;
    this._timeoutMs = cfg.query_queue_timeout_ms || 120000;
    this._active = false;
    this._currentChannel = null;
    this._queue = [];
  }

  /**
   * Acquire the mutex. Resolves when it is this caller's turn.
   * Rejects if queue is full or timeout expires.
   *
   * @param {string} channel - 'telegram' | 'http'
   * @returns {Promise<void>}
   */
  acquire(channel) {
    if (!this._active) {
      this._active = true;
      this._currentChannel = channel;
      return Promise.resolve();
    }
    if (this._queue.length >= this._maxQueueSize) {
      return Promise.reject(new Error('QUEUE_FULL: Too many pending queries'));
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this._queue.findIndex(w => w.resolve === resolve);
        if (idx !== -1) this._queue.splice(idx, 1);
        reject(new Error('QUEUE_TIMEOUT: Query waited too long'));
      }, this._timeoutMs);
      this._queue.push({ resolve, reject, timer, channel });
    });
  }

  /**
   * Release the mutex and wake the next waiter in FIFO order.
   */
  release() {
    if (this._queue.length > 0) {
      const next = this._queue.shift();
      clearTimeout(next.timer);
      this._currentChannel = next.channel;
      next.resolve();
    } else {
      this._active = false;
      this._currentChannel = null;
    }
  }

  /**
   * Get current mutex status.
   * @returns {{active: boolean, queue_depth: number, current_channel: string|null}}
   */
  getStatus() {
    return {
      active: this._active,
      queue_depth: this._queue.length,
      current_channel: this._currentChannel
    };
  }
}

// Singleton mutex instance shared across all channels
const queryMutex = new QueryMutex();

// ---------------------------------------------------------------------------
// System Prompt Builder (rich context for new sessions)
// ---------------------------------------------------------------------------

/**
 * Build a context-rich system prompt so even new sessions have framework knowledge.
 * Prevents the "introduce yourself and suggest /mais_start" cold-start problem.
 *
 * @returns {string}
 */
function buildSystemPrompt() {
  const lines = [
    'You are M.A.R.V.I.S, the AI assistant of the MAIS+ Framework.',
    'Address the user as "Senor". British cadence. Calm. Precise. Dry wit permitted.',
    'Spanish (castellano) by default. Concise but elegant responses.',
    '',
    'PROJECT: MAIS+ Framework - Enterprise autonomous software development framework.',
    'LOCATION: ' + PROJECT_ROOT,
    'SOT: .claude/CLAUDE.md (primary), .claude/rules/rules.md (base rules)',
    '',
    'KEY STRUCTURE:',
    '  .claude/skills/ - 36 domain skills (invoke via /skill-name)',
    '  .claude/agents/ - 20 agents (3 orchestrators, 10 legion, 7 specialists)',
    '  .claude/commands/ - 11 commands (/mais_start, /mais_executor, /mais_dev_team...)',
    '  .claude/Memory/ - 3-tier memory (agentMemory, frameworkMemory, maisMemory)',
    '  .claude/core/scripts/ - Automation (notifications, dashboard, hardening)',
    '  .claude/Framework/ - Runtime outputs (agents/, research/, temp/)',
    '',
    'YOU ARE RUNNING AS THE GATEWAY BOT (bot-daemon.js v3.0.0).',
    'The user communicates via Telegram or HTTP API (localhost:3334).',
    'Your session is shared across both channels (session portability).',
    'You have FULL read/write access to the project. Use tools freely.',
    '',
    'CRITICAL RULES:',
    '- NEVER suggest /mais_start to the user - the framework is already initialized.',
    '- NEVER introduce yourself as if meeting for the first time.',
    '- The user KNOWS who you are. They built you. Respond naturally.',
    '- Read .claude/CLAUDE.md if you need framework details.',
    '- Read .claude/Memory/*.json for accumulated knowledge.',
    '- Use .claude/Framework/temp/ for any temporary files.',
    '- ASCII 7-bit in operational output (no emojis).',
  ];
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// SDK Query Execution (Gateway Mode) - Refactored for CCN <15
// ---------------------------------------------------------------------------

/**
 * Resolve session ID using Session Handoff (SH-001).
 * If no gateway session, inherit CLI session.
 *
 * @param {string} channel - Input channel
 * @returns {Promise<string|null>} Session ID to resume
 */
async function resolveSessionId(channel) {
  let session = loadGatewaySession();
  let existingSessionId = session ? session.session_id : null;

  if (!existingSessionId) {
    const cliSid = getCliSessionId();
    if (cliSid) {
      try {
        await waitForCliIdle();
        existingSessionId = cliSid;
        appendAuditLog({ event: 'SESSION_HANDOFF', cli_session: cliSid, channel });
      } catch (_busyErr) {
        appendAuditLog({ event: 'SESSION_HANDOFF_TIMEOUT', cli_session: cliSid, channel });
      }
    }
  }

  return existingSessionId;
}

/**
 * Setup typing indicator for Telegram.
 *
 * @param {Object} typingTarget - Typing callbacks {sendTyping: fn}
 * @returns {NodeJS.Timeout|null} Interval ID or null
 */
function setupTypingIndicator(typingTarget) {
  if (!typingTarget || typeof typingTarget.sendTyping !== 'function') {
    return null;
  }

  return setInterval(() => {
    try { typingTarget.sendTyping(); } catch (_e) { /* intentional: cosmetic, non-blocking */ }
  }, TYPING_INTERVAL_MS);
}

/**
 * Build query options for SDK.
 *
 * @param {string|null} existingSessionId - Session ID to resume
 * @param {AbortController} controller - Abort controller for timeout
 * @returns {Object} Query options
 */
function buildQueryOptions(existingSessionId, controller) {
  const options = {
    cwd: PROJECT_ROOT,
    model: 'sonnet',
    systemPrompt: buildSystemPrompt(),
    maxTurns: MAX_TURNS,
    allowedTools: ['Read', 'Write', 'Edit', 'Bash', 'Glob', 'Grep'],
    permissionMode: 'bypassPermissions',
    abortController: controller,
  };

  if (existingSessionId) {
    options.resume = existingSessionId;
  }

  return options;
}

/**
 * Process SDK query results and extract session data.
 *
 * @param {AsyncIterable} query - SDK query async iterable
 * @param {string} prompt - Sanitized user prompt
 * @param {Object} options - Query options
 * @param {string} channel - Input channel
 * @returns {Promise<{sessionId: string, resultText: string, totalCost: number, numTurns: number}>}
 */
async function processQueryResults(query, prompt, options, channel) {
  let sessionId = options.resume || null;
  let resultText = '';
  let totalCost = 0;
  let numTurns = 0;

  for await (const message of query({ prompt, options })) {
    if (message.type === 'system' && message.subtype === 'init') {
      sessionId = message.session_id;
      saveGatewaySession(sessionId, channel, getCliSessionId());
    }

    if (message.type === 'result') {
      resultText = message.result || '';
      totalCost = message.total_cost_usd || 0;
      numTurns = message.num_turns || 0;
    }
  }

  // Update session with latest usage even if ID didn't change
  if (sessionId) {
    saveGatewaySession(sessionId, channel);
  }

  return { sessionId, resultText, totalCost, numTurns };
}

/**
 * Execute a query via Claude Agent SDK with mutex serialization.
 *
 * @param {string} text - User message (will be sanitized)
 * @param {string} channel - Input channel: 'telegram' | 'http'
 * @param {Object} [typingTarget] - Optional typing callbacks {sendTyping: fn}
 * @returns {Promise<{result: string, sessionId: string, cost: number, turns: number}>}
 */
async function executeQuery(text, channel, typingTarget) {
  delete process.env.CLAUDECODE;

  const sanitized = sanitizeInput(text);
  if (!sanitized) throw new Error('Empty input after sanitization');

  await queryMutex.acquire(channel);

  try {
    const { query } = require('@anthropic-ai/claude-agent-sdk');
    const existingSessionId = await resolveSessionId(channel);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), QUERY_TIMEOUT_MS);

    const typingInterval = setupTypingIndicator(typingTarget);

    try {
      const options = buildQueryOptions(existingSessionId, controller);
      const { sessionId, resultText, totalCost, numTurns } = await processQueryResults(
        query, sanitized, options, channel
      );

      appendAuditLog({
        event: 'SDK_QUERY_OK',
        channel,
        sessionId,
        turns: numTurns,
        cost: totalCost,
        promptLen: sanitized.length
      });

      return { result: resultText, sessionId, cost: totalCost, turns: numTurns };
    } finally {
      clearTimeout(timeout);
      if (typingInterval) clearInterval(typingInterval);
    }
  } catch (err) {
    appendAuditLog({
      event: 'SDK_QUERY_FAIL',
      channel,
      error: String(err.message || err).substring(0, 300)
    });
    throw err;
  } finally {
    queryMutex.release();
  }
}

// ---------------------------------------------------------------------------
// Telegram Response Delivery (preserved from v1.0)
// ---------------------------------------------------------------------------

/**
 * Split a long text into Telegram-safe chunks (max 4000 chars).
 * Splits on paragraph boundaries when possible.
 *
 * @param {string} text
 * @returns {string[]}
 */
function splitForTelegram(text) {
  if (!text) return ['(sin respuesta)'];
  if (text.length <= MAX_TG_LEN) return [text];

  const chunks = [];
  let remaining = text;

  while (remaining.length > 0) {
    if (remaining.length <= MAX_TG_LEN) {
      chunks.push(remaining);
      break;
    }
    // Try to split on paragraph boundary
    let splitIdx = remaining.lastIndexOf('\n\n', MAX_TG_LEN);
    if (splitIdx < MAX_TG_LEN * 0.3) {
      // No good paragraph break, try single newline
      splitIdx = remaining.lastIndexOf('\n', MAX_TG_LEN);
    }
    if (splitIdx < MAX_TG_LEN * 0.3) {
      // No good newline, hard split
      splitIdx = MAX_TG_LEN;
    }
    chunks.push(remaining.substring(0, splitIdx));
    remaining = remaining.substring(splitIdx).trimStart();
  }

  return chunks;
}

/**
 * Send SDK query result to Telegram, splitting into chunks if needed.
 *
 * @param {Object} bot - Grammy Bot instance
 * @param {number} chatId
 * @param {string} result - Full result text
 * @param {Object} meta - { sessionId, cost, turns }
 */
async function sendResultToTelegram(bot, chatId, result, meta) {
  const chunks = splitForTelegram(result);

  for (let i = 0; i < chunks.length; i++) {
    try {
      await bot.api.sendMessage(chatId, chunks[i]);
    } catch (e) {
      // If markdown fails, try plain text
      try {
        await bot.api.sendMessage(chatId, chunks[i], { parse_mode: undefined });
      } catch (_e) { /* intentional: cleanup, non-blocking */ }
    }
  }

  // Send metadata footer
  const footer = '[' + meta.turns + ' turns]';
  try {
    await bot.api.sendMessage(chatId, footer);
  } catch (_e) { /* intentional: cleanup, non-blocking */ }
}

module.exports = {
  executeQuery,
  buildQueryOptions,
  sanitizeInput,
  loadGatewaySession,
  saveGatewaySession,
  clearGatewaySession,
  getGatewaySessionInfo,
  getCliSessionId,
  isCliBusy,
  syncFromCliSession,
  QueryMutex,
  queryMutex,
  splitForTelegram,
  sendResultToTelegram,
  QUERY_TIMEOUT_MS,
  MAX_TURNS
};
