'use strict';
/**
 * Unit tests for src/server/middleware.js
 * Framework: node:test (built-in)
 * Pattern: BDD AAA -- describe/it + assert
 * Scope: S3-02 MaisMcp audit remediation
 */

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const {
  generateTraceId,
  addTraceId,
  redactPii,
  withTimeout,
  checkPayloadSize,
  isRetryable,
  enforceRateLimit,
  resetRateLimit,
  checkDenyRead
} = require('../../src/server/middleware');

const { McpError } = require('../../src/domain/errors');

// ---------------------------------------------------------------------------
// generateTraceId
// ---------------------------------------------------------------------------
describe('generateTraceId', function () {
  it('should return a non-empty string', function () {
    // Arrange -- no setup needed, pure function
    // Act
    const result = generateTraceId();
    // Assert
    assert.strictEqual(typeof result, 'string');
    assert.ok(result.length > 0, 'trace id must not be empty');
  });

  it('should return different values on two consecutive calls', function () {
    // Arrange
    // (two rapid calls -- relies on random component)
    // Act
    const first = generateTraceId();
    const second = generateTraceId();
    // Assert
    assert.notStrictEqual(first, second, 'consecutive trace ids must differ');
  });
});

// ---------------------------------------------------------------------------
// addTraceId
// ---------------------------------------------------------------------------
describe('addTraceId', function () {
  it('should return an object that contains a trace_id field', function () {
    // Arrange
    const req = {};
    // Act
    const result = addTraceId(req);
    // Assert
    assert.ok('trace_id' in result, 'result must have trace_id key');
  });

  it('should set trace_id to a non-empty string when not already present', function () {
    // Arrange
    const req = {};
    // Act
    addTraceId(req);
    // Assert
    assert.strictEqual(typeof req.trace_id, 'string');
    assert.ok(req.trace_id.length > 0, 'trace_id must not be empty');
  });

  it('should preserve an existing trace_id and not overwrite it', function () {
    // Arrange
    const original = 'already-set-trace';
    const req = { trace_id: original };
    // Act
    addTraceId(req);
    // Assert
    assert.strictEqual(req.trace_id, original, 'pre-existing trace_id must be preserved');
  });

  it('should mutate and return the same object reference', function () {
    // Arrange
    const req = {};
    // Act
    const returned = addTraceId(req);
    // Assert
    assert.strictEqual(returned, req, 'addTraceId must return the same object reference');
  });
});

// ---------------------------------------------------------------------------
// redactPii
// ---------------------------------------------------------------------------
describe('redactPii', function () {
  it('should redact a field named "token"', function () {
    // Arrange
    const obj = { token: 'ghp_secret123' };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.token, '[REDACTED]');
  });

  it('should redact a field named "password"', function () {
    // Arrange
    const obj = { password: 's3cret' };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.password, '[REDACTED]');
  });

  it('should redact a field named "secret"', function () {
    // Arrange
    const obj = { secret: 'my-api-secret' };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.secret, '[REDACTED]');
  });

  it('should redact a field named "key"', function () {
    // Arrange
    const obj = { key: 'some-key-value' };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.key, '[REDACTED]');
  });

  it('should redact a field named "credential"', function () {
    // Arrange
    const obj = { credential: 'cred-value' };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.credential, '[REDACTED]');
  });

  it('should redact a string value starting with "ghp_"', function () {
    // Arrange
    const obj = { data: 'ghp_abc123def456' };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.data, '[REDACTED]');
  });

  it('should redact a string value starting with "Bearer "', function () {
    // Arrange
    const obj = { authorization: 'Bearer eyJhbGci' };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.authorization, '[REDACTED]');
  });

  it('should redact a string value starting with "sk-"', function () {
    // Arrange
    const obj = { apiKey: 'sk-proj-somevalue' };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.apiKey, '[REDACTED]');
  });

  it('should preserve safe fields that are not PII', function () {
    // Arrange
    const obj = { username: 'alice', age: 30 };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.username, 'alice');
    assert.strictEqual(result.age, 30);
  });

  it('should redact sensitive fields in a nested object', function () {
    // Arrange
    const obj = { user: { token: 'abc', name: 'bob' } };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.user.token, '[REDACTED]');
    assert.strictEqual(result.user.name, 'bob');
  });

  it('should redact sensitive values inside an array', function () {
    // Arrange
    const obj = { items: ['ghp_token1', 'safe-string'] };
    // Act
    const result = redactPii(obj);
    // Assert
    assert.strictEqual(result.items[0], '[REDACTED]');
    assert.strictEqual(result.items[1], 'safe-string');
  });

  it('should return null as-is', function () {
    // Arrange / Act / Assert
    assert.strictEqual(redactPii(null), null);
  });

  it('should return undefined as-is', function () {
    // Arrange / Act / Assert
    assert.strictEqual(redactPii(undefined), undefined);
  });

  it('should return a plain number as-is', function () {
    // Arrange / Act / Assert
    assert.strictEqual(redactPii(42), 42);
  });

  it('should return "[DEPTH_LIMIT]" when nesting depth exceeds 10', function () {
    // Arrange: build a 12-level deep object { a: { a: { ... } } }
    let deep = { value: 'leaf' };
    for (let i = 0; i < 12; i++) {
      deep = { nested: deep };
    }
    // Act: call redactPii starting at depth 0; the recursion should hit > 10
    const result = redactPii(deep);
    // Assert: some level of the result must be the depth limit sentinel
    // We drill down until we hit it
    let node = result;
    let hitLimit = false;
    for (let i = 0; i < 15; i++) {
      if (node === '[DEPTH_LIMIT]') {
        hitLimit = true;
        break;
      }
      if (node && typeof node === 'object' && 'nested' in node) {
        node = node.nested;
      } else {
        break;
      }
    }
    assert.ok(hitLimit, 'expected [DEPTH_LIMIT] at some depth > 10');
  });
});

