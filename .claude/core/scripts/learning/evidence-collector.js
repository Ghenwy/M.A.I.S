#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Evidence Collector v1.0
 * Colecta datos de proyectos y ajusta baselines de scope
 *
 * Usage:
 *   node evidence-collector.js [OPTIONS]
 *
 * Options:
 *   --report     Generate learning report
 *   --help, -h   Show help
 */

const fs = require('fs');
const path = require('path');

const MEMORY_PATH = path.join(__dirname, '../../../Memory/agentMemory.json');
const LEARNING_PATH = path.join(__dirname, '../../../core/scopeMatrix/learning-data.json');
const BOOTSTRAP_PATH = path.join(__dirname, '../../scopeMatrix/bootstrap-learning-data.json');

const BASE_HOURS = {
  poc: 2.5,
  mvp: 5,
  mvp_plus: 8.3,
  production: 20,
  enterprise: 50
};

function parseArgs() {
  const args = process.argv.slice(2);
  return {
    report: args.includes('--report'),
    help: args.includes('--help') || args.includes('-h')
  };
}

/**
 * @owner mais_tech_one
 * Carga memoria de agentes
 * Soporta formatos: array o {memory_bank: {entries: [...]}}
 */
function loadMemory() {
  try {
    if (!fs.existsSync(MEMORY_PATH)) return [];
    const content = fs.readFileSync(MEMORY_PATH, 'utf8');
    const data = JSON.parse(content);

    // Handle both formats
    if (Array.isArray(data)) {
      return data;
    }
    if (data.memory_bank && Array.isArray(data.memory_bank.entries)) {
      return data.memory_bank.entries;
    }
    return [];
  } catch (e) {
    console.warn(`Warning: Could not load memory: ${e.message}`);
    return [];
  }
}

/**
 * @owner mais_tech_one
 * Carga datos bootstrap
 */
function loadBootstrapData() {
  try {
    if (!fs.existsSync(BOOTSTRAP_PATH)) return [];
    const content = fs.readFileSync(BOOTSTRAP_PATH, 'utf8');
    const bootstrap = JSON.parse(content);

    if (!bootstrap.synthetic_projects) return [];

    return bootstrap.synthetic_projects.map(p => ({
      id: p.id,
      scope: p.scope,
      time_estimated: p.time_estimated_hours,
      time_actual: p.time_actual_hours,
      variance: p.variance,
      date: bootstrap.meta?.created || '2026-02-16',
      source: 'bootstrap',
      tags: p.tags || []
    }));
  } catch (e) {
    console.warn(`Warning: Could not load bootstrap: ${e.message}`);
    return [];
  }
}

/**
 * @owner mais_tech_one
 * Extrae proyectos con datos de tiempo de la memoria
 */
function extractProjects(memory) {
  return memory
    .filter(e => e.status === 'completed' && e.metrics)
    .map(e => ({
      id: e.id,
      scope: e.metadata?.scope || e.scope,
      time_estimated: e.metrics?.time_estimated || e.metrics?.estimated_hours,
      time_actual: e.metrics?.time_actual || e.metrics?.actual_hours,
      variance: (e.metrics?.time_actual || e.metrics?.actual_hours || 0) /
                (e.metrics?.time_estimated || e.metrics?.estimated_hours || 1),
      date: e.timestamp || e.date,
      source: 'real',
      agent: e.agent
    }))
    .filter(p => p.scope && p.time_estimated && p.time_actual);
}

/**
 * @owner mais_tech_one
 * Calcula ajustes por scope
 */
function calculateAdjustments(projects) {
  const byScope = {};

  for (const p of projects) {
    // Normalizar scope
    let scope = p.scope?.toLowerCase().replace('+', '_plus').replace('-', '_');
    if (!BASE_HOURS[scope]) continue;

    if (!byScope[scope]) byScope[scope] = [];
    byScope[scope].push(p.variance);
  }

  const adjustments = {};

  for (const [scope, variances] of Object.entries(byScope)) {
    const sorted = variances.sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const mean = variances.reduce((a, b) => a + b, 0) / variances.length;

    adjustments[scope] = {
      count: variances.length,
      median_variance: Math.round(median * 100) / 100,
      mean_variance: Math.round(mean * 100) / 100,
      current_base: BASE_HOURS[scope],
      recommended_base: Math.round(BASE_HOURS[scope] * median * 100) / 100,
      confidence: calculateConfidence(variances.length)
    };
  }

  return adjustments;
}

/**
 * @owner mais_tech_one
 * Calcula nivel de confianza basado en muestra
 */
function calculateConfidence(count) {
  if (count >= 20) return 90;
  if (count >= 10) return 80;
  if (count >= 5) return 70;
  if (count >= 3) return 60;
  return 50;
}

/**
 * @owner mais_tech_one
 * Guarda datos de aprendizaje
 */
