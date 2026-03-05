#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ QA Gates Mapper v1.0
 * Mapea scope a QA gates requeridos segun scope-matrix
 *
 * Usage:
 *   node qa-gates-mapper.js --scope mvp
 *   node qa-gates-mapper.js --scope produccion --stack nodejs --output json
 *
 * Exit codes:
 *   0: Success
 *   1: Invalid scope
 */

/**
 * @owner mais_tech_one
 * QA Gates definition by scope (from scope-matrix Table 2)
 */
const QA_GATES = {
  poc: {
    scope: 'PoC',
    gates: [
      { gate: 'GATE_LINT', required: true, command: 'npm run lint || ruff check .', expected: 'exit_code=0', timeout_sec: 60 },
      { gate: 'GATE_BUILD', required: true, command: 'npm run build || pip install -e .', expected: 'exit_code=0', timeout_sec: 120 },
      { gate: 'GATE_TEST', required: true, command: 'npm test || pytest', expected: 'exit_code=0', timeout_sec: 120, note: 'smoke or unit on core' }
    ],
    coverage: { min: 40, focus: 'core' },
    description: 'Validar concepto, demo rapido'
  },
  mvp: {
    scope: 'MVP',
    gates: [
      { gate: 'GATE_LINT', required: true, command: 'npm run lint || ruff check .', expected: 'exit_code=0', timeout_sec: 60 },
      { gate: 'GATE_BUILD', required: true, command: 'npm run build || pip install -e .', expected: 'exit_code=0', timeout_sec: 120 },
      { gate: 'GATE_TEST', required: true, command: 'npm test || pytest', expected: 'exit_code=0', timeout_sec: 120, note: 'smoke or unit on core' },
      { gate: 'GATE_UNIT', required: true, command: 'npm test -- --coverage || pytest --cov', expected: 'exit_code=0', timeout_sec: 180, note: 'criticos' }
    ],
    coverage: { min: 40, focus: 'modulos_afectados' },
    description: 'Producto usable, flujos completos'
  },
  'mvp+': {
    scope: 'MVP+',
    gates: [
      { gate: 'GATE_LINT', required: true, command: 'npm run lint || ruff check .', expected: 'exit_code=0', timeout_sec: 60 },
      { gate: 'GATE_BUILD', required: true, command: 'npm run build || pip install -e .', expected: 'exit_code=0', timeout_sec: 120 },
      { gate: 'GATE_TEST', required: true, command: 'npm test || pytest', expected: 'exit_code=0', timeout_sec: 120 },
      { gate: 'GATE_UNIT', required: true, command: 'npm test -- --coverage || pytest --cov', expected: 'exit_code=0', timeout_sec: 180 },
      { gate: 'GATE_E2E', required: true, command: 'npx playwright test || pytest tests/e2e', expected: 'exit_code=0', timeout_sec: 300 },
      { gate: 'GATE_VISUAL', required: true, command: 'npx playwright test --grep visual', expected: 'exit_code=0', timeout_sec: 180, note: 'if UI' }
    ],
    coverage: { min: 40, focus: 'core' },
    description: 'Beta cerrada, pulido'
  },
  produccion: {
    scope: 'Production',
    gates: [
      { gate: 'GATE_LINT', required: true, command: 'npm run lint || ruff check .', expected: 'exit_code=0', timeout_sec: 60 },
      { gate: 'GATE_BUILD', required: true, command: 'npm run build || pip install -e .', expected: 'exit_code=0', timeout_sec: 120 },
      { gate: 'GATE_TEST', required: true, command: 'npm test || pytest', expected: 'exit_code=0', timeout_sec: 120 },
      { gate: 'GATE_UNIT', required: true, command: 'npm test -- --coverage || pytest --cov', expected: 'exit_code=0', timeout_sec: 180 },
      { gate: 'GATE_E2E', required: true, command: 'npx playwright test || pytest tests/e2e', expected: 'exit_code=0', timeout_sec: 300 },
      { gate: 'GATE_VISUAL', required: true, command: 'npx playwright test --grep visual', expected: 'exit_code=0', timeout_sec: 180, note: 'if UI' },
      { gate: 'GATE_MANUAL', required: true, command: 'manual', expected: 'review_complete', timeout_sec: 0, note: 'human review' },
      { gate: 'GATE_LOG', required: true, command: 'verify logs', expected: 'no_errors', timeout_sec: 60 },
      { gate: 'GATE_A11Y', required: true, command: 'axe-core || pa11y', expected: 'exit_code=0', timeout_sec: 120, note: 'if UI' }
    ],
    coverage: { min: 40, focus: 'alcance_definido' },
    description: 'Usuarios reales, robusto'
  },
  enterprise: {
    scope: 'Enterprise',
    gates: [
      { gate: 'GATE_LINT', required: true, command: 'npm run lint || ruff check .', expected: 'exit_code=0', timeout_sec: 60 },
      { gate: 'GATE_BUILD', required: true, command: 'npm run build || pip install -e .', expected: 'exit_code=0', timeout_sec: 120 },
      { gate: 'GATE_TEST', required: true, command: 'npm test || pytest', expected: 'exit_code=0', timeout_sec: 120 },
      { gate: 'GATE_UNIT', required: true, command: 'npm test -- --coverage || pytest --cov', expected: 'exit_code=0', timeout_sec: 180 },
      { gate: 'GATE_E2E', required: true, command: 'npx playwright test || pytest tests/e2e', expected: 'exit_code=0', timeout_sec: 300 },
      { gate: 'GATE_VISUAL', required: true, command: 'npx playwright test --grep visual', expected: 'exit_code=0', timeout_sec: 180, note: 'if UI' },
      { gate: 'GATE_MANUAL', required: true, command: 'manual', expected: 'review_complete', timeout_sec: 0, note: 'human review' },
      { gate: 'GATE_LOG', required: true, command: 'verify logs', expected: 'no_errors', timeout_sec: 60 },
      { gate: 'GATE_A11Y', required: true, command: 'axe-core || pa11y', expected: 'exit_code=0', timeout_sec: 120, note: 'if UI' },
      { gate: 'GATE_SEC', required: true, command: 'npm audit || bandit -r .', expected: 'exit_code=0', timeout_sec: 120, note: 'security scan' }
    ],
    coverage: { min: 40, focus: 'global' },
    description: 'Compliance, seguridad'
  }
};

