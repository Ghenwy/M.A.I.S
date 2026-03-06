'use strict';
/**
 * webhook-server.js -- MAIS+ GitHub Webhook Receiver.
 *
 * Express-free HTTP server using Node.js built-in `http` module.
 * Handles POST /webhook only; everything else -> 404.
 *
 * Security:
 *   - HMAC-SHA256 verification via X-Hub-Signature-256 header
 *   - Kill switch: MAIS_GITHUB_AGENTS_DISABLED blocks processing (503)
 *   - Duplicate delivery detection (in-memory Set)
 *
 * AP-BACK-002: body collection timeout 10s.
 * SEC-TOKEN-001: no secret values in logs.
 */

const http = require('http');
const crypto = require('crypto');
const { routeEvent, deduplicateDelivery } = require('./webhook-router');
const safetyGuard = require('./safety-guard');

// ============================================================
// MODULE-LEVEL STATE
// ============================================================

const DEFAULT_PORT = 9876;
const BODY_TIMEOUT_MS = 10000;

// Delivery deduplication set — in-memory, reset on restart
const seenDeliveries = new Set();

// ============================================================
// HMAC VERIFICATION
// ============================================================

/**
 * Verify an X-Hub-Signature-256 value against a raw payload.
 *
 * @param {Buffer|string} payload - Raw request body
 * @param {string} signature      - "sha256=<hex>" from X-Hub-Signature-256 header
 * @param {string} secret         - Webhook secret string
 * @returns {boolean} true if valid, false on mismatch or any error
 */
function verifyHMAC(payload, signature, secret) {
  try {
    if (!signature || !secret) return false;

    const prefix = 'sha256=';
    if (!signature.startsWith(prefix)) return false;

    const givenHash = signature.slice(prefix.length);

    const hmac = crypto.createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    // Constant-time comparison to prevent timing attacks
    const a = Buffer.from(hmac, 'hex');
    const b = Buffer.from(givenHash, 'hex');

    if (a.length !== b.length) return false;

    return crypto.timingSafeEqual(a, b);
  } catch (_) {
    return false;
  }
}

// ============================================================
// BODY PARSING
// ============================================================

/**
 * Collect the full request body with a hard timeout.
 *
 * @param {http.IncomingMessage} req
 * @returns {Promise<{body: Buffer, json: object|null}>}
 */
function parseWebhookBody(req) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let timedOut = false;

    const timer = setTimeout(function () {
      timedOut = true;
      req.destroy(new Error('Body read timeout after 10s'));
      reject(new Error('Webhook body read timeout'));
    }, BODY_TIMEOUT_MS);

    req.on('data', function (chunk) {
      chunks.push(chunk);
    });

    req.on('end', function () {
      if (timedOut) return;
      clearTimeout(timer);

      const body = Buffer.concat(chunks);
      let json = null;
      try {
        json = JSON.parse(body.toString('utf8'));
      } catch (_) {
        json = null;
      }
      resolve({ body: body, json: json });
    });

    req.on('error', function (err) {
      if (timedOut) return;
      clearTimeout(timer);
      reject(err);
    });
  });
}

// ============================================================
// RESPONSE HELPERS
// ============================================================

/**
 * Send a JSON response.
 *
 * @param {http.ServerResponse} res
 * @param {number} statusCode
 * @param {object} payload
 */
function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

// ============================================================
// REQUEST HANDLER
// ============================================================

/**
 * Handle a single incoming request.
 *
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 * @param {object} opts - Server options (secret, onEvent)
 */
async function handleRequest(req, res, opts) {
  // Route: only POST /webhook
  if (req.method !== 'POST' || req.url !== '/webhook') {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  let parsed;
  try {
    parsed = await parseWebhookBody(req);
  } catch (err) {
    sendJson(res, 400, { error: 'Failed to read body', detail: err.message });
    return;
  }

  const { body, json } = parsed;

  // HMAC verification (only when secret is configured)
  if (opts.secret) {
    const sig = req.headers['x-hub-signature-256'] || '';
    if (!verifyHMAC(body, sig, opts.secret)) {
      sendJson(res, 401, { error: 'Invalid signature' });
      return;
    }
  }

  // Kill switch
  if (safetyGuard.isKillSwitchActive()) {
    sendJson(res, 503, { blocked: true });
    return;
  }

  // Deduplication
  const deliveryId = req.headers['x-github-delivery'] || '';
  if (deliveryId && deduplicateDelivery(deliveryId, seenDeliveries)) {
    sendJson(res, 200, { duplicate: true });
    return;
  }

  // Event routing
  const eventType = req.headers['x-github-event'] || '';
  const action = (json && json.action) ? json.action : undefined;
  const route = routeEvent(eventType, action);

  // Audit log
  safetyGuard.auditLog({
    event: 'webhook',
    deliveryId: deliveryId,
    eventType: eventType,
    action: action,
    route: route,
    ts: new Date().toISOString()
  });

  // Callback
  if (typeof opts.onEvent === 'function' && route) {
    try {
      opts.onEvent(route, json);
    } catch (cbErr) {
      console.error('[webhook-server] onEvent callback error:', cbErr.message);
    }
  }

  sendJson(res, 200, {
    received: true,
    event: eventType,
    route: route || null
  });
}

// ============================================================
// SERVER FACTORY
// ============================================================

/**
 * Create a GitHub webhook HTTP server.
 *
 * @param {object} [opts]
 * @param {number} [opts.port=9876]     - TCP port to listen on
 * @param {string} [opts.secret]        - Webhook secret for HMAC verification
 * @param {Function} [opts.onEvent]     - Callback(route, payload) for each event
 * @returns {{ server: http.Server, start: Function, stop: Function }}
 */
function createWebhookServer(opts) {
  if (!opts) opts = {};
  const port = opts.port || DEFAULT_PORT;

  const server = http.createServer(function (req, res) {
    handleRequest(req, res, opts).catch(function (err) {
      console.error('[webhook-server] Unhandled handler error:', err.message);
      try {
        sendJson(res, 500, { error: 'Internal server error' });
      } catch (_) {
        // response may already be ended
      }
    });
  });

  function start() {
    server.listen(port, function () {
      console.log('[webhook-server] Listening on port ' + port);
    });
  }

  function stop() {
    server.close(function () {
      console.log('[webhook-server] Server stopped');
    });
  }

  return { server: server, start: start, stop: stop };
}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  verifyHMAC,
  parseWebhookBody,
  createWebhookServer
};
