'use strict';
/**
 * MaisMcp - NDJSON Logger
 * Writes structured logs to LOG_FILE. No console.log output.
 * Silent fallback if file system is unavailable.
 */

const fs = require('fs');
const path = require('path');
const { LOG_DIR, LOG_FILE, VERSION } = require('./constants');

let _dirEnsured = false;

function ensureLogDir() {
  if (_dirEnsured) {
    return;
  }
  try {
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }
    _dirEnsured = true;
  } catch (_err) {
    // Fallback: cannot create dir -- logs will be silently dropped
  }
}

/**
 * Write a structured NDJSON log entry.
 *
 * @param {string} level - 'info' | 'warn' | 'error' | 'debug'
 * @param {string} message - Human-readable message
 * @param {object} meta - Additional context fields (trace_id, etc.)
 */
function log(level, message, meta) {
  ensureLogDir();

  const safeMeta = meta || {};
  const entry = {
    timestamp_utc: new Date().toISOString(),
    level,
    service: 'mais-mcp',
    version: VERSION,
    trace_id: safeMeta.trace_id || 'unset',
    message
  };

  // Merge extra meta fields (excluding trace_id already added)
  const metaKeys = Object.keys(safeMeta);
  for (const key of metaKeys) {
    if (key !== 'trace_id') {
      entry[key] = safeMeta[key];
    }
  }

  const line = JSON.stringify(entry) + '\n';

  try {
    fs.appendFileSync(LOG_FILE, line, 'utf8');
  } catch (_err) {
    // Silent fallback -- never crash the server on log failure
  }
}

function info(message, meta) {
  log('info', message, meta);
}

function warn(message, meta) {
  log('warn', message, meta);
}

function error(message, meta) {
  log('error', message, meta);
}

function debug(message, meta) {
  log('debug', message, meta);
}

module.exports = { log, info, warn, error, debug };
