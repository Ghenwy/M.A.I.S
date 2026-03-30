'use strict';
/**
 * Unit tests -- ContextSearchService
 * Pure domain logic: no I/O. Mocks ContextSearchPort only.
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { ContextSearchService } = require('../../src/domain/services/context-search-service');
const { McpError } = require('../../src/domain/errors');

describe('ContextSearchService', function () {
  let mockPort;
  let service;

  beforeEach(function () {
    // Arrange: fresh mock port for each test -- no shared mutable state
    mockPort = {
      _calls: [],
      _stubbedResult: {
        modules: [],
        total: 0,
        query: ''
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

    service = new ContextSearchService(mockPort);
  });

  it('should call contextSearchPort.search with query and options', async function () {
    // Arrange
    const query = 'memory';
    const options = { limit: 5, trace_id: 'trace-cs-001' };
    mockPort._stubbedResult = {
      modules: [
        { name: 'agentMemory', path: '.claude/Memory/agentMemory.json', relevance: 0.95, description: 'Agent memory' }
      ],
      total: 1,
      query: 'memory'
    };

    // Act
    const result = await service.search(query, options);

    // Assert: port received the correct query and limit
    assert.equal(mockPort._calls.length, 1, 'port.search must be called exactly once');
    const call = mockPort._calls[0];
    assert.equal(call.query, 'memory');
    assert.ok(call.options !== null, 'port.search must have been called with options');
    assert.equal(call.options.limit, 5);

    // Assert: result shape
    assert.ok(Array.isArray(result.modules));
    assert.equal(typeof result.total, 'number');
    assert.equal(typeof result.query, 'string');
    assert.equal(result.query, 'memory');
    assert.equal(result.modules.length, 1);
  });

  it('should return modules array from port', async function () {
    // Arrange
    mockPort._stubbedResult = {
      modules: [
        { name: 'agentMemory', path: '.claude/Memory/agentMemory.json', relevance: 0.9, description: 'Agent logs' },
        { name: 'frameworkMemory', path: '.claude/Memory/frameworkMemory.json', relevance: 0.8, description: 'Knowledge base' }
      ],
      total: 2,
      query: 'memory'
    };

    // Act
    const result = await service.search('memory', { limit: 10 });

    // Assert: modules array is returned with correct count
    assert.ok(Array.isArray(result.modules));
    assert.equal(result.modules.length, 2);
    assert.equal(result.total, 2);

    // Assert: each module shape (service trims query)
    assert.equal(result.query, 'memory');

    // Assert: modules pass through with correct fields
    const firstModule = result.modules[0];
    assert.equal(typeof firstModule.name, 'string');
  });
});