// ---------------------------------------------------------------------------
// withTimeout
// ---------------------------------------------------------------------------
describe('withTimeout', function () {
  it('should resolve with the value returned by fn when fn completes before the timeout', async function () {
    // Arrange
    const expected = { ok: true };
    const fn = function () { return Promise.resolve(expected); };
    // Act
    const result = await withTimeout(fn, 1000);
    // Assert
    assert.deepStrictEqual(result, expected);
  });

  it('should reject with a McpError (MCP_ERR_006) when fn exceeds the timeout', async function () {
    // Arrange: fn that never resolves within the window
    const fn = function () {
      return new Promise(function (resolve) { setTimeout(resolve, 500); });
    };
    // Act + Assert
    await assert.rejects(
      function () { return withTimeout(fn, 50); },
      function (err) {
        assert.ok(err instanceof McpError, 'error must be McpError');
        assert.strictEqual(err.code, 'MCP_ERR_006');
        return true;
      }
    );
  });

  it('should propagate the error thrown by fn and not wrap it in a timeout error', async function () {
    // Arrange
    const originalError = new Error('fn exploded');
    const fn = function () { return Promise.reject(originalError); };
    // Act + Assert
    await assert.rejects(
      function () { return withTimeout(fn, 1000); },
      function (err) {
        assert.strictEqual(err, originalError, 'original error must propagate unchanged');
        return true;
      }
    );
  });
});

// ---------------------------------------------------------------------------
// checkPayloadSize
// ---------------------------------------------------------------------------
describe('checkPayloadSize', function () {
  it('should return true when data size is within the limit', function () {
    // Arrange
    const data = { hello: 'world' };
    // Act
    const result = checkPayloadSize(data, 256);
    // Assert
    assert.strictEqual(result, true);
  });

  it('should return false when data size exceeds the limit', function () {
    // Arrange: 1 KB of data, but limit is 0 KB
    const data = { a: 'x'.repeat(1024) };
    // Act
    const result = checkPayloadSize(data, 0);
    // Assert
    assert.strictEqual(result, false);
  });

  it('should return true for an empty object against a small limit', function () {
    // Arrange
    const data = {};
    // Act
    const result = checkPayloadSize(data, 1);
    // Assert
    assert.strictEqual(result, true);
  });

  it('should return false when data is larger than maxKb', function () {
    // Arrange: 2 KB payload, limit 1 KB
    const data = { payload: 'a'.repeat(2048) };
    // Act
    const result = checkPayloadSize(data, 1);
    // Assert
    assert.strictEqual(result, false);
  });
});

