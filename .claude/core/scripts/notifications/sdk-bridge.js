/**
 * MAIS+ SDK Bridge - Claude Agent SDK integration for Telegram bot
 *
 * Connects Grammy bot to Claude Code via @anthropic-ai/claude-agent-sdk.
 * Uses query() with resume for session continuity across Telegram messages.
 *
 * Architecture:
 *   Telegram message -> sanitizeInput() -> executeQuery() -> stream to Telegram
 *   Session IDs stored per-user in sdk-sessions.json for cross-restart persistence.
 *
 * Security: CVE-2025-59536 input sanitization, CLAUDECODE env stripping.
 *
 * @module sdk-bridge
 * @version 1.0.0
 */
'use strict';

const path = require('path');
const fs = require('fs');
const { appendAuditLog } = require('./bot-security');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SESSIONS_FILE = path.join(
  PROJECT_ROOT, '.claude', 'Framework', 'temp', 'bot-ipc', 'sdk-sessions.json'
);

/** Max Telegram message length */
const MAX_TG_LEN = 4000;

/** Max SDK turns per query (safety limit) */
const MAX_TURNS = 25;

/** Query timeout in ms (5 minutes) */
const QUERY_TIMEOUT_MS = 5 * 60 * 1000;

/** Typing action interval (Telegram shows "typing..." for ~5s) */
const TYPING_INTERVAL_MS = 4000;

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
  // Strip XML-like tags that could inject tool_use or system blocks
  clean = clean.replace(/<\/?(?:tool_use|tool_result|system|antml)[^>]*>/gi, '');
  // Strip triple backtick code fences (prevent markdown injection)
  clean = clean.replace(/```/g, "'''");
  return clean;
}

// ---------------------------------------------------------------------------
// Session Store (file-based, atomic writes)
// ---------------------------------------------------------------------------

/**
 * Load session store from disk.
 * @returns {Object} Map of userId -> { session_id, created, last_used }
 */
function loadSessions() {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      return JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
    }
  } catch (_e) {}
  return {};
}

/**
 * Save session store to disk (atomic write via tmp + rename).
 * @param {Object} sessions
 */
function saveSessions(sessions) {
  try {
    const dir = path.dirname(SESSIONS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = SESSIONS_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(sessions, null, 2), 'utf8');
    fs.renameSync(tmp, SESSIONS_FILE);
  } catch (_e) {}
}

/**
 * Get existing session ID for a user.
 * @param {number|string} userId
 * @returns {string|null}
 */
function getSessionId(userId) {
  const sessions = loadSessions();
  const entry = sessions[String(userId)];
  return (entry && entry.session_id) || null;
}

/**
 * Save session ID after query captures it from system/init message.
 * @param {number|string} userId
 * @param {string} sessionId
 */
function saveSessionId(userId, sessionId) {
  const sessions = loadSessions();
  const key = String(userId);
  const existing = sessions[key] || {};
  sessions[key] = {
    session_id: sessionId,
    created: existing.created || new Date().toISOString(),
    last_used: new Date().toISOString()
  };
  saveSessions(sessions);
}

/**
 * Clear session for a user (used by /newsession command).
 * @param {number|string} userId
 */
function clearSession(userId) {
  const sessions = loadSessions();
  delete sessions[String(userId)];
  saveSessions(sessions);
}

/**
 * Get session info for a user.
 * @param {number|string} userId
 * @returns {Object|null}
 */
function getSessionInfo(userId) {
  const sessions = loadSessions();
  return sessions[String(userId)] || null;
}

// ---------------------------------------------------------------------------
// SDK Query Execution
// ---------------------------------------------------------------------------

/**
 * Execute a query via Claude Agent SDK with streaming.
 *
 * @param {string} text - User message (will be sanitized)
 * @param {number|string} userId - Telegram user ID
 * @param {Object} bot - Grammy Bot instance (for typing actions)
 * @param {number} chatId - Telegram chat ID
 * @returns {Promise<{result: string, sessionId: string, cost: number, turns: number}>}
 */
async function executeQuery(text, userId, bot, chatId) {
  // Strip CLAUDECODE env to prevent nesting error
  delete process.env.CLAUDECODE;

  const { query } = require('@anthropic-ai/claude-agent-sdk');

  const sanitized = sanitizeInput(text);
  if (!sanitized) throw new Error('Empty input after sanitization');

  const existingSessionId = getSessionId(userId);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), QUERY_TIMEOUT_MS);

  // Send typing action periodically while query runs
  const typingInterval = setInterval(() => {
    bot.api.sendChatAction(chatId, 'typing').catch(() => {});
  }, TYPING_INTERVAL_MS);

  try {
    const options = {
      cwd: PROJECT_ROOT,
      model: 'opus',
      systemPrompt: 'You are M.A.R.V.I.S, the AI assistant of the MAIS+ Framework. '
        + 'Address the user as "Senor". British cadence. Calm. Precise. Dry wit permitted. '
        + 'Spanish (castellano) by default. You have full access to the MAIS+ project at '
        + PROJECT_ROOT + '. Read .claude/CLAUDE.md for framework context.',
      maxTurns: MAX_TURNS,
      allowedTools: ['Read', 'Write', 'Edit', 'Bash', 'Glob', 'Grep'],
      permissionMode: 'bypassPermissions',
      abortController: controller,
    };

    if (existingSessionId) {
      options.resume = existingSessionId;
    }

    let sessionId = existingSessionId;
    let resultText = '';
    let totalCost = 0;
    let numTurns = 0;

    for await (const message of query({ prompt: sanitized, options })) {
      if (message.type === 'system' && message.subtype === 'init') {
        sessionId = message.session_id;
        saveSessionId(userId, sessionId);
      }

      if (message.type === 'result') {
        resultText = message.result || '';
        totalCost = message.total_cost_usd || 0;
        numTurns = message.num_turns || 0;
      }
    }

    appendAuditLog({
      event: 'SDK_QUERY_OK',
      userId: String(userId),
      sessionId,
      turns: numTurns,
      cost: totalCost,
      promptLen: sanitized.length
    });

    return { result: resultText, sessionId, cost: totalCost, turns: numTurns };
  } catch (err) {
    appendAuditLog({
      event: 'SDK_QUERY_FAIL',
      userId: String(userId),
      error: String(err.message || err).substring(0, 300)
    });
    throw err;
  } finally {
    clearTimeout(timeout);
    clearInterval(typingInterval);
  }
}

// ---------------------------------------------------------------------------
// Telegram Response Delivery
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
      } catch (_e) {}
    }
  }

  // Send metadata footer
  const footer = '[' + meta.turns + ' turns | $' +
    (meta.cost || 0).toFixed(4) + ' | session: ' +
    (meta.sessionId || 'new').substring(0, 8) + '...]';
  try {
    await bot.api.sendMessage(chatId, footer);
  } catch (_e) {}
}

module.exports = {
  executeQuery,
  sanitizeInput,
  getSessionId,
  saveSessionId,
  clearSession,
  getSessionInfo,
  loadSessions,
  splitForTelegram,
  sendResultToTelegram,
  QUERY_TIMEOUT_MS,
  MAX_TURNS
};
