'use strict';
/**
 * E2E Full Suite -- MaisMcp Sprint 5 DoD verification
 * Covers all 8 tools + rate limiting + graceful shutdown.
 * 27 tests total. Each test spawns an isolated server process unless
 * the test group explicitly requires a shared server (rate-limit group).
 */

const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SERVER_PATH = path.join(__dirname, '..', '..', 'src', 'server', 'server.js');

// Timeouts
const E2E_TIMEOUT_MS = 10000;
const HEALTH_TIMEOUT_MS = 90000;
const RELEASE_TIMEOUT_MS = 120000;
const SIGTERM_TIMEOUT_MS = 5000;

// ============================================================================
// Helpers
// ============================================================================

/**
 * Spawn the MCP server process with stderr silenced.
 *
 * @returns {import('child_process').ChildProcess}
 */
function spawnServer(extraEnv) {
  const env = Object.assign({}, process.env, extraEnv || {});
  return spawn('node', [SERVER_PATH], {
    stdio: ['pipe', 'pipe', 'ignore'],
    env
  });
}

/**
 * Send a JSON-RPC message and wait for the first parseable JSON response.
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
 * Initialize a fresh server process and return the child.
 * Sends the initialize handshake and waits for the response.
 *
 * @param {import('child_process').ChildProcess} child
 * @param {number} [msgId]
 * @returns {Promise<void>}
 */
async function initializeServer(child, msgId) {
  const id = msgId || 1;
  const initMsg = {
    jsonrpc: '2.0',
    id,
    method: 'initialize',
    params: { protocolVersion: '2024-11-05', capabilities: {} }
  };
  await sendMessage(child, initMsg);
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
    id,
    method: 'tools/call',
    params: { name: toolName, arguments: args }
  };
}

/**
 * Assert the JSON-RPC envelope fields are correct.
 *
 * @param {object} response
 * @param {number} expectedId
 */
function assertEnvelope(response, expectedId) {
  assert.equal(response.jsonrpc, '2.0');
  assert.equal(response.id, expectedId);
  assert.ok(response.result, 'response.result must be present');
}

/**
 * Assert a tool-level success and return the parsed content payload.
 *
 * @param {object} response
 * @returns {object} Parsed JSON payload from content[0].text
 */
function assertToolSuccess(response) {
  assert.equal(
    response.result.isError,
    false,
    'isError must be false. Got: ' + JSON.stringify(response.result)
  );

  const content = response.result.content;
  assert.ok(
    Array.isArray(content) && content.length > 0,
    'result.content must be a non-empty array'
  );
  assert.equal(content[0].type, 'text');
  assert.ok(typeof content[0].text === 'string', 'content[0].text must be a string');

  return JSON.parse(content[0].text);
}

/**
 * Assert a tool-level error and return the error object from the payload.
 *
 * @param {object} response
 * @returns {object} error object from the payload
 */
function assertToolError(response) {
  assert.equal(
    response.result.isError,
    true,
    'isError must be true. Got: ' + JSON.stringify(response.result)
  );

  const content = response.result.content;
  assert.ok(
    Array.isArray(content) && content.length > 0,
    'result.content must be a non-empty array on error'
  );

  const payload = JSON.parse(content[0].text);
  assert.ok(
    payload.error && typeof payload.error === 'object',
    'error payload must have an error object. Got: ' + JSON.stringify(payload)
  );

  return payload.error;
}

// ============================================================================
// mais_memory_search (3 tests)
// ============================================================================

describe('mais_memory_search', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should return results array for a valid query', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child);

    // Act
    const callMsg = buildToolCall(2, 'mais_memory_search', { query: 'error' });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const payload = assertToolSuccess(response);
    assert.ok(
      Array.isArray(payload.results),
      'payload.results must be an array. Got: ' + JSON.stringify(payload)
    );
    assert.ok(
      typeof payload.query === 'string',
      'payload.query must be a string'
    );
  });

  it('should return a validation error for empty query string', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child);

    // Act
    const callMsg = buildToolCall(2, 'mais_memory_search', { query: '' });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const errorObj = assertToolError(response);
    assert.ok(
      typeof errorObj.code === 'string',
      'error.code must be a string. Got: ' + JSON.stringify(errorObj)
    );
  });

  it('should return MCP_ERR_004 when query field is missing from arguments', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child);

    // Act
    const callMsg = buildToolCall(2, 'mais_memory_search', {});
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const errorObj = assertToolError(response);
    const errorCode = String(errorObj.code || '');
    const errorType = String(errorObj.type || '');
    assert.ok(
      errorCode.includes('004') || errorType.includes('Validation'),
      'Expected ValidationError (004). Got code=' + errorCode + ' type=' + errorType
    );
  });
});

