/**
 * @owner mais_back_worker_one
 * MAIS+ Knowledge Graph Manager
 * CRUD operations for researchGraph.json
 *
 * @version 1.0.0
 * @license MIT
 */

const path = require('path');

function findProjectRoot() {
  let current = __dirname;
  while (current !== '/') {
    const pkgPath = path.join(current, 'package.json');
    const claudePath = path.join(current, '.claude');
    if (require('fs').existsSync(pkgPath) && require('fs').existsSync(claudePath)) {
      return current;
    }
    current = path.dirname(current);
  }
  return null;
}

const projectRoot = findProjectRoot();
if (!projectRoot) {
  throw new Error('Project root not found');
}

const sharedDir = path.join(projectRoot, '.claude/core/scripts/shared');
const { readJson, writeJson, fileExists } = require(path.join(sharedDir, 'file-utils.js'));

const GRAPH_PATH = '.claude/Memory/researchGraph.json';
const ARCHIVE_PATH = '.claude/Memory/researchGraphLD.json';
const MAX_NODES_BEFORE_COMPACTION = 50;

const EDGE_TYPES = ['related_to', 'similar_to', 'builds_on', 'contradicts'];

const EMPTY_GRAPH = {
  version: '1.0.0',
  graph: {
    nodes: [],
    edges: []
  },
  stats: {
    total_nodes: 0,
    total_edges: 0,
    last_updated: null
  }
};

/**
 * Load the complete graph from disk
 * @returns {Object} Graph object with nodes and edges
 */
function loadGraph() {
  const data = readJson(GRAPH_PATH, EMPTY_GRAPH);

  if (!data.graph || !Array.isArray(data.graph.nodes)) {
    return EMPTY_GRAPH;
  }

  return data;
}

/**
 * Save graph to disk with atomic write
 * @param {Object} graph - Graph object to save
 * @returns {boolean} True if save successful
 */
function saveGraph(graph) {
  try {
    graph.stats = graph.stats || {};
    graph.stats.total_nodes = graph.graph.nodes.length;
    graph.stats.total_edges = graph.graph.edges.length;
    graph.stats.last_updated = new Date().toISOString();

    writeJson(GRAPH_PATH, graph, true);
    return true;
  } catch (e) {
    console.error(`Failed to save graph: ${e.message}`);
    return false;
  }
}

/**
 * Get next sequential ID for nodes
 * @returns {string} RG-NNNNNN formatted ID
 */
function getNextId() {
  const graph = loadGraph();
  const maxId = graph.graph.nodes.reduce((max, node) => {
    const num = parseInt(node.id.replace('RG-', ''), 10);
    return num > max ? num : max;
  }, 0);

  const nextNum = maxId + 1;
  return `RG-${String(nextNum).padStart(6, '0')}`;
}

/**
 * Create a new node in the graph
 * @param {string} topic - Research topic
 * @param {string} summary - Research summary
 * @param {string[]} findings - Key findings array
 * @param {number} sourcesCount - Number of sources
 * @param {number} credibility - Average credibility score (0-1)
 * @param {string} researchPath - Path to research files
 * @param {string} semanticHash - Semantic hash for similarity matching
 * @returns {Object|null} Created node or null on failure
 */
function createNode(topic, summary, findings, sourcesCount, credibility, researchPath, semanticHash) {
  try {
    const graph = loadGraph();
    const id = getNextId();

    const newNode = {
      id,
      topic,
      semantic_hash: semanticHash || null,
      summary,
      key_findings: Array.isArray(findings) ? findings : [],
      sources_count: sourcesCount || 0,
      credibility_avg: credibility || 0,
      created_at: new Date().toISOString(),
      research_path: researchPath || null
    };

    graph.graph.nodes.push(newNode);
    saveGraph(graph);

    return newNode;
  } catch (e) {
    console.error(`Failed to create node: ${e.message}`);
    return null;
  }
}

/**
 * Get a node by ID
 * @param {string} id - Node ID (RG-NNNNNN)
 * @returns {Object|null} Node object or null if not found
 */
function getNode(id) {
  const graph = loadGraph();
  return graph.graph.nodes.find(node => node.id === id) || null;
}

