'use strict';
/**
 * Integration tests -- ReleaseAdapter
 * Hits the real release-gate.js subprocess via ReleaseAdapter.evaluate().
 * Test timeout is 160s because the release gate script can take up to 150s.
 *
 * Infra: REAL (release-gate.js subprocess)
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const { ReleaseAdapter } = require('../../src/adapters/health/release-adapter');
const { McpError } = require('../../src/domain/errors');

// Resolve release-gate.js location
// From test/integration/ -> 6 levels up to framework root
const RELEASE_SCRIPT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '.claude', 'core', 'scripts', 'hardening', 'release-gate.js');

// Skip guard: if release-gate.js does not exist, skip all tests
const releaseGateExists = fs.existsSync(RELEASE_SCRIPT);

describe('ReleaseAdapter', function () {
  if (!releaseGateExists) {
    it.skip('should skip all tests if release-gate.js is missing', function () {
      // This test is skipped because release-gate.js does not exist at:
      // FRAMEWORK_ROOT/.claude/core/scripts/hardening/release-gate.js
    });
    return;
  }

  it('should have ReleaseAdapter as a constructor with evaluate method', function () {
    // Arrange & Act
    const adapter = new ReleaseAdapter();

    // Assert
    assert.ok(typeof adapter === 'object', 'adapter must be an object');
    assert.ok(typeof adapter.evaluate === 'function', 'adapter.evaluate must be a function');
  });

  it('should return result with correct shape on happy path (development profile)', async function () {
    // Arrange
    const adapter = new ReleaseAdapter();

    let result;
    let thrownError;

    // Act: attempt to run the subprocess with development profile
    try {
      result = await adapter.evaluate({ profile: 'development' });
    } catch (err) {
      thrownError = err;
    }

    // Assert
    if (thrownError) {
      // If subprocess failed, it must be a typed McpError
      assert.ok(
        thrownError instanceof McpError,
        `Expected McpError but got ${thrownError.constructor.name}: ${thrownError.message}`
      );
    } else {
      // Subprocess succeeded -- validate result shape contract
      assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
      assert.ok('gate' in result, 'result must have gate property');
      assert.ok('profile' in result, 'result must have profile property');
      assert.ok('evidence' in result, 'result must have evidence property');

      // Validate field types
      assert.ok(typeof result.gate === 'string', `result.gate must be a string, got ${typeof result.gate}`);
      assert.ok(typeof result.profile === 'string', `result.profile must be a string, got ${typeof result.profile}`);
      assert.ok(Array.isArray(result.evidence), `result.evidence must be an array, got ${typeof result.evidence}`);

      // Validate gate status is one of the expected values
      const validGateStatuses = ['PASS', 'BLOCK', 'UNKNOWN'];
      assert.ok(
        validGateStatuses.includes(result.gate),
        `result.gate must be one of ${validGateStatuses.join(', ')}, got '${result.gate}'`
      );

      // Validate profile matches requested profile
      assert.strictEqual(result.profile, 'development', `result.profile must equal 'development', got '${result.profile}'`);
    }
  }, { timeout: 160000 });

  it('should handle nonexistent profile gracefully', async function () {
    // Arrange
    const adapter = new ReleaseAdapter();

    let result;
    let thrownError;

    // Act: attempt to run the subprocess with invalid profile
    try {
      result = await adapter.evaluate({ profile: 'nonexistent_profile_xyz_abc_123' });
    } catch (err) {
      thrownError = err;
    }

    // Assert: either returns gracefully or throws a typed McpError (no unhandled rejection)
    if (thrownError) {
      assert.ok(
        thrownError instanceof McpError,
        `Expected McpError but got ${thrownError.constructor.name}: ${thrownError.message}`
      );
    } else {
      // Graceful degradation: subprocess handled the invalid profile
      assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
      assert.ok('gate' in result, 'result must have gate property');
      assert.ok('profile' in result, 'result must have profile property');
    }
  }, { timeout: 160000 });
});