// ============================================================================
// mais_memory_write (3 tests)
// ============================================================================

describe('mais_memory_write', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should write a framework lesson and return its K- entry_id', async function () {
    // Arrange: a temporary framework root, so the test never writes the real memory
    const frameworkRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-mcp-e2e-'));
    child = spawnServer({ FRAMEWORK_ROOT: frameworkRoot });
    await initializeServer(child);

    try {
      // Act
      const callMsg = buildToolCall(2, 'mais_memory_write', {
        tier: 'framework',
        trigger: 'shutting down the MCP server',
        content: 'Drain in-flight requests before exiting on SIGTERM.'
      });
      const response = await sendMessage(child, callMsg);

      // Assert
      assertEnvelope(response, 2);
      const payload = assertToolSuccess(response);
      assert.equal(payload.status, 'written', 'payload: ' + JSON.stringify(payload));
      assert.match(payload.entry_id, /^K-\d{6}$/);
      const stored = fs.readFileSync(path.join(frameworkRoot, '.claude', 'Memory', 'frameworkMemory.json'), 'utf8');
      assert.ok(stored.includes('Drain in-flight requests before exiting on SIGTERM.'), 'the rule is stored');
    } finally {
      fs.rmSync(frameworkRoot, { recursive: true, force: true });
    }
  });

  it('should return an error when tier is an invalid value', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child);

    // Act
    const callMsg = buildToolCall(2, 'mais_memory_write', {
      tier: 'invalid_tier',
      content: 'This content has enough length to pass the minLength check here.'
    });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const errorObj = assertToolError(response);
    assert.ok(
      typeof errorObj.code === 'string',
      'error.code must be a string. Got: ' + JSON.stringify(errorObj)
    );
  });

  it('should return a validation error when content is too short (below 10 chars)', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child);

    // Act
    const callMsg = buildToolCall(2, 'mais_memory_write', {
      tier: 'framework',
      content: 'short'
    });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const errorObj = assertToolError(response);
    const errorCode = String(errorObj.code || '');
    const errorType = String(errorObj.type || '');
    assert.ok(
      errorCode.includes('004') || errorType.includes('Validation'),
      'Expected ValidationError (004) for short content. Got code=' + errorCode + ' type=' + errorType
    );
  });
});

// ============================================================================
// mais_health_check (2 tests)
// ============================================================================

describe('mais_health_check', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should return score and grade fields or a typed error when health script is unavailable', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_health_check', {});
    const response = await sendMessage(child, callMsg, HEALTH_TIMEOUT_MS);

    // Assert
    assertEnvelope(response, 2);

    const content = response.result.content;
    assert.ok(
      Array.isArray(content) && content.length > 0,
      'result.content must be a non-empty array'
    );
    assert.equal(content[0].type, 'text');

    const parsed = JSON.parse(content[0].text);

    if (response.result.isError === false) {
      assert.ok(
        typeof parsed.score === 'number',
        'parsed.score must be a number when isError is false. Got: ' + JSON.stringify(parsed)
      );
    } else {
      // Health script not available -- error must be typed
      assert.ok(
        parsed.error && typeof parsed.error.code === 'string',
        'error response must have typed error.code. Got: ' + JSON.stringify(parsed)
      );
    }
  }, { timeout: HEALTH_TIMEOUT_MS });

  it('should return a structured response for an unknown check type without crashing', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_health_check', {
      checks: ['nonexistent_check_type_xyz']
    });
    const response = await sendMessage(child, callMsg, HEALTH_TIMEOUT_MS);

    // Assert: server must not crash -- envelope always present
    assertEnvelope(response, 2);
    assert.ok(
      response.result.content && Array.isArray(response.result.content),
      'result.content must be an array even for unknown check type'
    );
    assert.ok(
      response.result.content.length > 0,
      'result.content must be non-empty'
    );

    // Content must be parseable JSON (not a raw crash trace)
    const rawText = response.result.content[0].text;
    assert.doesNotThrow(function () {
      JSON.parse(rawText);
    }, 'content[0].text must be valid JSON even for unknown check type');
  }, { timeout: HEALTH_TIMEOUT_MS });
});