// ---------------------------------------------------------------------------
// isRetryable
// ---------------------------------------------------------------------------
describe('isRetryable', function () {
  it('should return false for ValidationError (MCP_ERR_004)', function () {
    // Arrange
    const err = new McpError('MCP_ERR_004', 'bad input');
    // Act
    const result = isRetryable(err);
    // Assert
    assert.strictEqual(result, false);
  });

  it('should return false for ToolNotFound (MCP_ERR_002)', function () {
    // Arrange
    const err = new McpError('MCP_ERR_002', 'no such tool');
    // Act
    const result = isRetryable(err);
    // Assert
    assert.strictEqual(result, false);
  });

  it('should return false for DenyReadViolation (MCP_ERR_005)', function () {
    // Arrange
    const err = new McpError('MCP_ERR_005', 'access denied');
    // Act
    const result = isRetryable(err);
    // Assert
    assert.strictEqual(result, false);
  });

  it('should return false for PiiDetected (MCP_ERR_009)', function () {
    // Arrange
    const err = new McpError('MCP_ERR_009', 'pii found');
    // Act
    const result = isRetryable(err);
    // Assert
    assert.strictEqual(result, false);
  });

  it('should return true for RequestTimeout (MCP_ERR_006)', function () {
    // Arrange
    const err = new McpError('MCP_ERR_006', 'timed out');
    // Act
    const result = isRetryable(err);
    // Assert
    assert.strictEqual(result, true);
  });

  it('should return true for AdapterError (MCP_ERR_003)', function () {
    // Arrange
    const err = new McpError('MCP_ERR_003', 'adapter failed');
    // Act
    const result = isRetryable(err);
    // Assert
    assert.strictEqual(result, true);
  });

  it('should return true for a plain non-McpError (network-style error)', function () {
    // Arrange
    const err = new Error('ECONNREFUSED');
    // Act
    const result = isRetryable(err);
    // Assert
    assert.strictEqual(result, true);
  });
});

// ---------------------------------------------------------------------------
// enforceRateLimit + resetRateLimit
// ---------------------------------------------------------------------------
describe('enforceRateLimit', function () {
  // Use unique session ids per test to avoid cross-test state contamination
  function makeSessionId(suffix) {
    return `test-session-${Date.now()}-${suffix}`;
  }

  it('should allow a single call without throwing', function () {
    // Arrange
    const sessionId = makeSessionId('single');
    resetRateLimit(sessionId);
    // Act + Assert (no throw)
    assert.doesNotThrow(function () { enforceRateLimit(sessionId); });
    // Cleanup
    resetRateLimit(sessionId);
  });

  it('should allow exactly 25 calls for the same session', function () {
    // Arrange
    const sessionId = makeSessionId('exactly25');
    resetRateLimit(sessionId);
    // Act + Assert: calls 1-25 must not throw
    for (let i = 0; i < 25; i++) {
      assert.doesNotThrow(
        function () { enforceRateLimit(sessionId); },
        'call ' + (i + 1) + ' should be allowed'
      );
    }
    // Cleanup
    resetRateLimit(sessionId);
  });

  it('should throw McpError MCP_ERR_011 on the 26th call for the same session', function () {
    // Arrange
    const sessionId = makeSessionId('over25');
    resetRateLimit(sessionId);
    for (let i = 0; i < 25; i++) {
      enforceRateLimit(sessionId);
    }
    // Act + Assert
    assert.throws(
      function () { enforceRateLimit(sessionId); },
      function (err) {
        assert.ok(err instanceof McpError, 'error must be McpError');
        assert.strictEqual(err.code, 'MCP_ERR_011');
        return true;
      }
    );
    // Cleanup
    resetRateLimit(sessionId);
  });

  it('should track limits independently for different session ids', function () {
    // Arrange
    const sessionA = makeSessionId('indepA');
    const sessionB = makeSessionId('indepB');
    resetRateLimit(sessionA);
    resetRateLimit(sessionB);
    // Exhaust session A
    for (let i = 0; i < 25; i++) {
      enforceRateLimit(sessionA);
    }
    // Act: session B must still accept calls
    assert.doesNotThrow(
      function () { enforceRateLimit(sessionB); },
      'sessionB must be unaffected by sessionA exhaustion'
    );
    // Cleanup
    resetRateLimit(sessionA);
    resetRateLimit(sessionB);
  });
});

