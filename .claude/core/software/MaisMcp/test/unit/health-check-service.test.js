'use strict';
/**
 * Unit tests -- HealthCheckService
 * Pure domain logic: no I/O. Mocks HealthCheckPort only.
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { HealthCheckService } = require('../../src/domain/services/health-check-service');
const { McpError } = require('../../src/domain/errors');

describe('HealthCheckService', function () {
  let mockPort;
  let service;

  beforeEach(function () {
    // Arrange: fresh mock port for each test -- no shared mutable state
    mockPort = {
      _calls: [],
      _stubbedResult: {
        score: 85,
        grade: 'B',
        findings: []
      },
      _shouldThrow: false,
      _throwError: null,
      async check(options) {
        this._calls.push({ options });
        if (this._shouldThrow) {
          throw this._throwError;
        }
        return this._stubbedResult;
      }
    };

    service = new HealthCheckService(mockPort);
  });

  it('should call healthCheckPort.check with correct options', async function () {
    // Arrange
    const options = {
      checks: ['hooks', 'scripts', 'agents'],
      strict: true,
      trace_id: 'trace-hc-001'
    };
    mockPort._stubbedResult = {
      score: 92,
      grade: 'A',
      findings: [{ check: 'hooks', status: 'ok' }]
    };

    // Act
    const result = await service.check(options);

    // Assert: port received the normalized options
    assert.ok(mockPort._calls.length > 0, 'port.check must have been called');
    assert.deepEqual(mockPort._calls[0].options.checks, ['hooks', 'scripts', 'agents']);
    assert.equal(mockPort._calls[0].options.strict, true);

    // Assert: result shape fields are correctly projected
    assert.equal(typeof result.score, 'number');
    assert.equal(typeof result.grade, 'string');
    assert.ok(Array.isArray(result.findings));
    assert.equal(result.score, 92);
    assert.equal(result.grade, 'A');
  });

  it('should propagate McpError from port', async function () {
    // Arrange
    const portError = new McpError('MCP_ERR_003', 'framework-health script not found', 'trace-hc-002');
    mockPort._shouldThrow = true;
    mockPort._throwError = portError;

    // Act + Assert: McpError propagates unchanged (not rewrapped)
    await assert.rejects(
      async function () {
        await service.check({ checks: ['hooks'], strict: false });
      },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.equal(err.code, 'MCP_ERR_003');
        assert.equal(err.message, 'framework-health script not found');
        return true;
      }
    );
  });
});
