'use strict';
/**
 * MaisMcp - Domain Errors
 * Typed error class and factory functions for all MCP error codes.
 */

const ERROR_CODES = {
  MCP_ERR_001: 'ServerInitFailed',
  MCP_ERR_002: 'ToolNotFound',
  MCP_ERR_003: 'AdapterError',
  MCP_ERR_004: 'ValidationError',
  MCP_ERR_005: 'DenyReadViolation',
  MCP_ERR_006: 'RequestTimeout',
  MCP_ERR_007: 'RetryExhausted',
  MCP_ERR_008: 'PayloadTooLarge',
  MCP_ERR_009: 'PiiDetected',
  MCP_ERR_010: 'InternalError',
  MCP_ERR_011: 'RateLimitError'
};

class McpError extends Error {
  /**
   * @param {string} code - One of the MCP_ERR_XXX codes
   * @param {string} message - Human-readable description
   * @param {string} [traceId] - Optional correlation ID
   */
  constructor(code, message, traceId) {
    super(message);
    this.name = 'McpError';
    this.code = code;
    this.type = ERROR_CODES[code] || 'UnknownError';
    this.trace_id = traceId || 'unset';
  }

  toJSON() {
    return {
      code: this.code,
      message: this.message,
      type: this.type,
      trace_id: this.trace_id
    };
  }
}

function createValidationError(message, traceId) {
  return new McpError('MCP_ERR_004', message || 'Validation failed', traceId);
}

function createTimeoutError(traceId) {
  return new McpError('MCP_ERR_006', 'Request timed out', traceId);
}

function createAdapterError(message, traceId) {
  return new McpError('MCP_ERR_003', message || 'Adapter error', traceId);
}

function createToolNotFoundError(toolName, traceId) {
  const msg = `Tool not found: ${toolName}`;
  return new McpError('MCP_ERR_002', msg, traceId);
}

function createDenyReadError(resourcePath, traceId) {
  const msg = `Access denied to resource: ${resourcePath}`;
  return new McpError('MCP_ERR_005', msg, traceId);
}

function createRetryExhaustedError(message, cause, traceId) {
  const err = new McpError('MCP_ERR_007', message || 'Retry limit exhausted', traceId);
  if (cause) {
    err.cause = cause;
  }
  return err;
}

function createPayloadTooLargeError(traceId) {
  return new McpError('MCP_ERR_008', 'Payload exceeds size limit', traceId);
}

function createPiiDetectedError(traceId) {
  return new McpError('MCP_ERR_009', 'PII detected in request', traceId);
}

function createInternalError(message, traceId) {
  return new McpError('MCP_ERR_010', message || 'Internal server error', traceId);
}

function createServerInitError(message, traceId) {
  return new McpError('MCP_ERR_001', message || 'Server initialization failed', traceId);
}

function createRateLimitError(traceId) {
  return new McpError('MCP_ERR_011', 'Rate limit exceeded: max 25 tool calls per session (MCP-SEQ-001)', traceId);
}

module.exports = {
  McpError,
  ERROR_CODES,
  createValidationError,
  createTimeoutError,
  createAdapterError,
  createToolNotFoundError,
  createDenyReadError,
  createRetryExhaustedError,
  createPayloadTooLargeError,
  createPiiDetectedError,
  createInternalError,
  createServerInitError,
  createRateLimitError
};
