#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ DAG Validator v1.0
 * Validates dependency graph for plans (no cycles, topological order)
 * Also includes progress initializer functionality
 *
 * Usage:
 *   node dag-validator.js --deps '{"SP-SKELETON-01": [], "SP-CORE-01": ["SP-SKELETON-01"]}'
 *   node dag-validator.js --file path/to/dependencies.json
 *   node dag-validator.js --init-progress --project-id web-auth-0001 --phases 7 --subphases 24
 *
 * Exit codes:
 *   0: Success (valid DAG)
 *   1: Invalid (cycles detected) / Error
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

const FRAMEWORK_DIR = path.resolve(__dirname, '../../../Framework/commands/mais_plan_creator');

/**
 * @owner mais_tech_one
 * Validate DAG and detect cycles using DFS
 */
function validateDag(dependencies) {
  const nodes = Object.keys(dependencies);
  const visited = new Set();
  const recursionStack = new Set();
  const cycles = [];
  const order = [];

  function dfs(node, path) {
    if (recursionStack.has(node)) {
      // Found cycle
      const cycleStart = path.indexOf(node);
      cycles.push([...path.slice(cycleStart), node]);
      return false;
    }

    if (visited.has(node)) {
      return true;
    }

    visited.add(node);
    recursionStack.add(node);
    path.push(node);

    const deps = dependencies[node] || [];
    for (const dep of deps) {
      // Check dependency exists
      if (!nodes.includes(dep)) {
        return { missing: dep, from: node };
      }
      if (!dfs(dep, [...path])) {
        return false;
      }
    }

    recursionStack.delete(node);
    order.push(node);
    return true;
  }

  // Visit all nodes
  for (const node of nodes) {
    if (!visited.has(node)) {
      const result = dfs(node, []);
      if (result === false) {
        // Cycle detected
      } else if (result.missing) {
        return {
          valid: false,
          error: `Dependency ${result.missing} not found (referenced by ${result.from})`,
          missing_dependency: result.missing
        };
      }
    }
  }

  if (cycles.length > 0) {
    return {
      valid: false,
      error: 'Cycles detected in dependency graph',
      cycles: cycles,
      cycle_count: cycles.length
    };
  }

  // Topological order (reverse of finishing order)
  const topologicalOrder = order.reverse();

  // Identify parallel groups (nodes with same dependency level)
  const levels = {};
  const nodeLevel = {};

  for (const node of topologicalOrder) {
    const deps = dependencies[node] || [];
    const maxDepLevel = deps.length > 0
      ? Math.max(...deps.map(d => nodeLevel[d] || 0))
      : -1;
    nodeLevel[node] = maxDepLevel + 1;

    if (!levels[nodeLevel[node]]) {
      levels[nodeLevel[node]] = [];
    }
    levels[nodeLevel[node]].push(node);
  }

  // Critical path (longest path through DAG)
  const criticalPath = Object.values(levels)
    .map(group => group.length === 1 ? group[0] : null)
    .filter(Boolean);

  return {
    valid: true,
    node_count: nodes.length,
    topological_order: topologicalOrder,
    parallel_groups: Object.values(levels),
    levels: levels,
    critical_path: criticalPath,
    max_depth: Math.max(...Object.values(nodeLevel)) + 1
  };
}

/**
 * @owner mais_tech_one
 * Validate plan structure (phases with subphases)
 */
function validatePlanStructure(phases) {
  const dependencies = {};
  let totalSubphases = 0;

  for (const [phaseId, phase] of Object.entries(phases)) {
    const subphases = phase.subphases || [];

    for (let i = 0; i < subphases.length; i++) {
      const sp = subphases[i];
      const spId = sp.id || `SP-${phaseId}-${String(i + 1).padStart(2, '0')}`;

      // Dependencies can be explicit or inferred
      const deps = sp.dependencies || [];

      // If not first in phase, depends on previous in same phase
      if (i > 0 && deps.length === 0) {
        const prevId = subphases[i - 1].id || `SP-${phaseId}-${String(i).padStart(2, '0')}`;
        deps.push(prevId);
      }

      dependencies[spId] = deps;
      totalSubphases++;
    }
  }

  const validation = validateDag(dependencies);
  validation.total_subphases = totalSubphases;
  validation.phases = Object.keys(phases);

  return validation;
}

/**
 * @owner mais_tech_one
 * Initialize progress tracking file
 */
function initProgress(options) {
  const { projectId, phases, subphases, scope, complexity } = options;

  if (!projectId) {
    return { valid: false, error: 'project_id required' };
  }

  const phaseProgress = {};
  if (phases && typeof phases === 'object') {
    for (const [phaseId, count] of Object.entries(phases)) {
      phaseProgress[phaseId] = { total: count, completed: 0 };
    }
  }

  const progress = {
    project_id: projectId,
    started: new Date().toISOString(),
    status: 'NOT_STARTED',
    completed_subphases: [],
    failed_subphases: [],
    total_subphases: subphases || 0,
    completion_percentage: 0,
    phase_progress: phaseProgress,
    scope: scope || null,
    complexity: complexity || null,
    version: '1.0.0'
  };

  // Determine output path
  const outputDir = path.join(FRAMEWORK_DIR, projectId);
  const outputPath = path.join(outputDir, '.progress.json');

  return {
    valid: true,
    progress: progress,
    output_path: outputPath,
    output_dir: outputDir
  };
}

/**
 * @owner mais_tech_one
 * Format output as text
 */