function saveLearning(projects, adjustments) {
  const data = {
    meta: {
      last_updated: new Date().toISOString(),
      version: '1.0',
      total_projects: projects.length,
      real_projects: projects.filter(p => p.source === 'real').length,
      bootstrap_projects: projects.filter(p => p.source === 'bootstrap').length
    },
    adjustments,
    recommended_bases: {},
    projects: projects.slice(-50) // Keep last 50
  };

  // Calcular recommended bases
  for (const [scope, adj] of Object.entries(adjustments)) {
    data.recommended_bases[scope] = adj.recommended_base;
  }

  // Asegurar directorio existe
  const dir = path.dirname(LEARNING_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(LEARNING_PATH, JSON.stringify(data, null, 2));
  return LEARNING_PATH;
}

/**
 * @owner mais_tech_one
 * Genera reporte legible
 */
function generateReport(adjustments, meta) {
  const lines = [
    '# MAIS+ Learning Report',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## Summary',
    '',
    `- Total projects: ${meta.total_projects}`,
    `- Real projects: ${meta.real_projects}`,
  `- Bootstrap projects: ${meta.bootstrap_projects}`,
    '',
    '## Scope Adjustments',
    ''
  ];

  for (const [scope, data] of Object.entries(adjustments)) {
    lines.push(`### ${scope.toUpperCase()}`);
    lines.push('');
    lines.push(`| Metric | Value |`);
    lines.push(`|--------|-------|`);
    lines.push(`| Projects | ${data.count} |`);
    lines.push(`| Median variance | ${data.median_variance}x |`);
    lines.push(`| Mean variance | ${data.mean_variance}x |`);
    lines.push(`| Current base | ${data.current_base}h |`);
    lines.push(`| Recommended base | ${data.recommended_base}h |`);
    lines.push(`| Confidence | ${data.confidence}% |`);
    lines.push('');
  }

  lines.push('## Usage');
  lines.push('');
  lines.push('```javascript');
  lines.push('// Use recommended bases in scope-calculator.js');
  lines.push('const BASE_HOURS = {');
  for (const [scope, data] of Object.entries(adjustments)) {
    lines.push(`  ${scope}: ${data.recommended_base},`);
  }
  lines.push('};');
  lines.push('```');
  lines.push('');

  return lines.join('\n');
}

function showHelp() {
  console.log(`
MAIS+ Evidence Collector v1.0

USAGE:
  node evidence-collector.js [OPTIONS]

OPTIONS:
  --report     Generate markdown learning report
  --help, -h   Show this help

DESCRIPTION:
  Collects project data from agentMemory and calculates
  variance adjustments for scope baselines.

  If fewer than 10 real projects exist, bootstrap data
  from patio/bootstrap-learning-data.json is used.

OUTPUT:
  .claude/core/scopeMatrix/learning-data.json
`);
}

function main() {
  const params = parseArgs();

  if (params.help) {
    showHelp();
    process.exit(0);
  }

  console.log('MAIS+ Evidence Collector\n');
  console.log('========================\n');

  // Cargar datos reales
  const memory = loadMemory();
  const realProjects = extractProjects(memory);
  console.log(`Found ${realProjects.length} real projects with time data`);

  // Cargar bootstrap si hay pocos datos reales
  let projects = realProjects;
  let usedBootstrap = false;

  if (realProjects.length < 10) {
    const bootstrapProjects = loadBootstrapData();
    if (bootstrapProjects.length > 0) {
      projects = [...bootstrapProjects, ...realProjects];
      console.log(`+ ${bootstrapProjects.length} bootstrap projects (total: ${projects.length})`);
      usedBootstrap = true;
    }
  }

  if (projects.length === 0) {
    console.log('\nNo data available. Add projects to agentMemory or create bootstrap data.');
    process.exit(0);
  }

  // Calcular ajustes
  const adjustments = calculateAdjustments(projects);

  if (Object.keys(adjustments).length === 0) {
    console.log('\nNo valid scope data found in projects.');
    process.exit(0);
  }

  // Guardar
  const meta = {
    total_projects: projects.length,
    real_projects: realProjects.length,
    bootstrap_projects: usedBootstrap ? projects.length - realProjects.length : 0
  };

  const savedPath = saveLearning(projects, adjustments);
  console.log(`\nSaved to: ${savedPath}`);

  // Mostrar reporte
  if (params.report) {
    console.log('\n' + generateReport(adjustments, meta));
  } else {
    // Resumen compacto
    console.log('\n## Adjustments Summary\n');
    for (const [scope, data] of Object.entries(adjustments)) {
      console.log(`${scope.toUpperCase()}: ${data.current_base}h -> ${data.recommended_base}h (variance: ${data.median_variance}x, n=${data.count})`);
    }
  }

  console.log('\nRun with --report for full markdown report.');
}

// Run if called directly
if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error('[ERROR]', error.message);
    process.exit(1);
  }
}

// Export for programmatic use
module.exports = {
  extractProjects,
  calculateAdjustments,
  loadBootstrapData,
  BASE_HOURS
};
