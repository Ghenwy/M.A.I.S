'use strict';
/**
 * Unit tests -- McpError and factory functions
 * Pure domain: no I/O, no mocks needed.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  McpError,
  createValidationError,
  createTimeoutError
} = require('../../src/domain/errors');

describe('McpError', function () {
  it('should create ValidationError with correct code, type, and message via factory', function () {
    // Arrange
    const message = 'query is required and must be a non-empty string';
    const traceId = 'trace-val-001';

    // Act
    const err = createValidationError(message, traceId);

    // Assert: all fields set correctly -- no trivial truthiness check
    assert.ok(err instanceof McpError);
    assert.ok(err instanceof Error);
    assert.equal(err.code, 'MCP_ERR_004');
    assert.equal(err.type, 'ValidationError');
    assert.equal(err.message, message);
    assert.equal(err.trace_id, traceId);
    assert.equal(err.name, 'McpError');

    // Assert: toJSON produces the correct serializable shape
    const json = err.toJSON();
    assert.equal(json.code, 'MCP_ERR_004');
    assert.equal(json.type, 'ValidationError');
    assert.equal(json.message, message);
    assert.equal(json.trace_id, traceId);
  });

  it('should create TimeoutError with MCP_ERR_006 code and RequestTimeout type', function () {
    // Arrange
    const traceId = 'trace-timeout-002';

    // Act
    const err = createTimeoutError(traceId);

    // Assert: correct code and type for timeout scenario
    assert.ok(err instanceof McpError);
    assert.equal(err.code, 'MCP_ERR_006');
    assert.equal(err.type, 'RequestTimeout');
    assert.equal(err.message, 'Request timed out');
    assert.equal(err.trace_id, traceId);

    // Assert: toJSON shape is correct for MCP protocol error serialization
    const json = err.toJSON();
    assert.equal(json.code, 'MCP_ERR_006');
    assert.equal(json.type, 'RequestTimeout');
  });
});