function formatText(r, mode = 'validate') {
  if (!r.valid) {
    return `ERROR: ${r.error}`;
  }

  if (mode === 'progress') {
    const lines = [
      'MAIS+ Progress Initializer',
      '=========================',
      `Project ID: ${r.progress.project_id}`,
      `Output: ${r.output_path}`,
      `Total Subphases: ${r.progress.total_subphases}`,
      `Status: ${r.progress.status}`
    ];
    return lines.join('\n');
  }

  const lines = [
    'MAIS+ DAG Validator',
    '===================',
    `Valid: YES`,
    `Nodes: ${r.node_count}`,
    `Max Depth: ${r.max_depth}`,
    '',
    'TOPOLOGICAL ORDER:',
    `  ${r.topological_order.join(' -> ')}`,
    '',
    'PARALLEL GROUPS:'
  ];

  r.parallel_groups.forEach((group, i) => {
    lines.push(`  Level ${i}: ${group.join(', ')}`);
  });

  if (r.critical_path && r.critical_path.length > 0) {
    lines.push('');
    lines.push(`CRITICAL PATH: ${r.critical_path.join(' -> ')}`);
  }

  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Parse phases data from argument (supports @file or inline JSON)
 */
function parsePhasesArg(phasesArg) {
  if (!phasesArg) return null;
  if (phasesArg.startsWith('@')) {
    try {
      return readJson(phasesArg.slice(1));
    } catch (e) {
      return null;
    }
  }
  try {
    return JSON.parse(phasesArg);
  } catch (e) {
    return null;
  }
}

/**
 * @owner mais_tech_one
 * Execute DAG validation from dependencies
 */
function executeDagValidation(args) {
  const depsIndex = args.indexOf('--deps');
  const fileIndex = args.indexOf('--file');

  let result;

  if (fileIndex !== -1 && args[fileIndex + 1]) {
    try {
      const filePath = args[fileIndex + 1];
      const data = readJson(filePath);
      result = validateDag(data);
    } catch (e) {
      result = { valid: false, error: e.message };
    }
  } else if (depsIndex !== -1 && args[depsIndex + 1]) {
    try {
      const deps = JSON.parse(args[depsIndex + 1]);
      result = validateDag(deps);
    } catch (e) {
      result = { valid: false, error: `Invalid JSON: ${e.message}` };
    }
  } else {
    result = null;
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Execute progress initialization
 */
function executeProgressInit(args) {
  const projectIdIndex = args.indexOf('--project-id');
  const phasesIndex = args.indexOf('--phases');
  const subphasesIndex = args.indexOf('--subphases');
  const scopeIndex = args.indexOf('--scope');
  const complexityIndex = args.indexOf('--complexity');
  const shouldWrite = args.includes('--write');

  const phasesData = phasesIndex !== -1 && args[phasesIndex + 1]
    ? parsePhasesArg(args[phasesIndex + 1])
    : null;

  const options = {
    projectId: projectIdIndex !== -1 && args[projectIdIndex + 1] ? args[projectIdIndex + 1] : null,
    phases: phasesData,
    subphases: subphasesIndex !== -1 && args[subphasesIndex + 1] ? parseInt(args[subphasesIndex + 1], 10) : 0,
    scope: scopeIndex !== -1 && args[scopeIndex + 1] ? args[scopeIndex + 1] : null,
    complexity: complexityIndex !== -1 && args[complexityIndex + 1] ? parseInt(args[complexityIndex + 1], 10) : null
  };

  const result = initProgress(options);

  if (shouldWrite && result.valid) {
    if (!fs.existsSync(result.output_dir)) {
      fs.mkdirSync(result.output_dir, { recursive: true });
    }
    fs.writeFileSync(result.output_path, JSON.stringify(result.progress, null, 2));
    result.written = true;
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Main CLI handler
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ DAG Validator & Progress Initializer v1.0

USAGE:
  Validate DAG:
    node dag-validator.js --deps '<JSON>'
    node dag-validator.js --file <path>

  Initialize Progress:
    node dag-validator.js --init-progress --project-id <ID> [OPTIONS]

OPTIONS:
  --deps <JSON>          Dependencies as JSON object
  --file <PATH>          Load dependencies from file
  --init-progress        Initialize progress tracking
  --project-id <ID>      Project ID (required for --init-progress)
  --phases <JSON|@FILE>  Phase subphase counts: '{"SKELETON":2}' or @phases.json
  --subphases <N>        Total subphase count
  --scope <SCOPE>        Project scope (poc, mvp, mvp+, produccion, enterprise)
  --complexity <N>       Complexity score (0-100)
  --output <FORMAT>      text (default), json
  --write                Write progress file (with --init-progress)
  --help, -h             Show this help

EXAMPLES:
  node dag-validator.js --deps '{"A":[],"B":["A"],"C":["A"]}'
  node dag-validator.js --file ./dependencies.json --output json
  node dag-validator.js --init-progress --project-id web-auth-0001 --subphases 24
  node dag-validator.js --init-progress --project-id api-test-0002 --phases '{"SKELETON":2,"CORE":5}' --write

EXIT CODES:
  0: Valid DAG / Success
  1: Cycles detected / Error
`);
    process.exit(0);
  }

  const initProgressIndex = args.indexOf('--init-progress');
  const outputIndex = args.indexOf('--output');

  let result;
  let mode = 'validate';

  if (initProgressIndex !== -1) {
    mode = 'progress';
    result = executeProgressInit(args);
  } else {
    result = executeDagValidation(args);
    if (!result) {
      console.error('ERROR: --deps, --file, or --init-progress required');
      process.exit(1);
    }
  }

  const output = outputIndex !== -1 && args[outputIndex + 1] ? args[outputIndex + 1] : 'text';

  if (!result.valid) {
    if (output === 'json') {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.error(`ERROR: ${result.error}`);
    }
    process.exit(1);
  }

  if (output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatText(result, mode));
  }

  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = {
  validateDag,
  validatePlanStructure,
  initProgress
};

