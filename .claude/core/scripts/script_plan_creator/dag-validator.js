#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Validate dependency DAGs and initialize progress payloads.
 */

const fs = require('fs');
const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');
const { getProjectRoot } = require('../shared/project-root');
const { writeVersionedJsonFile } = require('../shared/versioned-persistence');

const ARG_DEFS = [
  { flag: '--file', type: 'string', default: '' },
  { flag: '--init-progress', type: 'boolean', default: false },
  { flag: '--project-id', type: 'string', default: '' },
  { flag: '--subphases', type: 'number', default: 0 },
  { flag: '--phases', type: 'string', default: '' },
  { flag: '--write', type: 'boolean', default: false },
  { flag: '--output', type: 'string', default: 'json', aliases: ['-o'] },
  { flag: '--help', type: 'boolean', default: false, aliases: ['-h'] }
];

function printUsage() {
  console.log(`
MAIS+ DAG Validator

Usage:
  node .claude/core/scripts/script_plan_creator/dag-validator.js --file <dependencies.json> --output json
  node .claude/core/scripts/script_plan_creator/dag-validator.js --init-progress --project-id web-auth-0001 --subphases 10 --output json
`);
}

function resolvePathMaybeAt(value) {
  const cleaned = String(value || '').startsWith('@') ? String(value).slice(1) : String(value || '');
  if (!cleaned) {
    return null;
  }
  return path.isAbsolute(cleaned) ? cleaned : path.join(getProjectRoot(), cleaned);
}

function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function buildAdjacency(graph) {
  const nodes = Object.keys(graph);
  const indegree = new Map();
  const adjacency = new Map();

  for (const node of nodes) {
    indegree.set(node, 0);
    adjacency.set(node, []);
  }

  for (const [node, dependencies] of Object.entries(graph)) {
    for (const dependency of dependencies) {
      if (!adjacency.has(dependency)) {
        return { missing: dependency };
      }
      adjacency.get(dependency).push(node);
      indegree.set(node, (indegree.get(node) || 0) + 1);
    }
  }

  return { indegree, adjacency, nodes };
}

function detectCycle(graph) {
  const visited = new Set();
  const inStack = new Set();
  const trail = [];

  function visit(node) {
    visited.add(node);
    inStack.add(node);
    trail.push(node);

    for (const dependency of graph[node] || []) {
      if (!visited.has(dependency)) {
        const cycle = visit(dependency);
        if (cycle) {
          return cycle;
        }
      } else if (inStack.has(dependency)) {
        const start = trail.indexOf(dependency);
        return trail.slice(start).concat(dependency);
      }
    }

    trail.pop();
    inStack.delete(node);
    return null;
  }

  for (const node of Object.keys(graph)) {
    if (!visited.has(node)) {
      const cycle = visit(node);
      if (cycle) {
        return cycle;
      }
    }
  }

  return null;
}

function buildParallelGroups(graph, topologicalOrder) {
  const levels = new Map();

  for (const node of topologicalOrder) {
    const dependencies = graph[node] || [];
    const level = dependencies.length === 0
      ? 0
      : Math.max(...dependencies.map((dependency) => levels.get(dependency) || 0)) + 1;
    levels.set(node, level);
  }

  const grouped = new Map();
  for (const [node, level] of levels.entries()) {
    if (!grouped.has(level)) {
      grouped.set(level, []);
    }
    grouped.get(level).push(node);
  }

  return [...grouped.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([, nodes]) => nodes);
}

