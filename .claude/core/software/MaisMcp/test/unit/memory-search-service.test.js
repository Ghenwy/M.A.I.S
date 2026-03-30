'use strict';
/**
 * Unit tests -- MemorySearchService
 * Pure domain logic: no I/O. Mocks MemorySearchPort only.
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { MemorySearchService } = require('../../src/domain/services/memory-search-service');
const { McpError } = require('../../src/domain/errors');

describe('MemorySearchService', function () {
  let mockPort;
  let service;

  beforeEach(function () {
    // Arrange: fresh mock port for each test -- no shared mutable state
    mockPort = {
      _calls: [],
      _stubbedResult: {
        results: [],
        total: 0,
        took_ms: 1
      },
      _shouldThrow: false,
      _throwError: null,
      async search(query, options) {
        this._calls.push({ query, options });
        if (this._shouldThrow) {
          throw this._throwError;
        }
        return this._stubbedResult;
      }
    };

    service = new MemorySearchService(mockPort);
  });

  it('should call searchPort.search with correct params when valid query and options provided', async function () {
    // Arrange
    const query = 'agent memory patterns';
    const options = { limit: 3, type: 'framework' };
    mockPort._stubbedResult = {
      results: [{ id: 'K-001', type: 'framework', score: 0.9, text: 'some content' }],
      total: 1,
      took_ms: 5
    };

    // Act
    const result = await service.search(query, options);

    // Assert: port received the correct normalized params
    assert.equal(mockPort._calls.length, 1, 'port.search must be called exactly once');
    const call = mockPort._calls[0];
    assert.equal(call.query, 'agent memory patterns');
    assert.equal(call.options.limit, 3);
    assert.equal(call.options.type, 'framework');

    // Assert: result shape is correct (not passthrough -- service maps the output)
    assert.ok(Array.isArray(result.results));
    assert.equal(result.total, 1);
    assert.equal(result.query, 'agent memory patterns');
    assert.ok(typeof result.took_ms === 'number');
  });

  it('should return empty results when searchPort returns empty array', async function () {
    // Arrange
    const query = 'nonexistent topic xyz';
    mockPort._stubbedResult = {
      results: [],
      total: 0,
      took_ms: 2
    };

    // Act
    const result = await service.search(query, { limit: 5, type: 'all' });

    // Assert: service passes empty results through without error
    assert.ok(Array.isArray(result.results));
    assert.equal(result.results.length, 0);
    assert.equal(result.total, 0);
    assert.equal(result.query, 'nonexistent topic xyz');
  });

  it('should propagate McpError from port without wrapping it', async function () {
    // Arrange
    const query = 'some query';
    const portError = new McpError('MCP_ERR_003', 'TF-IDF index unavailable', 'trace-001');
    mockPort._shouldThrow = true;
    mockPort._throwError = portError;

    // Act + Assert: error propagates unchanged
    await assert.rejects(
      async function () {
        await service.search(query, {});
      },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.equal(err.code, 'MCP_ERR_003');
        assert.equal(err.message, 'TF-IDF index unavailable');
        return true;
      }
    );
  });
});
