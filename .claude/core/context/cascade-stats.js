#!/usr/bin/env node
/**
 * CASCADE STATS - Real-time metrics dashboard
 *
 * Usage:
 *   node cascade-stats.js                    # Show all stats
 *   node cascade-stats.js --cache            # Cache stats only
 *   node cascade-stats.js --scenarios        # Scenario usage
 *   node cascade-stats.js --toon             # TOON vs JSON comparison
 */

const fs = require('fs');
const path = require('path');

/**
 * Get cache statistics
 */
function getCacheStats() {
  const cacheFile = '.claude/Framework/cache/cascade-cache.json';

  if (!fs.existsSync(cacheFile)) {
    return {
      total_entries: 0,
      total_hits: 0,
      hit_rate: 0,
      by_scenario: {},
      top_entries: []
    };
  }

  try {
    const cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    const entries = Object.values(cache);

    const byScenario = {};
    for (const entry of entries) {
      const scenario = entry.scenario || 'unknown';
      byScenario[scenario] = (byScenario[scenario] || 0) + 1;
    }

    return {
      total_entries: Object.keys(cache).length,
      total_hits: entries.reduce((sum, e) => sum + (e.hits || 0), 0),
      by_scenario,
      top_entries: entries
        .sort((a, b) => (b.hits || 0) - (a.hits || 0))
        .slice(0, 5)
        .map(e => ({
          scenario: e.scenario,
          hits: e.hits || 0,
          age: Math.floor((Date.now() - (e.timestamp || 0)) / 1000) + 's'
        }))
    };
  } catch (e) {
    return {
      total_entries: 0,
      total_hits: 0,
      hit_rate: 0,
      by_scenario: {},
      top_entries: []
    };
  }
}

/**
 * Scenario usage statistics
 */
function getScenarioStats() {
  const configPath = '.claude/core/context/cascade-config.js';

  if (!fs.existsSync(configPath)) {
    return [];
  }

  try {
    // Simple JSON parsing for config
    const configContent = fs.readFileSync(configPath, 'utf8');
    const match = configContent.match(/scenarios:\s*({[\s\S]*?})\s*,?\s*cache:/);

    if (!match) return [];

    const scenariosStr = match[1];
    const scenarios = {};

    // Parse scenarios (simplified)
    const scenarioMatches = scenariosStr.matchAll(/(\w+):\s*{[\s\S]*?trigger:\s*['"`]([^'"`]+)['"`][\s\S]*?read:\s*\[([^\]]+)\]/g);

    for (const m of scenarioMatches) {
      scenarios[m[1]] = {
        name: m[1],
        trigger: m[2],
        read: m[3].split(',').map(s => s.trim().replace(/['"`]/g, ''))
      };
    }

    return Object.entries(scenarios).map(([key, scenario]) => ({
      name: key,
      modules_count: scenario.read?.length || 0,
      modules: scenario.read || [],
      trigger: scenario.trigger
    }));
  } catch (e) {
    return [];
  }
}

/**
 * TOON vs JSON comparison
 */
function getToonStats() {
  const cacheFile = '.claude/Framework/cache/cascade-cache.json';
  const toonFile = cacheFile.replace('.json', '.toon');

  const jsonExists = fs.existsSync(cacheFile);
  const toonExists = fs.existsSync(toonFile);

  let jsonSize = 0;
  let toonSize = 0;

  if (jsonExists) {
    jsonSize = fs.statSync(cacheFile).size;
  }

  if (toonExists) {
    toonSize = fs.statSync(toonFile).size;
  }

  const compression = jsonSize > 0 ? ((1 - toonSize / jsonSize) * 100).toFixed(1) : 0;

  return {
    json_exists: jsonExists,
    toon_exists: toonExists,
    json_size_bytes: jsonSize,
    toon_size_bytes: toonSize,
    compression_percent: compression,
    preferred: toonExists && toonSize < jsonSize ? 'TOON' : 'JSON'
  };
}

