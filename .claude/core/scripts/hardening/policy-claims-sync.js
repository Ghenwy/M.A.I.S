#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Sync README policy-governed status block.
 */

const fs = require('fs');
const {
  parseCommonArgs,
  resolveRepoPath,
  readJson,
  nowIso
} = require('./hardening-utils');
const {
  README_MARKER_START,
  README_MARKER_END,
  README_MANAGED_BLOCK
} = require('./policy-engine');

const README_PATH = 'README.md';
const CLAIMS_PATH = '.claude/Framework/reports/policy/latest/claims.json';
const LEGACY_BADGE_FRAGMENT = 'STATUS-PRODUCTION%20READY';

function printUsage() {
  console.log(`
MAIS+ Policy Claims Sync

Usage:
  node .claude/core/scripts/hardening/policy-claims-sync.js --check

Options:
  --write              Write managed README block
  --check              Exit non-zero if README is out of sync
  --output json|text   Output format (default: json)
  --help, -h           Show this help
`);
}

function parseArgs(argv) {
  const common = parseCommonArgs(argv);
  return {
    ...common,
    write: argv.includes('--write'),
    check: argv.includes('--check')
  };
}

function replaceManagedBlock(readme, managedBlock) {
  const blockPattern = new RegExp(`${README_MARKER_START}[\\s\\S]*?${README_MARKER_END}`);
  if (blockPattern.test(readme)) {
    return readme.replace(blockPattern, managedBlock);
  }
  if (readme.includes(LEGACY_BADGE_FRAGMENT)) {
    return readme.replace(/\s*<img src="https:\/\/img\.shields\.io\/badge\/STATUS-PRODUCTION%20READY[^>]+>/, `\n${managedBlock}`);
  }
  return readme.replace('</p>\n\n---', `${managedBlock}\n</p>\n\n---`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (!args.write && !args.check)) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  const claims = readJson(resolveRepoPath(CLAIMS_PATH), null);
  const managedBlock = claims && typeof claims.managed_block === 'string'
    ? claims.managed_block
    : README_MANAGED_BLOCK;
  const readmePath = resolveRepoPath(README_PATH);
  const original = fs.readFileSync(readmePath, 'utf8');
  const next = replaceManagedBlock(original, managedBlock);
  const inSync = next === original && !original.includes(LEGACY_BADGE_FRAGMENT);

  if (args.write) {
    fs.writeFileSync(readmePath, next, 'utf8');
  }

  const output = {
    generated_at: nowIso(),
    claims_present: Boolean(claims),
    readme_managed: next.includes(README_MARKER_START) && next.includes(README_MARKER_END),
    legacy_badge_removed: !next.includes(LEGACY_BADGE_FRAGMENT),
    in_sync: inSync
  };

  if (args.output === 'text') {
    console.log(`Claims sync: ${output.in_sync ? 'IN SYNC' : 'OUT OF SYNC'}`);
    console.log(`Claims present: ${output.claims_present}`);
  } else {
    console.log(JSON.stringify(output, null, 2));
  }

  if (args.check && !output.in_sync) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
