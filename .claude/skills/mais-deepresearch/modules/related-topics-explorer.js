'use strict';
/**
 * @owner mais-deepresearch
 * Related Topics Explorer - GEM-6 Feature
 *
 * Queries topic-index.json and calculates related topics via graph traversal.
 *
 * @version 1.0.0
 */

const path = require('path');
const { readJson } = require('../../../core/scripts/shared/file-utils');

// ============================================================================
// Configuration
// ============================================================================

const DEFAULT_INDEX_PATH = path.join(__dirname, '..', 'data', 'topic-index.json');

// ============================================================================
// Core Functions
// ============================================================================

/**
 * Load topic index from file
 * @param {string} indexPath - Custom path to topic-index.json
 * @returns {object|null}
 */
function loadTopicIndex(indexPath = DEFAULT_INDEX_PATH) {
    try {
        return readJson(indexPath);
    } catch (err) {
        console.error(`ERROR: Failed to load topic index: ${err.message}`);
        return null;
    }
}

/**
 * Find topic entry by canonical name or alias
 * @param {object} index - Loaded topic index
 * @param {string} term - Topic term to find
 * @returns {object|null} - {id, entry}
 */
function findTopic(index, term) {
    if (!index || !term) return null;

    const normalized = term.toLowerCase().trim();

    // Direct lookup by ID
    if (index.topics[normalized]) {
        return { id: normalized, entry: index.topics[normalized] };
    }

    // Search by canonical or alias
    for (const [id, entry] of Object.entries(index.topics)) {
        if (entry.canonical.toLowerCase() === normalized) {
            return { id, entry };
        }
        if (entry.aliases.some(a => a.toLowerCase() === normalized)) {
            return { id, entry };
        }
    }

    return null;
}

/**
 * Calculate similarity score between two topics
 * @param {object} index - Loaded topic index
 * @param {string} sourceId - Source topic ID
 * @param {string} targetId - Target topic ID
 * @returns {number} - Similarity score 0.0-1.0
 */
function calculateSimilarity(index, sourceId, targetId) {
    if (!index || sourceId === targetId) return 1.0;

    let maxWeight = 0;
    let foundDirect = false;

    // Check direct relationships
    for (const rel of index.relationships) {
        if (rel.source === sourceId && rel.target === targetId) {
            maxWeight = Math.max(maxWeight, rel.weight);
            foundDirect = true;
        }
        if (rel.source === targetId && rel.target === sourceId) {
            maxWeight = Math.max(maxWeight, rel.weight);
            foundDirect = true;
        }
    }

    if (foundDirect) return maxWeight;

    // Check shared relationships (2 hops)
    const sourceRelated = new Set();
    for (const rel of index.relationships) {
        if (rel.source === sourceId) sourceRelated.add(rel.target);
        if (rel.target === sourceId) sourceRelated.add(rel.source);
    }

    const targetRelated = new Set();
    for (const rel of index.relationships) {
        if (rel.source === targetId) targetRelated.add(rel.target);
        if (rel.target === targetId) targetRelated.add(rel.source);
    }

    // Jaccard similarity on related sets
    const intersection = [...sourceRelated].filter(x => targetRelated.has(x));
    const union = new Set([...sourceRelated, ...targetRelated]);

    if (union.size === 0) return 0;

    return (intersection.length / union.size) * 0.5; // Scale down 2-hop similarity
}

/**
 * Get related topics for a list of extracted topics
 * @param {string[]} topics - Array of topic canonical names
 * @param {object} options - {minSimilarity, maxResults, indexPath}
 * @returns {{related: Array, stats: object}}
 */
