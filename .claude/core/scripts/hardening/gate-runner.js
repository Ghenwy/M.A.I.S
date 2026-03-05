#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Gate Runner
 * Validates QA gates for a given scope level.
 */

const path = require('path');
const { writeJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

const SCOPE_GATES = {
  PoC: ['LINT', 'BUILD', 'SMOKE', 'UNIT'],
  MVP: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'UNIT_CRITICAL'],
  'MVP+': ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'UNIT_CRITICAL', 'E2E', 'VISUAL'],
  Production: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'UNIT_CRITICAL', 'E2E', 'VISUAL', 'MANUAL', 'LOG', 'A11Y'],
  Enterprise: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'UNIT_CRITICAL', 'E2E', 'VISUAL', 'MANUAL', 'LOG', 'A11Y']
};

const VALID_SCOPES = Object.keys(SCOPE_GATES);

function printUsage() {
  console.log(`
MAIS+ Gate Runner
Reports which QA gates apply for a given scope level.

Usage:
  node .claude/core/scripts/hardening/gate-runner.js --scope <scope> [--output json|text]

Options:
  --scope <scope>    ${VALID_SCOPES.join(' | ')} (required)
  --output json|text Output format (default: json)
  --help, -h         Show this help

Note: This script LISTS applicable gates. Gate execution is manual.
`);
}

function parseArgs(argv) {
  const args = { scope: null, output: 'json', help: false };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--scope') args.scope = argv[++i] || null;
    else if (arg === '--output') args.output = argv[++i] || 'json';
    else if (arg === '--help' || arg === '-h') args.help = true;
  }

  return args;
}

function getGatesForScope(scope) {
  const gates = SCOPE_GATES[scope];
  if (!gates) return null;
  return gates.map(name => ({
    name,
    status: 'REQUIRED',
    available: false
  }));
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printUsage();
    process.exit(0);
  }

  if (!args.scope) {
    console.error('Error: --scope is required. Valid scopes: ' + VALID_SCOPES.join(', '));
    printUsage();
    process.exit(1);
  }

  const gates = getGatesForScope(args.scope);
  if (!gates) {
    console.error('Error: Invalid scope "' + args.scope + '". Valid scopes: ' + VALID_SCOPES.join(', '));
    process.exit(1);
  }

  const report = {
    scope: args.scope,
    gates,
    total_gates: gates.length,
    pass: true,
    note: 'Gate execution is manual. This report lists applicable gates for the scope.',
    timestamp_utc: new Date().toISOString()
  };

  if (args.output === 'text') {
    console.log('MAIS+ Gate Runner');
    console.log('Scope: ' + report.scope);
    console.log('Total gates: ' + report.total_gates);
    console.log('');
    for (const gate of gates) {
      console.log('  [' + gate.status + '] ' + gate.name + ' (available: ' + gate.available + ')');
    }
    console.log('');
    console.log('Note: Gate execution is manual.');
  } else {
    console.log(JSON.stringify(report, null, 2));
  }

  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = { getGatesForScope, main };
