#!/usr/bin/env node
'use strict';
const logger = require('../../utils/logger');
/**
 * @owner mais_tech_one
 * MAIS+ Scope Calculator v1.0
 * Calcula duration_hours y QA gates basado en scope y estimacion
 *
 * Usage:
 *   node scope-calculator.js --scope <poc|mvp|mvp_plus|production|enterprise> [OPTIONS]
 *
 * Options:
 *   --scope <SCOPE>     Requerido: poc, mvp, mvp_plus, production, enterprise
 *   --est_h <LEVEL>     Opcional: bajo (0.5), medio (1.0 - default), alto (2.0)
 *   --output <FORMAT>   Opcional: text (default), json, markdown
 *   --help, -h          Show help
 *
 * Exit codes:
 *   0: Success
 *   1: Invalid scope or parameters
 */

const SCOPE_DATA = {
  poc: {
    name: 'PoC',
    base_hours: { ia: 2.5, human: 24 },
    qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT_OR_FUNC'],
    qa_additional: [],
    coverage: { min: 40, focus: 'core' },
    description: 'Validar concepto, demo rapido, <3 dias'
  },
  mvp: {
    name: 'MVP',
    base_hours: { ia: 5, human: 80 },
    qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'FUNC'],
    qa_additional: ['FUNC en flujos clave'],
    coverage: { min: 40, focus: 'modulos_afectados' },
    description: 'Producto usable, flujos completos, <10 dias'
  },
  mvp_plus: {
    name: 'MVP+',
    base_hours: { ia: 8.3, human: 168 },
    qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'FUNC', 'E2E', 'VISUAL'],
    qa_additional: ['QA adicional segun valor'],
    coverage: { min: 40, focus: 'core' },
    description: 'Beta cerrada, pulido, <21 dias'
  },
  produccion: {
    name: 'Production',
    base_hours: { ia: 20, human: 360 },
    qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'FUNC', 'E2E', 'VISUAL', 'A11Y', 'MANUAL', 'LOG'],
    qa_additional: ['SECURITY/PERF/OBS segun riesgo'],
    coverage: { min: 40, focus: 'alcance_definido' },
    description: 'Usuarios reales, robusto, <45 dias'
  },
  enterprise: {
    name: 'Enterprise',
    base_hours: { ia: 50, human: 720 },
    qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'FUNC', 'E2E', 'VISUAL', 'A11Y', 'MANUAL', 'LOG'],
    qa_additional: ['SECURITY/PERF/OBS segun riesgo'],
    coverage: { min: 40, focus: 'global' },
    description: 'Compliance, seguridad, <90 dias'
  }
};

const FACTOR = {
  bajo: 0.5,
  medio: 1.0,
  alto: 2.0
};

function parseArgs() {
  const args = process.argv.slice(2);
  const params = {
    scope: null,
    est_h: 'medio',
    output: 'text',
    help: false
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--scope' && args[i + 1]) {
      params.scope = args[++i].toLowerCase().replace('+', '_plus').replace('-', '_').replace('produccion', 'produccion');
    } else if (args[i] === '--est_h' && args[i + 1]) {
      params.est_h = args[++i].toLowerCase();
    } else if (args[i] === '--output' && args[i + 1]) {
      params.output = args[++i].toLowerCase();
    } else if (args[i] === '--help' || args[i] === '-h') {
      params.help = true;
    }
  }

  return params;
}

function calculate(scope, est_h) {
  const info = SCOPE_DATA[scope];
  if (!info) {
    throw new Error(`Invalid scope: ${scope}`);
  }

  const f = FACTOR[est_h];
  if (f === undefined) {
    throw new Error(`Invalid est_h: ${est_h}`);
  }

  const hours = info.base_hours.ia * f;

  return {
    scope: info.name,
    scope_key: scope,
    est_h: est_h,
    factor: f,
    duration_hours: Math.round(hours * 100) / 100,
    duration_minutes: Math.round(hours * 60),
    base_hours: info.base_hours.ia,
    base_hours_human: info.base_hours.human,
    qa_minimal: info.qa_minimal,
    qa_additional: info.qa_additional,
    coverage: info.coverage,
    description: info.description
  };
}

