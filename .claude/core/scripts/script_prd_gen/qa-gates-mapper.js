#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Map delivery scope to QA gates and success criteria.
 */

const { parseCliArgs } = require('../shared/arg-parser');

const ARG_DEFS = [
  { flag: '--scope', type: 'string', default: '' },
  { flag: '--stack', type: 'string', default: '' },
  { flag: '--output', type: 'string', default: 'json', aliases: ['-o'] },
  { flag: '--help', type: 'boolean', default: false, aliases: ['-h'] }
];

const SCOPE_MAP = {
  poc: {
    scope_key: 'poc',
    gates: ['GATE_BUILD', 'GATE_SMOKE', 'GATE_SANITY']
  },
  mvp: {
    scope_key: 'mvp',
    gates: ['GATE_BUILD', 'GATE_SMOKE', 'GATE_SANITY', 'GATE_UNIT', 'GATE_LINT']
  },
  'mvp+': {
    scope_key: 'mvp+',
    gates: ['GATE_BUILD', 'GATE_SMOKE', 'GATE_SANITY', 'GATE_UNIT', 'GATE_LINT', 'GATE_INTEGRATION', 'GATE_CONTRACT']
  },
  mvp_plus: {
    scope_key: 'mvp+',
    gates: ['GATE_BUILD', 'GATE_SMOKE', 'GATE_SANITY', 'GATE_UNIT', 'GATE_LINT', 'GATE_INTEGRATION', 'GATE_CONTRACT']
  },
  produccion: {
    scope_key: 'produccion',
    gates: ['GATE_BUILD', 'GATE_SMOKE', 'GATE_SANITY', 'GATE_UNIT', 'GATE_LINT', 'GATE_INTEGRATION', 'GATE_CONTRACT', 'GATE_E2E', 'GATE_A11Y', 'GATE_PERF', 'GATE_SECURITY']
  },
  production: {
    scope_key: 'produccion',
    gates: ['GATE_BUILD', 'GATE_SMOKE', 'GATE_SANITY', 'GATE_UNIT', 'GATE_LINT', 'GATE_INTEGRATION', 'GATE_CONTRACT', 'GATE_E2E', 'GATE_A11Y', 'GATE_PERF', 'GATE_SECURITY']
  },
  enterprise: {
    scope_key: 'enterprise',
    gates: ['GATE_BUILD', 'GATE_SMOKE', 'GATE_SANITY', 'GATE_UNIT', 'GATE_LINT', 'GATE_INTEGRATION', 'GATE_CONTRACT', 'GATE_E2E', 'GATE_A11Y', 'GATE_PERF', 'GATE_SECURITY', 'GATE_LOAD', 'GATE_DR']
  }
};

function printUsage() {
  console.log(`
MAIS+ QA Gates Mapper

Usage:
  node .claude/core/scripts/script_prd_gen/qa-gates-mapper.js --scope mvp --output json
`);
}

function normalizeScope(scope) {
  return String(scope || '').trim().toLowerCase();
}

function createGate(gate) {
  return {
    gate,
    required: true,
    owner: gate.includes('SECURITY') ? 'mais_sec_one' : 'mais_qa_one'
  };
}

function createSuccessCriteria(gate) {
  const commandByGate = {
    GATE_BUILD: 'npm run build',
    GATE_SMOKE: 'npm test -- --runInBand smoke',
    GATE_SANITY: 'npm test -- --runInBand sanity',
    GATE_UNIT: 'npm test -- --runInBand unit',
    GATE_LINT: 'npm run lint',
    GATE_INTEGRATION: 'npm test -- --runInBand integration',
    GATE_CONTRACT: 'npm test -- --runInBand contract',
    GATE_E2E: 'npm run test:e2e',
    GATE_A11Y: 'npm run test:a11y',
    GATE_PERF: 'npm run test:perf',
    GATE_SECURITY: 'npm run test:security',
    GATE_LOAD: 'npm run test:load',
    GATE_DR: 'npm run test:dr'
  };

  return {
    gate,
    command: commandByGate[gate] || 'npm test',
    expected: 'exit_code=0'
  };
}

function buildPayload(scopeKey, stack) {
  const mapped = SCOPE_MAP[scopeKey];
  if (!mapped) {
    return {
      valid: false,
      error: 'SCOPE-NOT-SUPPORTED',
      supported_scopes: Object.keys(SCOPE_MAP).sort()
    };
  }

  const gates = mapped.gates.map(createGate);
  return {
    valid: true,
    scope_key: mapped.scope_key,
    stack: stack ? String(stack).split(',').map((value) => value.trim()).filter(Boolean) : [],
    gates,
    success_criteria: mapped.gates.map(createSuccessCriteria)
  };
}

function emit(payload, output) {
  if (output === 'text') {
    console.log(`valid: ${payload.valid}`);
    console.log(`scope_key: ${payload.scope_key || 'n/a'}`);
    console.log(`gates: ${payload.gates ? payload.gates.map((gate) => gate.gate).join(', ') : 'n/a'}`);
    return;
  }
  console.log(JSON.stringify(payload, null, 2));
}

function main() {
  const args = parseCliArgs(ARG_DEFS, process.argv.slice(2));
  if (args.help || !args.scope) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  const payload = buildPayload(normalizeScope(args.scope), args.stack);
  emit(payload, args.output);
  process.exit(payload.valid ? 0 : 1);
}

if (require.main === module) {
  main();
}

module.exports = {
  normalizeScope,
  buildPayload
};
