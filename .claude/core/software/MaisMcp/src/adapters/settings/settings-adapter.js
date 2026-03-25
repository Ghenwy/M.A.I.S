'use strict';
/**
 * MaisMcp - SettingsAdapter
 * Implements SettingsPort via settings-loader.js shared utility.
 * CRITICAL: Redacts all secret/credential fields before returning (SEC-TOKEN-001).
 */

const path = require('path');
const { createAdapterError } = require('../../domain/errors');

// Resolve project root: 7 levels up from this file
// __dirname = .../MaisMcp/src/adapters/settings/
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const SETTINGS_LOADER_PATH = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'scripts',
  'shared',
  'settings-loader'
);

// Pattern covering all secret-like field names
const SECRET_FIELD_PATTERN = /secret|token|password|credential|key|pat|auth/i;

let _settingsLoaderModule = null;

/**
 * Lazy-load settings-loader to defer require-time errors.
 *
 * @returns {{ getSettings }}
 */
function loadSettingsModule() {
  if (_settingsLoaderModule) {
    return _settingsLoaderModule;
  }

  try {
    _settingsLoaderModule = require(SETTINGS_LOADER_PATH);
  } catch (err) {
    throw createAdapterError(`Failed to load settings-loader module: ${err.message}`);
  }

  return _settingsLoaderModule;
}

/**
 * Recursively redact all fields with secret-like names.
 * Max recursion depth: 5 to prevent runaway on circular structures.
 *
 * @param {any} obj
 * @param {number} depth
 * @returns {any}
 */
function redactSecrets(obj, depth) {
  if (depth > 5) {
    return obj;
  }

  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(function redactItem(item) {
      return redactSecrets(item, depth + 1);
    });
  }

  const result = {};
  const keys = Object.keys(obj);

  for (const key of keys) {
    const isSecret = SECRET_FIELD_PATTERN.test(key);
    if (isSecret) {
      result[key] = '[REDACTED]';
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      result[key] = redactSecrets(obj[key], depth + 1);
    } else {
      result[key] = obj[key];
    }
  }

  return result;
}

class SettingsAdapter {
  /**
   * Get framework settings with all secrets redacted.
   *
   * @param {boolean} [refresh=false] - Force re-read from disk
   * @returns {Promise<{settings: object}>}
   */
  async get(refresh) {
    let settingsLoader;
    try {
      settingsLoader = loadSettingsModule();
    } catch (err) {
      throw err;
    }

    let raw;
    try {
      raw = settingsLoader.getSettings(refresh || false);
    } catch (err) {
      throw createAdapterError(`getSettings failed: ${err.message}`);
    }

    const safe = redactSecrets(raw || {}, 0);

    return { settings: safe };
  }
}

module.exports = { SettingsAdapter };
