#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * TF-IDF Search Layer - MAIS+ Framework
 * Zero-dependency text search for memory entries
 *
 * C3 from RESEARCH-04 Corrected Implementation Plan
 *
 * Usage:
 *   node tfidf-search.js <query>              # Search all memory
 *   node tfidf-search.js <query> --type=agent # Search specific type
 *   node tfidf-search.js --index              # Build/rebuild index
 *   node tfidf-search.js --status             # Show index status
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const {
  listAgentMemoryEntries,
  listFrameworkMemoryEntries,
  listMaisPatterns
} = require('../shared/memory-normalizers');
const logger = require('../../utils/logger');

const PROJECT_ROOT = process.cwd();
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude', 'Memory');
const CACHE_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'cache');
const INDEX_PATH = path.join(CACHE_DIR, 'tfidf-index.json');
// Live files and the archives of knowledge and patterns (whole entries moved there by compaction)
const MEMORY_FILE_NAMES = [
  'agentMemory.json',
  'frameworkMemory.json',
  'maisMemory.json',
  'frameworkMemoryLD.json',
  'maisMemoryLD.json'
];
const INDEX_VERSION = '2.1';

// Configuration
const CONFIG = {
  min_term_length: 2,
  max_results: 10,
  min_score: 0.01,
  stop_words: new Set([
    'the', 'and', 'for', 'this', 'that', 'with', 'from', 'are', 'was',
    'were', 'been', 'have', 'has', 'had', 'will', 'would', 'could',
    'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare',
    'ought', 'used', 'its', 'our', 'your', 'their', 'what', 'which',
    'who', 'whom', 'when', 'where', 'why', 'how', 'all', 'each', 'every',
    'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor',
    'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just',
    'but', 'into', 'over', 'after', 'before', 'between', 'under', 'again',
    'further', 'then', 'once', 'here', 'there', 'any', 'about', 'also'
  ])
};

/**
 * @owner mais_tech_excell
 * Tokenize text into terms
 */
function tokenize(text) {
  if (!text || typeof text !== 'string') return [];

  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(term =>
      term.length >= CONFIG.min_term_length &&
      !CONFIG.stop_words.has(term) &&
      !/^\d+$/.test(term)  // Skip pure numbers
    );
}

/**
 * @owner mais_tech_excell
 * Calculate term frequency
 */
function calculateTF(terms) {
  const tf = {};
  const total = terms.length;

  for (const term of terms) {
    tf[term] = (tf[term] || 0) + 1;
  }

  // Normalize by total terms
  for (const term in tf) {
    tf[term] = tf[term] / total;
  }

  return tf;
}

/**
 * @owner mais_tech_excell
 * Calculate inverse document frequency
 */
function calculateIDF(documents) {
  const df = {};  // Document frequency
  const N = documents.length;

  for (const doc of documents) {
    const uniqueTerms = new Set(doc.terms);
    for (const term of uniqueTerms) {
      df[term] = (df[term] || 0) + 1;
    }
  }

  const idf = {};
  for (const term in df) {
    // Smoothed IDF: log(1 + N / df). The plain log(N / df) is 0 for a term
    // present in every document, so a memory with one entry matched nothing.
    idf[term] = Math.log(1 + N / df[term]);
  }

  return idf;
}

/**
 * @owner mais_tech_excell
 * Calculate TF-IDF scores for a document
 */
function calculateTFIDF(tf, idf) {
  const tfidf = {};

  for (const term in tf) {
    tfidf[term] = tf[term] * (idf[term] || 0);
  }

  return tfidf;
}

/**
 * @owner mais_tech_excell
 * Extract agent-specific searchable fields
 */
function extractAgentFields(entry) {
  const fields = [];
  if (entry.metrics?.status) fields.push(entry.metrics.status);
  if (entry.refs) fields.push(entry.refs);
  return fields;
}

/**
 * @owner mais_tech_excell
 * Extract framework-specific searchable fields
 */