/**
 * @owner mais_tech_one
 * Stack-specific command overrides
 */
const STACK_COMMANDS = {
  nodejs: {
    GATE_LINT: 'npm run lint',
    GATE_BUILD: 'npm run build',
    GATE_TEST: 'npm test',
    GATE_TYPES: 'tsc --noEmit',
    GATE_E2E: 'npx playwright test',
    GATE_SEC: 'npm audit'
  },
  python: {
    GATE_LINT: 'ruff check .',
    GATE_BUILD: 'pip install -e .',
    GATE_TEST: 'pytest',
    GATE_TYPES: 'mypy .',
    GATE_E2E: 'pytest tests/e2e',
    GATE_SEC: 'bandit -r .'
  }
};

/**
 * @owner mais_tech_one
 * Normalize scope name
 */
function normalizeScope(scope) {
  const normalized = scope.toLowerCase()
    .replace('+', '+')
    .replace('_', '+')
    .replace('-', '+')
    .replace('production', 'produccion')
    .replace('mvp_plus', 'mvp+');

  return normalized;
}

/**
 * @owner mais_tech_one
 * Map scope to QA gates
 */
function mapGates(scope, stack = null) {
  const normalized = normalizeScope(scope);
  const config = QA_GATES[normalized];

  if (!config) {
    return {
      valid: false,
      error: `Invalid scope: ${scope}. Valid: poc, mvp, mvp+, produccion, enterprise`,
      gates: []
    };
  }

  let gates = [...config.gates];

  // Apply stack-specific commands if provided
  if (stack) {
    const stackCommands = STACK_COMMANDS[stack.toLowerCase()] || STACK_COMMANDS.nodejs;
    gates = gates.map(g => ({
      ...g,
      command: stackCommands[g.gate] || g.command
    }));
  }

  // Build success_criteria
  const success_criteria = gates.map(g => ({
    gate: g.gate,
    command: g.command,
    expected: g.expected,
    timeout_sec: g.timeout_sec,
    retry: 1
  }));

  return {
    valid: true,
    scope: config.scope,
    scope_key: normalized,
    gates: gates,
    success_criteria: success_criteria,
    coverage: config.coverage,
    description: config.description,
    total_gates: gates.length,
    required_gates: gates.filter(g => g.required).length
  };
}

/**
 * @owner mais_tech_one
 * Format output as text
 */
function formatText(r) {
  if (!r.valid) {
    return `ERROR: ${r.error}`;
  }

  const lines = [
    `MAIS+ QA Gates for ${r.scope}`,
    '='.repeat(40),
    `Total gates: ${r.total_gates} (${r.required_gates} required)`,
    `Coverage: min ${r.coverage.min}%, focus: ${r.coverage.focus}`,
    '',
    'GATES:'
  ];

  r.gates.forEach(g => {
    const req = g.required ? '[REQ]' : '[OPT]';
    const note = g.note ? ` (${g.note})` : '';
    lines.push(`  ${req} ${g.gate}: ${g.command}${note}`);
  });

  lines.push('');
  lines.push('SUCCESS_CRITERIA (JSON format):');
  lines.push(JSON.stringify(r.success_criteria, null, 2));

  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Main CLI handler
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ QA Gates Mapper v1.0

USAGE:
  node qa-gates-mapper.js --scope <SCOPE> [OPTIONS]

OPTIONS:
  --scope <SCOPE>    Required: poc, mvp, mvp+, produccion, enterprise
  --stack <STACK>    Optional: nodejs, python (for stack-specific commands)
  --output <FORMAT>  text (default), json
  --help, -h         Show this help

EXAMPLES:
  node qa-gates-mapper.js --scope mvp
  node qa-gates-mapper.js --scope produccion --stack nodejs --output json
  node qa-gates-mapper.js --scope enterprise

OUTPUT:
  Returns gates[] and success_criteria[] arrays for PRD generation
`);
    process.exit(0);
  }

  const scopeIndex = args.indexOf('--scope');
  const stackIndex = args.indexOf('--stack');
  const outputIndex = args.indexOf('--output');

  if (scopeIndex === -1 || !args[scopeIndex + 1]) {
    console.error('ERROR: --scope is required');
    console.error('Valid scopes: poc, mvp, mvp+, produccion, enterprise');
    process.exit(1);
  }

  const scope = args[scopeIndex + 1];
  const stack = stackIndex !== -1 && args[stackIndex + 1] ? args[stackIndex + 1] : null;
  const output = outputIndex !== -1 && args[outputIndex + 1] ? args[outputIndex + 1] : 'text';

  const result = mapGates(scope, stack);

  if (!result.valid) {
    console.error(result.error);
    process.exit(1);
  }

  if (output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatText(result));
  }

  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = {
  mapGates,
  normalizeScope,
  QA_GATES,
  STACK_COMMANDS
};
