'use strict';
/**
 * MaisMcp - Input Schemas Loader
 * Loads tool request schemas from schemas/ directory.
 * Eliminates inline schema duplication in server.js.
 */

const path = require('path');
const fs = require('fs');

const SCHEMAS_DIR = path.resolve(__dirname, '..', '..', 'schemas');

/**
 * Load request schema for the given tool name.
 * Returns null if schema file does not exist.
 *
 * @param {string} toolName - e.g. 'mais_memory_search'
 * @returns {object|null}
 */
function loadInputSchema(toolName) {
  const schemaPath = path.join(SCHEMAS_DIR, toolName + '.request.json');
  let raw;
  try {
    raw = fs.readFileSync(schemaPath, 'utf8');
  } catch (_err) {
    return null;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (_err) {
    return null;
  }
  return parsed;
}

module.exports = { loadInputSchema };
