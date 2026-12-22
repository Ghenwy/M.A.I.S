'use strict';
/**
 * Unit tests -- MemoryWriteService
 * Pure domain logic: no I/O. Mocks MemoryWritePort only.
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { MemoryWriteService } = require('../../src/domain/services/memory-write-service');
const { McpError } = require('../../src/domain/errors');

describe('MemoryWriteService', function () {
  let mockPort;
  let service;

  beforeEach(function () {
    // Arrange: fresh mock port for each test -- no shared mutable state
    mockPort = {
      _calls: [],
      _stubbedResult: {
        success: true,
        entry_id: 'K-000001',
        took_ms: 4
      },
      _shouldThrow: false,
      _throwError: null,
      async write(tier, content, options) {
        this._calls.push({ tier, content, options });
        if (this._shouldThrow) {
          throw this._throwError;
        }
        return this._stubbedResult;
      }
    };

    service = new MemoryWriteService(mockPort);
  });

  it('should call writePort.write with correct tier and content when valid inputs provided', async function () {
    // Arrange
    const tier = 'framework';
    const content = 'Discovered that the memory write service maps tier correctly to port calls.';
    const options = { description: 'unit test finding', trace_id: 'trace-unit-001' };

    // Act
    await service.write(tier, content, options);

    // Assert: port received the exact tier and content passed by caller
    assert.equal(mockPort._calls.length, 1, 'port.write must be called exactly once');
    const call = mockPort._calls[0];
    assert.equal(call.tier, 'framework');
    assert.equal(call.content, content);

    // Assert: id_prefix and description are forwarded; trace_id is NOT forwarded to port
    assert.equal(call.options.description, 'unit test finding');
    assert.equal(call.options.trace_id, undefined);
  });

  it('should forward trigger and context to the port', async function () {
    // Arrange
    const options = { trigger: 'saving a lesson', context: 'review comment', id_prefix: 'N' };

    // Act
    await service.write('mais', 'Never write memory files by hand.', options);

    // Assert
    const call = mockPort._calls[0];
    assert.equal(call.options.trigger, 'saving a lesson');
    assert.equal(call.options.context, 'review comment');
    assert.equal(call.options.id_prefix, 'N');
  });

  it('should return the port status so callers can tell a duplicate from a new entry', async function () {
    // Arrange
    mockPort._stubbedResult = { success: true, status: 'duplicate', entry_id: 'K-000007', took_ms: 2 };

    // Act
    const result = await service.write('framework', 'Write memory through the writer CLI.', { trigger: 'saving' });

    // Assert
    assert.equal(result.status, 'duplicate');
    assert.equal(result.entry_id, 'K-000007');
  });

  it('should return entry_id from port response mapped into service result', async function () {
    // Arrange
    const tier = 'agent';
    const content = 'Test observation for agent memory tier entry creation.';
    mockPort._stubbedResult = {
      success: true,
      entry_id: 'MB-000042',
      took_ms: 7
    };

    // Act
    const result = await service.write(tier, content, {});

    // Assert: entry_id surfaces from port into service result unchanged
    assert.equal(result.entry_id, 'MB-000042');
    assert.equal(result.success, true);
    assert.equal(result.tier, 'agent');
    assert.ok(typeof result.took_ms === 'number');
  });

  it('should propagate McpError from port without wrapping it', async function () {
    // Arrange
    const tier = 'mais';
    const content = 'This content would trigger a downstream adapter failure scenario.';
    const portError = new McpError('MCP_ERR_003', 'memory-bank-writer unavailable', 'trace-002');
    mockPort._shouldThrow = true;
    mockPort._throwError = portError;

    // Act + Assert: error propagates unchanged through the service layer
    await assert.rejects(
      async function () {
        await service.write(tier, content, {});
      },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.equal(err.code, 'MCP_ERR_003');
        assert.equal(err.message, 'memory-bank-writer unavailable');
        return true;
      }
    );
  });
});