function extractFrameworkFields(entry) {
  const fields = [];
  if (entry.details) fields.push(entry.details);
  if (entry.trigger) fields.push(entry.trigger);
  if (entry.decision_rule) fields.push(entry.decision_rule);
  // Batches written by older versions of the compaction (CMPCT-K-*)
  if (entry.summary) fields.push(entry.summary);
  return fields;
}

/**
 * @owner mais_tech_excell
 * Extract mais-specific searchable fields
 */
function extractMaisFields(entry) {
  const fields = [];
  // Current shape (memory-writers): details / trigger / decision_rule
  if (entry.details) fields.push(entry.details);
  if (entry.trigger) fields.push(entry.trigger);
  if (entry.decision_rule) fields.push(entry.decision_rule);
  // Legacy shape: pattern / result / avoid / category
  if (entry.pattern) fields.push(entry.pattern);
  if (entry.result) fields.push(entry.result);
  if (entry.avoid) fields.push(entry.avoid);
  if (entry.category) fields.push(entry.category);
  return fields;
}

/**
 * @owner mais_tech_excell
 * Extract searchable text from memory entry
 */
function extractSearchableText(entry, type) {
  const parts = [];

  // Common fields
  if (entry.id) parts.push(entry.id);
  if (entry.scope) parts.push(entry.scope);
  if (entry.agent) parts.push(entry.agent);
  if (entry.notes) parts.push(entry.notes);

  // Type-specific fields via dispatch map
  const typeExtractors = {
    agent: extractAgentFields,
    framework: extractFrameworkFields,
    mais: extractMaisFields
  };

  const extractor = typeExtractors[type];
  if (extractor) {
    parts.push(...extractor(entry).filter(Boolean));
  }

  return parts.join(' ');
}

/**
 * @owner mais_tech_excell
 * Entries of one memory file as { entry, archived } pairs.
 */
function readTypeEntries(type) {
  const sources = {
    agent: [{ file: 'agentMemory.json', archived: false, list: listAgentMemoryEntries }],
    framework: [
      { file: 'frameworkMemory.json', archived: false, list: listFrameworkMemoryEntries },
      { file: 'frameworkMemoryLD.json', archived: true, list: listFrameworkMemoryEntries }
    ],
    mais: [
      { file: 'maisMemory.json', archived: false, list: listLivePatterns },
      { file: 'maisMemoryLD.json', archived: true, list: listArchivedPatterns }
    ]
  };
  const pairs = [];
  for (const source of sources[type]) {
    const filePath = path.join(MEMORY_DIR, source.file);
    if (!fs.existsSync(filePath)) continue;
    const data = readJson(filePath);
    const entries = source.list(data);
    for (const entry of entries) {
      pairs.push({ entry, archived: source.archived });
    }
  }
  return pairs;
}

function listLivePatterns(data) {
  const patterns = listMaisPatterns(data);
  return [...patterns.positive, ...patterns.negative];
}

function listArchivedPatterns(data) {
  const archive = data && data.archive;
  return Array.isArray(archive && archive.entries) ? archive.entries : [];
}

/**
 * @owner mais_tech_excell
 * Load memory entries, archived knowledge and patterns included
 */
function loadMemoryEntries(type = null) {
  const entries = [];
  const types = type ? [type] : ['agent', 'framework', 'mais'];

  for (const t of types) {
    try {
      const pairs = readTypeEntries(t);
      for (const pair of pairs) {
        const text = extractSearchableText(pair.entry, t);
        entries.push({
          id: pair.entry.id,
          type: t,
          archived: pair.archived,
          text,
          terms: tokenize(text),
          entry: pair.entry
        });
      }
    } catch (error) {
      console.error(`Error loading ${t}: ${error.message}`);
    }
  }

  return entries;
}

/**
 * @owner mais_tech_excell
 * Build TF-IDF index
 */
