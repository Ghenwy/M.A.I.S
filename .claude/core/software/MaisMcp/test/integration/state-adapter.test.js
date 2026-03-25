'use strict';
/**
 * Integration test -- StateAdapter
 * Hits the real state-sync.js shared utility (writes to Framework/temp/state-sync.json).
 * Each test uses a unique command name to prevent cross-test pollution.
 */

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const { StateAdapter } = require('../../src/adapters/state/state-adapter');

// Unique prefix to avoid collision with real framework state keys
const TEST_PREFIX = 'mcp-integration-test-';

describe('StateAdapter', function () {
  const testCommands = [];

  afterEach(async function cleanupTestState() {
    // Best-effort cleanup: remove test commands written during the test.
    // Path from MaisMcp/test/integration/ up 4 levels reaches core/, then into scripts/shared/
    const path = require('path');
    const stateSyncPath = path.resolve(
      __dirname, '..', '..', '..', '..', 'scripts', 'shared', 'state-sync'
    );
    let stateSync;
    try {
      stateSync = require(stateSyncPath);
    } catch (_loadErr) {
      // If path cannot be resolved, skip cleanup silently
      testCommands.length = 0;
      return;
    }
    for (const cmd of testCommands) {
      try {
        stateSync.deleteState(cmd);
      } catch (_e) {
        // Ignore -- best effort
      }
    }
    testCommands.length = 0;
  });

  it('should register, update and get command state successfully', async function () {
    // Arrange
    const adapter = new StateAdapter();
    const testCommand = TEST_PREFIX + Date.now();
    testCommands.push(testCommand);

    // Act: update (registers because command does not yet exist)
    const updateResult = await adapter.update(testCommand, { status: 'running' });

    // Assert: update result shape
    assert.ok(
      typeof updateResult === 'object' && updateResult !== null,
      'update result must be a non-null object'
    );
    assert.equal(
      updateResult.command,
      testCommand,
      'result.command must match the registered command name'
    );
    assert.ok(
      typeof updateResult.state === 'object' && updateResult.state !== null,
      'result.state must be an object'
    );
    assert.equal(
      updateResult.state.status,
      'running',
      'state.status must be "running" after update'
    );

    // Act: get the state back
    const getResult = await adapter.get(testCommand);

    // Assert: get result shape
    assert.ok(
      typeof getResult === 'object' && getResult !== null,
      'get result must be a non-null object after registration'
    );
    assert.equal(
      getResult.command,
      testCommand,
      'get result.command must match the registered command name'
    );
    assert.ok(
      typeof getResult.state === 'object' && getResult.state !== null,
      'get result.state must be an object'
    );

    // Assert: the critical field persisted
    assert.equal(
      getResult.state.status,
      'running',
      'state.status must be "running" after get (state was persisted)'
    );
  });
});
