'use strict';
/**
 * MaisMcp - Shared Constants
 * Central configuration for the MAIS+ MCP Server.
 */

const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const VERSION = '1.0.0';
const REQUEST_TIMEOUT_MS = 60000;
const RELEASE_GATE_TIMEOUT_MS = 150000;
const SUBPROCESS_MAX_STDOUT_BYTES = 10 * 1024 * 1024;   // 10MB cap for subprocess stdout (PERF-P0-010)
const SUBPROCESS_TIMEOUT_MS = 30000;                      // 30s default for subprocess calls (TIMEOUT-P1-013)
const RAG_QUERY_TIMEOUT_MS = 120000;
const SERVER_START_TIMEOUT_MS = 30000;
const MAX_PAYLOAD_REQUEST_KB = 256;
const MAX_PAYLOAD_RESPONSE_KB = 2048;
const RETRY_MAX = 3;
const BACKOFF_MIN_MS = 200;
const BACKOFF_MAX_MS = 1500;
const RATE_LIMIT_MAX_CALLS = 25;
const PII_FIELD_PATTERN = /token|password|secret|key|credential|auth/i;
const PII_VALUE_PREFIXES = ['ghp_', 'ghc_', 'sk-', 'Bearer ', 'apikey', 'gho_', 'ghu_', 'xoxb-', 'xoxp-', 'npm_', 'AKIA', 'glpat-'];
const SHUTDOWN_TIMEOUT_MS = 3000;

const LOG_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'mais-mcp.log');

const MEMORY_SEARCH_MAX_RESULTS = 20;
const MEMORY_WRITE_MAX_CONTENT_LEN = 500;

const DENY_READ_PATTERNS = [
  /\.env$/,
  /secrets\//,
  /token/i,
  /\.pem$/,
  /\.key$/,
  /settings\.local\.json$/,
  /\.ssh[/\\]/i,
  /\.aws[/\\]/i,
  /\.azure[/\\]/i,
  /\.gcp[/\\]/i
];

module.exports = {
  VERSION,
  PROJECT_ROOT,
  REQUEST_TIMEOUT_MS,
  RELEASE_GATE_TIMEOUT_MS,
  RAG_QUERY_TIMEOUT_MS,
  SERVER_START_TIMEOUT_MS,
  MAX_PAYLOAD_REQUEST_KB,
  MAX_PAYLOAD_RESPONSE_KB,
  RETRY_MAX,
  BACKOFF_MIN_MS,
  BACKOFF_MAX_MS,
  RATE_LIMIT_MAX_CALLS,
  PII_FIELD_PATTERN,
  PII_VALUE_PREFIXES,
  SHUTDOWN_TIMEOUT_MS,
  LOG_DIR,
  LOG_FILE,
  MEMORY_SEARCH_MAX_RESULTS,
  MEMORY_WRITE_MAX_CONTENT_LEN,
  DENY_READ_PATTERNS,
  SUBPROCESS_MAX_STDOUT_BYTES,
  SUBPROCESS_TIMEOUT_MS
};
