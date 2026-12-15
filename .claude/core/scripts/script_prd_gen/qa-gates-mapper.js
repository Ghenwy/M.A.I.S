#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Map delivery scope to QA gates and success criteria.
 */

const fs = require('fs');
const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');

const ARG_DEFS = [
  { flag: '--scope', type: 'string', default: '' },
  { flag: '--stack', type: 'string', default: '' },
  { flag: '--project', type: 'string', default: '' },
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
  node .claude/core/scripts/script_prd_gen/qa-gates-mapper.js --scope mvp --project <dir> --output json

  --project  read package.json in <dir>: commands use its scripts and package manager;
             gates without a script get command NOT_AVAILABLE and available=false
`);
}

function normalizeScope(scope) {
  return String(scope || '').trim().toLowerCase();
}

function createGate(gate) {
  return {
    gate,
    required: true,
    owner: gate.includes('SECURITY') ? 'mais_security' : 'mais_qa'
  };
}

const GENERIC_COMMAND_BY_GATE = {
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

// package.json scripts that satisfy each gate, in order of preference.
const SCRIPT_CANDIDATES_BY_GATE = {
  GATE_BUILD: ['build'],
  GATE_SMOKE: ['test:smoke', 'smoke'],
  GATE_SANITY: ['test:sanity', 'sanity'],
  GATE_UNIT: ['test:unit', 'test'],
  GATE_LINT: ['lint'],
  GATE_INTEGRATION: ['test:integration'],
  GATE_CONTRACT: ['test:contract'],
  GATE_E2E: ['test:e2e', 'e2e'],
  GATE_A11Y: ['test:a11y', 'a11y'],
  GATE_PERF: ['test:perf', 'perf'],
  GATE_SECURITY: ['test:security', 'audit'],
  GATE_LOAD: ['test:load'],
  GATE_DR: ['test:dr']
};

const LOCKFILE_MANAGERS = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lockb', 'bun'],
  ['package-lock.json', 'npm']
];

// A workspace package has its lockfile in a parent folder: walk up until one is found.
function findPackageManager(startDir) {
  let dir = startDir;
  for (;;) {
    const lockfile = LOCKFILE_MANAGERS.find(([file]) => fs.existsSync(path.join(dir, file)));
    if (lockfile) return lockfile[1];
    const parent = path.dirname(dir);
    if (parent === dir) return 'npm';
    dir = parent;
  }
}

/**
 * Read the scripts and package manager of a project, or null without a package.json.
 * @param {string} projectDir
 * @returns {{ manager: string, scripts: Object, dir: string }|null}
 */
function readProjectScripts(projectDir) {
  const packagePath = path.join(projectDir, 'package.json');
  if (!fs.existsSync(packagePath)) {
    return null;
  }
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  const manager = findPackageManager(path.resolve(projectDir));
  const relativeDir = path.relative(process.cwd(), path.resolve(projectDir));
  return { manager, scripts: packageJson.scripts || {}, dir: relativeDir };
}

function createSuccessCriteria(gate, project) {
  if (!project) {
    return {
      gate,
      command: GENERIC_COMMAND_BY_GATE[gate] || 'npm test',
      expected: 'exit_code=0'
    };
  }
  const candidates = SCRIPT_CANDIDATES_BY_GATE[gate] || [];
  const script = candidates.find((name) => Object.hasOwn(project.scripts, name));
  if (!script) {
    return {
      gate,
      command: 'NOT_AVAILABLE',
      expected: 'exit_code=0',
      available: false,
      note: `No ${candidates.join(' or ') || 'matching'} script in package.json: RUNNABILITY_GAP unless the project adds one`
    };
  }
  // The command runs from wherever the caller is: keep the project folder in it.
  const runScript = `${project.manager} run ${script}`;
  const command = project.dir ? `cd "${project.dir}" && ${runScript}` : runScript;
  return {
    gate,
    command,
    expected: 'exit_code=0',
    available: true
  };
}

function buildPayload(scopeKey, stack, projectDir) {
  const mapped = SCOPE_MAP[scopeKey];
  if (!mapped) {
    return {
      valid: false,
      error: 'SCOPE-NOT-SUPPORTED',
      supported_scopes: Object.keys(SCOPE_MAP).sort()
    };
  }

  const gates = mapped.gates.map(createGate);
  const project = projectDir ? readProjectScripts(projectDir) : null;
  if (projectDir && !project) {
    return { valid: false, error: 'PROJECT-NO-PACKAGE-JSON', project: projectDir };
  }
  return {
    valid: true,
    scope_key: mapped.scope_key,
    stack: stack ? String(stack).split(',').map((value) => value.trim()).filter(Boolean) : [],
    gates,
    success_criteria: mapped.gates.map((gate) => createSuccessCriteria(gate, project))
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

  const payload = buildPayload(normalizeScope(args.scope), args.stack, args.project);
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
