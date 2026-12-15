'use strict';
/**
 * MaisMcp - SearchAdapter
 * Implements MemorySearchPort via tfidf-search.js.
 * Handles index lifecycle (lazy load/build) and result mapping.
 */

const path = require('path');
const { createAdapterError } = require('../../domain/errors');

// Relative path from this adapter to tfidf-search.js
const TFIDF_PATH = path.join(
  __dirname,
  '..', '..', '..', '..', '..', '..', '..',
  '.claude', 'core', 'scripts', 'context', 'tfidf-search'
);

let _tfidfModule = null;

function getTfidf() {
  if (_tfidfModule) {
    return _tfidfModule;
  }
  _tfidfModule = require(TFIDF_PATH);
  return _tfidfModule;
}

/**
 * Map type filter from MCP protocol ('all') to tfidf option (null).
 *
 * @param {string} type
 * @returns {string|null}
 */
function mapTypeFilter(type) {
  if (type === 'all' || !type) {
    return null;
  }
  return type;
}

/**
 * Map raw tfidf result items to MCP ResultItem shape.
 *
 * @param {{ id: string, type: string, archived?: boolean, score: number, text: string }[]} rawResults
 * @returns {{ id: string, type: string, archived: boolean, score: number, content: string }[]}
 */
function mapResults(rawResults) {
  return rawResults.map(function mapItem(item) {
    return {
      id: item.id || '',
      type: item.type || 'unknown',
      archived: Boolean(item.archived),
      score: item.score || 0,
      content: item.text || ''
    };
  });
}

class SearchAdapter {
  /**
   * Search memory entries using TF-IDF.
   *
   * @param {string} query
   * @param {{ limit?: number, type?: string }} options
   * @returns {Promise<{ results: object[], total: number, took_ms: number }>}
   */
  async search(query, options) {
    const safeOptions = options || {};
    const startTime = Date.now();

    let tfidf;
    try {
      tfidf = getTfidf();
    } catch (loadErr) {
      throw createAdapterError(
        `Failed to load tfidf-search module: ${loadErr.message}`
      );
    }

    // Load or build the index
    let index;
    try {
      index = tfidf.loadIndex();
      if (!index) {
        index = tfidf.buildIndex();
      }
    } catch (indexErr) {
      throw createAdapterError(
        `Failed to load/build TF-IDF index: ${indexErr.message}`
      );
    }

    const typeFilter = mapTypeFilter(safeOptions.type);
    const maxResults = safeOptions.limit || 5;

    let rawResults;
    try {
      rawResults = tfidf.search(query, index, {
        type: typeFilter,
        maxResults,
        minScore: 0.01
      });
    } catch (searchErr) {
      throw createAdapterError(
        `TF-IDF search failed: ${searchErr.message}`
      );
    }

    const mappedResults = mapResults(rawResults);
    const tookMs = Date.now() - startTime;

    return {
      results: mappedResults,
      total: mappedResults.length,
      took_ms: tookMs
    };
  }
}

module.exports = { SearchAdapter };
