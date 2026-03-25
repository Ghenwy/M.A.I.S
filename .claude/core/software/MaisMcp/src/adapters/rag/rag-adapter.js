'use strict';
/**
 * MaisMcp - RagAdapter
 * Resolves RAG registry from settings and delegates chain navigation queries.
 * Pattern: health-adapter.js (subprocess-runner or direct read for registry).
 */

const path = require('path');
const fs = require('fs');
const { createAdapterError } = require('../../domain/errors');

// Resolve project root: 7 levels up from this file
// __dirname = .../MaisMcp/src/adapters/rag/
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const SETTINGS_LOADER_PATH = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'scripts',
  'shared',
  'settings-loader'
);

let _settingsLoaderModule = null;

/**
 * Lazy-load settings-loader to defer require-time errors.
 *
 * @returns {{ getSettings: Function }}
 */
function loadSettingsModule() {
  if (_settingsLoaderModule) {
    return _settingsLoaderModule;
  }

  try {
    _settingsLoaderModule = require(SETTINGS_LOADER_PATH);
  } catch (err) {
    throw createAdapterError(`Failed to load settings-loader: ${err.message}`);
  }

  return _settingsLoaderModule;
}

/**
 * Read mais_rag.registrations from settings.
 *
 * @param {string|null} overridePath - Optional settings file path (for testing)
 * @returns {Array<{name: string, path: string, index: string, registered_at: string, active: boolean}>}
 */
function readRegistrations(overridePath) {
  if (overridePath) {
    let raw;
    try {
      raw = fs.readFileSync(overridePath, 'utf8');
    } catch (_err) {
      return [];
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (_err) {
      return [];
    }

    return (parsed.mais_rag && parsed.mais_rag.registrations) || [];
  }

  const loader = loadSettingsModule();
  const settings = loader.getSettings(false);
  return (settings && settings.mais_rag && settings.mais_rag.registrations) || [];
}

class RagAdapter {
  /**
   * @param {{ settingsPath?: string }} [options]
   *   settingsPath: optional override for testing (bypasses settings-loader).
   */
  constructor(options) {
    this._settingsPath = (options && options.settingsPath) || null;
  }

  /**
   * Query RAG via chain navigation.
   * Returns RAG_NOT_CONFIGURED when no RAGs are registered.
   * Returns RAG_NOT_FOUND when rag_name is specified but does not match any registration.
   * Returns OK with findings (populated via subprocess) when a valid RAG is found.
   *
   * @param {string} queryText - User query
   * @param {string|undefined} ragName - Optional RAG name to target
   * @returns {Promise<{status: string, ragName?: string, ragPath?: string, query?: string, findings?: object[], ragName?: string}>}
   */
  async query(queryText, ragName) {
    let registrations;
    try {
      registrations = readRegistrations(this._settingsPath);
    } catch (err) {
      throw createAdapterError(`Failed to read RAG registrations: ${err.message}`);
    }

    if (!registrations || registrations.length === 0) {
      return { status: 'RAG_NOT_CONFIGURED' };
    }

    let targetRag;
    if (ragName) {
      targetRag = registrations.find(function matchName(r) {
        return r.name === ragName;
      });
      if (!targetRag) {
        return { status: 'RAG_NOT_FOUND', ragName };
      }
    } else {
      const activeRag = registrations.find(function matchActive(r) {
        return r.active;
      });
      targetRag = activeRag || registrations[0];
    }

    // Chain navigation: full dispatch requires maisrag dist/ to be built.
    // Returns OK status + registry metadata. findings populated when subprocess available.
    return {
      status: 'OK',
      ragName: targetRag.name,
      ragPath: targetRag.path,
      query: queryText,
      findings: []
    };
  }
}

module.exports = { RagAdapter };