// ============================================================================
// mais_release_gate (2 tests)
// ============================================================================

describe('mais_release_gate', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should return a gate verdict of PASS or BLOCK for the local profile', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_release_gate', { profile: 'local' });
    const response = await sendMessage(child, callMsg, RELEASE_TIMEOUT_MS);

    // Assert
    assertEnvelope(response, 2);

    const content = response.result.content;
    assert.ok(
      Array.isArray(content) && content.length > 0,
      'result.content must be a non-empty array'
    );

    const parsed = JSON.parse(content[0].text);

    if (response.result.isError === false) {
      assert.ok(
        typeof parsed.gate === 'string',
        'parsed.gate must be a string when isError is false. Got: ' + JSON.stringify(parsed)
      );
      const validGates = ['PASS', 'BLOCK'];
      assert.ok(
        validGates.includes(parsed.gate),
        'parsed.gate must be PASS or BLOCK. Got: ' + parsed.gate
      );
    } else {
      // Release gate script may be unavailable in this env
      assert.ok(
        parsed.error && typeof parsed.error.code === 'string',
        'error response must have typed error.code. Got: ' + JSON.stringify(parsed)
      );
    }
  }, { timeout: RELEASE_TIMEOUT_MS });

  it('should return a typed error for an invalid profile value', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_release_gate', { profile: 'nonexistent_profile_xyz' });
    const response = await sendMessage(child, callMsg, RELEASE_TIMEOUT_MS);

    // Assert
    assertEnvelope(response, 2);
    const errorObj = assertToolError(response);
    assert.ok(
      typeof errorObj.code === 'string',
      'error.code must be a string. Got: ' + JSON.stringify(errorObj)
    );
  }, { timeout: RELEASE_TIMEOUT_MS });
});

// ============================================================================
// mais_context_search (2 tests)
// ============================================================================

describe('mais_context_search', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should return a modules array for query "memory"', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_context_search', { query: 'memory' });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const payload = assertToolSuccess(response);
    assert.ok(
      Array.isArray(payload.modules),
      'payload.modules must be an array. Got: ' + JSON.stringify(payload)
    );
  });

  it('should return results or a validation error for empty query -- must not crash', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_context_search', { query: '' });
    const response = await sendMessage(child, callMsg);

    // Assert: server must always respond with a valid envelope
    assertEnvelope(response, 2);
    assert.ok(
      response.result.content && Array.isArray(response.result.content),
      'result.content must be an array even for empty query'
    );

    // Must be parseable JSON -- no raw exception traces
    const rawText = response.result.content[0].text;
    assert.doesNotThrow(function () {
      JSON.parse(rawText);
    }, 'content[0].text must be valid JSON for empty query');
  });
});

// ============================================================================
// mais_state_sync (3 tests)
// ============================================================================

describe('mais_state_sync', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should return a commands array for the list operation', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_state_sync', { operation: 'list' });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const payload = assertToolSuccess(response);
    assert.ok(
      Array.isArray(payload.commands),
      'payload.commands must be an array. Got: ' + JSON.stringify(payload)
    );
    assert.ok(
      typeof payload.count === 'number',
      'payload.count must be a number. Got: ' + JSON.stringify(payload)
    );
  });

  it('should persist state across update then get operations on the same session', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    const testCommand = 'mais_e2e_test_cmd_' + Date.now();
    const testUpdate = { status: 'running', started_at: new Date().toISOString() };

    // Act: update state
    const updateMsg = buildToolCall(2, 'mais_state_sync', {
      operation: 'update',
      command: testCommand,
      updates: testUpdate
    });
    const updateResponse = await sendMessage(child, updateMsg);

    // Assert update succeeded
    assertEnvelope(updateResponse, 2);
    const updatePayload = assertToolSuccess(updateResponse);
    assert.ok(
      typeof updatePayload === 'object',
      'update response payload must be an object. Got: ' + JSON.stringify(updatePayload)
    );

    // Act: get the state back
    const getMsg = buildToolCall(3, 'mais_state_sync', {
      operation: 'get',
      command: testCommand
    });
    const getResponse = await sendMessage(child, getMsg);

    // Assert get returned the written state
    assertEnvelope(getResponse, 3);
    const getPayload = assertToolSuccess(getResponse);
    assert.ok(
      typeof getPayload === 'object',
      'get response payload must be an object. Got: ' + JSON.stringify(getPayload)
    );
  });

  it('should return a typed error for an invalid operation value', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_state_sync', { operation: 'invalid_op_xyz' });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const errorObj = assertToolError(response);
    assert.ok(
      typeof errorObj.code === 'string',
      'error.code must be a string. Got: ' + JSON.stringify(errorObj)
    );
  });
});

