'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Resolver Base
 * Shared resolver pattern for file/path resolution
 *
 * Used by: plan-resolver.js, analysis-resolver.js, target-resolver.js, prd-detector.js
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { fileExists, readJson } = require('./file-utils');

/**
 * @owner mais_tech_excell
 * Search for file in multiple possible locations
 *
 * @param {string[]} searchPaths - Array of paths to search
 * @param {string} filename - Filename to look for
 * @returns {string|null} Resolved path or null if not found
 */
function resolveFile(searchPaths, filename) {
  for (const searchPath of searchPaths) {
    const fullPath = path.join(searchPath, filename);
    if (fileExists(fullPath)) {
      return fullPath;
    }
  }
  return null;
}

/**
 * @owner mais_tech_excell
 * Auto-detect latest file matching pattern
 *
 * @param {string} searchDir - Directory to search
 * @param {RegExp} pattern - Pattern to match filenames
 * @returns {string|null} Path to latest matching file or null
 */
function autoDetectLatest(searchDir, pattern) {
  if (!fs.existsSync(searchDir)) {
    return null;
  }

  const files = fs.readdirSync(searchDir)
    .filter(f => pattern.test(f))
    .map(f => ({
      name: f,
      path: path.join(searchDir, f),
      mtime: fs.statSync(path.join(searchDir, f)).mtime
    }))
    .sort((a, b) => b.mtime - a.mtime);

  return files.length > 0 ? files[0].path : null;
}

/**
 * @owner mais_tech_excell
 * Validate JSON file against required fields
 *
 * @param {string} filePath - Path to JSON file
 * @param {string[]} requiredFields - Array of required field names (dot notation supported)
 * @returns {Object} Validation result { valid, errors, data }
 */
function validateJson(filePath, requiredFields = []) {
  const result = {
    valid: false,
    errors: [],
    data: null
  };

  if (!fileExists(filePath)) {
    result.errors.push('File not found');
    return result;
  }

  try {
    const data = readJson(filePath);
    result.data = data;

    for (const field of requiredFields) {
      const keys = field.split('.');
      let current = data;
      let missing = false;

      for (const key of keys) {
        if (current === undefined || current === null || !current.hasOwnProperty(key)) {
          missing = true;
          break;
        }
        current = current[key];
      }

      if (missing) {
        result.errors.push(`Missing required field: ${field}`);
      }
    }

    result.valid = result.errors.length === 0;
  } catch (e) {
    result.errors.push(`Failed to parse JSON: ${e.message}`);
  }

  return result;
}

/**
 * @owner mais_tech_excell
 * Resolve command input (explicit path or auto-detect)
 *
 * @param {string} inputPath - Explicit path or null for auto-detect
 * @param {Object} options - Resolution options
 * @returns {Object} Resolution result { success, path, detected, error }
 */
function resolveInput(inputPath, options = {}) {
  const {
    searchDirs = ['.'],
    pattern = null,
    requiredFields = [],
    fileType = 'json'
  } = options;

  const result = {
    success: false,
    path: null,
    detected: false,
    error: null
  };

  let targetPath = inputPath;

  // Auto-detect if no explicit path
  if (!targetPath) {
    if (!pattern) {
      result.error = 'No input path and no pattern for auto-detection';
      return result;
    }

    // Search in provided directories
    for (const dir of searchDirs) {
      const detected = autoDetectLatest(dir, pattern);
      if (detected) {
        targetPath = detected;
        result.detected = true;
        break;
      }
    }

    if (!targetPath) {
      result.error = 'No file found matching pattern';
      return result;
    }
  }

  // Validate file exists
  if (!fileExists(targetPath)) {
    result.error = `File not found: ${targetPath}`;
    return result;
  }

  // Validate JSON if required
  if (fileType === 'json' && requiredFields.length > 0) {
    const validation = validateJson(targetPath, requiredFields);
    if (!validation.valid) {
      result.error = `Validation failed: ${validation.errors.join(', ')}`;
      return result;
    }
  }

  result.success = true;
  result.path = targetPath;
  return result;
}

module.exports = {
  resolveFile,
  autoDetectLatest,
  validateJson,
  resolveInput,
  fileExists
};
