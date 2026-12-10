'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Telegram Adapter - Transport layer via grammY
 *
 * TelegramAdapter: real Telegram Bot API via grammY + auto-retry for 429
 * ConsoleAdapter: development logging (NODE_ENV=development)
 * FileAdapter: writes to .claude/Framework/temp/notifications-mock.log
 *
 * ALL send() methods NEVER throw - graceful degradation via try/catch
 *
 * @module telegram-adapter
 * @version 1.0.2
 */

const path = require('path');
const fs = require('fs');
const { Bot } = require('grammy');
const { autoRetry } = require('@grammyjs/auto-retry');
const pino = require('pino');

const logger = pino({ name: 'telegram-adapter', level: 'info' });

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const MOCK_LOG_PATH = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'notifications-mock.log');

const API_TIMEOUT_SECONDS = 30;

// auto-retry defaults retry network failures forever (backoff up to 1h), so
// send() never settled with Telegram unreachable. Only a 429 or a 5xx is
// retried, and only a bounded number of times: sendMessage is not idempotent.
const RETRY_POLICY = Object.freeze({
  maxRetryAttempts: 3,
  maxDelaySeconds: 30,
  rethrowHttpErrors: true
});

// Token bucket state for rate limiting (25 msg/s - safety margin under 30 msg/s limit)
const RATE_LIMIT = { max: 25, tokens: 25, last: Date.now() };

/**
 * @owner mais_ops_docs_one
 * Refill token bucket based on elapsed time.
 */
function refillBucket() {
  const now = Date.now();
  const elapsed = (now - RATE_LIMIT.last) / 1000;
  RATE_LIMIT.tokens = Math.min(RATE_LIMIT.max, RATE_LIMIT.tokens + elapsed * RATE_LIMIT.max);
  RATE_LIMIT.last = now;
}

/**
 * @owner mais_ops_docs_one
 * Consume one token. Returns true if allowed, false if rate limited.
 *
 * @returns {boolean}
 */
function consumeToken() {
  refillBucket();
  if (RATE_LIMIT.tokens >= 1) {
    RATE_LIMIT.tokens -= 1;
    return true;
  }
  return false;
}

/**
 * @owner mais_ops_docs_one
 * TelegramAdapter - Sends HTML messages to Telegram via grammY Bot API.
 * Uses auto-retry plugin to handle 429 rate limits automatically.
 */
class TelegramAdapter {
  /**
   * @param {Object} config - Config object from notification-config.js
   * @param {Object} [clientOverrides] - grammY ApiClientOptions overrides (e.g. a fetch double in tests)
   */
  constructor(config, clientOverrides) {
    this.config = config || {};
    this._clientOverrides = clientOverrides || {};
    this._bot = null;
    this._init();
  }

  _init() {
    try {
      if (this.config.bot_token) {
        const clientOptions = { timeoutSeconds: API_TIMEOUT_SECONDS, ...this._clientOverrides };
        const retryTransformer = autoRetry(RETRY_POLICY);
        this._bot = new Bot(this.config.bot_token, { client: clientOptions });
        this._bot.api.config.use(retryTransformer);
      }
    } catch (err) {
      logger.error({ err: err.message }, 'TelegramAdapter init failed');
      this._bot = null;
    }
  }

  /**
   * Send an HTML message to the configured chat.
   * NEVER throws - returns false on any failure.
   *
   * @param {string} htmlMessage
   * @returns {Promise<boolean>}
   */
  async send(htmlMessage) {
    try {
      if (!this._bot || !this.config.chat_id) {
        logger.warn('TelegramAdapter: bot not initialized or chat_id missing');
        return false;
      }
      if (!consumeToken()) {
        logger.warn('TelegramAdapter: rate limit reached, dropping message');
        return false;
      }
      await this._bot.api.sendMessage(this.config.chat_id, htmlMessage, { parse_mode: 'HTML' });
      return true;
    } catch (err) {
      logger.error({ err: err.message }, 'TelegramAdapter.send failed');
      return false;
    }
  }
}

/**
 * @owner mais_ops_docs_one
 * ConsoleAdapter - Development adapter that logs messages to console.
 * Only meaningful in NODE_ENV=development.
 */
class ConsoleAdapter {
  /**
   * Send message to console output.
   * NEVER throws.
   *
   * @param {string} htmlMessage
   * @returns {Promise<boolean>}
   */
  async send(htmlMessage) {
    try {
      logger.info({ adapter: 'console', msg: htmlMessage }, '[NOTIF] Console delivery');
      return true;
    } catch (err) {
      return false;
    }
  }
}

/**
 * @owner mais_ops_docs_one
 * FileAdapter - Writes messages to .claude/Framework/temp/notifications-mock.log
 * Used in CI environments and smoke tests.
 */
class FileAdapter {
  /**
   * Write message as JSON line to mock log file.
   * NEVER throws.
   *
   * @param {string} htmlMessage
   * @returns {Promise<boolean>}
   */
  async send(htmlMessage) {
    try {
      const dir = path.dirname(MOCK_LOG_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const entry = JSON.stringify({ ts: new Date().toISOString(), msg: htmlMessage }) + '\n';
      fs.appendFileSync(MOCK_LOG_PATH, entry, 'utf8');
      return true;
    } catch (err) {
      logger.error({ err: err.message }, 'FileAdapter.send failed');
      return false;
    }
  }
}

module.exports = { TelegramAdapter, ConsoleAdapter, FileAdapter };