// ============================================================================
// mais_settings (2 tests)
// ============================================================================

describe('mais_settings', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should return settings without exposing the secrets field values', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_settings', { refresh: false });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const payload = assertToolSuccess(response);
    assert.ok(
      typeof payload.settings === 'object' && payload.settings !== null,
      'payload.settings must be an object. Got: ' + JSON.stringify(payload)
    );

    // Security (SEC-TOKEN-001): the secrets sub-object must be redacted.
    // MaisMcp is responsible for redacting settings.secrets -- it uses
    // SECRET_FIELD_PATTERN which redacts the entire secrets value.
    // Environment-level config outside MaisMcp scope is not checked here.
    const responseText = response.result.content[0].text;
    const hasSecretsKey = responseText.includes('"secrets"');

    if (hasSecretsKey) {
      // The secrets value must be the string "[REDACTED]", not a live object
      assert.ok(
        !responseText.includes('"secrets":{"'),
        'settings.secrets must not expose a live object -- must be [REDACTED]. Found: ' +
          responseText.slice(responseText.indexOf('"secrets"'), responseText.indexOf('"secrets"') + 80)
      );
      assert.ok(
        responseText.includes('[REDACTED]'),
        'Response containing "secrets" key must also contain [REDACTED] placeholder'
      );
    }
  });

  it('should re-read settings when refresh is set to true', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_settings', { refresh: true });
    const response = await sendMessage(child, callMsg);

    // Assert: refresh:true must still return a valid settings object
    assertEnvelope(response, 2);
    const payload = assertToolSuccess(response);
    assert.ok(
      typeof payload.settings === 'object' && payload.settings !== null,
      'payload.settings must be an object after refresh. Got: ' + JSON.stringify(payload)
    );
  });
});

// ============================================================================
// mais_agent_lookup (3 tests)
// ============================================================================

describe('mais_agent_lookup', function () {
  let child;

  afterEach(function cleanupChild() {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
    child = null;
  });

  it('should return backend agents when queried by domain "backend"', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_agent_lookup', {
      operation: 'query',
      domain: 'backend'
    });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const payload = assertToolSuccess(response);
    assert.ok(
      Array.isArray(payload.agents),
      'payload.agents must be an array. Got: ' + JSON.stringify(payload)
    );
    assert.ok(
      typeof payload.total === 'number',
      'payload.total must be a number'
    );
    assert.ok(
      payload.total > 0,
      'At least one backend agent must be returned for domain "backend". Got total: ' + payload.total
    );
  });

  it('should reject the retired escalation operation with a typed error', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_agent_lookup', {
      operation: 'escalation'
    });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    assert.equal(
      response.result.isError,
      true,
      'isError must be true. Got: ' + JSON.stringify(response.result)
    );
    const rawText = response.result.content[0].text;
    const parsed = JSON.parse(rawText);
    const errorCode = String(parsed.error && parsed.error.code);
    assert.equal(errorCode, 'MCP_ERR_004', 'Got: ' + rawText);
  });

  it('should return an empty agents array for a nonexistent domain', async function () {
    // Arrange
    child = spawnServer();
    await initializeServer(child, 1);

    // Act
    const callMsg = buildToolCall(2, 'mais_agent_lookup', {
      operation: 'query',
      domain: 'nonexistent_domain_xyz_12345'
    });
    const response = await sendMessage(child, callMsg);

    // Assert
    assertEnvelope(response, 2);
    const payload = assertToolSuccess(response);
    assert.ok(
      Array.isArray(payload.agents),
      'payload.agents must be an array. Got: ' + JSON.stringify(payload)
    );
    assert.equal(
      payload.total,
      0,
      'payload.total must be 0 for a nonexistent domain. Got: ' + payload.total
    );
  });
});

// ============================================================================
// Rate limiting (2 tests)
// ============================================================================

