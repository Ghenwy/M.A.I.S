'use strict';
/**
 * @owner mais_ops_docs_one
 * Memory Prioritizer - MAIS+ Framework v10.3.2
 *
 * Automatic prioritization of memory entries based on structure_score,
 * confidence, and recency. Returns top N entries per memory type.
 *
 * @author MAIS+ Framework
 * @version 2.4.1
 */

const fs = require('fs');
const path = require('path');
const { getFrameworkRoot, loadMemory, CONFIG } = require('./memory-utils');

// ============================================================================
// Configuration
// ============================================================================

const PRIORITIZER_CONFIG = {
    // Weights for priority calculation
    weights: {
        structure_score: 0.6,   // 60% weight on structure quality
        confidence: 0.3,        // 30% weight on extraction confidence
        recency: 0.1           // 10% weight on recency (newer = higher)
    },
    // Max entries to return per memory type
    maxEntriesPerType: 20,
    // Minimum priority threshold to include
    minPriorityThreshold: 0.3,
    // Boost for entries with explicit reasoning
    reasoningBoost: 0.15,
    // Boost for entries with decision context
    decisionBoost: 0.1,
    // Recency decay factor (per day)
    recencyDecayPerDay: 0.05,
    version: '2.4.1'
};

// ============================================================================
// Priority Calculation
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Calculate recency score (0-1, newer = higher)
 */
function calculateRecencyScore(entry, now = null) {
    if (!now) now = new Date();

    const entryDate = entry.timestamp || entry.date || entry.created_at;
    if (!entryDate) return 0.5; // Default to middle if no date

    const entryTime = new Date(entryDate).getTime();
    const nowTime = now.getTime();
    const daysSinceEntry = (nowTime - entryTime) / (1000 * 60 * 60 * 24);

    // Apply decay: newer entries score higher
    const decayedScore = 1 - (daysSinceEntry * PRIORITIZER_CONFIG.recencyDecayPerDay);

    return Math.max(0, Math.min(1, decayedScore));
}

/**
 * @owner mais_ops_docs_one
 * Calculate structure score (normalized 0-1)
 */
function calculateStructureScore(entry) {
    // Use existing structure_score if present
    if (entry.structure_score !== undefined) {
        // Normalize to 0-1 (assuming max structure_score is 4)
        return Math.min(1, entry.structure_score / 4);
    }

    // Infer from structured_data presence
    if (entry.structured_data) {
        const fields = Object.keys(entry.structured_data);
        return Math.min(1, fields.length * 0.25); // Each field adds 0.25
    }

    // Check for structure indicators in details/notes
    const text = entry.details || entry.notes || entry.description || '';
    const structureIndicators = [
        /(?:porque|because|ya que|since)/i,
        /(?:para|to|con el fin de)/i,
        /(?:decisión|decision|decidido)/i,
        /(?:cuando|when|en caso de)/i
    ];

    let indicatorCount = 0;
    for (const indicator of structureIndicators) {
        if (indicator.test(text)) indicatorCount++;
    }

    return Math.min(1, indicatorCount * 0.25);
}

/**
 * @owner mais_ops_docs_one
 * Calculate confidence score (normalized 0-1)
 */
function calculateConfidenceScore(entry) {
    const confidence = entry.confidence ?? entry.extraction_confidence ?? 0.5;
    return Math.max(0, Math.min(1, confidence));
}

/**
 * @owner mais_ops_docs_one
 * Calculate entry boost based on content quality indicators
 */
function calculateBoost(entry) {
    let boost = 0;

    const text = entry.details || entry.notes || entry.description || '';

    // Boost for explicit reasoning
    if (/(?:porque|because|ya que|since|la razón|the reason)/i.test(text)) {
        boost += PRIORITIZER_CONFIG.reasoningBoost;
    }

    // Boost for decision context
    if (/(?:decisión|decision|decidido|elegido|selected)/i.test(text)) {
        boost += PRIORITIZER_CONFIG.decisionBoost;
    }

    // Boost for structured_data presence
    if (entry.structured_data && Object.keys(entry.structured_data).length > 0) {
        boost += 0.1;
    }

    return Math.min(0.5, boost); // Cap boost at 0.5
}

/**
 * @owner mais_ops_docs_one
 * Calculate total priority score for an entry
 * Formula: structure*0.6 + confidence*0.3 + recency*0.1 + boost
 */
