#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Sync runtime portfolio and derived deprecations from detector reality.
 */

const path = require('path');
const {
  parseCommonArgs,
  resolveRepoPath,
  nowIso
} = require('./hardening-utils');
const {
  readVersionedJsonFile,
  stableStringify,
  writeVersionedJsonFile
} = require('../shared/versioned-persistence');
const {
  buildPortfolioPayload,
  deriveDeprecationsLedger
} = require('./policy-engine');

const REGISTRY_PATH = '.claude/core/contracts/script-registry.json';
const DEPRECATIONS_PATH = '.claude/core/contracts/deprecations.json';

function printUsage() {
  console.log(`
MAIS+ Policy Portfolio Sync

Usage:
  node .claude/core/scripts/hardening/policy-portfolio-sync.js --write

Options:
  --write              Write synced portfolio + deprecations
  --check              Exit non-zero when repo state is out of sync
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

function buildSyncPayload() {
  const portfolio = buildPortfolioPayload();
  const deprecations = deriveDeprecationsLedger(portfolio);
  return { portfolio, deprecations };
}

function stripVolatileFields(value) {
  if (Array.isArray(value)) {
    return value.map(stripVolatileFields);
  }
  if (!value || typeof value !== 'object') {
    return value;
  }

  const copy = {};
  for (const [key, nested] of Object.entries(value)) {
    if (key === 'updated_at' || key === 'generated_at' || key === 'age_days') {
      continue;
    }
    copy[key] = stripVolatileFields(nested);
  }
  return copy;
}

function comparePayload(currentPath, nextPayload) {
  const current = readVersionedJsonFile(resolveRepoPath(currentPath), null);
  if (!current) {
    return false;
  }
  return stableStringify(stripVolatileFields(current)) === stableStringify(stripVolatileFields(nextPayload));
}

function writeSyncPayload(payload) {
  writeVersionedJsonFile(resolveRepoPath(REGISTRY_PATH), payload.portfolio, {
    schema: 'runtime-portfolio.v1',
    producer: 'policy-portfolio-sync'
  });
  writeVersionedJsonFile(resolveRepoPath(DEPRECATIONS_PATH), payload.deprecations, {
    schema: 'deprecations-ledger.v1',
    producer: 'policy-portfolio-sync'
  });
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (!args.write && !args.check)) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  const payload = buildSyncPayload();
  let registryMatch = comparePayload(REGISTRY_PATH, payload.portfolio);
  let deprecationsMatch = comparePayload(DEPRECATIONS_PATH, payload.deprecations);

  if (args.write) {
    writeSyncPayload(payload);
    registryMatch = comparePayload(REGISTRY_PATH, payload.portfolio);
    deprecationsMatch = comparePayload(DEPRECATIONS_PATH, payload.deprecations);
  }

  const inSync = registryMatch && deprecationsMatch;

  const output = {
    generated_at: nowIso(),
    in_sync: inSync,
    registry_path: REGISTRY_PATH,
    deprecations_path: DEPRECATIONS_PATH,
    counts: {
      scripts: payload.portfolio.scripts.length,
      deprecated: payload.deprecations.deprecations.length
    }
  };

  if (args.output === 'text') {
    console.log(`Portfolio sync: ${inSync ? 'IN SYNC' : 'OUT OF SYNC'}`);
    console.log(`Scripts: ${output.counts.scripts}`);
    console.log(`Deprecated: ${output.counts.deprecated}`);
  } else {
    console.log(JSON.stringify(output, null, 2));
  }

  if (args.check && !inSync) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
