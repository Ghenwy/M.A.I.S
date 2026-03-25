'use strict';
/**
 * Integration tests -- ContextAdapter
 * Hits the real cascade-search-runner.js subprocess.
 * Read-only: no writes, no shared state.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { ContextAdapter } = require('../../src/adapters/context/context-adapter');

describe('ContextAdapter', function () {
  it('should return modules array from cascade-search with query "memory"', async function () {
    // Arrange
    const adapter = new ContextAdapter();
    const query = 'memory';
    const options = { limit: 10 };

    // Act
    const result = await adapter.search(query, options);

    // Assert: shape contract is always present
    assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
    assert.ok(Array.isArray(result.modules), 'result.modules must be an array');
    assert.ok(typeof result.total === 'number', `result.total must be a number, got ${typeof result.total}`);
    assert.ok(typeof result.query === 'string', `result.query must be a string, got ${typeof result.query}`);

    // total must be consistent with modules length
    assert.equal(result.total, result.modules.length);

    // Assert: if modules returned, each conforms to shape contract
    for (const mod of result.modules) {
      assert.ok(typeof mod.name === 'string', `module.name must be string, got ${typeof mod.name}`);
      assert.ok(typeof mod.path === 'string', `module.path must be string, got ${typeof mod.path}`);
      assert.ok(typeof mod.relevance === 'number', `module.relevance must be number, got ${typeof mod.relevance}`);
      assert.ok(typeof mod.description === 'string', `module.description must be string, got ${typeof mod.description}`);
    }
  });
});
