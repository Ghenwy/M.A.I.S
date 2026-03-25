'use strict';
/**
 * MaisMcp - Server Middleware
 * Provides: validation, trace-id, PII redaction, timeout, retry, payload size check.
 */

const { validate } = require('../shared/validator');
const { createTimeoutError, createRetryExhaustedError, createDenyReadError, createRateLimitError, McpError } = require('../domain/errors');
const {
  REQUEST_TIMEOUT_MS,
  RETRY_MAX,
  BACKOFF_MIN_MS,
  BACKOFF_MAX_MS,
  DENY_READ_PATTERNS
} = require('../shared/constants');

// Rate limiting: max 25 tool calls per task session (MCP-SEQ-001)
const RATE_LIMIT_MAX_CALLS = 25;
const sessionCallCounts = new Map();

// PII field name patterns
const PII_FIELD_PATTERN = /token|password|secret|key|credential|auth/i;

// PII value prefix patterns (partial match)
const PII_VALUE_PREFIXES = ['ghp_', 'ghc_', 'sk-', 'Bearer ', 'apikey'];

/**
 * Enforce rate limit for a session.
 * Increments call count; throws RateLimitError if limit is exceeded.
 *
 * @param {string} sessionId
 * @throws {McpError} MCP_ERR_011 when limit exceeded
 */
function enforceRateLimit(sessionId) {
  const count = sessionCallCounts.get(sessionId) || 0;
  if (count >= RATE_LIMIT_MAX_CALLS) {
    throw createRateLimitError();
  }
  sessionCallCounts.set(sessionId, count + 1);
}

/**
 * Reset rate limit counter for a session (call on each initialize).
 *
 * @param {string} sessionId
 */
function resetRateLimit(sessionId) {
  sessionCallCounts.delete(sessionId);
}

/**
 * Generate a simple trace ID using timestamp + random base36.
 *
 * @returns {string}
 */
