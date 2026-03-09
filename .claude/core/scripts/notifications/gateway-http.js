'use strict';
/** @owner mais_ops_docs_one */
/**
 * MAIS+ Gateway HTTP - Local REST API for session portability
 *
 * Provides localhost HTTP/HTTPS access to the shared Gateway session.
 * Follows dashboard-server.js patterns (CORS, SSE, graceful shutdown).
 *
 * Security (v1.1.0):
 *   - API Key authentication via X-API-Key header (SEC-001)
 *   - TLS/HTTPS with auto-generated self-signed certs (SEC-006)
 *   - /health exempt from auth (liveness probe)
 *
 * Routes:
 *   POST /api/query       - Submit message to Gateway
 *   GET  /api/session      - Current session info + queue status
 *   POST /api/newsession   - Clear session, start fresh
 *   GET  /health           - Liveness check (no auth required)
 *   GET  /events           - SSE stream (query lifecycle events)
 *
 * @module gateway-http
 * @version 1.2.1
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const pino = require('pino');
const { appendAuditLog } = require('./bot-security');

const logger = pino({ name: 'gateway-http', level: 'info' });

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const TLS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'bot-ipc', 'tls');
const TLS_KEY = path.join(TLS_DIR, 'gateway.key');
const TLS_CERT = path.join(TLS_DIR, 'gateway.crt');

// ---------------------------------------------------------------------------
// TLS Certificate Management (SEC-006)
// ---------------------------------------------------------------------------

/**
 * Generate self-signed TLS certificate for localhost using openssl.
 * Certificates are valid for 365 days, RSA 2048-bit.
 * Stored in .claude/Framework/temp/bot-ipc/tls/ with 600 permissions.
 *
 * @returns {boolean} true if certs exist or were created successfully
 */
function ensureTLSCerts() {
  try {
    if (fs.existsSync(TLS_KEY) && fs.existsSync(TLS_CERT)) return true;

    if (!fs.existsSync(TLS_DIR)) {
      fs.mkdirSync(TLS_DIR, { recursive: true, mode: 0o700 });
    }

    const { execSync } = require('child_process');
    execSync(
      `openssl req -x509 -newkey rsa:2048 -keyout "${TLS_KEY}" -out "${TLS_CERT}" ` +
      `-days 365 -nodes -subj "/CN=localhost/O=MAIS-Gateway" 2>/dev/null`,
      { timeout: 10000 }
    );

    // SEC-003: Restrict file permissions
    fs.chmodSync(TLS_KEY, 0o600);
    fs.chmodSync(TLS_CERT, 0o600);

    logger.info({ dir: TLS_DIR }, 'TLS certificates generated');
    return true;
  } catch (err) {
    logger.warn({ err: err.message }, 'TLS cert generation failed, falling back to HTTP');
    return false;
  }
}

/**
 * Load TLS options for https.createServer().
 * @returns {{key: Buffer, cert: Buffer}|null}
 */
function loadTLSOptions() {
  try {
    return {
      key: fs.readFileSync(TLS_KEY),
      cert: fs.readFileSync(TLS_CERT)
    };
  } catch (_e) {
    return null;
  }
}

// ---------------------------------------------------------------------------
// SSE Client Management
// ---------------------------------------------------------------------------

const sseClients = new Set();

/**
 * Broadcast an event to all connected SSE clients.
 * @param {string} event - Event name (query_start, query_complete, query_error)
 * @param {Object} data - Event payload
 */
function broadcastSSE(event, data) {
  const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(message);
    } catch (_e) {
      sseClients.delete(client);
    }
  }
}

// ---------------------------------------------------------------------------
// HTTP Helpers
// ---------------------------------------------------------------------------