/**
 * Update an existing node
 * @param {string} id - Node ID to update
 * @param {Object} updates - Fields to update
 * @returns {Object|null} Updated node or null if not found
 */
function updateNode(id, updates) {
  try {
    const graph = loadGraph();
    const nodeIndex = graph.graph.nodes.findIndex(node => node.id === id);

    if (nodeIndex === -1) {
      return null;
    }

    const allowedFields = ['topic', 'semantic_hash', 'summary', 'key_findings', 'sources_count', 'credibility_avg', 'research_path'];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        graph.graph.nodes[nodeIndex][key] = value;
      }
    }

    saveGraph(graph);
    return graph.graph.nodes[nodeIndex];
  } catch (e) {
    console.error(`Failed to update node: ${e.message}`);
    return null;
  }
}

/**
 * Delete a node and its associated edges
 * @param {string} id - Node ID to delete
 * @returns {boolean} True if node was deleted
 */
function deleteNode(id) {
  try {
    const graph = loadGraph();
    const initialNodeCount = graph.graph.nodes.length;

    graph.graph.nodes = graph.graph.nodes.filter(node => node.id !== id);
    graph.graph.edges = graph.graph.edges.filter(edge => edge.source !== id && edge.target !== id);

    if (graph.graph.nodes.length < initialNodeCount) {
      saveGraph(graph);
      return true;
    }

    return false;
  } catch (e) {
    console.error(`Failed to delete node: ${e.message}`);
    return false;
  }
}

/**
 * Create an edge between two nodes
 * @param {string} sourceId - Source node ID
 * @param {string} targetId - Target node ID
 * @param {string} type - Edge type (related_to, similar_to, builds_on, contradicts)
 * @param {number} weight - Edge weight (0-1)
 * @returns {Object|null} Created edge or null on failure
 */
function createEdge(sourceId, targetId, type = 'related_to', weight = 0.5) {
  try {
    if (!EDGE_TYPES.includes(type)) {
      console.error(`Invalid edge type: ${type}`);
      return null;
    }

    const graph = loadGraph();

    const sourceExists = graph.graph.nodes.some(node => node.id === sourceId);
    const targetExists = graph.graph.nodes.some(node => node.id === targetId);

    if (!sourceExists || !targetExists) {
      console.error('Source or target node does not exist');
      return null;
    }

    const existingEdge = graph.graph.edges.find(
      edge => edge.source === sourceId && edge.target === targetId && edge.type === type
    );

    if (existingEdge) {
      existingEdge.weight = weight;
      saveGraph(graph);
      return existingEdge;
    }

    const newEdge = {
      source: sourceId,
      target: targetId,
      type,
      weight: Math.max(0, Math.min(1, weight))
    };

    graph.graph.edges.push(newEdge);
    saveGraph(graph);

    return newEdge;
  } catch (e) {
    console.error(`Failed to create edge: ${e.message}`);
    return null;
  }
}

/**
 * Get all edges for a specific node
 * @param {string} nodeId - Node ID
 * @returns {Object[]} Array of edges connected to the node
 */
function getEdges(nodeId) {
  const graph = loadGraph();
  return graph.graph.edges.filter(
    edge => edge.source === nodeId || edge.target === nodeId
  );
}

/**
 * Query nodes by topic (partial match)
 * @param {string} topic - Topic string to search for
 * @returns {Object[]} Array of matching nodes
 */
function queryByTopic(topic) {
  const graph = loadGraph();
  const lowerTopic = topic.toLowerCase();

  return graph.graph.nodes.filter(node =>
    node.topic.toLowerCase().includes(lowerTopic) ||
    node.summary.toLowerCase().includes(lowerTopic)
  );
}

/**
 * Query nodes by semantic hash similarity
 * @param {string} hash - Semantic hash to compare
 * @param {number} threshold - Minimum similarity threshold (0-1)
 * @returns {Object[]} Array of nodes with similarity >= threshold
 */
function queryBySemanticHash(hash, threshold = 0.8) {
  const graph = loadGraph();

  if (!hash) {
    return [];
  }

  return graph.graph.nodes.filter(node => {
    if (!node.semantic_hash) {
      return false;
    }

    const similarity = computeHashSimilarity(hash, node.semantic_hash);
    return similarity >= threshold;
  });
}

