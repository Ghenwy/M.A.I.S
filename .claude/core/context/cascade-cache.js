/**
 * Cascade v2.0 - Persistent Cache
 *
 * File-based cache with configurable TTL per scenario.
 * Singleton pattern for consistent access.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0
 */

const fs = require('fs');
const path = require('path');
const { CASCADE_CONFIG } = require('./cascade-config.js');
const ToonManager = require('../scripts/toon/toon-manager.js');
const { encode } = require('@toon-format/toon');
const logger = require('./cascade-logger.js');

class PersistentCascadeCache {
  constructor(options = {}) {
    this.cache_file = CASCADE_CONFIG.cache?.file || '.claude/Framework/cache/cascade-cache.json';
    // TTL configurable por tipo de contexto (en ms)
    this.ttl_config = CASCADE_CONFIG.cache?.ttl_by_scenario || {
      default: 24 * 60 * 60 * 1000,      // 24 horas default
      session_start: 4 * 60 * 60 * 1000,  // 4 horas - cambia poco
      agent_execution: 12 * 60 * 60 * 1000, // 12 horas
      command_execution: 6 * 60 * 60 * 1000, // 6 horas
      skill_invocation: 48 * 60 * 60 * 1000, // 48 horas - skills son estables
      debugging: 2 * 60 * 60 * 1000,       // 2 horas - contexto cambia rapido
      testing: 8 * 60 * 60 * 1000          // 8 horas
    };
    this.cache = this.load();
  }

  /**
   * Load cache from file using ToonManager
   * Prefers .toon over .json for automatic token optimization
   */
  load() {
    try {
      // Use ToonManager - automatically prefers .toon over .json
      const cache = ToonManager.read(this.cache_file);
      if (cache && Object.keys(cache).length > 0) {
        logger.debug(`Cache loaded from ToonManager: ${Object.keys(cache).length} entries`);
        return cache;
      }
      return {};
    } catch (e) {
      logger.error(`CascadeCache: Error loading cache, starting fresh: ${e.message}`);
      return {};
    }
  }

  /**
   * Save cache to file using ToonManager
   * Automatically creates both .json and .toon for maximum compatibility
   * Uses byte-based threshold instead of token estimation for accuracy
   */
  save() {
    try {
      const cachePath = path.resolve(this.cache_file);
      const cache_dir = path.dirname(cachePath);

      if (!fs.existsSync(cache_dir)) {
        fs.mkdirSync(cache_dir, { recursive: true });
      }

      // Write JSON (Source of Truth)
      const jsonContent = JSON.stringify(this.cache, null, 2);
      fs.writeFileSync(cachePath, jsonContent);

      // Generate TOON if byte savings > 10%
      try {
        const toonContent = encode(this.cache);
        const savings = 1 - (toonContent.length / jsonContent.length);

        if (savings > 0.10) {
          const toonPath = cachePath.replace('.json', '.toon');
          fs.writeFileSync(toonPath, toonContent);
          logger.debug(`Cache saved with TOON: ${Object.keys(this.cache).length} entries, ${Math.round(savings * 100)}% savings`);
        } else {
          logger.debug(`Cache saved JSON only: ${Object.keys(this.cache).length} entries (TOON savings ${Math.round(savings * 100)}% below threshold)`);
        }
      } catch (toonError) {
        logger.warn(`TOON generation failed, JSON only: ${toonError.message}`);
      }
    } catch (e) {
      logger.error(`Failed to save cache: ${e.message}`);
    }
  }

  /**
   * Get cached context by key
   */
  get(key, scenario = 'default') {
    const entry = this.cache[key];
    if (!entry) return null;

    // Usar TTL especifico del escenario o default
    const ttl = this.ttl_config[scenario] || this.ttl_config.default;

    if (Date.now() - entry.timestamp > ttl) {
      delete this.cache[key];
      this.save();
      return null;
    }

    entry.hits++;
    entry.last_access = Date.now();
    this.save();

    return entry.context;
  }

  /**
   * Set cached context
   */
  set(key, context, scenario = 'default') {
    const ttl = this.ttl_config[scenario] || this.ttl_config.default;
    this.cache[key] = {
      context: context,
      timestamp: Date.now(),
      ttl: ttl,
      scenario: scenario,
      hits: 0,
      last_access: Date.now()
    };
    this.save();
  }

  /**
   * Check if key exists and is fresh
   */
  has(key, scenario = 'default') {
    return this.get(key, scenario) !== null;
  }

  /**
   * Delete specific key
   */
  delete(key) {
    if (this.cache[key]) {
      delete this.cache[key];
      this.save();
      return true;
    }
    return false;
  }

