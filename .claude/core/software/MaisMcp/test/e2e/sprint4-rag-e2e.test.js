'use strict';
/**
 * E2E tests -- Sprint 4: mais_rag_query tool
 * Full stack: JSON-RPC via stdin/stdout, server spawned per test.
 * Pattern: sprint3-e2e.test.js / full-suite.test.js
 */

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('child_process');
const path = require('path');

const SERVER_PATH = path.join(__dirname, '..', '..', 'src', 'server', 'server.js');

/**
 * Spawn the MCP server.
 *
 * @returns {import('child_process').ChildProcess}
 */
function spawnServer() {
  return spawn('node', [SERVER_PATH], { stdio: ['pipe', 'pipe', 'ignore'] });
}

/**
 * Send a JSON-RPC message and await a response with the given id.
 *
 * @param {import('child_process').ChildProcess} proc
 * @param {object} msg
 * @param {number} [timeoutMs]
 * @returns {Promise<object>}
 */
function sendMessage(proc, msg, timeoutMs) {
  const ms = timeoutMs || 10000;
  return new Promise(function (resolve, reject) {
    let buffer = '';

    const timeoutHandle = setTimeout(function () {
      proc.stdout.off('data', handler);
      reject(new Error(`Timeout waiting for response to id=${msg.id}`));
    }, ms);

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
          if (parsed.id === msg.id) {
            clearTimeout(timeoutHandle);
            proc.stdout.off('data', handler);
            resolve(parsed);
            return;
          }
        } catch (_e) {
          // Buffer incomplete
        }
      }
    }

    proc.stdout.on('data', handler);
    proc.stdin.write(JSON.stringify(msg) + '\n');
  });
}

/**
 * Send initialize handshake and await response.
 *
 * @param {import('child_process').ChildProcess} proc
 * @returns {Promise<void>}
 */
async function initializeServer(proc) {
  const initMsg = {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2024-11-05', capabilities: {} }
  };
  await sendMessage(proc, initMsg, 5000);
}

/**
 * Build a tools/call message.
 *
 * @param {number} id
 * @param {string} toolName
 * @param {object} args
 * @returns {object}
 */
function buildToolCall(id, toolName, args) {
  return {
    jsonrpc: '2.0',
    id: id,
    method: 'tools/call',
    params: { name: toolName, arguments: args }
  };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('mais_rag_query E2E', function () {
  let child = null;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should return OK status and findings array for a known query', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child);

    // Act: query with terms likely to hit real RAG data
    const callMsg = buildToolCall(2, 'mais_rag_query', { query: 'dock autohide' });
    const response = await sendMessage(child, callMsg, 120000);

    // Assert: JSON-RPC envelope
    assert.equal(response.jsonrpc, '2.0');
    assert.equal(response.id, 2);
    assert.ok(response.result, 'response.result must be present');

    const content = response.result.content;
    assert.ok(Array.isArray(content) && content.length > 0, 'content must be a non-empty array');

    const payload = JSON.parse(content[0].text);

    // Accept OK or RAG_NOT_CONFIGURED (latter if no RAG registered in test env)
    assert.ok(
      payload.status === 'OK' || payload.status === 'RAG_NOT_CONFIGURED',
      `Unexpected status: ${payload.status}`
    );

    if (payload.status === 'OK') {
      assert.ok(Array.isArray(payload.findings), 'findings must be an array');
      assert.ok(typeof payload.meta === 'object', 'meta must be an object');
      assert.equal(response.result.isError, false, 'isError must be false');
    }
  }, { timeout: 130000 });

  it('should return validation error MCP_ERR_004 for empty query string', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child);

    // Act
    const callMsg = buildToolCall(2, 'mais_rag_query', { query: '' });
    const response = await sendMessage(child, callMsg, 10000);

    // Assert
    assert.equal(response.result.isError, true, 'isError must be true for empty query');
    const payload = JSON.parse(response.result.content[0].text);
    assert.ok(payload.error, 'error object must be present');
    assert.equal(payload.error.code, 'MCP_ERR_004');
  }, { timeout: 15000 });

  it('should return OK with empty findings for a nonsense query', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child);

    // Act
    const callMsg = buildToolCall(2, 'mais_rag_query', { query: 'xyzzy12345abcdefgh' });
    const response = await sendMessage(child, callMsg, 120000);

    // Assert
    assert.ok(response.result, 'response.result must be present');
    const payload = JSON.parse(response.result.content[0].text);

    assert.ok(
      payload.status === 'OK' || payload.status === 'RAG_NOT_CONFIGURED',
      `Unexpected status: ${payload.status}`
    );

    if (payload.status === 'OK') {
      assert.equal(payload.findings.length, 0, 'nonsense query should return 0 findings');
    }
  }, { timeout: 130000 });
});
