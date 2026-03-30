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
  RATE_LIMIT_MAX_CALLS,
  PII_FIELD_PATTERN,
  PII_VALUE_PREFIXES,
  DENY_READ_PATTERNS
} = require('../shared/constants');

// Rate limiting: max 25 tool calls per task session (MCP-SEQ-001)
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes: abandon eviction window
const SESSION_MAP_SWEEP_THRESHOLD = 100; // sweep when Map exceeds this size
const sessionCallCounts = new Map();
const PATH_LIKE_FIELDS = new Set([
  'path',
  'file',
  'cwd',
  'target',
  'index',
  'outputpath',
  'sourcepath',
  'sourcepaths',
  'yamlpath',
  'filepath'
]);

/**
 * Enforce rate limit for a session.
 * Increments call count; throws RateLimitError if limit is exceeded.
 *
 * @param {string} sessionId
 * @throws {McpError} MCP_ERR_011 when limit exceeded
 */
function enforceRateLimit(sessionId) {
  const now = Date.now();

  // Lazy eviction: sweep abandoned sessions when Map grows too large
  if (sessionCallCounts.size > SESSION_MAP_SWEEP_THRESHOLD) {
    for (const [key, entry] of sessionCallCounts.entries()) {
      const elapsed = now - entry.ts;
      if (elapsed > SESSION_TTL_MS) {
        sessionCallCounts.delete(key);
      }
    }
  }

  const existing = sessionCallCounts.get(sessionId);
  const sessionExpired = !existing || (now - existing.ts) > SESSION_TTL_MS;
  const count = sessionExpired ? 0 : existing.count;

  if (count >= RATE_LIMIT_MAX_CALLS) {
    throw createRateLimitError();
  }

  sessionCallCounts.set(sessionId, { count: count + 1, ts: now });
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
function redactPii(obj, _depth) {
  const depth = _depth || 0;
  if (depth > 10) {
    return '[DEPTH_LIMIT]';
  }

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
      return redactPii(item, depth + 1);
    });
  }

  const result = {};
  const keys = Object.keys(obj);

  for (const key of keys) {
    const value = obj[key];
    if (PII_FIELD_PATTERN.test(key)) {
      result[key] = '[REDACTED]';
    } else {
      result[key] = redactPii(value, depth + 1);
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
  let timer;

  const timeoutPromise = new Promise(function rejectOnTimeout(_resolve, reject) {
    timer = setTimeout(function fireTimeout() {
      reject(createTimeoutError());
    }, timeoutMs);

    // Ensure the timer does not prevent process exit
    if (timer.unref) {
      timer.unref();
    }
  });

  const fnPromise = Promise.resolve()
    .then(fn)
    .then(function clearOnSuccess(result) {
      clearTimeout(timer);
      return result;
    })
    .catch(function clearOnError(err) {
      clearTimeout(timer);
      throw err;
    });

  return Promise.race([fnPromise, timeoutPromise]);
}

/**
 * Calculate exponential backoff delay with full jitter (AWS pattern).
 * Returns a random value between 0 and the exponential backoff cap.
 *
 * @param {number} attempt - Attempt number (1-based)
 * @returns {number} Delay in milliseconds
 */
function calcBackoff(attempt) {
  const base = BACKOFF_MIN_MS * Math.pow(2, attempt - 1);
  const capped = Math.min(base, BACKOFF_MAX_MS);
  return Math.floor(Math.random() * capped);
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

  throw createRetryExhaustedError('Max retries exceeded', lastErr);
}

/**
 * Check if a serialized payload exceeds the given size limit.
 *
 * @param {any} data - Data to check
 * @param {number} maxKb - Limit in kilobytes
 * @returns {boolean} True if within limit
 */
function checkPayloadSize(data, maxKb) {
  let serialized;
  try {
    serialized = JSON.stringify(data);
  } catch (_err) {
    return false;
  }
  const sizeKb = Buffer.byteLength(serialized, 'utf8') / 1024;
  return sizeKb <= maxKb;
}

/**
 * Determine whether a field name should be treated as a filesystem path.
 *
 * @param {string} key
 * @returns {boolean}
 */
function isPathLikeField(key) {
  if (typeof key !== 'string') {
    return false;
  }
  return PATH_LIKE_FIELDS.has(key.toLowerCase());
}

/**
 * Recursively collect string values that live under path-like fields only.
 *
 * @param {any} obj
 * @param {number} depth
 * @param {string} currentKey
 * @returns {string[]}
 */
function collectPathLikeValues(obj, depth, currentKey) {
  if (depth > 5 || obj === null || obj === undefined) {
    return [];
  }

  if (typeof obj === 'string') {
    return isPathLikeField(currentKey) ? [obj] : [];
  }

  if (typeof obj !== 'object') {
    return [];
  }

  if (Array.isArray(obj)) {
    const nestedValues = [];
    for (let i = 0; i < obj.length; i++) {
      const nested = collectPathLikeValues(obj[i], depth + 1, currentKey);
      for (const value of nested) {
        nestedValues.push(value);
      }
    }
    return nestedValues;
  }

  const values = [];
  const keys = Object.keys(obj);

  for (const key of keys) {
    const nested = collectPathLikeValues(obj[key], depth + 1, key);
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
  const stringValues = collectPathLikeValues(args, 0, '');

  for (const value of stringValues) {
    for (const pattern of DENY_READ_PATTERNS) {
      if (pattern.test(value)) {
        throw createDenyReadError(value);
      }
    }
  }
}

module.exports = {
  generateTraceId,
  validateRequest,
  addTraceId,
  redactPii,
  withTimeout,
  checkPayloadSize,
  isRetryable,
  checkDenyRead,
  isPathLikeField,
  enforceRateLimit,
  resetRateLimit
};
