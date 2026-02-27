/**
 * MAIS+ Gateway HTTP - Local REST API for session portability
 *
 * Provides localhost HTTP access to the shared Gateway session.
 * Follows dashboard-server.js patterns (CORS, SSE, graceful shutdown).
 *
 * Routes:
 *   POST /api/query       - Submit message to Gateway
 *   GET  /api/session      - Current session info + queue status
 *   POST /api/newsession   - Clear session, start fresh
 *   GET  /health           - Liveness check
 *   GET  /events           - SSE stream (query lifecycle events)
 *
 * @module gateway-http
 * @version 1.0.0
 */
'use strict';

const http = require('http');
const { URL } = require('url');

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
    try { client.write(message); } catch (_e) { sseClients.delete(client); }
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
// Server Factory
// ---------------------------------------------------------------------------

/**
 * Create and start the Gateway HTTP server.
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
  const { executeQuery, getGatewaySessionInfo, clearGatewaySession, getQueueStatus } = deps;
  const port = gatewayCfg.local_port || 3334;

  const server = http.createServer(async (req, res) => {
    const parsed = new URL(req.url, `http://localhost:${port}`);
    const route = parsed.pathname;

    // CORS preflight
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': 'http://localhost',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      });
      res.end();
      return;
    }

    // --- Routes ---

    if (req.method === 'GET' && route === '/health') {
      const session = getGatewaySessionInfo();
      jsonResponse(res, 200, { status: 'ok', gateway: true, session_active: !!session });
      return;
    }

    if (req.method === 'GET' && route === '/api/session') {
      const session = getGatewaySessionInfo();
      const queue = getQueueStatus();
      jsonResponse(res, 200, { session: session || null, queue });
      return;
    }

    if (req.method === 'POST' && route === '/api/newsession') {
      clearGatewaySession();
      jsonResponse(res, 200, { cleared: true });
      return;
    }

    if (req.method === 'POST' && route === '/api/query') {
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

      const typingTarget = {
        sendTyping: () => {},  // HTTP has no typing indicator
        sendResult: (result, meta) => {
          broadcastSSE('query_complete', { channel: 'http', turns: meta.turns, cost: meta.cost, ts: new Date().toISOString() });
          jsonResponse(res, 200, { result, sessionId: meta.sessionId, cost: meta.cost, turns: meta.turns });
        },
        sendError: (errMsg) => {
          broadcastSSE('query_error', { channel: 'http', error: errMsg, ts: new Date().toISOString() });
          jsonResponse(res, 500, { error: errMsg });
        }
      };

      try {
        const { result, sessionId, cost, turns } = await executeQuery(body.text, 'http', typingTarget);
        // sendResult already called inside executeQuery via typingTarget? No - we return here.
        // executeQuery returns the result; we send via jsonResponse directly.
        broadcastSSE('query_complete', { channel: 'http', turns, cost, ts: new Date().toISOString() });
        jsonResponse(res, 200, { result, sessionId, cost, turns });
      } catch (err) {
        broadcastSSE('query_error', { channel: 'http', error: String(err.message || err).substring(0, 300), ts: new Date().toISOString() });
        jsonResponse(res, 500, { error: String(err.message || err).substring(0, 300) });
      }
      return;
    }

    if (req.method === 'GET' && route === '/events') {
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
      return;
    }

    // 404 fallback
    jsonResponse(res, 404, { error: 'Not found' });
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`[Gateway] HTTP server listening on http://127.0.0.1:${port}`);
  });

  server.on('error', (err) => {
    console.error(`[Gateway] HTTP server error: ${err.message}`);
  });

  function close() {
    for (const client of sseClients) { try { client.end(); } catch (_e) {} }
    sseClients.clear();
    return new Promise(resolve => server.close(resolve));
  }

  return { server, close, broadcastSSE };
}

module.exports = { createGatewayServer, broadcastSSE };