function validateDag(graph) {
  const normalized = {};
  for (const [node, dependencies] of Object.entries(graph || {})) {
    normalized[node] = Array.isArray(dependencies) ? dependencies : [];
  }

  const adjacency = buildAdjacency(normalized);
  if (adjacency.missing) {
    return {
      valid: false,
      missing_dependency: adjacency.missing,
      node_count: Object.keys(normalized).length
    };
  }

  const indegree = new Map(adjacency.indegree);
  const queue = adjacency.nodes.filter((node) => indegree.get(node) === 0).sort();
  const order = [];

  while (queue.length > 0) {
    const node = queue.shift();
    order.push(node);

    for (const next of adjacency.adjacency.get(node) || []) {
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) {
        queue.push(next);
        queue.sort();
      }
    }
  }

  if (order.length !== adjacency.nodes.length) {
    return {
      valid: false,
      cycles: [detectCycle(normalized)].filter(Boolean),
      node_count: adjacency.nodes.length
    };
  }

  return {
    valid: true,
    node_count: adjacency.nodes.length,
    topological_order: order,
    parallel_groups: buildParallelGroups(normalized, order)
  };
}

function normalizePhaseProgress(phases) {
  if (!phases) {
    return null;
  }

  const normalized = {};

  if (Array.isArray(phases)) {
    for (const entry of phases) {
      if (!entry || !entry.name) {
        continue;
      }
      normalized[entry.name] = {
        total: Number(entry.total || entry.count || 0),
        completed: 0,
        status: 'NOT_STARTED'
      };
    }
    return normalized;
  }

  for (const [phase, total] of Object.entries(phases)) {
    normalized[phase] = {
      total: Number(total) || 0,
      completed: 0,
      status: 'NOT_STARTED'
    };
  }

  return normalized;
}

function buildProgress(args) {
  const progress = {
    project_id: args['project-id'],
    status: 'NOT_STARTED',
    total_subphases: Number(args.subphases) || 0,
    completed_subphases: 0,
    updated_at: new Date().toISOString()
  };

  const phasesPath = resolvePathMaybeAt(args.phases);
  if (phasesPath && fs.existsSync(phasesPath)) {
    progress.phase_progress = normalizePhaseProgress(readJsonFile(phasesPath));
  }

  return progress;
}

function maybeWriteProgress(progress) {
  const targetPath = path.join(
    getProjectRoot(),
    '.claude/Framework/commands/mais_executor/progress_executor.json'
  );
  writeVersionedJsonFile(targetPath, progress, {
    schema: 'progress-executor.v1',
    producer: 'dag-validator'
  });
  return '.claude/Framework/commands/mais_executor/progress_executor.json';
}

function emit(payload, output) {
  if (output === 'text') {
    console.log(`valid: ${payload.valid}`);
    if (payload.node_count !== undefined) {
      console.log(`node_count: ${payload.node_count}`);
    }
    if (payload.missing_dependency) {
      console.log(`missing_dependency: ${payload.missing_dependency}`);
    }
    return;
  }
  console.log(JSON.stringify(payload, null, 2));
}

function main() {
  const args = parseCliArgs(ARG_DEFS, process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  if (args['init-progress']) {
    if (!args['project-id']) {
      emit({
        valid: false,
        error: 'PROJECT-ID-REQUIRED'
      }, args.output);
      process.exit(1);
    }

    const progress = buildProgress(args);
    const payload = {
      valid: true,
      progress
    };

    if (args.write) {
      payload.progress_path = maybeWriteProgress(progress);
    }

    emit(payload, args.output);
    process.exit(0);
  }

  const dagPath = resolvePathMaybeAt(args.file);
  if (!dagPath) {
    printUsage();
    process.exit(1);
  }

  if (!fs.existsSync(dagPath)) {
    emit({
      valid: false,
      error: 'DAG-NOT-FOUND',
      message: `File not found: ${dagPath}`
    }, args.output);
    process.exit(1);
  }

  let graph;
  try {
    graph = readJsonFile(dagPath);
  } catch (error) {
    emit({
      valid: false,
      error: 'DAG-INVALID-JSON',
      message: error.message
    }, args.output);
    process.exit(1);
  }

  const result = validateDag(graph);
  emit(result, args.output);
  process.exit(result.valid ? 0 : 1);
}

if (require.main === module) {
  main();
}

module.exports = {
  validateDag,
  buildProgress
};
