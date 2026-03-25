'use strict';
/**
 * Unit tests -- StateSyncService
 * Pure domain logic: no I/O. Mocks StateSyncPort only.
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { StateSyncService } = require('../../src/domain/services/state-sync-service');

describe('StateSyncService', function () {
  let mockPort;
  let service;

  beforeEach(function () {
    // Arrange: fresh mock port per test -- no shared mutable state (AP-QA-003)
    mockPort = {
      _lastGetCommand: null,
      _lastUpdateCommand: null,
      _lastUpdates: null,
      _stubbedGetResult: null,
      _stubbedUpdateResult: null,
      _stubbedListResult: { commands: [], count: 0 },
      async get(command) {
        this._lastGetCommand = command;
        return this._stubbedGetResult;
      },
      async update(command, updates) {
        this._lastUpdateCommand = command;
        this._lastUpdates = updates;
        return this._stubbedUpdateResult;
      },
      async list() {
        return this._stubbedListResult;
      }
    };

    service = new StateSyncService(mockPort);
  });

  it('should call stateSyncPort.get with command name', async function () {
    // Arrange
    const commandName = 'mais_executor';
    mockPort._stubbedGetResult = { command: commandName, state: { status: 'idle' } };

    // Act
    const result = await service.get(commandName);

    // Assert: port received the exact command string
    assert.equal(
      mockPort._lastGetCommand,
      commandName,
      'stateSyncPort.get must be called with the command name'
    );

    // Assert: result is forwarded from port
    assert.ok(result !== null, 'result must not be null');
    assert.equal(result.command, commandName);
    assert.ok(
      typeof result.state === 'object' && result.state !== null,
      'result.state must be an object'
    );
    assert.equal(result.state.status, 'idle');
  });

  it('should call stateSyncPort.update with command and updates object', async function () {
    // Arrange
    const commandName = 'mais_executor';
    const updates = { status: 'running', phase: 'D1' };
    mockPort._stubbedUpdateResult = {
      command: commandName,
      state: { status: 'running', phase: 'D1', last_updated: '2026-03-25T00:00:00.000Z' }
    };

    // Act
    const result = await service.update(commandName, updates);

    // Assert: port received the exact command and updates
    assert.equal(
      mockPort._lastUpdateCommand,
      commandName,
      'stateSyncPort.update must be called with the command name'
    );
    assert.deepEqual(
      mockPort._lastUpdates,
      updates,
      'stateSyncPort.update must be called with the updates object'
    );

    // Assert: result is forwarded from port with updated state
    assert.ok(result !== null, 'result must not be null');
    assert.equal(result.command, commandName);
    assert.equal(result.state.status, 'running');
    assert.equal(result.state.phase, 'D1');
  });
});
