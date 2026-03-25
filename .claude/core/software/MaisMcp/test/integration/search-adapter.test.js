'use strict';
/**
 * Integration tests -- SearchAdapter
 * Hits the real tfidf-search module and real memory files on disk.
 * Tests are read-only: no writes, no shared state.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { SearchAdapter } = require('../../src/adapters/memory/search-adapter');

describe('SearchAdapter', function () {
  it('should return results array (may be empty) from tfidf-search without throwing', async function () {
    // Arrange
    const adapter = new SearchAdapter();
    const query = 'agent memory framework';
    const options = { limit: 5, type: 'all' };

    // Act
    const result = await adapter.search(query, options);

    // Assert: shape contract is always present regardless of empty/non-empty results
    assert.ok(typeof result === 'object' && result !== null);
    assert.ok(Array.isArray(result.results));
    assert.ok(typeof result.total === 'number');
    assert.ok(typeof result.took_ms === 'number');
    assert.ok(result.took_ms >= 0);
    // total must be consistent with results length
    assert.equal(result.total, result.results.length);
  });

  it('should return results with id, type, score, content fields when memory files exist', async function () {
    // Arrange
    const adapter = new SearchAdapter();
    const query = 'knowledge pattern behavior';
    const options = { limit: 10, type: 'all' };

    // Act
    const result = await adapter.search(query, options);

    // Assert: if results come back, each item must conform to the ResultItem shape
    for (const item of result.results) {
      // id must be a string (may be empty string for items without id)
      assert.ok(typeof item.id === 'string', `item.id should be string, got ${typeof item.id}`);
      // type must be a string
      assert.ok(typeof item.type === 'string', `item.type should be string, got ${typeof item.type}`);
      // score must be a number (may be 0)
      assert.ok(typeof item.score === 'number', `item.score should be number, got ${typeof item.score}`);
      // content must be a string (mapped from item.text)
      assert.ok(typeof item.content === 'string', `item.content should be string, got ${typeof item.content}`);
    }

    // Assert: total matches length regardless of count
    assert.equal(result.total, result.results.length);
  });
});