describe('resetRateLimit', function () {
  function makeSessionId(suffix) {
    return `test-reset-session-${Date.now()}-${suffix}`;
  }

  it('should reset an exhausted session so that calls are allowed again', function () {
    // Arrange: exhaust the session
    const sessionId = makeSessionId('reset');
    resetRateLimit(sessionId);
    for (let i = 0; i < 25; i++) {
      enforceRateLimit(sessionId);
    }
    // Verify it is exhausted
    assert.throws(function () { enforceRateLimit(sessionId); });
    // Act: reset
    resetRateLimit(sessionId);
    // Assert: first call allowed again
    assert.doesNotThrow(
      function () { enforceRateLimit(sessionId); },
      'first call after reset must succeed'
    );
    // Cleanup
    resetRateLimit(sessionId);
  });

  it('should be a no-op for a session that was never used', function () {
    // Arrange
    const sessionId = makeSessionId('never-used');
    // Act + Assert: no throw
    assert.doesNotThrow(function () { resetRateLimit(sessionId); });
  });
});

// ---------------------------------------------------------------------------
// checkDenyRead
// ---------------------------------------------------------------------------
describe('checkDenyRead', function () {
  it('should throw McpError MCP_ERR_005 for a path matching ".env"', function () {
    // Arrange
    const args = { path: '/project/.env' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should throw McpError MCP_ERR_005 for a path containing "secrets/"', function () {
    // Arrange
    const args = { path: '/project/secrets/db.json' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should throw McpError MCP_ERR_005 for a path containing the word "token" (case-insensitive)', function () {
    // Arrange
    const args = { path: '/project/my-token-file.txt' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should throw McpError MCP_ERR_005 for a ".pem" file', function () {
    // Arrange
    const args = { path: '/home/user/cert.pem' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should throw McpError MCP_ERR_005 for a ".key" file', function () {
    // Arrange
    const args = { path: '/home/user/private.key' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should throw McpError MCP_ERR_005 for "settings.local.json"', function () {
    // Arrange
    const args = { path: '/project/settings.local.json' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should throw McpError MCP_ERR_005 for a path containing ".ssh/"', function () {
    // Arrange
    const args = { path: '/home/user/.ssh/id_rsa' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should throw McpError MCP_ERR_005 for a path containing ".aws/"', function () {
    // Arrange
    const args = { path: '/home/user/.aws/credentials' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should throw McpError MCP_ERR_005 for a path containing ".azure/"', function () {
    // Arrange
    const args = { path: '/home/user/.azure/config' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should throw McpError MCP_ERR_005 for a path containing ".gcp/"', function () {
    // Arrange
    const args = { path: '/home/user/.gcp/key.json' };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should not throw for a safe regular .js file path', function () {
    // Arrange
    const args = { path: '/project/src/index.js' };
    // Act + Assert
    assert.doesNotThrow(function () { checkDenyRead('some_tool', args); });
  });

  it('should not throw for a safe README.md path', function () {
    // Arrange
    const args = { path: '/project/README.md' };
    // Act + Assert
    assert.doesNotThrow(function () { checkDenyRead('some_tool', args); });
  });

  it('should not throw when args contains no string values at all', function () {
    // Arrange
    const args = { limit: 10, verbose: true };
    // Act + Assert
    assert.doesNotThrow(function () { checkDenyRead('some_tool', args); });
  });

  it('should inspect string values in nested args objects', function () {
    // Arrange: deny path hidden in a nested field
    const args = { options: { filePath: '/project/.env' } };
    // Act + Assert
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should inspect path-like arrays such as sourcePaths', function () {
    const args = { sourcePaths: ['/project/src/index.js', '/project/.env'] };
    assert.throws(
      function () { checkDenyRead('some_tool', args); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.strictEqual(err.code, 'MCP_ERR_005');
        return true;
      }
    );
  });

  it('should not inspect free-text query fields', function () {
    const args = { query: 'how to rotate token safely' };
    assert.doesNotThrow(function () { checkDenyRead('mais_memory_search', args); });
  });

  it('should not inspect non-path string arrays such as checks', function () {
    const args = { checks: ['token'] };
    assert.doesNotThrow(function () { checkDenyRead('mais_health_check', args); });
  });
});
