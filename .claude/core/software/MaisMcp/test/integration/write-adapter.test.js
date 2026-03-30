'use strict';
/**
 * Integration tests -- WriteAdapter
 * Calls the real memory-bank-writer module.
 * Each test is independent: no shared mutable state.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { WriteAdapter } = require('../../src/adapters/memory/write-adapter');
const { McpError } = require('../../src/domain/errors');

describe('WriteAdapter', function () {
  it('should successfully write framework memory entry and return entry_id', async function () {
    // Arrange
    const adapter = new WriteAdapter();
    const tier = 'framework';
    const content = 'MaisMcp integration test: write-adapter verified framework tier write path on ' + new Date().toISOString();
    const options = { description: 'integration-test-evidence' };

    // Act
    const result = await adapter.write(tier, content, options);

    // Assert: success contract
    assert.equal(result.success, true);
    // entry_id must be a non-empty string
    assert.ok(typeof result.entry_id === 'string');
    assert.ok(result.entry_id.length > 0, 'entry_id must not be empty');
    // took_ms must be a non-negative number
    assert.ok(typeof result.took_ms === 'number');
    assert.ok(result.took_ms >= 0);
  });

  it('should return success:false or throw McpError for invalid tier', async function () {
    // Arrange
    const adapter = new WriteAdapter();
    const invalidTier = 'nonexistent_tier';
    const content = 'This content would target an invalid tier that does not exist.';

    // Act + Assert: WriteAdapter throws McpError (MCP_ERR_004) for unknown tier
    // The adapter itself does the tier lookup before delegating to writer
    await assert.rejects(
      async function () {
        await adapter.write(invalidTier, content, {});
      },
      function (err) {
        assert.ok(err instanceof McpError, `Expected McpError, got ${err.constructor.name}: ${err.message}`);
        // MCP_ERR_004 = ValidationError (invalid tier)
        assert.equal(err.code, 'MCP_ERR_004');
        return true;
      }
    );
  });
});

describe('WriteAdapter error paths', function () {
  it('should accept patternType "positive" for mais memory writes', async function () {
    // Arrange
    const adapter = new WriteAdapter();
    const tier = 'mais';
    const content = 'Integration test: mais tier write with positive pattern type - ' + new Date().toISOString();
    const options = { description: 'integration-test-pattern', patternType: 'positive' };

    // Act
    const result = await adapter.write(tier, content, options);

    // Assert: result shape contract
    assert.equal(result.success, true, 'write must succeed with positive patternType');
    assert.ok(typeof result.entry_id === 'string', 'entry_id must be a string');
    assert.ok(result.entry_id.length > 0, 'entry_id must not be empty');
  });

  it('should accept patternType "negative" for mais memory writes', async function () {
    // Arrange
    const adapter = new WriteAdapter();
    const tier = 'mais';
    const content = 'Integration test: mais tier write with negative pattern type - ' + new Date().toISOString();
    const options = { description: 'integration-test-pattern', patternType: 'negative' };

    // Act
    const result = await adapter.write(tier, content, options);

    // Assert: result shape contract
    assert.equal(result.success, true, 'write must succeed with negative patternType');
    assert.ok(typeof result.entry_id === 'string', 'entry_id must be a string');
    assert.ok(result.entry_id.length > 0, 'entry_id must not be empty');
  });

  it('should successfully write even with minimal content', async function () {
    // Arrange
    const adapter = new WriteAdapter();
    const tier = 'framework';
    const content = 'x';
    const options = { description: 'minimal-content-test' };

    // Act
    const result = await adapter.write(tier, content, options);

    // Assert: adapter accepts minimal content
    assert.equal(result.success, true, 'write must succeed with minimal content');
    assert.ok(typeof result.entry_id === 'string', 'entry_id must be a string');
    assert.ok(result.entry_id.length > 0, 'entry_id must not be empty');
  });
});
