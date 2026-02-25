/**
 * Cascade v2.0 - Cache Cleanup
 *
 * Removes stale cache entries (old + zero hits).
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_CACHE_FILE = '.claude/Framework/cache/cascade-cache.json';

/**
 * Cleanup stale cache entries
 */
function cleanupStaleCache(options = {}) {
  const {
    maxAgeDays = 7,
    maxHits = 0,
    cacheFile = DEFAULT_CACHE_FILE,
    dryRun = false
  } = options;

  if (!fs.existsSync(cacheFile)) {
    console.log('Cache file not found');
    return { cleaned: 0, remaining: 0 };
  }

  const cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  const now = Date.now();
  const maxAge = maxAgeDays * 24 * 60 * 60 * 1000;

  const toDelete = [];
  const toKeep = [];

  for (const [key, entry] of Object.entries(cache)) {
    const age = now - (entry.timestamp || 0);
    const hits = entry.hits || 0;

    if (age > maxAge && hits <= maxHits) {
      toDelete.push({ key, age: Math.floor(age / 1000 / 60 / 60 / 24), hits });
    } else {
      toKeep.push(key);
    }
  }

  if (toDelete.length > 0 && !dryRun) {
    for (const item of toDelete) {
      delete cache[item.key];
    }
    fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2));
  }

  return {
    cleaned: toDelete.length,
    remaining: toKeep.length,
    deleted: toDelete,
    dryRun
  };
}

/**
 * Get cache statistics
 */
function getCacheStats(cacheFile = DEFAULT_CACHE_FILE) {
  if (!fs.existsSync(cacheFile)) {
    return { exists: false, size: 0 };
  }

  const cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  const entries = Object.entries(cache);
  const now = Date.now();

  const stats = {
    exists: true,
    size: entries.length,
    byScenario: {},
    byAge: {
      fresh: 0,    // < 1 day
      recent: 0,   // 1-3 days
      old: 0,      // 3-7 days
      stale: 0     // > 7 days
    },
    byHits: {
      zero: 0,
      low: 0,      // 1-5
      medium: 0,   // 6-20
      high: 0      // > 20
    },
    totalHits: 0
  };

  for (const [key, entry] of entries) {
    const scenario = entry.scenario || 'unknown';
    stats.byScenario[scenario] = (stats.byScenario[scenario] || 0) + 1;

    const age = now - (entry.timestamp || 0);
    const ageDays = age / 1000 / 60 / 60 / 24;

    if (ageDays < 1) stats.byAge.fresh++;
    else if (ageDays < 3) stats.byAge.recent++;
    else if (ageDays < 7) stats.byAge.old++;
    else stats.byAge.stale++;

    const hits = entry.hits || 0;
    stats.totalHits += hits;

    if (hits === 0) stats.byHits.zero++;
    else if (hits <= 5) stats.byHits.low++;
    else if (hits <= 20) stats.byHits.medium++;
    else stats.byHits.high++;
  }

  return stats;
}

/**
 * Prune cache to max size (remove oldest entries with fewest hits)
 */
function pruneCache(maxSize, cacheFile = DEFAULT_CACHE_FILE) {
  if (!fs.existsSync(cacheFile)) {
    console.log('Cache file not found');
    return { pruned: 0 };
  }

  const cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  const entries = Object.entries(cache);

  if (entries.length <= maxSize) {
    return { pruned: 0, remaining: entries.length };
  }

  // Score entries: prefer keeping recent + high-hit entries
  const scored = entries.map(([key, entry]) => ({
    key,
    score: (entry.hits || 0) * 1000 - (Date.now() - (entry.timestamp || 0)) / 1000 / 60 / 60,
    entry
  }));

  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);

  // Keep top maxSize
  const toKeep = new Set(scored.slice(0, maxSize).map(s => s.key));

  let pruned = 0;
  for (const [key] of entries) {
    if (!toKeep.has(key)) {
      delete cache[key];
      pruned++;
    }
  }

  fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2));
  return { pruned, remaining: maxSize };
}

// CLI
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.includes('--stats')) {
    const stats = getCacheStats();
    console.log('\n**Cache Statistics**\n');
    console.log(`Total entries: ${stats.size}`);

    if (stats.size > 0) {
      console.log('\nBy Age:');
      console.log(`  Fresh (< 1 day): ${stats.byAge.fresh}`);
      console.log(`  Recent (1-3 days): ${stats.byAge.recent}`);
      console.log(`  Old (3-7 days): ${stats.byAge.old}`);
      console.log(`  Stale (> 7 days): ${stats.byAge.stale}`);

      console.log('\nBy Hits:');
      console.log(`  Zero hits: ${stats.byHits.zero}`);
      console.log(`  Low (1-5): ${stats.byHits.low}`);
      console.log(`  Medium (6-20): ${stats.byHits.medium}`);
      console.log(`  High (> 20): ${stats.byHits.high}`);

      console.log(`\nTotal hits: ${stats.totalHits}`);
    }
  } else if (args.includes('--prune')) {
    const idx = args.indexOf('--prune');
    const maxSize = parseInt(args[idx + 1]) || 50;
    const result = pruneCache(maxSize);
    console.log(`Pruned ${result.pruned} entries (max: ${maxSize}, remaining: ${result.remaining})`);
  } else if (args.includes('--dry-run')) {
    const result = cleanupStaleCache({ dryRun: true });
    console.log('\n**Dry Run Results**\n');
    console.log(`Would clean: ${result.cleaned} entries`);
    console.log(`Would keep: ${result.remaining} entries`);
    if (result.deleted.length > 0) {
      console.log('\nEntries to delete:');
      result.deleted.forEach(d => {
        console.log(`  - ${d.key} (${d.age} days old, ${d.hits} hits)`);
      });
    }
  } else {
    // Default: run cleanup
    const maxAgeDays = parseInt(args.find(a => a.startsWith('--days='))?.split('=')[1]) || 7;
    const result = cleanupStaleCache({ maxAgeDays });
    console.log(`Cleaned ${result.cleaned} stale entries (>${maxAgeDays} days old, 0 hits)`);
    console.log(`Remaining: ${result.remaining} entries`);
  }
}

module.exports = {
  cleanupStaleCache,
  getCacheStats,
  pruneCache
};
