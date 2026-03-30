'use strict';
/**
 * Integration tests -- SubprocessRunner (spawnWithTimeout)
 * Tests timeout enforcement using a real child process that hangs intentionally.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { spawnWithTimeout } = require('../../src/shared/subprocess-runner');
const { McpError } = require('../../src/domain/errors');

describe('spawnWithTimeout', function () {
  it('should timeout and reject when process exceeds timeout', async function () {
    // Arrange: spawn a node process that sleeps for 10 seconds
    const command = 'node';
    const args = ['-e', 'setTimeout(function(){},10000)'];
    const options = { timeout: 2000 };

    // Act + Assert: must reject with McpError representing timeout (MCP_ERR_006 / RequestTimeout)
    // subprocess-runner passes ERROR_CODES.MCP_ERR_006 ('RequestTimeout') as the code argument
    await assert.rejects(
      async function () {
        await spawnWithTimeout(command, args, options);
      },
      function (err) {
        assert.ok(
          err instanceof McpError,
          `Expected McpError but got ${err.constructor.name}: ${err.message}`
        );
        // err.code receives the value of ERROR_CODES.MCP_ERR_006 which is 'RequestTimeout'
        assert.equal(
          err.code,
          'RequestTimeout',
          `Expected RequestTimeout (MCP_ERR_006 value) but got ${err.code}`
        );
        return true;
      }
    );
  }, { timeout: 5000 });
});
