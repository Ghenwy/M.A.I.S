/**
 * @owner mais_tech_excell
 * MAIS+ TOON Helper
 * Standardized TOON operations for scripts
 *
 * TOON format: Binary compressed JSON (30-60% token savings)
 * This helper handles read/write operations with automatic fallback
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { fileExists } = require('./file-utils');

let _toon = null;
function getToon() {
  if (!_toon) {
    try {
      _toon = require('@toon-format/toon');
    } catch (_e) {
      _toon = null;
    }
  }
  return _toon;
}

/**
 * @owner mais_tech_excell
 * Encode data to TOON format
 * Uses @toon-format/toon package for real compression (30-60% token savings).
 * Falls back to JSON.stringify if package unavailable.
 *
 * @param {any} data - Data to encode
 * @returns {string} Encoded TOON string or JSON fallback
 */
function encode(data) {
  const toon = getToon();
  if (toon) {
    return toon.encode(data);
  }
  return JSON.stringify(data);
}

/**
 * @owner mais_tech_excell
 * Decode TOON format to data
 * Uses @toon-format/toon package for real decoding.
 * Falls back to JSON.parse if package unavailable.
 *
 * @param {Buffer|string} toonData - TOON encoded data
 * @returns {any} Decoded data
 */
function decode(toonData) {
  const toon = getToon();
  const str = Buffer.isBuffer(toonData) ? toonData.toString('utf8') : toonData;
  if (toon) {
    return toon.decode(str);
  }
  return JSON.parse(str);
}

/**
 * @owner mais_tech_excell
 * Read JSON file with TOON fallback
 * Returns .toon content if fresh, otherwise .json
 *
 * @param {string} jsonPath - Path to JSON file
 * @returns {any} Parsed data
 */
function toonRead(jsonPath) {
  const toonPath = jsonPath.replace('.json', '.toon');

  // Try TOON first if it exists and is fresh
  if (fileExists(toonPath)) {
    const jsonMtime = fileExists(jsonPath)
      ? fs.statSync(jsonPath).mtime
      : new Date(0);
    const toonMtime = fs.statSync(toonPath).mtime;

    if (toonMtime >= jsonMtime) {
      try {
        const toonContent = fs.readFileSync(toonPath);
        return decode(toonContent);
      } catch (e) {
        // Fallback to JSON if TOON fails
      }
    }
  }

  // Fallback to JSON
  if (!fileExists(jsonPath)) {
    return null;
  }

  const jsonContent = fs.readFileSync(jsonPath, 'utf8');
  return JSON.parse(jsonContent);
}

/**
 * @owner mais_tech_excell
 * Write data to both JSON and TOON formats
 * TOON is only created if it provides significant savings
 *
 * @param {string} jsonPath - Path to JSON file
 * @param {any} data - Data to write
 * @param {number} minSavings - Minimum savings percentage to create TOON (default: 0.10 = 10%)
 * @returns {Object} Result { success, toonUsed, savings }
 */
function toonWrite(jsonPath, data, minSavings = 0.10) {
  try {
    // Write JSON (always)
    const jsonContent = JSON.stringify(data, null, 2);
    const dir = path.dirname(jsonPath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(jsonPath, jsonContent, 'utf8');

    // Try to create TOON if it provides savings
    const toonContent = encode(data);
    const jsonSize = jsonContent.length;
    const toonSize = Buffer.isBuffer(toonContent) ? toonContent.length : toonContent.length;

    const savings = 1 - (toonSize / jsonSize);
    const toonUsed = savings >= minSavings;

    if (toonUsed) {
      const toonPath = jsonPath.replace('.json', '.toon');
      fs.writeFileSync(toonPath, toonContent);
    }

    return {
      success: true,
      toonUsed,
      savings: Math.round(savings * 100) / 100,
      jsonSize,
      toonSize: toonUsed ? toonSize : 0
    };
  } catch (e) {
    return {
      success: false,
      error: e.message,
      toonUsed: false
    };
  }
}

/**
 * @owner mais_tech_excell
 * Delete both JSON and TOON files
 *
 * @param {string} jsonPath - Path to JSON file
 * @returns {Object} Result { jsonDeleted, toonDeleted }
 */
function toonDelete(jsonPath) {
  const toonPath = jsonPath.replace('.json', '.toon');

  const jsonDeleted = fileExists(jsonPath)
    ? (() => { fs.unlinkSync(jsonPath); return true; })()
    : false;

  const toonDeleted = fileExists(toonPath)
    ? (() => { fs.unlinkSync(toonPath); return true; })()
    : false;

  return { jsonDeleted, toonDeleted };
}

/**
 * @owner mais_tech_excell
 * Check if TOON file exists and is fresh
 *
 * @param {string} jsonPath - Path to JSON file
 * @returns {boolean} True if TOON exists and is >= JSON mtime
 */
function toonExists(jsonPath) {
  const toonPath = jsonPath.replace('.json', '.toon');

  if (!fileExists(toonPath)) {
    return false;
  }

  if (!fileExists(jsonPath)) {
    return true; // TOON exists but JSON doesn't
  }

  const toonMtime = fs.statSync(toonPath).mtime;
  const jsonMtime = fs.statSync(jsonPath).mtime;

  return toonMtime >= jsonMtime;
}

/**
 * @owner mais_tech_excell
 * Get file stats for JSON and TOON
 *
 * @param {string} jsonPath - Path to JSON file
 * @returns {Object} Stats { jsonExists, toonExists, jsonSize, toonSize, fresh }
 */
function toonStats(jsonPath) {
  const toonPath = jsonPath.replace('.json', '.toon');

  const result = {
    jsonExists: fileExists(jsonPath),
    toonExists: fileExists(toonPath),
    jsonSize: 0,
    toonSize: 0,
    fresh: false
  };

  if (result.jsonExists) {
    result.jsonSize = fs.statSync(jsonPath).size;
  }

  if (result.toonExists) {
    result.toonSize = fs.statSync(toonPath).size;
  }

  if (result.jsonExists && result.toonExists) {
    const toonMtime = fs.statSync(toonPath).mtime;
    const jsonMtime = fs.statSync(jsonPath).mtime;
    result.fresh = toonMtime >= jsonMtime;
  }

  return result;
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);

  let operation = null;
  let targetPath = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--read' || args[i] === '--write' || args[i] === '--delete' || args[i] === '--stats') {
      operation = args[i].replace('--', '');
      targetPath = args[++i];
    }
  }

  if (!operation || !targetPath) {
    console.error('Usage: node toon-helper.js --read <path.json> | --write <path.json> | --delete <path.json> | --stats <path.json>');
    process.exit(1);
  }

  switch (operation) {
    case 'read':
      const data = toonRead(targetPath);
      console.log(JSON.stringify(data, null, 2));
      break;

    case 'write':
      console.error('Error: --write requires data via stdin (not implemented in CLI)');
      process.exit(1);

    case 'delete':
      const delResult = toonDelete(targetPath);
      console.log(JSON.stringify(delResult, null, 2));
      break;

    case 'stats':
      const stats = toonStats(targetPath);
      console.log(JSON.stringify(stats, null, 2));
      break;
  }

  process.exit(0);
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  toonRead,
  toonWrite,
  toonDelete,
  toonExists,
  toonStats,
  encode,
  decode
};