function formatText(r) {
  const lines = [
    'MAIS+ Scope Calculator',
    '=====================',
    `Scope: ${r.scope}`,
    `Estimacion: ${r.est_h} (x${r.factor})`,
    `Tiempo IA: ${r.duration_hours}h (${r.duration_minutes} min)`,
    `Base: ${r.base_hours}h`,
    '',
    'QA Minima:',
    ...r.qa_minimal.map(q => `  - ${q}`),
    '',
    `Cobertura: min ${r.coverage.min}%, foco en ${r.coverage.focus}`,
    '',
    `Descripcion: ${r.description}`
  ];
  return lines.join('\n');
}

function formatJSON(r) {
  return JSON.stringify(r, null, 2);
}

function formatMarkdown(r) {
  const lines = [
    `## Scope: ${r.scope}`,
    '',
    `**Tiempo IA:** ${r.duration_hours}h (${r.duration_minutes} min)`,
    '',
    `**Calculo:** ${r.base_hours}h x ${r.factor}`,
    '',
    '**QA Minima:**',
    ...r.qa_minimal.map(q => `- ${q}`),
    '',
    `**Cobertura:** min ${r.coverage.min}%, ${r.coverage.focus}`,
    '',
    `**Descripcion:** ${r.description}`
  ];
  return lines.join('\n');
}

function showHelp() {
  console.log(`
MAIS+ Scope Calculator v1.0

USAGE:
  node scope-calculator.js --scope <SCOPE> [OPTIONS]

OPTIONS:
  --scope <SCOPE>     Requerido: poc, mvp, mvp_plus, production, enterprise
  --est_h <LEVEL>     Opcional: bajo (0.5), medio (1.0 - default), alto (2.0)
  --output <FORMAT>   Opcional: text (default), json, markdown
  --help, -h          Show this help

EXAMPLES:
  node scope-calculator.js --scope mvp
  node scope-calculator.js --scope mvp --est_h alto --output json
  node scope-calculator.js --scope production --output markdown
  node scope-calculator.js --scope poc --est_h bajo

SCOPE VALUES:
  poc         - Proof of Concept (2.5h IA base)
  mvp         - Minimum Viable Product (5h IA base)
  mvp_plus    - MVP+ Beta Cerrada (8.3h IA base)
  production  - Production Ready (20h IA base)
  enterprise  - Enterprise Grade (50h IA base)

EST_H VALUES (factor):
  bajo   - x0.5 (less complex)
  medio  - x1.0 (default, normal complexity)
  alto   - x2.0 (high complexity)
`);
}

function main() {
  const params = parseArgs();

  if (params.help) {
    showHelp();
    process.exit(0);
  }

  if (!params.scope) {
    logger.error('ERROR: --scope is required');
    console.error('Valid scopes: ' + Object.keys(SCOPE_DATA).join(', '));
    process.exit(1);
  }

  if (!SCOPE_DATA[params.scope]) {
    logger.error(`ERROR: Invalid scope "${params.scope}"`);
    console.error('Valid scopes: ' + Object.keys(SCOPE_DATA).join(', '));
    process.exit(1);
  }

  if (!FACTOR[params.est_h]) {
    logger.error(`ERROR: Invalid est_h "${params.est_h}"`);
    console.error('Valid values: ' + Object.keys(FACTOR).join(', '));
    process.exit(1);
  }

  try {
    const result = calculate(params.scope, params.est_h);

    switch (params.output) {
      case 'json':
        console.log(formatJSON(result));
        break;
      case 'markdown':
        console.log(formatMarkdown(result));
        break;
      default:
        console.log(formatText(result));
    }
  } catch (e) {
    logger.error(`ERROR: ${e.message}`);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

// Export for programmatic use
module.exports = {
  calculate,
  SCOPE_DATA,
  FACTOR,
  parseArgs
};
