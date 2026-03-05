'use strict';
/**
 * @owner mais_tech_excell
 * Settings Loader - MAIS+ Framework
 * Cached loader for settings.local.json with template fallback.
 *
 * @module shared/settings-loader
 * @version 1.0.0
 */

const path = require('path');
const { getProjectRoot } = require('./project-root');
const { readJson } = require('./file-utils');

const PROJECT_ROOT = getProjectRoot();
const SETTINGS_LOCAL_PATH = path.join(PROJECT_ROOT, '.claude', 'settings.local.json');
const SETTINGS_TEMPLATE_PATH = path.join(PROJECT_ROOT, '.claude', 'settings.template.json');

let _cache = null;

/**
 * @owner mais_tech_excell
 * Load settings with local -> template fallback. Cached after first call.
 * @param {boolean} [refresh=false] - Force re-read from disk
 * @returns {Object} Settings object
 */
function getSettings(refresh) {
  if (_cache && !refresh) return _cache;
  _cache = readJson(SETTINGS_LOCAL_PATH, null) || readJson(SETTINGS_TEMPLATE_PATH, {});
  return _cache;
}

/**
 * @owner mais_tech_excell
 * Clear the settings cache.
 */
function resetSettingsCache() {
  _cache = null;
}

module.exports = { getSettings, resetSettingsCache, SETTINGS_LOCAL_PATH, SETTINGS_TEMPLATE_PATH };
