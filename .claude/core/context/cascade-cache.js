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
   * Load cache from file
   */
  load() {
    const cachePath = path.resolve(this.cache_file);
    if (fs.existsSync(cachePath)) {
      try {
        const content = fs.readFileSync(cachePath, 'utf8');
        return JSON.parse(content);
      } catch (e) {
        console.error('CascadeCache: Error loading cache, starting fresh');
        return {};
      }
    }
    return {};
  }

  /**
   * Save cache to file
   */
  save() {
    const cachePath = path.resolve(this.cache_file);
    const cache_dir = path.dirname(cachePath);

    if (!fs.existsSync(cache_dir)) {
      fs.mkdirSync(cache_dir, { recursive: true });
    }
    fs.writeFileSync(cachePath, JSON.stringify(this.cache, null, 2));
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
}

// Singleton instance
const cacheInstance = new PersistentCascadeCache();

module.exports = cacheInstance;
module.exports.PersistentCascadeCache = PersistentCascadeCache;
