'use strict';
/** @owner mais_ops_docs_one */
/**
 * MAIS+ Bot Security - Authentication, tokens, rate limiting and audit
 *
 * Implements security layer for Telegram bot:
 * - User whitelist authentication (from.id check)
 * - Confirmation tokens with TTL and anti-replay
 * - Append-only audit log (JSONL)
 * - Command cooldowns per user
 * - Rate limiter factory for @grammyjs/ratelimiter
 *
 * SC-001 to SC-011 compliant.
 *
 * @module bot-security
 * @version 1.0.0
 */
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { limit } = require('@grammyjs/ratelimiter');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const AUDIT_FILE = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'bot-ipc', 'bot-audit.jsonl');

/** Map<token, {action, params, ts}> - in-memory store for confirmation tokens */
const _confirmTokens = new Map();

/** Map<"userId:command", lastUsedTs> - cooldown tracker */
const _cooldowns = new Map();

/**
 * Create grammy auth middleware that validates ctx.from.id against whitelist.
 * Silent drop (no reply) for unauthorized users (SC-001, SC-002).
 *
 * @param {number[]} authorizedUsers - Array of authorized Telegram user IDs
 * @returns {Function} grammy middleware
 */
function createAuthMiddleware(authorizedUsers) {
  const allowed = new Set(authorizedUsers.map(Number));

  return async function authMiddleware(ctx, next) {
    const userId = ctx.from && ctx.from.id;
    if (!userId) return;
    if (ctx.from.is_bot) return;
    if (!allowed.has(userId)) {
      appendAuditLog({ event: 'AUTH_DENIED', userId, text: (ctx.message && ctx.message.text) || '' });
      return; // SC-001: silent drop
    }
    await next();
  };
}

/**
 * Generate a single-use confirmation token for an action.
 * Stores token with action, params and timestamp for TTL validation.
 *
 * @param {string} action - Action identifier (e.g. 'stop', 'approve')
 * @param {Object} params - Action parameters
 * @returns {string} hex token (32 chars)
 */
function generateConfirmToken(action, params) {
  const token = crypto.randomBytes(16).toString('hex'); // SC-002
  _confirmTokens.set(token, { action, params, ts: Date.now() });
  return token;
}

/**
 * Validate a confirmation token. Single-use: token is deleted after validation.
 * Returns null if token is expired (>TTL), not found, or userId does not match initiator.
 *
 * @param {string} token - Token to validate
 * @param {number} ttlMs - Time-to-live in milliseconds (SC-003)
 * @param {number} [expectedUserId] - User ID that must match the initiator (SC-011 same-user check).
 *   If provided and entry.params.userId is set, they must match to prevent privilege escalation.
 * @returns {{action: string, params: Object}|null}
 */
function validateConfirmToken(token, ttlMs, expectedUserId) {
  const entry = _confirmTokens.get(token);
  if (!entry) return null;
  _confirmTokens.delete(token); // SC-003: single-use + anti-replay
  if (Date.now() - entry.ts > ttlMs) return null;
  // BUG-002 fix: SC-011 same-user validation - user confirming must be the initiator.
  // Only enforce when expectedUserId is supplied and the stored entry has a userId.
  if (expectedUserId !== undefined && entry.params && entry.params.userId !== undefined) {
    if (entry.params.userId !== expectedUserId) return null;
  }
  return { action: entry.action, params: entry.params };
}

/**
 * Remove all tokens that have exceeded their TTL from the in-memory store.
 * Should be called periodically (every 5 minutes) to prevent memory growth.
 *
 * @param {number} ttlMs - Time-to-live in milliseconds
 */
function cleanExpiredTokens(ttlMs) {
  const now = Date.now();
  for (const [token, entry] of _confirmTokens.entries()) {
    if (now - entry.ts > ttlMs) {
      _confirmTokens.delete(token);
    }
  }
}

/**
 * Append an entry to the audit log (JSONL, append-only).
 * Silently ignores write errors to avoid crashing the bot.
 * SC-004: audit trail for all critical actions.
 *
 * @param {Object} entry - Audit entry data (event, userId, etc.)
 */
const MAX_AUDIT_SIZE = 5 * 1024 * 1024; // SEC-009: 5MB rotation limit

function appendAuditLog(entry) {
  try {
    const line = JSON.stringify(Object.assign({}, entry, { ts: new Date().toISOString() })) + '\n';
    // SEC-009: Rotate if over limit to prevent unbounded growth
    try {
      const stat = fs.statSync(AUDIT_FILE);
      if (stat.size > MAX_AUDIT_SIZE) {
        const rotated = AUDIT_FILE + '.1';
        try { fs.unlinkSync(rotated); } catch (_re) { /* intentional: log rotation cleanup */ }
        fs.renameSync(AUDIT_FILE, rotated);
      }
    } catch (_se) { /* intentional: file may not exist yet */ }
    fs.appendFileSync(AUDIT_FILE, line, { encoding: 'utf8', mode: 0o600 });
  } catch (_e) {
    // Silent: audit failures must not crash the bot
  }
}

/**
 * Create rate limiter configuration for @grammyjs/ratelimiter.
 * SC-005: 3 requests per 2-second window per user.
 *
 * @param {number} [requests=3] - Max requests per window
 * @param {number} [windowMs=2000] - Window in milliseconds
 * @returns {Function} grammy middleware from limit()
 */
function createRateLimiter(requests, windowMs) {
  const maxReqs = typeof requests === 'number' ? requests : 3;
  const timeFrame = typeof windowMs === 'number' ? windowMs : 2000;
  // BUG-001 fix: do NOT pass storageClient: undefined - let ratelimiter use its built-in MEMORY_STORE.
  // Passing undefined overrides the default 'MEMORY_STORE' value, causing RedisStore(undefined)
  // crash on first request.
  return limit({
    timeFrame,
    limit: maxReqs,
    onLimitExceeded: async (ctx) => {
      if (ctx.callbackQuery) {
        await ctx.answerCallbackQuery({ text: 'Demasiadas solicitudes. Espera un momento.', show_alert: false });
      }
    }
  });
}

/**
 * Check if a command is in cooldown for a given user.
 * SC-006: command-level cooldown to prevent spam.
 *
 * @param {number} userId - Telegram user ID
 * @param {string} command - Command name (e.g. 'status', 'stop')
 * @param {number} cooldownMs - Cooldown in milliseconds
 * @returns {boolean} true if in cooldown (should block), false if allowed
 */
function checkCooldown(userId, command, cooldownMs) {
  const key = `${userId}:${command}`;
  const last = _cooldowns.get(key);
  const now = Date.now();
  if (last && (now - last) < cooldownMs) {
    return true; // in cooldown
  }
  _cooldowns.set(key, now);
  return false; // allowed
}

module.exports = {
  createAuthMiddleware,
  generateConfirmToken,
  validateConfirmToken,
  cleanExpiredTokens,
  appendAuditLog,
  createRateLimiter,
  checkCooldown
};