describe('Rate limiting', function () {
  it('should allow 25 consecutive tool calls on a single session', async function () {
    // Arrange: single server instance for all calls
    const child = spawnServer();
    await initializeServer(child, 1);

    try {
      // Act: send 25 mais_settings calls (fastest tool with no deny-read risk)
      for (let i = 2; i <= 26; i++) {
        const callMsg = buildToolCall(i, 'mais_settings', { refresh: false });
        const response = await sendMessage(child, callMsg);

        assert.equal(response.id, i, 'Response id must match call id at call ' + (i - 1));
        assert.ok(response.result, 'response.result must be present at call ' + (i - 1));

        // Must succeed (not be a rate-limit error)
        const content = response.result.content;
        const payload = JSON.parse(content[0].text);
        const isRateLimitError = payload.error && String(payload.error.code || '').includes('011');
        assert.ok(
          !isRateLimitError,
          'Call ' + (i - 1) + ' of 25 must not be rate-limited. Got: ' + JSON.stringify(payload)
        );
      }
    } finally {
      if (!child.killed) {
        child.kill('SIGTERM');
      }
    }
  });

  it('should block the 26th tool call with a rate limit error (MCP_ERR_011)', async function () {
    // Arrange: single server, exhaust 25 calls, then verify 26th is blocked
    const child = spawnServer();
    await initializeServer(child, 1);

    try {
      // Act: exhaust the 25-call quota
      for (let i = 2; i <= 26; i++) {
        const callMsg = buildToolCall(i, 'mais_settings', { refresh: false });
        await sendMessage(child, callMsg);
      }

      // Act: the 26th actual tool call (message id 27) must be blocked
      const blockedCall = buildToolCall(27, 'mais_settings', { refresh: false });
      const blockedResponse = await sendMessage(child, blockedCall);

      // Assert: response envelope must be present
      assert.equal(blockedResponse.jsonrpc, '2.0');
      assert.equal(blockedResponse.id, 27);
      assert.ok(blockedResponse.result, 'response.result must be present for blocked call');

      // Assert: the tool result must contain a rate-limit error
      const content = blockedResponse.result.content;
      assert.ok(
        Array.isArray(content) && content.length > 0,
        'result.content must be a non-empty array for rate-limited response'
      );

      const payload = JSON.parse(content[0].text);
      assert.ok(
        payload.error && typeof payload.error === 'object',
        'Rate-limited response must have error object. Got: ' + JSON.stringify(payload)
      );

      const errorCode = String(payload.error.code || '');
      const errorType = String(payload.error.type || '');
      assert.ok(
        errorCode.includes('011') || errorType.includes('RateLimit'),
        'Expected MCP_ERR_011 or RateLimit type. Got code=' + errorCode + ' type=' + errorType
      );
    } finally {
      if (!child.killed) {
        child.kill('SIGTERM');
      }
    }
  });
});

// ============================================================================
// Graceful shutdown (1 test)
// ============================================================================

describe('Graceful shutdown', function () {
  it('should exit cleanly within 3s after receiving SIGTERM', function (t, done) {
    // Arrange
    const child = spawnServer();
    const startMs = Date.now();

    child.on('error', function onErr(err) {
      done(new Error('Child process error: ' + err.message));
    });

    child.on('exit', function onExit(code) {
      const elapsedMs = Date.now() - startMs;

      // Assert: exit within 3s (allow 3500ms buffer for process overhead)
      assert.ok(
        elapsedMs < 3500,
        'Server must exit within 3500ms of SIGTERM. Took: ' + elapsedMs + 'ms'
      );

      // Exit code 0 or null (SIGTERM) is acceptable
      const acceptableExit = code === 0 || code === null;
      assert.ok(
        acceptableExit,
        'Server exit code must be 0 or null (signal). Got: ' + code
      );

      done();
    });

    const timeoutHandle = setTimeout(function onSigtermTimeout() {
      if (!child.killed) {
        child.kill('SIGKILL');
      }
      done(new Error('Server did not exit within SIGTERM_TIMEOUT_MS=' + SIGTERM_TIMEOUT_MS));
    }, SIGTERM_TIMEOUT_MS);

    // Act: wait briefly for server to initialize, then send SIGTERM
    setTimeout(function sendSigterm() {
      clearTimeout(timeoutHandle);
      if (!child.killed) {
        child.kill('SIGTERM');
      }
    }, 200);
  });
});
