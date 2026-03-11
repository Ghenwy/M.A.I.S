'use strict';
// @owner mais_back_master
// @module issue-graph
// @domain github
/**
 * issue-graph.js
 * MR-09: Parse issue dependency relationships and render ASCII graph.
 * Node.js built-ins only. CCN <= 10 per function. ASCII 7-bit output.
 */

const { githubRequest } = require('./github-client');

// ============================================
// DEPENDENCY PARSING
// ============================================

const DEP_PATTERNS = [
  /depends on #(\d+)/gi,
  /blocked by #(\d+)/gi,
  /requires #(\d+)/gi,
  /blocks #(\d+)/gi
];

/**
 * Parse "depends on #N", "blocked by #N", "requires #N", "blocks #N"
 * patterns from an issue body. Pure function -- no I/O.
 *
 * @param {string|null} issueBody
 * @returns {number[]} Sorted array of dependency issue numbers
 */
function parseDependencies(issueBody) {
  if (!issueBody) return [];
  const deps = new Set();
  for (const pattern of DEP_PATTERNS) {
    let match;
    while ((match = pattern.exec(issueBody)) !== null) {
      deps.add(parseInt(match[1], 10));
    }
  }
  return Array.from(deps).sort((a, b) => a - b);
}

// ============================================
// GRAPH CONSTRUCTION
// ============================================

/**
 * Build adjacency list from array of GitHub issue objects.
 * Pure function -- no I/O.
 *
 * @param {Array<{number: number, title: string, state: string, body: string}>} issues
 * @returns {Map<number, {title: string, state: string, deps: number[]}>}
 */
function buildGraph(issues) {
  const graph = new Map();
  for (const issue of issues) {
    graph.set(issue.number, {
      title: issue.title || '(no title)',
      state: issue.state  || 'open',
      deps:  parseDependencies(issue.body)
    });
  }
  return graph;
}

// ============================================
// ASCII RENDERING
// ============================================

/**
 * Collect the set of all issue numbers that appear as a dependency
 * in at least one node. Used to identify root nodes.
 *
 * @param {Map} graph
 * @returns {Set<number>}
 */
function collectDependencySet(graph) {
  const allDeps = new Set();
  graph.forEach(node => {
    for (const d of node.deps) {
      allDeps.add(d);
    }
  });
  return allDeps;
}

/**
 * Recursively render a single node and its deps as ASCII lines.
 * Visited set prevents infinite loops in cyclic graphs.
 *
 * @param {number}   num
 * @param {Map}      graph
 * @param {string}   indent
 * @param {Set}      visited
 * @param {string[]} lines  - mutated in place
 */
function renderNode(num, graph, indent, visited, lines) {
  if (visited.has(num)) {
    lines.push(`${indent}[cycle] #${num}`);
    return;
  }
  visited.add(num);
  const node = graph.get(num);
  if (!node) {
    lines.push(`${indent}[ ] #${num}: (not loaded)`);
    return;
  }
  const state = node.state === 'closed' ? '[x]' : '[ ]';
  lines.push(`${indent}${state} #${num}: ${node.title}`);
  for (const dep of node.deps) {
    renderNode(dep, graph, indent + '  ', new Set(visited), lines);
  }
}

/**
 * Format an issue dependency graph as an ASCII tree.
 * Pure function -- no I/O.
 *
 * @param {Map} graph - from buildGraph()
 * @returns {string} ASCII representation
 */
function formatASCII(graph) {
  const lines     = ['Issue Dependency Graph', '='.repeat(40)];
  const allDeps   = collectDependencySet(graph);
  const roots     = Array.from(graph.keys()).filter(n => !allDeps.has(n));
  const toRender  = roots.length === 0 ? Array.from(graph.keys()) : roots;

  for (const num of toRender) {
    renderNode(num, graph, '', new Set(), lines);
  }

  if (graph.size === 0) {
    lines.push('(no issues)');
  }

  return lines.join('\n');
}

// ============================================
// FETCH + COMPOSE
// ============================================

/**
 * Fetch open (or all) issues from GitHub and build a dependency graph.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {object} [options]
 * @param {string} [options.state='open'] - 'open' | 'closed' | 'all'
 * @returns {Promise<{graph: Map, ascii: string, issueCount: number}>}
 */
async function fetchIssueGraph(owner, repo, options) {
  try {
    const state  = (options && options.state) || 'open';
    const result = await githubRequest(
      `/repos/${owner}/${repo}/issues?state=${state}&per_page=50`
    );
    const issues = Array.isArray(result.data) ? result.data : [];
    const graph  = buildGraph(issues);
    return {
      graph,
      ascii:      formatASCII(graph),
      issueCount: issues.length
    };
  } catch (err) {
    throw new Error(`fetchIssueGraph failed: ${err.message}`);
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = { parseDependencies, buildGraph, formatASCII, fetchIssueGraph };