function getRelatedTopics(topics, options = {}) {
    const minSimilarity = options.minSimilarity || 0.3;
    const maxResults = options.maxResults || 10;
    const indexPath = options.indexPath || DEFAULT_INDEX_PATH;

    const index = loadTopicIndex(indexPath);
    if (!index) {
        return { related: [], stats: { error: 'Failed to load topic index' } };
    }

    const relatedMap = new Map();

    for (const topic of topics) {
        const found = findTopic(index, topic);
        if (!found) continue;

        // Add predefined related topics
        for (const relatedId of found.entry.related) {
            const relatedEntry = index.topics[relatedId];
            if (!relatedEntry) continue;

            const existing = relatedMap.get(relatedId);
            if (!existing || existing.similarity < 0.8) {
                relatedMap.set(relatedId, {
                    topic: relatedEntry.canonical,
                    similarity: 0.8,
                    via: found.entry.canonical,
                    why: 'predefined_relationship'
                });
            }
        }

        // Check relationship graph
        for (const rel of index.relationships) {
            let sourceEntry = null;
            let targetId = null;

            if (rel.source === found.id) {
                targetId = rel.target;
            } else if (rel.target === found.id) {
                targetId = rel.source;
            }

            if (targetId && !topics.some(t => {
                const tf = findTopic(index, t);
                return tf && tf.id === targetId;
            })) {
                const targetEntry = index.topics[targetId];
                if (!targetEntry) continue;

                const existing = relatedMap.get(targetId);
                if (!existing || existing.similarity < rel.weight) {
                    relatedMap.set(targetId, {
                        topic: targetEntry.canonical,
                        similarity: rel.weight,
                        via: found.entry.canonical,
                        why: rel.type
                    });
                }
            }
        }
    }

    // Sort by similarity and filter
    const related = [...relatedMap.values()]
        .filter(r => r.similarity >= minSimilarity)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, maxResults);

    return {
        related,
        stats: {
            input_topics: topics.length,
            found_related: related.length,
            total_candidates: relatedMap.size,
            min_similarity: minSimilarity
        }
    };
}

/**
 * Increment research count for topics
 * @param {string[]} topics - Array of topic canonical names
 * @param {string} indexPath - Path to topic-index.json
 * @returns {boolean}
 */
function incrementResearchCount(topics, indexPath = DEFAULT_INDEX_PATH) {
    const fs = require('fs');
    const index = loadTopicIndex(indexPath);
    if (!index) return false;

    let updated = false;
    for (const topic of topics) {
        const found = findTopic(index, topic);
        if (found) {
            found.entry.research_count = (found.entry.research_count || 0) + 1;
            updated = true;
        }
    }

    if (updated) {
        try {
            fs.writeFileSync(indexPath, JSON.stringify(index, null, 2), 'utf8');
        } catch (err) {
            console.error(`ERROR: Failed to save topic index: ${err.message}`);
            return false;
        }
    }

    return true;
}

/**
 * Get most researched topics
 * @param {number} limit - Max results
 * @param {string} indexPath - Path to topic-index.json
 * @returns {Array}
 */
function getMostResearched(limit = 10, indexPath = DEFAULT_INDEX_PATH) {
    const index = loadTopicIndex(indexPath);
    if (!index) return [];

    return Object.entries(index.topics)
        .map(([id, entry]) => ({
            topic: entry.canonical,
            category: entry.category,
            research_count: entry.research_count || 0
        }))
        .sort((a, b) => b.research_count - a.research_count)
        .slice(0, limit);
}

/**
 * Add new topic to index
 * @param {object} topicData - {canonical, aliases, related, category}
 * @param {string} indexPath - Path to topic-index.json
 * @returns {boolean}
 */
function addTopic(topicData, indexPath = DEFAULT_INDEX_PATH) {
    const fs = require('fs');
    const index = loadTopicIndex(indexPath);
    if (!index || !topicData.canonical) return false;

    const id = topicData.canonical.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (index.topics[id]) {
        // Update existing
        index.topics[id].aliases = [...new Set([
            ...index.topics[id].aliases,
            ...(topicData.aliases || [])
        ])];
        index.topics[id].related = [...new Set([
            ...index.topics[id].related,
            ...(topicData.related || [])
        ])];
    } else {
        // Create new
        index.topics[id] = {
            canonical: topicData.canonical,
            aliases: topicData.aliases || [],
            related: topicData.related || [],
            category: topicData.category || 'concept',
            research_count: 0
        };
        index.stats.total_topics++;
    }

    try {
        fs.writeFileSync(indexPath, JSON.stringify(index, null, 2), 'utf8');
        return true;
    } catch (err) {
        console.error(`ERROR: Failed to save topic index: ${err.message}`);
        return false;
    }
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
    loadTopicIndex,
    findTopic,
    calculateSimilarity,
    getRelatedTopics,
    incrementResearchCount,
    getMostResearched,
    addTopic,
    DEFAULT_INDEX_PATH
};
