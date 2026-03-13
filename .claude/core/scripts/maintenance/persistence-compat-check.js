#!/usr/bin/env node
'use strict';

const path = require('path');
const {
  auditIssue89Scope,
  migrateIssue89Scope,
  scanForDirectIssue89Writes
} = require('../shared/versioned-persistence');

function getProjectRoot() {
  return path.resolve(__dirname, '../../../..');
}

function parseArgs(argv) {
  return {
    json: argv.includes('--json'),
    migrate: argv.includes('--migrate'),
    strict: argv.includes('--strict'),
    includeMissingOptional: argv.includes('--include-missing-optional')
  };
}

function summarize(results) {
  return results.reduce((acc, current) => {
    acc[current.status] = (acc[current.status] || 0) + 1;
    return acc;
  }, {
    compatible: 0,
    migrated: 0,
    legacy: 0,
    invalid: 0,
    missing: 0
  });
}

function formatResult(result) {
  const prefix = `[${String(result.status).toUpperCase()}]`;
  const parts = [prefix, result.relativePath || result.path];
  if (result.schema) {
    parts.push(`schema=${result.schema}`);
  }
  if (typeof result.lines === 'number') {
    parts.push(`lines=${result.lines}`);
  }
  if (Array.isArray(result.issues) && result.issues.length > 0) {
    parts.push(`issues=${result.issues.join(' | ')}`);
  }
  return parts.join(' ');
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const projectRoot = getProjectRoot();

  const results = options.migrate
    ? migrateIssue89Scope(projectRoot, { includeMissingOptional: options.includeMissingOptional })
    : auditIssue89Scope(projectRoot, { includeMissingOptional: options.includeMissingOptional });
  const directWrites = scanForDirectIssue89Writes(projectRoot).filter((entry) => !entry.allowed);
  const summary = summarize(results);
  const payload = {
    mode: options.migrate ? 'migrate' : 'audit',
    root: projectRoot,
    summary,
    direct_writes_outside_repositories: directWrites,
    results
  };

  if (options.json) {
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  } else {
    process.stdout.write(`Issue #89 persistence ${options.migrate ? 'migration' : 'audit'}\n`);
    process.stdout.write(`Root: ${projectRoot}\n`);
    process.stdout.write(`Summary: compatible=${summary.compatible} migrated=${summary.migrated} legacy=${summary.legacy} invalid=${summary.invalid} missing=${summary.missing}\n`);
    for (const result of results) {
      process.stdout.write(`${formatResult(result)}\n`);
    }
    if (directWrites.length > 0) {
      process.stdout.write('Direct writes outside repositories:\n');
      for (const write of directWrites) {
        process.stdout.write(`- ${write.relativePath}:${write.line} ${write.source}\n`);
      }
    } else {
      process.stdout.write('Direct writes outside repositories: 0\n');
    }
  }

  if (options.strict && (summary.invalid > 0 || summary.legacy > 0 || directWrites.length > 0)) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  parseArgs,
  summarize
};