function generateTraceId() {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${ts}-${rand}`;
}

/**
 * Validate a tool call request using the JSON Schema validator.
 *
 * @param {string} toolName
 * @param {object} args
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateRequest(toolName, args) {
  return validate(toolName, 'request', args);
}

/**
 * Add a trace_id to an object if not already present.
 *
 * @param {object} req
 * @returns {object} Mutated req with trace_id added
 */
function addTraceId(req) {
  if (!req.trace_id) {
    req.trace_id = generateTraceId();
  }
  return req;
}

/**
 * Check if a string value looks like a PII/credential value.
 *
 * @param {string} value
 * @returns {boolean}
 */
function isPiiValue(value) {
  if (typeof value !== 'string') {
    return false;
  }
  for (const prefix of PII_VALUE_PREFIXES) {
    if (value.startsWith(prefix)) {
      return true;
    }
  }
  return false;
}

/**
 * Deep clone an object, replacing sensitive field values with [REDACTED].
 * Sensitive = field name matches PII_FIELD_PATTERN OR value matches PII_VALUE_PREFIXES.
 *
 * @param {any} obj
 * @returns {any}
 */
function redactPii(obj) {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj !== 'object') {
    if (isPiiValue(obj)) {
      return '[REDACTED]';
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(function redactItem(item) {
      return redactPii(item);
    });
  }

  const result = {};
  const keys = Object.keys(obj);

  for (const key of keys) {
    const value = obj[key];
    if (PII_FIELD_PATTERN.test(key)) {
      result[key] = '[REDACTED]';
    } else {
      result[key] = redactPii(value);
    }
  }

  return result;
}

/**
 * Wrap an async function with a timeout.
 * Rejects with McpError MCP_ERR_006 on timeout.
 *
 * @param {Function} fn - Async function to execute
 * @param {number} [ms] - Timeout in milliseconds
 * @returns {Promise<any>}
 */
function withTimeout(fn, ms) {
  const timeoutMs = ms || REQUEST_TIMEOUT_MS;

  const timeoutPromise = new Promise(function rejectOnTimeout(_resolve, reject) {
    const timer = setTimeout(function fireTimeout() {
      reject(createTimeoutError());
    }, timeoutMs);

    // Ensure the timer does not prevent process exit
    if (timer.unref) {
      timer.unref();
    }
  });

  return Promise.race([fn(), timeoutPromise]);
}

/**
 * Calculate exponential backoff delay with jitter.
 *
 * @param {number} attempt - Attempt number (1-based)
 * @returns {number} Delay in milliseconds
 */
function calcBackoff(attempt) {
  const base = BACKOFF_MIN_MS * Math.pow(2, attempt - 1);
  const capped = Math.min(base, BACKOFF_MAX_MS);
  const jitter = Math.random() * capped * 0.25;
  return Math.floor(capped + jitter);
}

/**
 * Determine whether an error is retryable.
 * ValidationError and ToolNotFound are NOT retryable.
 *
 * @param {Error} err
 * @returns {boolean}
 */
function isRetryable(err) {
  if (!(err instanceof McpError)) {
    return true;
  }
  const nonRetryable = ['MCP_ERR_004', 'MCP_ERR_002', 'MCP_ERR_005', 'MCP_ERR_009'];
  return !nonRetryable.includes(err.code);
}

/**
 * Wrap an async function with retry logic (exponential backoff + jitter).
 * Only retries on retryable errors.
 *
 * @param {Function} fn - Async function to execute
 * @param {number} [maxRetries] - Max retry attempts
 * @returns {Promise<any>}
 */
async function withRetry(fn, maxRetries) {
  const limit = maxRetries || RETRY_MAX;
  let lastErr;

  for (let attempt = 1; attempt <= limit; attempt++) {
    try {
      const result = await fn();
      return result;
    } catch (err) {
      lastErr = err;

      if (!isRetryable(err)) {
        throw err;
      }

      if (attempt < limit) {
        const delay = calcBackoff(attempt);
        await new Promise(function waitBackoff(resolve) {
          setTimeout(resolve, delay);
        });
      }
    }
  }

  throw createRetryExhaustedError();
}

/**
 * Check if a serialized payload exceeds the given size limit.
 *
 * @param {any} data - Data to check
 * @param {number} maxKb - Limit in kilobytes
 * @returns {boolean} True if within limit
 */
function checkPayloadSize(data, maxKb) {
  const serialized = JSON.stringify(data);
  const sizeKb = Buffer.byteLength(serialized, 'utf8') / 1024;
  return sizeKb <= maxKb;
}

/**
 * Recursively collect all string values from an args object.
 *
 * @param {any} obj
 * @param {number} depth
 * @returns {string[]}
 */
function collectStringValues(obj, depth) {
  if (depth > 5 || obj === null || obj === undefined) {
    return [];
  }

  if (typeof obj === 'string') {
    return [obj];
  }

  if (typeof obj !== 'object') {
    return [];
  }

  const values = [];
  const keys = Object.keys(obj);

  for (const key of keys) {
    const nested = collectStringValues(obj[key], depth + 1);
    for (const v of nested) {
      values.push(v);
    }
  }

  return values;
}

/**
 * Check tool args for deny-read path violations.
 * Throws McpError MCP_ERR_005 if any string arg matches a deny-read pattern.
 *
 * Deny-read patterns: .env, secrets/**, *token*, *.pem, *.key, .ssh, .aws, .azure, .gcp, settings.local.json
 *
 * @param {string} toolName
 * @param {object} args
 * @throws {McpError} MCP_ERR_005 on violation
 */
function checkDenyRead(toolName, args) {
  const stringValues = collectStringValues(args, 0);

  for (const value of stringValues) {
    for (const pattern of DENY_READ_PATTERNS) {
      if (pattern.test(value)) {
        throw createDenyReadError(value);
      }
    }

    // Additional path patterns not already in DENY_READ_PATTERNS
    if (/\.ssh[/\\]/i.test(value) ||
        /\.aws[/\\]/i.test(value) ||
        /\.azure[/\\]/i.test(value) ||
        /\.gcp[/\\]/i.test(value)) {
      throw createDenyReadError(value);
    }
  }
}

module.exports = {
  generateTraceId,
  validateRequest,
  addTraceId,
  redactPii,
  withTimeout,
  withRetry,
  checkPayloadSize,
  isRetryable,
  checkDenyRead,
  enforceRateLimit,
  resetRateLimit
};
