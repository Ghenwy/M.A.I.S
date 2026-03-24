/**
 * Cascade Bridge v1.0
 *
 * Resolves node_id references from context_tree.json to file paths.
 * Decouples cascade-config.js scenario logic from hardcoded paths.
 * Enables dynamic module discovery from the tree.
 *
 * @created 2026-02-27
 * @version 1.0
 */

'use strict';

const fs = require('fs');
const path = require('path');
const logger = require('./cascade-logger.js');

// Node_id -> cascade-config module key mapping
const NODE_TO_MODULE = {
  'SOT': 'sot',
  'RULES': 'rules',
  'AGENTS': 'agents',
  'COMMANDS': 'commands',
  'SKILLS': 'skills',
  'MEMORY': 'memory',
  'CORE': 'core',
  'FRAMEWORK': 'framework',
  'TEMPLATES': 'templates',
  'MEMORY-MAIS': 'maisMemory',
  'MEMORY-FRAMEWORK': 'frameworkMemory',
  'MEMORY-AGENT': 'agentMemory',
  'RULES-GITHUB': 'rulesGithub',
  'RULES-SLASH': 'rulesSlash',
  'RULES-BEHAVIOUR': 'behaviourRules',
  'RULES-PROFILE': 'rulesProfile',
  'AGENTS-INDEX': 'agentsIndex',
  'SKILLS-INDEX': 'skillsIndex',
  'CORE-PLAYBOOK-GH': 'corePlaybookGh',
  'WEBOS-ROOT': 'webosRoot',
  'WEBOS-MAISTACK': 'webosMaiStack',
  'WEBOS-DASHBOARD': 'webosDashboard',
  'AUX-ROOT': 'auxRoot'
};

// Reverse mapping: cascade module key -> node_id
const MODULE_TO_NODE = Object.fromEntries(
  Object.entries(NODE_TO_MODULE).map(([k, v]) => [v, k])
);

let _treeCache = null;

/**
 * Load context_tree.json (singleton cache)
 * @returns {Object|null} parsed tree or null on error
 */
function loadTree() {
  if (_treeCache) return _treeCache;

  const treePath = path.join(__dirname, 'context_tree.json');
  if (!fs.existsSync(treePath)) {
    logger.warn('cascade-bridge: context_tree.json not found');
    return null;
  }

  try {
    _treeCache = JSON.parse(fs.readFileSync(treePath, 'utf8'));
    logger.info(`cascade-bridge: tree loaded (version ${_treeCache.version || 'unknown'})`);
    return _treeCache;
  } catch (e) {
    logger.error(`cascade-bridge: failed to parse context_tree.json: ${e.message}`);
    return null;
  }
}

/**
 * Walk all nodes DFS (root + auxiliary)
 * @param {Function} visitor - (node) => void, return true to stop walk
 */
function walkTree(visitor) {
  const tree = loadTree();
  if (!tree) return;

  function walk(node) {
    if (visitor(node) === true) return true; // stop signal
    for (const child of (node.children || [])) {
      if (walk(child) === true) return true;
    }
    return false;
  }

  walk(tree.root);
  if (tree.auxiliary) visitor(tree.auxiliary);
}

/**
 * Resolve a node_id to its file path
 * @param {string} nodeId - e.g. 'RULES', 'MEMORY-MAIS'
 * @returns {string|null} relative file path or null if not found
 */
function resolveNodeId(nodeId) {
  let found = null;
  walkTree(node => {
    if (node.node_id === nodeId) {
      found = node.file;
      return true; // stop walk
    }
  });

  if (!found) {
    logger.warn(`cascade-bridge: node_id '${nodeId}' not found in tree`);
  }
  return found;
}

/**
 * Get full node object by node_id
 * @param {string} nodeId
 * @returns {Object|null} shallow copy of node or null
 */
function getNode(nodeId) {
  let found = null;
  walkTree(node => {
    if (node.node_id === nodeId) {
      found = { ...node, children: undefined }; // exclude children
      return true;
    }
  });
  return found;
}

/**
 * Get all modules from tree as { moduleKey: filePath } map
 * Only includes nodes that have a NODE_TO_MODULE mapping.
 * @returns {Object}
 */
function getAllModulePaths() {
  const result = {};
  walkTree(node => {
    const key = NODE_TO_MODULE[node.node_id];
    if (key && node.file) {
      result[key] = node.file;
    }
  });
  return result;
}

/**
 * Get node metadata for a cascade-config module key
 * @param {string} moduleKey - e.g. 'maisMemory', 'rules'
 * @returns {Object|null} node without children, or null
 */
function getModuleMeta(moduleKey) {
  const nodeId = MODULE_TO_NODE[moduleKey];
  return nodeId ? getNode(nodeId) : null;
}

/**
 * Invalidate tree cache (use after updating context_tree.json or in tests)
 */
function invalidateCache() {
  _treeCache = null;
}

module.exports = {
  resolveNodeId,
  getNode,
  getAllModulePaths,
  getModuleMeta,
  walkTree,
  invalidateCache,
  NODE_TO_MODULE,
  MODULE_TO_NODE
};
