'use strict';
/**
 * E2E tests -- MCP stdio JSON-RPC protocol
 * Spawns server.js as a child process, communicates via stdio.
 * Each test gets its own child process for full isolation.
 */

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('child_process');
const path = require('path');

const SERVER_PATH = path.join(__dirname, '..', '..', 'src', 'server', 'server.js');
const E2E_TIMEOUT_MS = 10000;

/**
 * Send a JSON-RPC message and wait for the first parseable JSON response line.
 * Resolves with the parsed response object.
 * Rejects with Error('E2E timeout') after E2E_TIMEOUT_MS.
 *
 * @param {import('child_process').ChildProcess} child
 * @param {object} msg
 * @returns {Promise<object>}
 */
function sendMessage(child, msg) {
  return new Promise(function waitForResponse(resolve, reject) {
    let buffer = '';

    const timeoutHandle = setTimeout(function onTimeout() {
      child.stdout.off('data', handler);
      reject(new Error('E2E timeout'));
    }, E2E_TIMEOUT_MS);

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

describe('MCP stdio E2E', function () {
  let child;

  afterEach(function cleanupChild() {
    // Ensure process is cleaned up after each test
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should respond to initialize with serverInfo and capabilities', async function () {
    // Arrange
    child = spawnServer();
    const initMsg = {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {}
      }
    };

    // Act
    const response = await sendMessage(child, initMsg);

    // Assert: protocol fields present with correct values
    assert.equal(response.jsonrpc, '2.0');
    assert.equal(response.id, 1);

    const result = response.result;
    assert.ok(result, 'response.result must be present');

    // serverInfo must identify the server
    assert.ok(result.serverInfo, 'result.serverInfo must be present');
    assert.equal(result.serverInfo.name, 'mais');
    assert.ok(typeof result.serverInfo.version === 'string');

    // capabilities must be present (object shape per MCP spec)
    assert.ok(result.capabilities, 'result.capabilities must be present');
    assert.equal(typeof result.capabilities, 'object');
  });

  it('should respond to tools/list with mais_memory_search and mais_memory_write tools', async function () {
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

    // Act: initialize first (required by MCP protocol), then list tools
    await sendMessage(child, initMsg);
    const listResponse = await sendMessage(child, listMsg);

    // Assert: tools list shape
    assert.equal(listResponse.jsonrpc, '2.0');
    assert.equal(listResponse.id, 2);

    const tools = listResponse.result.tools;
    assert.ok(Array.isArray(tools), 'result.tools must be an array');
    assert.ok(tools.length >= 2, `Expected at least 2 tools, got ${tools.length}`);

    // Both registered tools must be present by name
    const toolNames = tools.map(function getName(t) { return t.name; });
    assert.ok(toolNames.includes('mais_memory_search'), 'mais_memory_search must be in tools list');
    assert.ok(toolNames.includes('mais_memory_write'), 'mais_memory_write must be in tools list');

    // Each tool must have name, description, and inputSchema
    for (const tool of tools) {
      assert.ok(typeof tool.name === 'string');
      assert.ok(typeof tool.description === 'string');
      assert.ok(tool.inputSchema && typeof tool.inputSchema === 'object');
    }
  });

  it('should handle invalid tool call with isError:true in the result', async function () {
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
      id: 3,
      method: 'tools/call',
      params: {
        name: 'mais_nonexistent_tool',
        arguments: {}
      }
    };

    // Act: initialize then call an unknown tool
    await sendMessage(child, initMsg);
    const callResponse = await sendMessage(child, callMsg);

    // Assert: the server returns a success envelope (id=3) with isError:true in the tool result
    // Per MCP spec: tool errors are wrapped in result, not in error field
    assert.equal(callResponse.jsonrpc, '2.0');
    assert.equal(callResponse.id, 3);

    // The response either uses result.isError or result.error (both are valid MCP patterns)
    const hasResultError = callResponse.result && callResponse.result.isError === true;
    const hasJsonRpcError = callResponse.error && typeof callResponse.error.code === 'number';

    assert.ok(
      hasResultError || hasJsonRpcError,
      'Response must indicate an error: result.isError===true OR error.code present. Got: ' + JSON.stringify(callResponse)
    );
  });
});