  /**
   * Invalidate cache by scenario, pattern, or age
   */
  invalidate(options = {}) {
    const { scenario, pattern, olderThan } = options;
    let invalidated = 0;

    for (const [key, entry] of Object.entries(this.cache)) {
      let shouldDelete = false;

      if (scenario && entry.scenario === scenario) {
        shouldDelete = true;
      }
      if (pattern && key.includes(pattern)) {
        shouldDelete = true;
      }
      if (olderThan && Date.now() - entry.timestamp > olderThan) {
        shouldDelete = true;
      }

      if (shouldDelete) {
        delete this.cache[key];
        invalidated++;
      }
    }

    if (invalidated > 0) {
      this.save();
    }
    return invalidated;
  }

  /**
   * Clear entire cache
   */
  clear() {
    const count = Object.keys(this.cache).length;
    this.cache = {};
    this.save();
    return count;
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const entries = Object.values(this.cache);
    const byScenario = {};

    for (const entry of entries) {
      const scenario = entry.scenario || 'unknown';
      byScenario[scenario] = (byScenario[scenario] || 0) + 1;
    }

    return {
      size: Object.keys(this.cache).length,
      totalHits: entries.reduce((sum, e) => sum + (e.hits || 0), 0),
      byScenario,
      entries: entries.map(e => ({
        key: Object.keys(this.cache).find(k => this.cache[k] === e),
        scenario: e.scenario,
        hits: e.hits || 0,
        age: Math.floor((Date.now() - e.timestamp) / 1000) + 's',
        ttl_remaining: Math.max(0, Math.floor((e.ttl - (Date.now() - e.timestamp)) / 1000)) + 's'
      }))
    };
  }

  /**
   * Get top entries by hits
   */
  getTopEntries(limit = 5) {
    const entries = Object.entries(this.cache);
    return entries
      .sort((a, b) => (b[1].hits || 0) - (a[1].hits || 0))
      .slice(0, limit)
      .map(([key, entry]) => ({
        key,
        hits: entry.hits || 0,
        scenario: entry.scenario,
        age: Math.floor((Date.now() - entry.timestamp) / 1000 / 60) + 'min'
      }));
  }

  /**
   * P2.1: Pre-flight cache operations
   * Cache pre-flight context for repeated command executions
   */
  // Preflight cache constants (class properties)
  static PREFLIGHT_CACHE_KEY = 'preflight_context';
  static PREFLIGHT_CACHE_TTL = 3600000; // 1 hour

  /**
   * Get pre-flight context from cache
   * @param {string} commandType - Command type (mais_prd_gen, mais_plan_creator, etc.)
   * @returns {Object|null} Cached pre-flight context or null
   */
  getPreflightContext(commandType) {
    const entry = this.get(PersistentCascadeCache.PREFLIGHT_CACHE_KEY, 'preflight');

    if (!entry || !entry.value) {
      return null;
    }

    // Check if command-specific context exists
    if (entry.value[commandType]) {
      const cmdEntry = entry.value[commandType];

      // Check age
      const age = Date.now() - new Date(cmdEntry.timestamp).getTime();
      if (age < PersistentCascadeCache.PREFLIGHT_CACHE_TTL) {
        return cmdEntry.context;
      }
    }

    return null;
  }

  /**
   * Set pre-flight context in cache
   * @param {string} commandType - Command type
   * @param {Object} context - Pre-flight context to cache
   * @returns {void}
   */
  setPreflightContext(commandType, context) {
    let entry = this.get(PersistentCascadeCache.PREFLIGHT_CACHE_KEY, 'preflight') || {
      value: {},
      timestamp: Date.now()
    };

    if (!entry.value) {
      entry.value = {};
    }

    entry.value[commandType] = {
      context,
      timestamp: new Date().toISOString()
    };

    entry.timestamp = Date.now();
    this.cache[PersistentCascadeCache.PREFLIGHT_CACHE_KEY] = entry;
    this.save();
  }

  /**
   * Invalidate pre-flight cache for specific command or all
   * @param {string} [commandType] - Command type to invalidate, or all if null
   * @returns {void}
   */
  invalidatePreflightCache(commandType = null) {
    const entry = this.get(PersistentCascadeCache.PREFLIGHT_CACHE_KEY, 'preflight');

    if (!entry || !entry.value) {
      return;
    }

    if (commandType) {
      // Invalidate specific command
      delete entry.value[commandType];
    } else {
      // Invalidate all pre-flight cache
      entry.value = {};
    }

    this.cache[PersistentCascadeCache.PREFLIGHT_CACHE_KEY] = entry;
    this.save();
  }
}

// Singleton instance
const cacheInstance = new PersistentCascadeCache();

module.exports = cacheInstance;
module.exports.PersistentCascadeCache = PersistentCascadeCache;
