#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Lightweight CLI to inspect TOON cache freshness for key JSON artifacts.
 */

const fs = require('fs');
const path = require('path');
const { globSync } = require('glob');
const { getProjectRoot } = require('../shared/project-root');
const { toonStats } = require('../shared/toon-helper');

function parseArgs(argv) {
  return {
    check: argv.includes('--check') || (!argv.includes('--convert') && !argv.includes('--help') && !argv.includes('-h')),
    convert: argv.includes('--convert'),
    output: argv.includes('--output') ? (argv[argv.indexOf('--output') + 1] || 'text') : 'text',
    path: argv.includes('--path') ? (argv[argv.indexOf('--path') + 1] || '') : ''
  };
}

function printUsage() {
  console.log(`
MAIS+ TOON Sync

Usage:
  node .claude/core/scripts/toon/toon-sync.js --check
  node .claude/core/scripts/toon/toon-sync.js --check --path .claude/Memory/*.json --output json
`);
}

function resolveTargets(inputPath) {
  const repoRoot = getProjectRoot();
  const raw = inputPath || '.claude/Memory/*.json';
  const absolutePattern = path.isAbsolute(raw) ? raw : path.join(repoRoot, raw);
  return globSync(absolutePattern.replace(/\\/g, '/'), { nodir: true }).sort();
}

function buildSummary(targets) {
  const files = [];
  let fresh = 0;
  let withToon = 0;

  for (const target of targets) {
    if (!fs.existsSync(target)) {
      continue;
    }
    const stats = toonStats(target);
    if (stats.toonExists) {
      withToon += 1;
    }
    if (stats.fresh) {
      fresh += 1;
    }
    files.push({
      path: path.relative(getProjectRoot(), target).replace(/\\/g, '/'),
      jsonExists: stats.jsonExists,
      toonExists: stats.toonExists,
      fresh: stats.fresh,
      jsonSize: stats.jsonSize,
      toonSize: stats.toonSize
    });
  }

  return {
    checked_at: new Date().toISOString(),
    processed: files.length,
    toon_present: withToon,
    fresh_caches: fresh,
    files
  };
}

function emit(summary, output) {
  if (output === 'json') {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  console.log('TOON Sync Summary');
  console.log('=================');
  console.log(`Processed: ${summary.processed}`);
  console.log(`TOON present: ${summary.toon_present}`);
  console.log(`Fresh caches: ${summary.fresh_caches}`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    printUsage();
    process.exit(0);
  }

  const targets = resolveTargets(args.path);
  const summary = buildSummary(targets);
  emit(summary, args.output);
  process.exit(0);
}

if (require.main === module) {
  main();
}

