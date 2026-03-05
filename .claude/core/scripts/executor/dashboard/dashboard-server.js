#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Framework - Dashboard Web Server
 *
 * Servidor HTTP con SSE para dashboard en tiempo real.
 * Based on RESEARCH-02: Phase 2 Implementation
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 * @version 1.0.0
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// Calculate project root (5 levels up from this file)
// dashboard -> executor -> scripts -> core -> .claude -> projectRoot
const PROJECT_ROOT = path.resolve(__dirname, '../../../../..');

// Import dashboard modules with correct project root
const { eventBus, EVENTS } = require('./dashboard-events');
const { store } = require('./dashboard-state');
const { MetricsCollector } = require('./dashboard-metrics');

// Create collector with correct project root
const collector = new MetricsCollector({ projectRoot: PROJECT_ROOT });

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  port: process.env.MAIS_DASHBOARD_PORT || 3333,
  host: process.env.MAIS_DASHBOARD_HOST || 'localhost',
  refreshInterval: 1000,  // ms between SSE updates
  maxClients: 50,
  cors: {
    enabled: true,
    origins: ['*']
  }
};

// ============================================================================
// SSE CLIENT MANAGEMENT
// ============================================================================

const clients = new Set();

/**
 * @owner mais_ops_docs_one
 * Add SSE client
 */
function addClient(res) {
  if (clients.size >= CONFIG.maxClients) {
    res.writeHead(503, { 'Content-Type': 'text/plain' });
    res.end('Max clients reached');
    return false;
  }

  clients.add(res);
  console.log(`[Dashboard] Client connected. Total: ${clients.size}`);
  return true;
}

/**
 * @owner mais_ops_docs_one
 * Remove SSE client
 */
function removeClient(res) {
  clients.delete(res);
  console.log(`[Dashboard] Client disconnected. Total: ${clients.size}`);
}

/**
 * @owner mais_ops_docs_one
 * Broadcast to all SSE clients
 */
function broadcast(event, data) {
  const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

  for (const client of clients) {
    try {
      client.write(message);
    } catch (e) {
      removeClient(client);
    }
  }
}

// ============================================================================
// HTTP HANDLERS
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Serve static file
 */
function serveFile(filePath, contentType, res) {
  const fullPath = path.join(__dirname, filePath);

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache'
    });
    res.end(data);
  });
}

/**
 * @owner mais_ops_docs_one
 * Handle SSE connection
 */
function handleSSE(req, res) {
  // SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  // Add client
  if (!addClient(res)) return;

  // Send initial state
  const initialState = {
    metrics: collector.getMetrics(),
    state: store.getState(),
    timestamp: Date.now()
  };
  res.write(`event: init\ndata: ${JSON.stringify(initialState)}\n\n`);

  // Handle client disconnect
  req.on('close', () => removeClient(res));
  req.on('error', () => removeClient(res));
}

/**
 * @owner mais_ops_docs_one
 * API: Get current metrics
 */
function handleMetricsAPI(req, res) {
  const metrics = collector.collect();

  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(metrics, null, 2));
}

/**
 * @owner mais_ops_docs_one
 * API: Get current state
 */
function handleStateAPI(req, res) {
  const state = store.getState();

  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(state, null, 2));
}

/**
 * @owner mais_ops_docs_one
 * Main request handler
 */
function handleRequest(req, res) {
  const url = req.url.split('?')[0];

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  // Route handling
  switch (url) {
    case '/':
    case '/index.html':
      serveFile('dashboard-web.html', 'text/html', res);
      break;

    case '/events':
      handleSSE(req, res);
      break;

    case '/api/metrics':
      handleMetricsAPI(req, res);
      break;

    case '/api/state':
      handleStateAPI(req, res);
      break;

    case '/health':
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'ok',
        clients: clients.size,
        uptime: process.uptime()
      }));
      break;

    default:
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
  }
}

// ============================================================================
// PERIODIC BROADCAST
// ============================================================================

let broadcastInterval = null;

/**
 * @owner mais_ops_docs_one
 * Start periodic metric broadcasts
 */
function startBroadcasting() {
  broadcastInterval = setInterval(() => {
    if (clients.size === 0) return;

    const metrics = collector.collect();
    broadcast('metrics', {
      metrics,
      timestamp: Date.now()
    });
  }, CONFIG.refreshInterval);
}

/**
 * @owner mais_ops_docs_one
 * Stop periodic broadcasts
 */
function stopBroadcasting() {
  if (broadcastInterval) {
    clearInterval(broadcastInterval);
    broadcastInterval = null;
  }
}

// ============================================================================
// EVENT SUBSCRIPTIONS
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Subscribe to dashboard events and broadcast them
 */
function setupEventSubscriptions() {
  // Forward all EVENTS to SSE clients
  Object.values(EVENTS).forEach(eventType => {
    eventBus.on(eventType, (data) => {
      broadcast(eventType, data);
    });
  });
}

// ============================================================================
// SERVER LIFECYCLE
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Start the server
 */
function start() {
  const server = http.createServer(handleRequest);

  server.listen(CONFIG.port, CONFIG.host, () => {
    console.log('');
    console.log('========================================');
    console.log('  MAIS+ Dashboard Web Server');
    console.log('========================================');
    console.log(`  URL: http://${CONFIG.host}:${CONFIG.port}`);
    console.log(`  SSE: http://${CONFIG.host}:${CONFIG.port}/events`);
    console.log(`  API: http://${CONFIG.host}:${CONFIG.port}/api/metrics`);
    console.log('========================================');
    console.log('');
    console.log('Press Ctrl+C to stop');
  });

  // Start broadcasting
  startBroadcasting();
  setupEventSubscriptions();

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n[Dashboard] Shutting down...');
    stopBroadcasting();

    // Close all SSE connections
    for (const client of clients) {
      client.end();
    }

    server.close(() => {
      console.log('[Dashboard] Server stopped');
      process.exit(0);
    });
  });

  process.on('SIGTERM', () => {
    process.emit('SIGINT');
  });

  return server;
}

// ============================================================================
// CLI ENTRY POINT
// ============================================================================

function parseArgs() {
  const args = process.argv.slice(2);

  for (const arg of args) {
    if (arg.startsWith('--port=')) {
      CONFIG.port = parseInt(arg.split('=')[1], 10);
    } else if (arg.startsWith('--host=')) {
      CONFIG.host = arg.split('=')[1];
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
MAIS+ Dashboard Web Server v1.0

Usage:
  node dashboard-server.js [options]

Options:
  --port=PORT    Port to listen on (default: 3333)
  --host=HOST    Host to bind to (default: localhost)
  --help         Show this help

Environment Variables:
  MAIS_DASHBOARD_PORT    Override default port
  MAIS_DASHBOARD_HOST    Override default host

Examples:
  node dashboard-server.js
  node dashboard-server.js --port=8080
  MAIS_DASHBOARD_PORT=4444 node dashboard-server.js
`);
      process.exit(0);
    }
  }
}

// Run if called directly
if (require.main === module) {
  parseArgs();
  start();
}

// Export for testing
module.exports = {
  start,
  broadcast,
  addClient,
  removeClient,
  CONFIG
};
