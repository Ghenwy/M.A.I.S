'use strict';
/**
 * E2E tests -- MCP Sprint 3 tools
 * Spawns server.js as a child process, communicates via stdio.
 * Covers: mais_state_sync, mais_settings, mais_agent_lookup, deny_read (ACC-015).
 * Each test gets its own child process for full isolation.
 */

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('child_process');
const path = require('path');

const SERVER_PATH = path.join(__dirname, '..', '..', 'src', 'server', 'server.js');

// Default E2E timeout for fast tools
const E2E_TIMEOUT_MS = 10000;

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

describe('MCP stdio E2E -- Sprint 3', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should respond to mais_state_sync list operation with commands array', async function () {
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
        name: 'mais_state_sync',
        arguments: { operation: 'list' }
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
      'isError must be false for state_sync list. Got: ' + JSON.stringify(callResponse.result)
    );

    // Assert: content array present with parseable JSON containing commands field
    const content = callResponse.result.content;
    assert.ok(
      Array.isArray(content) && content.length > 0,
      'result.content must be a non-empty array'
    );
    assert.equal(content[0].type, 'text');
    assert.ok(typeof content[0].text === 'string', 'content[0].text must be a string');

    const parsed = JSON.parse(content[0].text);
    assert.ok(
      Array.isArray(parsed.commands),
      'parsed.commands must be an array. Got: ' + JSON.stringify(parsed)
    );
    assert.ok(
      typeof parsed.count === 'number',
      'parsed.count must be a number. Got: ' + JSON.stringify(parsed)
    );
  });

  it('should respond to mais_settings without exposing secret values', async function () {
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
        name: 'mais_settings',
        arguments: { refresh: false }
      }
    };

    // Act: initialize then call the tool
    await sendMessage(child, initMsg);
    const callResponse = await sendMessage(child, callMsg);

    // Assert: JSON-RPC envelope
    assert.equal(callResponse.jsonrpc, '2.0');
    assert.equal(callResponse.id, 2);
    assert.ok(callResponse.result, 'response.result must be present');

    // Assert: no tool-level error
    assert.equal(
      callResponse.result.isError,
      false,
      'isError must be false for mais_settings. Got: ' + JSON.stringify(callResponse.result)
    );

    // Assert: content is parseable JSON with settings
    const content = callResponse.result.content;
    assert.ok(
      Array.isArray(content) && content.length > 0,
      'result.content must be a non-empty array'
    );
    assert.equal(content[0].type, 'text');

    const parsed = JSON.parse(content[0].text);
    assert.ok(
      typeof parsed.settings === 'object' && parsed.settings !== null,
      'parsed.settings must be an object'
    );

    // Assert: if github_token key is present anywhere in the response text,
    // its associated value must be [REDACTED] (SEC-TOKEN-001)
    const responseText = content[0].text;
    const hasGithubTokenKey = responseText.includes('"github_token"');

    if (hasGithubTokenKey) {
      // The token value must never appear as a raw string starting with ghp_
      assert.ok(
        !responseText.includes('"ghp_'),
        'Response must not contain a raw GitHub token value (ghp_ prefix)'
      );
      assert.ok(
        !responseText.includes('"ghs_'),
        'Response must not contain a raw GitHub server token value (ghs_ prefix)'
      );
      // The redacted placeholder must be present
      assert.ok(
        responseText.includes('[REDACTED]'),
        'Response containing github_token key must also contain [REDACTED] placeholder'
      );
    }
  });

  it('should respond to mais_agent_lookup with backend agents', async function () {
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
        name: 'mais_agent_lookup',
        arguments: { operation: 'query', domain: 'backend' }
      }
    };

    // Act: initialize then call the tool
    await sendMessage(child, initMsg);
    const callResponse = await sendMessage(child, callMsg);

    // Assert: JSON-RPC envelope
    assert.equal(callResponse.jsonrpc, '2.0');
    assert.equal(callResponse.id, 2);
    assert.ok(callResponse.result, 'response.result must be present');

    // Assert: no tool-level error
    assert.equal(
      callResponse.result.isError,
      false,
      'isError must be false for mais_agent_lookup. Got: ' + JSON.stringify(callResponse.result)
    );

    // Assert: content is parseable JSON with agents array
    const content = callResponse.result.content;
    assert.ok(
      Array.isArray(content) && content.length > 0,
      'result.content must be a non-empty array'
    );

    const parsed = JSON.parse(content[0].text);
    assert.ok(
      Array.isArray(parsed.agents),
      'parsed.agents must be an array'
    );
    assert.ok(
      typeof parsed.total === 'number',
      'parsed.total must be a number'
    );
    assert.ok(
      parsed.total > 0,
      'At least one backend agent must be returned for domain "backend". Got total: ' + parsed.total
    );
  });

  it('should reject request with deny_read path-like arguments (ACC-015)', async function () {
    // Arrange
    child = spawnServer();

    const initMsg = {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2024-11-05', capabilities: {} }
    };
    // Use a nested target field which is explicitly path-like and matches /\.env$/
    const callMsg = {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'mais_state_sync',
        arguments: {
          operation: 'update',
          command: 'deny-read-probe',
          updates: { target: '.env' }
        }
      }
    };

    // Act: initialize then call the tool with a deny-read path-like field
    await sendMessage(child, initMsg);
    const callResponse = await sendMessage(child, callMsg);

    // Assert: JSON-RPC envelope (server always returns 200-style response)
    assert.equal(callResponse.jsonrpc, '2.0');
    assert.equal(callResponse.id, 2);
    assert.ok(callResponse.result, 'response.result must be present');

    // Assert: tool-level error must be set
    assert.equal(
      callResponse.result.isError,
      true,
      'isError must be true for deny-read path. Got: ' + JSON.stringify(callResponse.result)
    );

    // Assert: error content contains a DenyRead error code/type
    const content = callResponse.result.content;
    assert.ok(
      Array.isArray(content) && content.length > 0,
      'result.content must be a non-empty array on error'
    );

    const errorPayload = JSON.parse(content[0].text);
    assert.ok(
      errorPayload.error && typeof errorPayload.error === 'object',
      'error payload must have an error object. Got: ' + JSON.stringify(errorPayload)
    );

    const errorCode = String(errorPayload.error.code || '');
    const errorType = String(errorPayload.error.type || '');
    const hasExpectedCode = errorCode.includes('005') ||
      errorType.includes('DenyRead') ||
      errorType.includes('Violation');

    assert.ok(
      hasExpectedCode,
      'Error must reference code 005 or type DenyRead/Violation. Got code=' +
        errorCode + ' type=' + errorType
    );
  });
});