/**
 * Module statistics
 */
function getModuleStats() {
  const configPath = '.claude/core/context/cascade-config.js';

  if (!fs.existsSync(configPath)) {
    return [];
  }

  try {
    const configContent = fs.readFileSync(configPath, 'utf8');

    // Parse modules (simplified)
    const moduleMatches = configContent.matchAll(/(\w+):\s*{[\s\S]*?path:\s*['"`]([^'"`]+)['"`][\s\S]*?priority:\s*['"`]([^'"`]+)['"`][\s\S]*?}/g);

    const modules = [];
    for (const m of moduleMatches) {
      const modulePath = m[2];
      const fullPath = path.resolve(modulePath);
      const exists = fs.existsSync(fullPath);

      let size = 0;
      let lines = 0;

      if (exists) {
        try {
          size = fs.statSync(fullPath).size;
          const content = fs.readFileSync(fullPath, 'utf8');
          lines = content.split('\n').length;
        } catch (e) {
          // Ignore
        }
      }

      modules.push({
        name: m[1],
        path: modulePath,
        priority: m[3],
        exists,
        size_bytes: size,
        lines
      });
    }

    return modules;
  } catch (e) {
    return [];
  }
}

/**
 * Main CLI
 */
function main() {
  const args = process.argv.slice(2);

  if (args.includes('--cache')) {
    const stats = getCacheStats();
    console.log(JSON.stringify(stats, null, 2));
    return;
  }

  if (args.includes('--scenarios')) {
    const stats = getScenarioStats();
    console.log(JSON.stringify(stats, null, 2));
    return;
  }

  if (args.includes('--toon')) {
    const stats = getToonStats();
    console.log(JSON.stringify(stats, null, 2));
    return;
  }

  // Default: show all stats
  const cacheStats = getCacheStats();
  const scenarios = getScenarioStats();
  const toonStats = getToonStats();
  const modules = getModuleStats();

  console.log('\n========================================');
  console.log('  CASCADE v2.0 - STATISTICS DASHBOARD');
  console.log('========================================\n');

  // Cache stats
  console.log('CACHE:');
  console.log(`  Total entries: ${cacheStats.total_entries}`);
  console.log(`  Total hits: ${cacheStats.total_hits}`);
  console.log(`  Hit rate: ${cacheStats.total_entries > 0 ? (cacheStats.total_hits / cacheStats.total_entries).toFixed(2) : 0}x`);

  if (cacheStats.top_entries.length > 0) {
    console.log('\n  Top entries:');
    cacheStats.top_entries.forEach((e, i) => {
      console.log(`    ${i + 1}. ${e.scenario} - ${e.hits} hits (${e.age} old)`);
    });
  }

  // Scenario stats
  console.log('\nSCENARIOS:');
  scenarios.forEach(s => {
    console.log(`  ${s.name}: ${s.modules_count} modules`);
  });

  // TOON stats
  console.log('\nTOON OPTIMIZATION:');
  console.log(`  JSON: ${toonStats.json_exists ? `${toonStats.json_size_bytes} bytes` : 'N/A'}`);
  console.log(`  TOON: ${toonStats.toon_exists ? `${toonStats.toon_size_bytes} bytes` : 'N/A'}`);
  console.log(`  Compression: ${toonStats.compression_percent}%`);
  console.log(`  Preferred: ${toonStats.preferred}`);

  // Module stats
  const missingModules = modules.filter(m => !m.exists);
  console.log('\nMODULES:');
  console.log(`  Total: ${modules.length}`);
  console.log(`  Missing: ${missingModules.length}`);

  if (missingModules.length > 0) {
    console.log('\n  Missing modules:');
    missingModules.forEach(m => {
      console.log(`    - ${m.name}: ${m.path}`);
    });
  }

  console.log('\n========================================\n');
}

module.exports = {
  getCacheStats,
  getScenarioStats,
  getToonStats,
  getModuleStats
};

if (require.main === module) {
  main();
}
