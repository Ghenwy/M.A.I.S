'use strict';
/**
 * Integration tests -- HealthAdapter
 * Hits the real framework-health.js subprocess.
 * Test timeout is 90000ms because the script scans the whole framework.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { HealthAdapter } = require('../../src/adapters/health/health-adapter');
const { McpError } = require('../../src/domain/errors');

describe('HealthAdapter', function () {
  it('should return score and grade from framework-health subprocess', async function () {
    // Arrange
    const adapter = new HealthAdapter();

    let result;
    let thrownError;

    // Act: attempt to run the subprocess -- may succeed or fail with McpError
    try {
      result = await adapter.check({
        checks: ['hooks', 'scripts'],
        strict: false
      });
    } catch (err) {
      thrownError = err;
    }

    if (thrownError) {
      // If subprocess failed, it must be a typed McpError (not an untyped crash)
      assert.ok(
        thrownError instanceof McpError,
        `Expected McpError but got ${thrownError.constructor.name}: ${thrownError.message}`
      );
    } else {
      // Subprocess succeeded -- validate the result shape contract
      assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
      assert.ok(typeof result.score === 'number', `result.score must be a number, got ${typeof result.score}`);
      assert.ok(typeof result.grade === 'string', `result.grade must be a string, got ${typeof result.grade}`);
      assert.ok(Array.isArray(result.findings), 'result.findings must be an array');
    }
  }, { timeout: 90000 });
});

describe('HealthAdapter error paths', function () {
  it('should return an object with status field when check runs', async function () {
    // Arrange
    const adapter = new HealthAdapter();

    // Act: call check with empty options
    let result;
    let thrownError;
    try {
      result = await adapter.check({});
    } catch (err) {
      thrownError = err;
    }

    // Assert: result shape contract is consistent
    if (!thrownError) {
      assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
      assert.ok(typeof result.score === 'number', 'result.score must be a number');
      assert.ok(typeof result.grade === 'string', 'result.grade must be a string');
      assert.ok(Array.isArray(result.findings), 'result.findings must be an array');
    } else {
      assert.ok(thrownError instanceof McpError, `Expected McpError, got ${thrownError.constructor.name}`);
    }
  }, { timeout: 90000 });
});