/**
 * Compute similarity between two hashes (simple Hamming distance approximation)
 * @param {string} hash1 - First hash
 * @param {string} hash2 - Second hash
 * @returns {number} Similarity score (0-1)
 */
function computeHashSimilarity(hash1, hash2) {
  if (hash1 === hash2) return 1.0;

  const len = Math.min(hash1.length, hash2.length);
  if (len === 0) return 0;

  let matches = 0;
  for (let i = 0; i < len; i++) {
    if (hash1[i] === hash2[i]) matches++;
  }

  return matches / len;
}

/**
 * Find related nodes using graph traversal
 * @param {string} nodeId - Starting node ID
 * @param {number} maxDepth - Maximum traversal depth
 * @returns {Object[]} Array of related nodes with distance
 */
function findRelatedNodes(nodeId, maxDepth = 2) {
  const graph = loadGraph();
  const visited = new Set();
  const result = [];

  function traverse(currentId, depth) {
    if (depth > maxDepth || visited.has(currentId)) {
      return;
    }

    visited.add(currentId);

    if (depth > 0) {
      const node = graph.graph.nodes.find(n => n.id === currentId);
      if (node) {
        result.push({ ...node, distance: depth });
      }
    }

    const edges = graph.graph.edges.filter(
      edge => edge.source === currentId || edge.target === currentId
    );

    for (const edge of edges) {
      const nextId = edge.source === currentId ? edge.target : edge.source;
      traverse(nextId, depth + 1);
    }
  }

  traverse(nodeId, 0);
  return result;
}

/**
 * Compact old nodes to archive (FIFO)
 * @param {number} maxNodes - Maximum nodes to keep in active graph
 * @returns {number} Number of nodes archived
 */
function compactToArchive(maxNodes = MAX_NODES_BEFORE_COMPACTION) {
  try {
    const graph = loadGraph();

    if (graph.graph.nodes.length <= maxNodes) {
      return 0;
    }

    const sortedNodes = [...graph.graph.nodes].sort((a, b) =>
      new Date(a.created_at) - new Date(b.created_at)
    );

    const toArchiveCount = graph.graph.nodes.length - maxNodes;
    const toArchive = sortedNodes.slice(0, toArchiveCount);
    const archiveIds = new Set(toArchive.map(n => n.id));

    const toArchiveEdges = graph.graph.edges.filter(
      e => archiveIds.has(e.source) || archiveIds.has(e.target)
    );

    let archive = {
      version: '1.0.0',
      graph: { nodes: [], edges: [] },
      stats: { archived_nodes: 0, archived_edges: 0, last_archived: null }
    };

    if (fileExists(ARCHIVE_PATH)) {
      const existing = readJson(ARCHIVE_PATH, null);
      if (existing) {
        if (existing.graph && Array.isArray(existing.graph.nodes)) {
          archive = existing;
        } else if (Array.isArray(existing.nodes)) {
          archive.graph.nodes = existing.nodes;
          archive.stats = existing.stats || archive.stats;
        }
      }
    }

    archive.graph.nodes.push(...toArchive);
    archive.graph.edges.push(...toArchiveEdges);

    archive.stats.archived_nodes = (archive.stats.archived_nodes || 0) + toArchiveCount;
    archive.stats.archived_edges = archive.graph.edges.length;
    archive.stats.last_archived = new Date().toISOString();

    writeJson(ARCHIVE_PATH, archive, true);

    graph.graph.nodes = graph.graph.nodes.filter(n => !archiveIds.has(n.id));
    graph.graph.edges = graph.graph.edges.filter(
      e => !archiveIds.has(e.source) && !archiveIds.has(e.target)
    );

    saveGraph(graph);

    return toArchiveCount;
  } catch (e) {
    console.error(`Failed to compact graph: ${e.message}`);
    return 0;
  }
}

module.exports = {
  loadGraph,
  saveGraph,
  createNode,
  getNode,
  updateNode,
  deleteNode,
  createEdge,
  getEdges,
  queryByTopic,
  queryBySemanticHash,
  findRelatedNodes,
  compactToArchive,
  GRAPH_PATH,
  ARCHIVE_PATH,
  MAX_NODES_BEFORE_COMPACTION,
  EDGE_TYPES
};
