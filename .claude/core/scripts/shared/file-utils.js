'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ File Utilities - Shared JSON I/O
 * Used by 71+ scripts across the framework
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');

/**
 * @owner mais_tech_excell
 * Read JSON file with default value fallback
 *
 * @param {string} filePath - Path to JSON file
 * @param {any} defaultValue - Value to return if file doesn't exist or fails to parse
 * @returns {any} Parsed JSON content or defaultValue
 */
function readJson(filePath, defaultValue = null) {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(content);
    }
    return defaultValue;
  } catch (e) {
    if (defaultValue !== null) return defaultValue;
    throw new Error(`Failed to read ${filePath}: ${e.message}`);
  }
}

/**
 * @owner mais_tech_excell
 * Write JSON file with optional atomic write
 *
 * @param {string} filePath - Path to write JSON file
 * @param {any} data - Data to serialize as JSON
 * @param {boolean} atomic - Use atomic write (temp file + rename)
 * @returns {void}
 */
function writeJson(filePath, data, atomic = true) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const jsonContent = JSON.stringify(data, null, 2);

  if (atomic) {
    const tempPath = `${filePath}.tmp`;
    fs.writeFileSync(tempPath, jsonContent, 'utf8');
    fs.renameSync(tempPath, filePath);
  } else {
    fs.writeFileSync(filePath, jsonContent, 'utf8');
  }
}

/**
 * @owner mais_tech_excell
 * Ensure directory exists, create if missing
 *
 * @param {string} dirPath - Directory path to ensure
 * @returns {void}
 */
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * @owner mais_tech_excell
 * Read file content with encoding
 *
 * @param {string} filePath - Path to file
 * @param {string} encoding - File encoding (default: utf8)
 * @returns {string} File content
 */
function readFile(filePath, encoding = 'utf8') {
  return fs.readFileSync(filePath, encoding);
}

/**
 * @owner mais_tech_excell
 * Write file content
 *
 * @param {string} filePath - Path to file
 * @param {string} content - Content to write
 * @param {string} encoding - File encoding (default: utf8)
 * @returns {void}
 */
function writeFile(filePath, content, encoding = 'utf8') {
  const dir = path.dirname(filePath);
  ensureDir(dir);
  fs.writeFileSync(filePath, content, encoding);
}

/**
 * @owner mais_tech_excell
 * Check if file exists
 *
 * @param {string} filePath - Path to check
 * @returns {boolean} True if file exists
 */
function fileExists(filePath) {
  return fs.existsSync(filePath);
}

/**
 * @owner mais_tech_excell
 * Delete file if exists
 *
 * @param {string} filePath - Path to delete
 * @returns {boolean} True if file was deleted
 */
function deleteFile(filePath) {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    return true;
  }
  return false;
}

module.exports = {
  readJson,
  writeJson,
  ensureDir,
  readFile,
  writeFile,
  fileExists,
  deleteFile
};