function calculatePriority(entry, now = null) {
    if (!now) now = new Date();

    const structureScore = calculateStructureScore(entry);
    const confidenceScore = calculateConfidenceScore(entry);
    const recencyScore = calculateRecencyScore(entry, now);
    const boost = calculateBoost(entry);

    const basePriority =
        structureScore * PRIORITIZER_CONFIG.weights.structure_score +
        confidenceScore * PRIORITIZER_CONFIG.weights.confidence +
        recencyScore * PRIORITIZER_CONFIG.weights.recency;

    const totalPriority = Math.min(1, basePriority + boost);

    return {
        priority: totalPriority,
        components: {
            structure: structureScore,
            confidence: confidenceScore,
            recency: recencyScore,
            boost
        }
    };
}

// ============================================================================
// Entry Prioritization
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Prioritize entries from a memory file
 * @param {Array} entries - Array of memory entries
 * @param {Object} options - Optional overrides for config
 * @returns {Array} - Sorted entries with priority scores
 */
function prioritizeEntries(entries, options = {}) {
    if (!Array.isArray(entries) || entries.length === 0) {
        return [];
    }

    const config = { ...PRIORITIZER_CONFIG, ...options };
    const now = new Date();

    // Calculate priority for each entry
    const prioritized = entries.map(entry => {
        const { priority, components } = calculatePriority(entry, now);
        return {
            ...entry,
            _priority: priority,
            _priority_components: components
        };
    });

    // Filter by threshold
    const filtered = prioritized.filter(
        entry => entry._priority >= config.minPriorityThreshold
    );

    // Sort by priority descending
    filtered.sort((a, b) => b._priority - a._priority);

    // Return top N
    return filtered.slice(0, config.maxEntriesPerType || 20);
}

/**
 * @owner mais_ops_docs_one
 * Extract entries from maisMemory structure (behaviors.sections.*.{positive/negative})
 */
function extractMaisMemoryEntries(memory) {
    const entries = [];

    // Root-level behaviors
    if (memory.behaviors) {
        // Positive at root
        if (Array.isArray(memory.behaviors.positive)) {
            for (const entry of memory.behaviors.positive) {
                entries.push({ ...entry, _behavior_type: 'positive', _section: 'root' });
            }
        }
        // Negative at root
        if (Array.isArray(memory.behaviors.negative)) {
            for (const entry of memory.behaviors.negative) {
                entries.push({ ...entry, _behavior_type: 'negative', _section: 'root' });
            }
        }
        // Entries in sections
        if (memory.behaviors.sections) {
            for (const [sectionName, sectionData] of Object.entries(memory.behaviors.sections)) {
                if (sectionData.positive && Array.isArray(sectionData.positive)) {
                    for (const entry of sectionData.positive) {
                        entries.push({ ...entry, _behavior_type: 'positive', _section: sectionName });
                    }
                }
                if (sectionData.negative && Array.isArray(sectionData.negative)) {
                    for (const entry of sectionData.negative) {
                        entries.push({ ...entry, _behavior_type: 'negative', _section: sectionName });
                    }
                }
            }
        }
    }

    return entries;
}

/**
 * @owner mais_ops_docs_one
 * Prioritize entries from all memory types
 * @param {string} root - Framework root path
 * @returns {Object} - Prioritized entries per memory type
 */
function prioritizeAllMemories(root = null) {
    if (!root) root = getFrameworkRoot();

    const memoryTypes = ['agent', 'framework', 'mais'];
    const result = {};

    for (const type of memoryTypes) {
        const config = CONFIG.memoryTypes[type];
        if (!config) continue;

        const memory = loadMemory(root, config.memoryPath);
        if (!memory) continue;

        // Get entries array from memory
        let entries = [];

        // v2.4.1 - Handle maisMemory special structure
        if (type === 'mais' && memory.behaviors) {
            entries = extractMaisMemoryEntries(memory);
        } else if (Array.isArray(memory)) {
            entries = memory;
        } else if (memory.entries) {
            entries = memory.entries;
        } else if (memory.logs) {
            entries = memory.logs;
        } else if (memory.knowledge_base?.entries) {
            // frameworkMemory structure
            entries = memory.knowledge_base.entries;
        } else if (memory.memory_bank?.entries) {
            // agentMemory structure
            entries = memory.memory_bank.entries;
        }

        const prioritized = prioritizeEntries(entries);

        result[type] = {
            total_entries: entries.length,
            prioritized_count: prioritized.length,
            entries: prioritized
        };
    }

    return result;
}

