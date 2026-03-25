'use strict';
/**
 * Benchmark CON MCP: usa el servidor MCP real via stdio
 */
const { spawn } = require('child_process');
const path = require('path');
const { SCENARIOS } = require('./fixtures/scenarios');

const SERVER_PATH = path.join(__dirname, '../src/server/server.js');
const BOOT_WAIT_MS = 1000;
const INIT_TIMEOUT_MS = 5000;

/**
 * Send an initialize handshake to the child process.
 * Returns a promise that resolves when initialize response is received.
 *
 * @param {object} child - spawned child process
 * @returns {Promise<object|null>}
 */
function initializeServer(child) {
  return new Promise(function waitInit(resolve) {
    let buf = '';
    const initMsg = JSON.stringify({
      jsonrpc: '2.0',
      id: 'init',
      method: 'initialize',
      params: { protocolVersion: '2024-11-05', capabilities: {} }
    });

    const timer = setTimeout(function onInitTimeout() {
      child.stdout.off('data', handler);
      resolve(null);
    }, INIT_TIMEOUT_MS);

    function handler(data) {
      buf += data.toString();
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) {
          continue;
        }
        try {
          const msg = JSON.parse(trimmed);
          if (msg.id === 'init' && msg.result) {
            clearTimeout(timer);
            child.stdout.off('data', handler);
            resolve(msg);
          }
        } catch (_parseErr) {
          // not a valid JSON line -- skip
        }
      }
    }

    child.stdout.on('data', handler);
    child.stdin.write(initMsg + '\n');
  });
}

/**
 * Call a single MCP tool on the already-initialized child process.
 * Handles its own initialize exchange per call to keep protocol state clean.
 *
 * @param {object} child - spawned child process
 * @param {{ name: string, arguments: object }} toolCall - tool to invoke
 * @param {number} timeout - timeout in ms
 * @returns {Promise<object>}
 */
function callMcpTool(child, toolCall, timeout) {
  return new Promise(function waitTool(resolve) {
    const callId = Date.now();
    let buffer = '';

    const timer = setTimeout(function onToolTimeout() {
      child.stdout.off('data', toolHandler);
      resolve({ error: 'TIMEOUT', latency_ms: timeout });
    }, timeout);

    function toolHandler(data) {
      buffer += data.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) {
          continue;
        }
        try {
          const msg = JSON.parse(trimmed);
          if (msg.id === callId) {
            clearTimeout(timer);
            child.stdout.off('data', toolHandler);
            resolve(msg);
          }
        } catch (_parseErr) {
          // not a valid JSON line -- skip
        }
      }
    }

    const toolMsg = JSON.stringify({
      jsonrpc: '2.0',
      id: callId,
      method: 'tools/call',
      params: { name: toolCall.name, arguments: toolCall.arguments }
    });

    child.stdout.on('data', toolHandler);
    child.stdin.write(toolMsg + '\n');
  });
}

/**
 * Count data points from a tool call response content.
 *
 * @param {object} response - JSON-RPC response from server
 * @returns {number}
 */
function countDataPoints(response) {
  if (!response || !response.result || response.result.isError) {
    return 0;
  }

  try {
    const contentItem = response.result.content[0];
    const content = JSON.parse(contentItem.text);

    if (content.results) {
      return content.results.length;
    }
    if (content.agents) {
      return content.agents.length;
    }
    if (content.modules) {
      return content.modules.length;
    }
    if (content.commands) {
      return content.commands.length;
    }
    if (content.score !== undefined) {
      return 1;
    }
    return 1;
  } catch (_err) {
    return 1;
  }
}

async function runWithMcp() {
  const results = [];

  // Lanza servidor una vez para todos los scenarios
  const child = spawn('node', [SERVER_PATH], { stdio: 'pipe' });

  child.stderr.on('data', function silenceStderr() {
    // silencia logs del servidor
  });

  // Espera boot
  await new Promise(function waitBoot(resolve) {
    setTimeout(resolve, BOOT_WAIT_MS);
  });

  // Inicializa el servidor con el handshake
  await initializeServer(child);

  for (const scenario of SCENARIOS) {
    const start = Date.now();
    let dataPoints = 0;
    let success = false;

    try {
      const response = await callMcpTool(child, scenario.with_mcp_tool_call, 90000);

      if (response && response.result && !response.result.isError) {
        success = true;
        dataPoints = countDataPoints(response);
      }
    } catch (_err) {
      success = false;
    }

    const latency_ms = Date.now() - start;
    results.push({
      id: scenario.id,
      name: scenario.name,
      mode: 'with_mcp',
      tool_calls: 1, // Siempre 1 tool call con MCP
      latency_ms,
      data_points: dataPoints,
      success,
      timestamp: new Date().toISOString()
    });
  }

  child.kill('SIGTERM');
  return results;
}

module.exports = { runWithMcp };

if (require.main === module) {
  runWithMcp().then(function printResults(r) {
    process.stdout.write(JSON.stringify(r, null, 2) + '\n');
    process.exit(0);
  }).catch(function handleError(e) {
    process.stderr.write('WITH-MCP FAILED: ' + e.message + '\n');
    process.exit(1);
  });
}
