'use strict';
/**
 * Unit tests -- ReleaseGateService
 * Pure domain logic: no I/O. Mocks ReleaseGatePort only.
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { ReleaseGateService } = require('../../src/domain/services/release-gate-service');
const { McpError } = require('../../src/domain/errors');

describe('ReleaseGateService', function () {
  let mockPort;
  let service;

  beforeEach(function () {
    // Arrange: fresh mock port for each test -- no shared mutable state
    mockPort = {
      _lastOptions: null,
      _stubbedResult: {
        gate: 'PASS',
        profile: 'local',
        evidence: []
      },
      _shouldThrow: false,
      _throwError: null,
      async evaluate(options) {
        this._lastOptions = options;
        if (this._shouldThrow) {
          throw this._throwError;
        }
        return this._stubbedResult;
      }
    };

    service = new ReleaseGateService(mockPort);
  });

  it('should call releaseGatePort.evaluate with profile option', async function () {
    // Arrange
    const options = {
      profile: 'production',
      trace_id: 'trace-rg-001'
    };
    mockPort._stubbedResult = {
      gate: 'BLOCK',
      profile: 'production',
      evidence: [{ check: 'cleancode', status: 'FAIL', detail: 'CCN exceeded' }]
    };

    // Act
    const result = await service.evaluate(options);

    // Assert: port received profile
    assert.ok(mockPort._lastOptions !== null, 'port.evaluate must have been called');
    assert.equal(mockPort._lastOptions.profile, 'production');

    // Assert: result shape fields are correctly projected
    assert.equal(typeof result.gate, 'string');
    assert.equal(typeof result.profile, 'string');
    assert.ok(Array.isArray(result.evidence));
    assert.equal(result.gate, 'BLOCK');
    assert.equal(result.profile, 'production');
  });

  it('should return gate PASS or BLOCK from port response', async function () {
    // Arrange: test PASS path
    mockPort._stubbedResult = {
      gate: 'PASS',
      profile: 'ci',
      evidence: []
    };

    // Act
    const resultPass = await service.evaluate({ profile: 'ci' });

    // Assert: PASS is forwarded
    assert.equal(resultPass.gate, 'PASS');
    assert.equal(resultPass.profile, 'ci');
    assert.ok(Array.isArray(resultPass.evidence));
    assert.equal(resultPass.evidence.length, 0);

    // Arrange: test BLOCK path
    mockPort._stubbedResult = {
      gate: 'BLOCK',
      profile: 'local',
      evidence: [{ check: 'security', status: 'FAIL' }]
    };

    // Act
    const resultBlock = await service.evaluate({ profile: 'local' });

    // Assert: BLOCK is forwarded with evidence
    assert.equal(resultBlock.gate, 'BLOCK');
    assert.equal(resultBlock.evidence.length, 1);
  });
});