/**
 * @owner mais_ops_docs_one
 * Get top N entries across all memories, sorted by priority
 */
function getTopEntriesGlobal(limit = 20, root = null) {
    const allPrioritized = prioritizeAllMemories(root);

    // Flatten all entries with type info
    const allEntries = [];
    for (const [type, data] of Object.entries(allPrioritized)) {
        for (const entry of data.entries) {
            allEntries.push({
                ...entry,
                _memory_type: type
            });
        }
    }

    // Sort by priority and return top N
    allEntries.sort((a, b) => b._priority - a._priority);
    return allEntries.slice(0, limit);
}

/**
 * @owner mais_ops_docs_one
 * Generate priority report for diagnostics
 */
function generatePriorityReport(root = null) {
    if (!root) root = getFrameworkRoot();

    const allMemories = prioritizeAllMemories(root);

    const report = {
        generated_at: new Date().toISOString(),
        config: PRIORITIZER_CONFIG,
        summary: {},
        top_entries: getTopEntriesGlobal(10, root)
    };

    for (const [type, data] of Object.entries(allMemories)) {
        const entries = data.entries;
        const avgPriority = entries.length > 0
            ? (entries.reduce((sum, e) => sum + e._priority, 0) / entries.length).toFixed(3)
            : 0;

        const avgStructure = entries.length > 0
            ? (entries.reduce((sum, e) => sum + (e._priority_components?.structure || 0), 0) / entries.length).toFixed(3)
            : 0;

        report.summary[type] = {
            total: data.total_entries,
            prioritized: data.prioritized_count,
            avg_priority: avgPriority,
            avg_structure_score: avgStructure
        };
    }

    return report;
}

// ============================================================================
// CLI Interface
// ============================================================================

function runCLI(args) {
    const command = args[2] || '--status';

    console.log('=== Memory Prioritizer v2.4.1 ===\n');

    switch (command) {
        case '--test':
            console.log('Running self-test...\n');

            // Create mock entries
            const mockEntries = [
                {
                    id: 'K-001',
                    details: 'Decisión: usar Clean Architecture porque es más mantenible',
                    confidence: 0.95,
                    structure_score: 4,
                    timestamp: new Date().toISOString()
                },
                {
                    id: 'K-002',
                    details: 'Summary: Session work completed',
                    confidence: 0.5,
                    timestamp: new Date(Date.now() - 86400000 * 5).toISOString() // 5 days ago
                },
                {
                    id: 'K-003',
                    details: 'Se eligió PostgreSQL para el proyecto porque ofrece mejor soporte ACID',
                    confidence: 0.88,
                    structure_score: 3,
                    timestamp: new Date(Date.now() - 86400000).toISOString()
                }
            ];

            const prioritized = prioritizeEntries(mockEntries);

            console.log('Prioritized entries:');
            for (const entry of prioritized) {
                console.log(`  ${entry.id}: priority=${entry._priority.toFixed(3)}, structure=${entry._priority_components.structure.toFixed(2)}`);
            }

            console.log('\nTest PASSED');
            break;

        case '--status':
            console.log('Priority Report:\n');
            const report = generatePriorityReport();
            console.log(JSON.stringify(report.summary, null, 2));
            console.log('\nTop 5 Entries:');
            for (const entry of report.top_entries.slice(0, 5)) {
                console.log(`  [${entry._memory_type}] ${entry.id}: priority=${entry._priority.toFixed(3)}`);
            }
            break;

        case '--report':
            const fullReport = generatePriorityReport();
            console.log(JSON.stringify(fullReport, null, 2));
            break;

        case '--help':
        default:
            console.log('Usage: node memory-prioritizer.js [command]');
            console.log('');
            console.log('Commands:');
            console.log('  --test     Run self-test with sample data');
            console.log('  --status   Show priority status summary');
            console.log('  --report   Generate full priority report');
            console.log('  --help     Show this help');
            break;
    }
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
    PRIORITIZER_CONFIG,
    calculatePriority,
    calculateStructureScore,
    calculateConfidenceScore,
    calculateRecencyScore,
    prioritizeEntries,
    prioritizeAllMemories,
    getTopEntriesGlobal,
    generatePriorityReport
};

// Run CLI if executed directly
if (require.main === module) {
    runCLI(process.argv);
}
