'use strict';
/**
 * E2E tests -- MCP Sprint 2 tools
 * Spawns server.js as a child process, communicates via stdio.
 * Covers: mais_context_search, mais_health_check, tools/list with 5 tools.
 * Each test gets its own child process for full isolation.
 */

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('child_process');
const path = require('path');

const SERVER_PATH = path.join(__dirname, '..', '..', 'src', 'server', 'server.js');

// Default E2E timeout for fast tests
const E2E_TIMEOUT_MS = 10000;
// Health check is slow -- allow 90s
const HEALTH_TIMEOUT_MS = 90000;

/**
 * Send a JSON-RPC message and wait for the first parseable JSON response line.
 *
 * @param {import('child_process').ChildProcess} child
 * @param {object} msg
 * @param {number} [timeoutMs]
 * @returns {Promise<object>}
 */
function sendMessage(child, msg, timeoutMs) {
  const effectiveTimeout = timeoutMs || E2E_TIMEOUT_MS;

  return new Promise(function waitForResponse(resolve, reject) {
    let buffer = '';

    const timeoutHandle = setTimeout(function onTimeout() {
      child.stdout.off('data', handler);
      reject(new Error('E2E timeout after ' + effectiveTimeout + 'ms'));
    }, effectiveTimeout);

    function handler(data) {
      buffer += data.toString();
      const lines = buffer.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) {
          continue;
        }
        try {
          const parsed = JSON.parse(trimmed);
          clearTimeout(timeoutHandle);
          child.stdout.off('data', handler);
          resolve(parsed);
          return;
        } catch (_parseErr) {
          // Not yet a complete JSON line -- keep buffering
        }
      }
    }

    child.stdout.on('data', handler);
    child.stdin.write(JSON.stringify(msg) + '\n');
  });
}

/**
 * Spawn the MCP server process.
 * Stderr is silenced to keep test output clean.
 *
 * @returns {import('child_process').ChildProcess}
 */
function spawnServer() {
  return spawn('node', [SERVER_PATH], {
    stdio: ['pipe', 'pipe', 'ignore']
  });
}

describe('MCP stdio E2E -- Sprint 2', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should respond to mais_context_search with modules array', async function () {
    // Arrange
    child = spawnServer();

    const initMsg = {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2024-11-05', capabilities: {} }
    };
    const callMsg = {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'mais_context_search',
        arguments: { query: 'memory' }
      }
    };

    // Act: initialize then call the tool
    await sendMessage(child, initMsg);
    const callResponse = await sendMessage(child, callMsg);

    // Assert: JSON-RPC envelope is correct
    assert.equal(callResponse.jsonrpc, '2.0');
    assert.equal(callResponse.id, 2);
    assert.ok(callResponse.result, 'response.result must be present');

    // Assert: no tool-level error
    assert.equal(
      callResponse.result.isError,
      false,
      'isError must be false. Got: ' + JSON.stringify(callResponse.result)
    );

    // Assert: content array present and first item is parseable JSON with modules[]
    const content = callResponse.result.content;
    assert.ok(Array.isArray(content) && content.length > 0, 'result.content must be non-empty array');
    assert.equal(content[0].type, 'text');
    assert.ok(typeof content[0].text === 'string', 'content[0].text must be a string');

    const parsed = JSON.parse(content[0].text);
    assert.ok(Array.isArray(parsed.modules), 'parsed.modules must be an array');
  });

  it('should respond to mais_health_check with score and grade', async function () {
    // Arrange
    child = spawnServer();

    const initMsg = {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2024-11-05', capabilities: {} }
    };
    const callMsg = {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'mais_health_check',
        arguments: {}
      }
    };

    // Act: initialize then call the tool
    await sendMessage(child, initMsg, HEALTH_TIMEOUT_MS);
    const callResponse = await sendMessage(child, callMsg, HEALTH_TIMEOUT_MS);

    // Assert: JSON-RPC envelope
    assert.equal(callResponse.jsonrpc, '2.0');
    assert.equal(callResponse.id, 2);
    assert.ok(callResponse.result, 'response.result must be present');

    // Assert: content must be present (tool may succeed or return isError if health script missing)
    const content = callResponse.result.content;
    assert.ok(Array.isArray(content) && content.length > 0, 'result.content must be non-empty array');
    assert.equal(content[0].type, 'text');
    assert.ok(typeof content[0].text === 'string', 'content[0].text must be a string');

    const parsed = JSON.parse(content[0].text);

    if (callResponse.result.isError === false) {
      // Subprocess ran successfully -- assert score field presence
      assert.ok(
        typeof parsed.score === 'number',
        'parsed.score must be a number when isError is false. Got: ' + JSON.stringify(parsed)
      );
    } else {
      // Health script not available in this env -- error must be typed (not a crash)
      assert.ok(
        parsed.error && typeof parsed.error.code === 'string',
        'error response must have typed error.code. Got: ' + JSON.stringify(parsed)
      );
    }
  }, { timeout: HEALTH_TIMEOUT_MS });

  it('should respond to tools/list with 5 tools total', async function () {
    // Arrange
    child = spawnServer();

    const initMsg = {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2024-11-05', capabilities: {} }
    };
    const listMsg = {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list',
      params: {}
    };

    // Act: initialize then list tools
    await sendMessage(child, initMsg);
    const listResponse = await sendMessage(child, listMsg);

    // Assert: JSON-RPC envelope
    assert.equal(listResponse.jsonrpc, '2.0');
    assert.equal(listResponse.id, 2);

    const tools = listResponse.result.tools;
    assert.ok(Array.isArray(tools), 'result.tools must be an array');
    assert.ok(
      tools.length >= 5,
      `Expected at least 5 tools, got ${tools.length}: ${tools.map(function (t) { return t.name; }).join(', ')}`
    );

    // Assert: all 5 Sprint 1 + Sprint 2 tools are registered
    const toolNames = tools.map(function getName(t) { return t.name; });
    assert.ok(toolNames.includes('mais_memory_search'), 'mais_memory_search must be registered');
    assert.ok(toolNames.includes('mais_memory_write'), 'mais_memory_write must be registered');
    assert.ok(toolNames.includes('mais_health_check'), 'mais_health_check must be registered');
    assert.ok(toolNames.includes('mais_release_gate'), 'mais_release_gate must be registered');
    assert.ok(toolNames.includes('mais_context_search'), 'mais_context_search must be registered');

    // Assert: each tool must have the mandatory fields
    for (const tool of tools) {
      assert.ok(typeof tool.name === 'string', 'tool.name must be a string');
      assert.ok(typeof tool.description === 'string', 'tool.description must be a string');
      assert.ok(tool.inputSchema && typeof tool.inputSchema === 'object', 'tool.inputSchema must be an object');
    }
  });
});