/** @param {http.IncomingMessage} req @returns {Promise<Object>} */
function parseBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 8192) { reject(new Error('Body too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (_e) { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

/** @param {http.ServerResponse} res @param {number} status @param {Object} data */
function jsonResponse(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': 'http://localhost',
    'Cache-Control': 'no-cache'
  });
  res.end(body);
}

// ---------------------------------------------------------------------------
// API Key Authentication (SEC-001)
// ---------------------------------------------------------------------------

/**
 * Validate X-API-Key header against configured gateway_api_key.
 * Returns true if valid, false if rejected.
 *
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 * @param {string} apiKey - Expected API key from config
 * @returns {boolean} true if authenticated
 */
function validateApiKey(req, res, apiKey) {
  if (!apiKey) return true; // No key configured = auth disabled (backward compat)
  const provided = req.headers['x-api-key'];
  if (!provided || provided !== apiKey) {
    appendAuditLog({
      event: 'HTTP_AUTH_DENIED',
      ip: req.socket.remoteAddress,
      route: req.url,
      method: req.method
    });
    jsonResponse(res, 401, { error: 'Unauthorized: invalid or missing X-API-Key' });
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Route Handlers (T-28: extracted from createGatewayServer closure)
// ---------------------------------------------------------------------------

/** GET /api/session - Current session info + queue status */
function handleSession(res, deps) {
  const session = deps.getGatewaySessionInfo();
  const queue = deps.getQueueStatus();
  jsonResponse(res, 200, { session: session || null, queue });
}

/** POST /api/newsession - Clear session, start fresh */
function handleNewSession(res, deps) {
  deps.clearGatewaySession();
  jsonResponse(res, 200, { cleared: true });
}

/** POST /api/query - Submit message to Gateway */
async function handleQuery(req, res, deps) {
  let body;
  try { body = await parseBody(req); } catch (e) {
    jsonResponse(res, 400, { error: e.message });
    return;
  }
  if (!body.text || typeof body.text !== 'string' || !body.text.trim()) {
    jsonResponse(res, 400, { error: 'Missing or empty "text" field' });
    return;
  }

  broadcastSSE('query_start', { channel: 'http', ts: new Date().toISOString() });

  try {
    const { result, sessionId, cost, turns } = await deps.executeQuery(body.text, 'http', {
      sendTyping: () => {},
      sendResult: () => {},
      sendError: () => {}
    });
    broadcastSSE('query_complete', { channel: 'http', turns, cost, ts: new Date().toISOString() });
    jsonResponse(res, 200, { result, sessionId, cost, turns });
  } catch (err) {
    broadcastSSE('query_error', { channel: 'http', error: String(err.message || err).substring(0, 300), ts: new Date().toISOString() });
    jsonResponse(res, 500, { error: String(err.message || err).substring(0, 300) });
  }
}

/** GET /events - SSE stream (query lifecycle events) */
function handleEvents(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': 'http://localhost'
  });
  sseClients.add(res);
  res.write(`event: connected\ndata: {"ts":"${new Date().toISOString()}"}\n\n`);
  req.on('close', () => sseClients.delete(res));
  req.on('error', () => sseClients.delete(res));
}

/**
 * Handle CORS preflight OPTIONS requests.
 * @param {http.ServerResponse} res - HTTP response object
 */
function handleCors(res) {
  res.writeHead(200, {
    'Access-Control-Allow-Origin': 'http://localhost',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
    'Access-Control-Max-Age': '3600'
  });
  res.end();
}

// ---------------------------------------------------------------------------
// Server Factory
// ---------------------------------------------------------------------------

/**
 * Create and start the Gateway HTTP/HTTPS server.
 *
 * @param {Object} gatewayCfg - Gateway config from getGatewayConfig()
 * @param {Object} deps - Injected dependencies
 * @param {Function} deps.executeQuery - sdk-bridge executeQuery(text, channel, typingTarget)
 * @param {Function} deps.getGatewaySessionInfo - Returns session info or null
 * @param {Function} deps.clearGatewaySession - Clears the global session
 * @param {Function} deps.getQueueStatus - Returns mutex queue status
 * @returns {{server: http.Server, close: Function, broadcastSSE: Function}}
 */
function createGatewayServer(gatewayCfg, deps) {
  const port = gatewayCfg.local_port || 3334;
  const apiKey = gatewayCfg.gateway_api_key || '';
  const tlsEnabled = gatewayCfg.tls_enabled !== false;

  const requestHandler = async (req, res) => {
    const parsed = new URL(req.url, `http://localhost:${port}`);
    const route = parsed.pathname;
    const method = req.method;

    // CORS preflight (no auth needed)
    if (method === 'OPTIONS') {
      handleCors(res);
      return;
    }

    // /health exempt from auth (liveness probe)
    if (method === 'GET' && route === '/health') {
      jsonResponse(res, 200, { status: 'ok' });
      return;
    }

    // SEC-001: API Key authentication for all other routes
    if (!validateApiKey(req, res, apiKey)) return;

    // Route dispatch using table pattern (CCN reduction)
    const ROUTES = {
      'GET:/api/session':    () => handleSession(res, deps),
      'POST:/api/newsession': () => handleNewSession(res, deps),
      'POST:/api/query':     () => handleQuery(req, res, deps),
      'GET:/events':         () => handleEvents(req, res)
    };

    const routeKey = `${method}:${route}`;
    const handler = ROUTES[routeKey];
    if (handler) {
      await handler();
      return;
    }

    jsonResponse(res, 404, { error: 'Not found' });
  };

  // TLS/HTTPS setup (SEC-006)
  let server;
  let protocol = 'http';

  if (tlsEnabled && ensureTLSCerts()) {
    const tlsOpts = loadTLSOptions();
    if (tlsOpts) {
      server = https.createServer(tlsOpts, requestHandler);
      server._tlsActive = true;
      protocol = 'https';
    } else {
      server = http.createServer(requestHandler);
      server._tlsActive = false;
    }
  } else {
    server = http.createServer(requestHandler);
    server._tlsActive = false;
  }

  server.setTimeout(30000);

  server.listen(port, '127.0.0.1', () => {
    logger.info({ protocol: protocol.toUpperCase(), port }, 'Gateway server listening on %s://127.0.0.1:%d', protocol, port);
    if (apiKey) {
      logger.info('API Key authentication: ENABLED');
    } else {
      logger.info('API Key authentication: DISABLED (no gateway_api_key configured)');
    }
  });

  server.on('error', (err) => {
    logger.error({ err: err.message }, 'Gateway server error');
  });

  function close() {
    for (const client of sseClients) {
      try {
        client.end();
      } catch (_e) { /* intentional: client may already be closed */ }
    }
    sseClients.clear();
    return new Promise(resolve => server.close(resolve));
  }

  return { server, close, broadcastSSE };
}

module.exports = { createGatewayServer, broadcastSSE };
