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

describe('ContextAdapter error paths', function () {
  it('should handle minimal query without throwing', async function () {
    // Arrange
    const adapter = new ContextAdapter();
    const minimalQuery = 'x';
    const options = { limit: 5 };

    // Act
    const result = await adapter.search(minimalQuery, options);

    // Assert: shape contract is always maintained
    assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
    assert.ok(Array.isArray(result.modules), 'result.modules must be an array');
    assert.ok(typeof result.total === 'number', 'result.total must be a number');
    assert.ok(typeof result.query === 'string', 'result.query must be a string');
    assert.equal(result.total, result.modules.length, 'total must equal modules.length');
  });

  it('should return empty modules array for query with no matches', async function () {
    // Arrange
    const adapter = new ContextAdapter();
    const noMatchQuery = 'zzzzzzz_this_should_not_match_anything_zzzzzzz';
    const options = { limit: 10 };

    // Act
    const result = await adapter.search(noMatchQuery, options);

    // Assert
    assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
    assert.ok(Array.isArray(result.modules), 'result.modules must be an array');
    assert.equal(result.total, 0, 'total must be 0 when no matches found');
    assert.equal(result.modules.length, 0, 'modules array must be empty when no matches found');
  });

  it('should respect limit option in search', async function () {
    // Arrange
    const adapter = new ContextAdapter();
    const query = 'memory';
    const limitedOptions = { limit: 2 };

    // Act
    const result = await adapter.search(query, limitedOptions);

    // Assert: total returned must not exceed limit
    assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
    assert.ok(Array.isArray(result.modules), 'result.modules must be an array');
    assert.ok(result.total <= 2, `total must be <= limit (2), got ${result.total}`);
  });
});