function buildIndex() {
  // Load all entries
  const entries = loadMemoryEntries();
  // Calculate IDF
  const idf = calculateIDF(entries);
  // Calculate TF-IDF for each document
  const documents = [];
  for (const entry of entries) {
    const tf = calculateTF(entry.terms);
    const tfidf = calculateTFIDF(tf, idf);

    documents.push({
      id: entry.id,
      type: entry.type,
      archived: entry.archived,
      text: entry.text,
      tfidf
    });
  }

  // Build inverted index (term -> documents)
  const invertedIndex = {};
  for (const doc of documents) {
    for (const term in doc.tfidf) {
      if (!invertedIndex[term]) {
        invertedIndex[term] = [];
      }
      if (doc.tfidf[term] > 0) {
        invertedIndex[term].push({
          id: doc.id,
          type: doc.type,
          score: doc.tfidf[term]
        });
      }
    }
  }

  const index = {
    version: INDEX_VERSION,
    created: new Date().toISOString(),
    stats: {
      documents: documents.length,
      terms: Object.keys(idf).length,
      inverted_index_size: Object.keys(invertedIndex).length
    },
    idf,
    documents,
    invertedIndex
  };

  // Save index
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }

  fs.writeFileSync(INDEX_PATH, JSON.stringify(index), 'utf8');
  return index;
}

/**
 * @owner mais_tech_excell
 * Load existing index
 */
function readIndexFile() {
  if (!fs.existsSync(INDEX_PATH)) {
    return null;
  }

  try {
    return readJson(INDEX_PATH);
  } catch {
    return null;
  }
}

/**
 * @owner mais_tech_excell
 * An index is stale when a memory file changed after it was built
 */
function isIndexStale(index) {
  const indexTime = new Date(index.created).getTime();
  for (const file of MEMORY_FILE_NAMES) {
    const filePath = path.join(MEMORY_DIR, file);
    if (!fs.existsSync(filePath)) continue;
    const stat = fs.statSync(filePath);
    if (stat.mtimeMs > indexTime) {
      return true;
    }
  }
  return false;
}

/**
 * @owner mais_tech_excell
 * Load the index for searching. Returns null when it is missing, stale or
 * built by another index version, so callers rebuild it instead of searching old memory.
 */
function loadIndex() {
  const index = readIndexFile();
  if (!index) {
    return null;
  }
  if (index.version !== INDEX_VERSION) {
    return null;
  }
  if (isIndexStale(index)) {
    return null;
  }
  return index;
}

/**
 * @owner mais_tech_excell
 * Score exact term matches
 */
function scoreExactMatches(queryTerms, invertedIndex, typeFilter, scores) {
  for (const term of queryTerms) {
    const matchingDocs = invertedIndex[term] || [];
    for (const doc of matchingDocs) {
      if (typeFilter && doc.type !== typeFilter) continue;
      const key = `${doc.type}:${doc.id}`;
      scores[key] = (scores[key] || 0) + doc.score;
    }
  }
}

/**
 * @owner mais_tech_excell
 * Score partial term matches
 */
function scorePartialMatches(queryTerms, index, typeFilter, scores) {
  for (const term of queryTerms) {
    for (const indexTerm in index.idf) {
      if (indexTerm.includes(term) && indexTerm !== term) {
        const matchingDocs = index.invertedIndex[indexTerm] || [];
        for (const doc of matchingDocs) {
          if (typeFilter && doc.type !== typeFilter) continue;
          const key = `${doc.type}:${doc.id}`;
          scores[key] = (scores[key] || 0) + (doc.score * 0.5);
        }
      }
    }
  }
}

/**
 * @owner mais_tech_excell
 * Search using TF-IDF
 */
