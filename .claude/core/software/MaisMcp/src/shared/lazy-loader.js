'use strict';
/**
 * MaisMcp - Lazy Loader Utility
 * Factory function that creates lazy-require closures with consistent error handling.
 * Eliminates duplicated null-check + try/catch + require patterns across adapters.
 *
 * Usage:
 *   const loadSettings = makeLazyLoader(SETTINGS_PATH, 'settings-loader');
 *   const module = loadSettings(); // throws createAdapterError on failure
 */

const { createAdapterError } = require('../domain/errors');

/**
 * Create a lazy-loading closure for the given module path.
 *
 * @param {string} modulePath - Absolute path to module (use path.join/resolve)
 * @param {string} label - Human-readable name for error messages
 * @returns {function(): *} Loader function that caches and returns the module
 */
function makeLazyLoader(modulePath, label) {
  let cached = null;

  return function loadModule() {
    if (cached !== null) {
      return cached;
    }

    let loaded;
    try {
      loaded = require(modulePath);
    } catch (err) {
      throw createAdapterError('Failed to load ' + label + ': ' + err.message);
    }

    cached = loaded;
    return cached;
  };
}

module.exports = { makeLazyLoader };
