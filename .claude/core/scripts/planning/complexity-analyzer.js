#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Analyze PRD/spec complexity for plan generation.
 */

const fs = require('fs');
const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');
const { getProjectRoot } = require('../shared/project-root');

const ARG_DEFS = [
  { flag: '--spec', type: 'string', default: '' },
  { flag: '--output', type: 'string', default: 'json', aliases: ['-o'] },
  { flag: '--help', type: 'boolean', default: false, aliases: ['-h'] }
];

const SCOPE_WEIGHTS = {
  poc: 10,
  mvp: 25,
  'mvp+': 40,
  mvp_plus: 40,
  produccion: 60,
  production: 60,
  enterprise: 85
};

function printUsage() {
  console.log(`
MAIS+ Complexity Analyzer

Usage:
  node .claude/core/scripts/planning/complexity-analyzer.js --spec <path> --output json
  node .claude/core/scripts/planning/complexity-analyzer.js <path>
`);
}

function resolveSpecPath(input) {
  if (!input) {
    return null;
  }
  return path.isAbsolute(input) ? input : path.join(getProjectRoot(), input);
}

function collectUseCases(spec) {
  const useCases = spec.useCases || spec.use_cases || {};
  if (Array.isArray(useCases)) {
    return useCases.length;
  }

  return Object.values(useCases).reduce((total, value) => {
    if (Array.isArray(value)) {
      return total + value.length;
    }
    if (value && typeof value === 'object') {
      return total + Object.keys(value).length;
    }
    return total;
  }, 0);
}

function collectModules(spec) {
  const modules = spec.architecture && Array.isArray(spec.architecture.modules)
    ? spec.architecture.modules
    : [];
  return modules.length;
}

function collectIntegrations(spec) {
  const buckets = [
    spec.integrations,
    spec.external_dependencies,
    spec.dependencies,
    spec.architecture && spec.architecture.integrations
  ];

  return buckets.reduce((total, value) => {
    if (Array.isArray(value)) {
      return total + value.length;
    }
    if (value && typeof value === 'object') {
      return total + Object.keys(value).length;
    }
    return total;
  }, 0);
}

function normalizeScope(scope) {
  const key = String(scope || 'mvp').trim().toLowerCase();
  if (SCOPE_WEIGHTS[key] !== undefined) {
    return key;
  }
  return 'mvp';
}

function inferScope(spec) {
  return normalizeScope(
    spec.metadata && (spec.metadata.scope || spec.metadata.scope_key || spec.metadata.delivery_scope)
  );
}

// Always the four phases the plan needs (compatibility-bridge rejects fewer than 4); the
// score and the scope only move weight between them, and the weights always add up to 100.
function buildPhases(score, scopeKey) {
  const isProduction = scopeKey === 'produccion' || scopeKey === 'production';
  const needsIntegration = score >= 45 || isProduction;
  const isSmall = score < 20;
  const skeletonWeight = isSmall ? 30 : 20;
  const integrationWeight = needsIntegration ? 20 : 10;
  const coreWeight = 100 - skeletonWeight - integrationWeight - 20;
  return [
    { name: 'SKELETON', weight: skeletonWeight },
    { name: 'CORE', weight: coreWeight },
    { name: 'INTEGRATION', weight: integrationWeight },
    { name: 'QA', weight: 20 }
  ];
}

function analyzeSpec(spec) {
  const scopeKey = inferScope(spec);
  const useCaseCount = collectUseCases(spec);
  const moduleCount = collectModules(spec);
  const integrationCount = collectIntegrations(spec);
  const architecturePattern = spec.architecture && spec.architecture.pattern
    ? String(spec.architecture.pattern.name || spec.architecture.pattern).toLowerCase()
    : 'unspecified';

  let score = SCOPE_WEIGHTS[scopeKey] || SCOPE_WEIGHTS.mvp;
  score += Math.min(useCaseCount * 6, 24);
  score += Math.min(moduleCount * 4, 20);
  score += Math.min(integrationCount * 5, 20);

  if (architecturePattern.includes('micro')) {
    score += 12;
  } else if (architecturePattern.includes('event')) {
    score += 8;
  } else if (architecturePattern.includes('modular')) {
    score += 5;
  }

  score = Math.max(0, Math.min(100, score));

  let level = 'low';
  if (score >= 70) {
    level = 'high';
  } else if (score >= 40) {
    level = 'medium';
  }

  return {
    valid: true,
    spec_validated: true,
    project_id: spec.metadata && spec.metadata.project_id ? spec.metadata.project_id : null,
    scope_key: scopeKey,
    complexity: {
      score,
      level,
      factors: {
        scope_weight: SCOPE_WEIGHTS[scopeKey] || SCOPE_WEIGHTS.mvp,
        use_cases: useCaseCount,
        modules: moduleCount,
        integrations: integrationCount,
        architecture_pattern: architecturePattern
      }
    },
    phases: buildPhases(score, scopeKey),
    recommendations: [
      level === 'high'
        ? 'Split implementation into multiple reviewable phases'
        : 'Single plan can remain compact with explicit QA gates',
      integrationCount > 2
        ? 'Add contract/integration checkpoints early in the plan'
        : 'Keep integration validation near the QA phase'
    ]
  };
}

function emit(result, output) {
  if (output === 'text') {
    console.log(`valid: ${result.valid}`);
    console.log(`score: ${result.complexity ? result.complexity.score : 'n/a'}`);
    console.log(`level: ${result.complexity ? result.complexity.level : 'n/a'}`);
    return;
  }
  console.log(JSON.stringify(result, null, 2));
}

function main() {
  const args = parseCliArgs(ARG_DEFS, process.argv.slice(2));
  const positionalSpec = args._positional[0] || '';
  const specPath = resolveSpecPath(args.spec || positionalSpec);

  if (args.help || !specPath) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  if (!fs.existsSync(specPath)) {
    emit({
      valid: false,
      error: 'SPEC-NOT-FOUND',
      message: `Spec file not found: ${specPath}`
    }, args.output);
    process.exit(1);
  }

  let spec;
  try {
    spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  } catch (error) {
    emit({
      valid: false,
      error: 'SPEC-INVALID-JSON',
      message: error.message
    }, args.output);
    process.exit(1);
  }

  const result = analyzeSpec(spec);
  emit(result, args.output);
}

if (require.main === module) {
  main();
}

module.exports = {
  analyzeSpec,
  inferScope
};
