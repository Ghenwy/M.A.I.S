'use strict';
/**
 * Unit tests -- SettingsService
 * Pure domain logic: no I/O. Mocks SettingsPort only.
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { SettingsService } = require('../../src/domain/services/settings-service');

describe('SettingsService', function () {
  let mockPort;
  let service;

  beforeEach(function () {
    // Arrange: fresh mock port per test -- no shared mutable state (AP-QA-003)
    mockPort = {
      _calls: [],
      _stubbedResult: { settings: {} },
      _shouldThrow: false,
      _throwError: null,
      async get(refresh) {
        this._calls.push({ refresh });
        if (this._shouldThrow) {
          throw this._throwError;
        }
        return this._stubbedResult;
      }
    };

    service = new SettingsService(mockPort);
  });

  it('should call settingsPort.get and return settings', async function () {
    // Arrange
    const expectedSettings = {
      version: '10.3.2',
      github_token: '[REDACTED]',
      feature_flags: { dark_mode: true }
    };
    mockPort._stubbedResult = { settings: expectedSettings };

    // Act
    const result = await service.get(false);

    // Assert: port was called with false (refresh=false passes through as forceRefresh=false)
    assert.ok(
      mockPort._calls.length > 0,
      'settingsPort.get must have been called'
    );
    assert.equal(
      mockPort._calls[0].refresh,
      false,
      'settingsPort.get must be called with false when refresh is false'
    );

    // Assert: result shape is forwarded from port
    assert.ok(
      typeof result === 'object' && result !== null,
      'result must be a non-null object'
    );
    assert.ok(
      typeof result.settings === 'object' && result.settings !== null,
      'result.settings must be an object'
    );
    assert.equal(result.settings.version, '10.3.2');
    assert.equal(result.settings.github_token, '[REDACTED]');
    assert.equal(result.settings.feature_flags.dark_mode, true);
  });

  it('should propagate error from settingsPort', async function () {
    // Arrange
    const portError = new Error('Failed to read settings.local.json: ENOENT');
    mockPort._shouldThrow = true;
    mockPort._throwError = portError;

    // Act + Assert: error must bubble up unchanged
    await assert.rejects(
      async function () {
        return service.get(false);
      },
      function (err) {
        assert.equal(
          err.message,
          portError.message,
          'error message must match the port error'
        );
        return true;
      }
    );
  });
});
