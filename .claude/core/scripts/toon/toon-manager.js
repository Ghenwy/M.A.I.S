#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * TOON Manager for MAIS+ Framework
 *
 * Dual-Storage Asymmetric Architecture:
 * - JSON is Source of Truth (always written)
 * - TOON is read cache (preferred for LLM context)
 *
 * Usage:
 *   const ToonManager = require('./toon-manager.js');
 *
 *   // Read (prefers TOON, falls back to JSON)
 *   const data = ToonManager.read('.claude/Memory/agentMemory.json');
 *
 *   // Write (writes JSON, invalidates TOON)
 *   ToonManager.write('.claude/Memory/agentMemory.json', data);
 */

const { encode, decode } = require('@toon-format/toon');
const fs = require('fs');
const path = require('path');
const { unwrapVersionedDocument } = require('../shared/versioned-persistence');

const PROJECT_ROOT = process.cwd();

// Minimum savings threshold to use TOON (15%)
const MIN_SAVINGS_THRESHOLD = 0.15;

class ToonManager {
  /**
   * Read JSON file with TOON cache preference
   *
   * @param {string} jsonPath - Path to JSON file (relative or absolute)
   * @returns {object} Parsed data
   */
  static read(jsonPath) {
    const absolutePath = this._resolvePath(jsonPath);
    const toonPath = absolutePath.replace('.json', '.toon');

    const cached = this._tryReadToon(toonPath, absolutePath);
    if (cached !== null) return cached;

    // Fallback: read JSON
    const jsonContent = fs.readFileSync(absolutePath, 'utf8');
    const data = unwrapVersionedDocument(JSON.parse(jsonContent));

    // Generate TOON cache for next time (async, non-blocking)
    this._generateCacheAsync(absolutePath, data);

    return data;
  }

  static _tryReadToon(toonPath, absolutePath) {
    if (!fs.existsSync(toonPath) || !fs.existsSync(absolutePath)) return null;
    const jsonStat = fs.statSync(absolutePath);
    const toonStat = fs.statSync(toonPath);
    if (toonStat.mtime < jsonStat.mtime) return null;
    try {
      return unwrapVersionedDocument(decode(fs.readFileSync(toonPath, 'utf8')));
    } catch (e) {
      console.warn(`[ToonManager] TOON decode error, falling back to JSON: ${e.message}`);
      return null;
    }
  }

  /**
   * Read and return TOON content directly (for LLM context)
   *
   * @param {string} jsonPath - Path to JSON file
   * @returns {object} { content: string, format: 'toon'|'json', cached: boolean }
   */
  static readRaw(jsonPath) {
    const absolutePath = this._resolvePath(jsonPath);
    const toonPath = absolutePath.replace('.json', '.toon');

    const raw = this._tryReadToonRaw(toonPath, absolutePath);
    if (raw !== null) return raw;

    // Fallback: return JSON content
    return {
      content: fs.readFileSync(absolutePath, 'utf8'),
      format: 'json',
      cached: false
    };
  }

  static _tryReadToonRaw(toonPath, absolutePath) {
    if (!fs.existsSync(toonPath) || !fs.existsSync(absolutePath)) return null;
    const jsonStat = fs.statSync(absolutePath);
    const toonStat = fs.statSync(toonPath);
    if (toonStat.mtime < jsonStat.mtime) return null;
    try {
      return { content: fs.readFileSync(toonPath, 'utf8'), format: 'toon', cached: true };
    } catch (e) {
      return null;
    }
  }

  /**
   * Write data to JSON and invalidate TOON cache
   *
   * @param {string} jsonPath - Path to JSON file
   * @param {object} data - Data to write
   * @param {object} options - { pretty: boolean }
   */
  static write(jsonPath, data, options = {}) {
    const absolutePath = this._resolvePath(jsonPath);
    const toonPath = absolutePath.replace('.json', '.toon');

    // Ensure directory exists
    const dir = path.dirname(absolutePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Write JSON (Source of Truth)
    const jsonContent = options.pretty !== false
      ? JSON.stringify(data, null, 2)
      : JSON.stringify(data);

    fs.writeFileSync(absolutePath, jsonContent);

    // Invalidate TOON cache
    if (fs.existsSync(toonPath)) {
      fs.unlinkSync(toonPath);
    }
  }

  /**
   * Write and immediately generate TOON cache
   *
   * @param {string} jsonPath - Path to JSON file
   * @param {object} data - Data to write
   * @param {object} options - { pretty: boolean }
   */
  static writeWithCache(jsonPath, data, options = {}) {
    this.write(jsonPath, data, options);

    // Generate TOON immediately
    const absolutePath = this._resolvePath(jsonPath);
    this._generateCache(absolutePath, data);
  }

  /**
   * Check if TOON cache is fresh for a JSON file
   *
   * @param {string} jsonPath - Path to JSON file
   * @returns {boolean}
   */
  static isCacheFresh(jsonPath) {
    const absolutePath = this._resolvePath(jsonPath);
    const toonPath = absolutePath.replace('.json', '.toon');

    if (!fs.existsSync(toonPath) || !fs.existsSync(absolutePath)) {
      return false;
    }

    const jsonStat = fs.statSync(absolutePath);
    const toonStat = fs.statSync(toonPath);

    return toonStat.mtime >= jsonStat.mtime;
  }

  /**
   * Get token savings for a file
   *
   * @param {string} jsonPath - Path to JSON file
   * @returns {object} { jsonTokens, toonTokens, savings, savingsPercent }
   */
  static getSavings(jsonPath) {
    const absolutePath = this._resolvePath(jsonPath);
    const toonPath = absolutePath.replace('.json', '.toon');

    const jsonContent = fs.readFileSync(absolutePath, 'utf8');
    const jsonTokens = this._estimateTokens(jsonContent);

    if (!fs.existsSync(toonPath)) {
      return { jsonTokens, toonTokens: null, savings: 0, savingsPercent: 0 };
    }

    const toonContent = fs.readFileSync(toonPath, 'utf8');
    const toonTokens = this._estimateTokens(toonContent);
    const savings = jsonTokens - toonTokens;
    const savingsPercent = Math.round((savings / jsonTokens) * 100);

    return { jsonTokens, toonTokens, savings, savingsPercent };
  }

  // Private methods

  static _resolvePath(jsonPath) {
    if (path.isAbsolute(jsonPath)) {
      return jsonPath;
    }
    return path.resolve(PROJECT_ROOT, jsonPath);
  }

  static _estimateTokens(str) {
    return Math.ceil(str.length / 4);
  }

  static _generateCache(absolutePath, data) {
    try {
      const toonPath = absolutePath.replace('.json', '.toon');
      const jsonContent = JSON.stringify(data);
      const toonContent = encode(data);

      // Only generate if savings > threshold
      const jsonTokens = this._estimateTokens(jsonContent);
      const toonTokens = this._estimateTokens(toonContent);
      const savings = 1 - (toonTokens / jsonTokens);

      if (savings >= MIN_SAVINGS_THRESHOLD) {
        fs.writeFileSync(toonPath, toonContent);
      }
    } catch (e) {
      // Silent fail - cache generation is optional
    }
  }

  static _generateCacheAsync(absolutePath, data) {
    // Use setImmediate for non-blocking cache generation
    setImmediate(() => {
      this._generateCache(absolutePath, data);
    });
  }
}

module.exports = ToonManager;