function search(query, index, options = {}) {
  const queryTerms = tokenize(query);

  if (queryTerms.length === 0) {
    return [];
  }

  const typeFilter = options.type || null;
  const maxResults = options.maxResults || CONFIG.max_results;
  const minScore = options.minScore || CONFIG.min_score;

  // Score documents
  const scores = {};

  // Score exact matches
  scoreExactMatches(queryTerms, index.invertedIndex, typeFilter, scores);

  // Score partial matches (lower weight)
  scorePartialMatches(queryTerms, index, typeFilter, scores);

  // Convert to array and sort
  const results = Object.entries(scores)
    .map(([key, score]) => {
      const [type, id] = key.split(':');
      const doc = index.documents.find(d => d.id === id && d.type === type);

      return {
        id,
        type,
        archived: Boolean(doc && doc.archived),
        score: Math.round(score * 1000) / 1000,
        text: doc ? doc.text.substring(0, 200) + (doc.text.length > 200 ? '...' : '') : ''
      };
    })
    .filter(r => r.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);

  return results;
}

/**
 * @owner mais_tech_excell
 * Get index status
 */
function getStatus() {
  const index = readIndexFile();

  if (!index) {
    return {
      exists: false,
      message: 'Index not found. Run with --index to build.'
    };
  }

  const stale = isIndexStale(index);

  return {
    exists: true,
    version: index.version,
    created: index.created,
    stale,
    stats: index.stats
  };
}

/**
 * @owner mais_tech_excell
 * Format search results
 */
function formatResults(results, query) {
  const lines = [
    `=== TF-IDF SEARCH RESULTS ===`,
    `Query: "${query}"`,
    `Found: ${results.length} results`,
    ''
  ];

  if (results.length === 0) {
    lines.push('No matching entries found.');
    return lines.join('\n');
  }

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const where = r.archived ? `${r.type}, archived` : r.type;
    lines.push(`[${i + 1}] ${r.id} (${where}) - score: ${r.score}`);
    lines.push(`    ${r.text}`);
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * @owner mais_tech_excell
 * Format status output
 */
function formatStatus(status) {
  if (!status.exists) {
    return `=== TF-IDF INDEX STATUS ===\n${status.message}`;
  }

  const lines = [
    '=== TF-IDF INDEX STATUS ===',
    `Version: ${status.version}`,
    `Created: ${status.created}`,
    `Stale: ${status.stale ? 'YES (needs rebuild)' : 'no'}`,
    '',
    'Statistics:',
    `  Documents: ${status.stats.documents}`,
    `  Terms: ${status.stats.terms}`,
    `  Inverted index entries: ${status.stats.inverted_index_size}`
  ];

  return lines.join('\n');
}

/**
 * @owner mais_tech_excell
 * Main
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error('Usage: node tfidf-search.js <query> [--type=agent|framework|mais] | --index | --status');
    process.exit(1);
  }

  // Handle --index
  if (args.includes('--index')) {
    const index = buildIndex();
    console.log('=== TF-IDF INDEX BUILD ===');
    console.log(`Loaded ${index.stats.documents} entries`);
    console.log(`Computed ${index.stats.terms} terms`);
    console.log(`Index saved to ${INDEX_PATH}`);
    process.exit(0);
  }

  // Handle --status
  if (args.includes('--status')) {
    const status = getStatus();
    console.log(formatStatus(status));
    process.exit(0);
  }

  // Handle search
  const query = args.find(a => !a.startsWith('--'));
  if (!query) {
    console.error('Error: No search query provided');
    process.exit(1);
  }

  // Get type filter
  const typeArg = args.find(a => a.startsWith('--type='));
  const type = typeArg ? typeArg.split('=')[1] : null;

  // Load or build index
  let index = loadIndex();
  if (!index) {
    index = buildIndex();
  }

  // Perform search
  const results = search(query, index, {
    type,
    maxResults: CONFIG.max_results,
    minScore: CONFIG.min_score
  });
  console.log(formatResults(results, query));
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    logger.error('[ERROR]', error.message);
    process.exit(1);
  }
}

// ============================================================================
// Module exports (for programmatic use via MaisMcp adapters)
// ============================================================================
if (require.main !== module) {
  module.exports = {
    search,
    buildIndex,
    getStatus,
    loadIndex
  };
}
