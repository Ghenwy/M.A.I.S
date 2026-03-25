'use strict';
/**
 * Thin subprocess runner for cascade-search.
 * Invoked by context-adapter.js via spawnWithTimeout.
 * Reads --query and --limit from argv, outputs JSON to stdout.
 * Must be executed with cwd = project root.
 */

const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');
const CONTEXT_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'context');
const cascadeSearch = require(path.join(CONTEXT_DIR, 'cascade-search'));

function parseArgs() {
  const argv = process.argv.slice(2);
  let query = '';
  let limit = 10;

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--query' && argv[i + 1]) {
      query = argv[i + 1];
      i++;
    } else if (argv[i] === '--limit' && argv[i + 1]) {
      limit = parseInt(argv[i + 1], 10) || 10;
      i++;
    }
  }

  return { query, limit };
}

function main() {
  const { query, limit } = parseArgs();

  if (!query || query.trim().length === 0) {
    const errorOutput = { error: 'query is required' };
    process.stdout.write(JSON.stringify(errorOutput) + '\n');
    process.exit(1);
    return;
  }

  // Try full phrase first; if no results, fall back to per-token union search
  let rawResults = cascadeSearch.searchModules(query);

  if (rawResults.length === 0) {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(t => t.length > 2);
    const seen = new Set();
    for (const token of tokens) {
      const tokenResults = cascadeSearch.searchModules(token);
      for (const r of tokenResults) {
        if (!seen.has(r.module)) {
          seen.add(r.module);
          rawResults.push(r);
        }
      }
    }
  }

  const slicedResults = rawResults.slice(0, limit);

  const modules = slicedResults.map(function mapModule(r) {
    return {
      name: r.module || '',
      path: r.path || '',
      relevance: r.priority === 'HIGH' ? 1.0 : r.priority === 'NORMAL' ? 0.5 : 0.3,
      description: r.description || '',
      exists: r.exists !== false,
      match: r.match || ''
    };
  });

  const output = {
    modules,
    total: modules.length,
    query: query.trim()
  };

  process.stdout.write(JSON.stringify(output) + '\n');
}

main();
