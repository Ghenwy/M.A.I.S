'use strict';
/**
 * @owner mais_ops_docs_one
 * Memory Compaction - MAIS+ Framework
 *
 * FIFO compaction system for agent and framework memory banks.
 * Extracted from memory-bank-writer.js to comply with 650 LOC module limit.
 *
 * @author MAIS+ Framework
 * @version 2.0.0
 */

const {
    CONFIG,
    generateTimestamp,
    sha256,
    nextEntryId,
    sortOldestFirst,
    loadMemory,
    saveMemory
} = require('./memory-utils');

// ============================================================================
// FIFO Compaction System
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Generate compacted summary from entries (basic version)
 */
function generateCompactedSummary(entries) {
    if (!entries || entries.length === 0) return '';

    // Group by agent
    const byAgent = {};
    entries.forEach(e => {
        if (!byAgent[e.agent]) byAgent[e.agent] = [];
        byAgent[e.agent].push(e);
    });

    // Build summary
    const parts = [];
    const dateRange = {
        start: entries[0]?.timestamp?.split('T')[0] || 'unknown',
        end: entries[entries.length - 1]?.timestamp?.split('T')[0] || 'unknown'
    };

    parts.push(`Compacted ${entries.length} entries (${dateRange.start} to ${dateRange.end})`);

    // Agent summaries
    Object.entries(byAgent).forEach(([agent, agentEntries]) => {
        const scopes = [...new Set(agentEntries.map(e => e.scope))].slice(0, 5);
        const statusCounts = {};
        agentEntries.forEach(e => {
            const status = e.metrics?.status || 'unknown';
            statusCounts[status] = (statusCounts[status] || 0) + 1;
        });
        parts.push(`${agent}: ${agentEntries.length} ops | scopes: ${scopes.join(', ')}${scopes.length < Object.keys(byAgent).length ? '...' : ''} | status: ${Object.entries(statusCounts).map(([k, v]) => `${k}:${v}`).join(', ')}`);
    });

    return parts.join(' | ');
}

/**
 * @owner mais_ops_docs_one
 * Generate expanded summary for LT archive (more detailed, no original_entries)
 */
function generateExpandedSummary(entries) {
    if (!entries || entries.length === 0) return '';

    // Group by agent
    const byAgent = {};
    entries.forEach(e => {
        if (!byAgent[e.agent]) byAgent[e.agent] = [];
        byAgent[e.agent].push(e);
    });

    // Group by scope
    const byScope = {};
    entries.forEach(e => {
        if (!byScope[e.scope]) byScope[e.scope] = [];
        byScope[e.scope].push(e);
    });

    // Group by status
    const statusCounts = {};
    entries.forEach(e => {
        const status = e.metrics?.status || 'unknown';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    // Build expanded summary
    const lines = [];
    const dateRange = {
        start: entries[0]?.timestamp?.split('T')[0] || 'unknown',
        end: entries[entries.length - 1]?.timestamp?.split('T')[0] || 'unknown'
    };

    lines.push(`BATCH SUMMARY: ${entries.length} entries (${dateRange.start} to ${dateRange.end})`);
    lines.push(`AGENTS [${Object.keys(byAgent).length}]:`);
    Object.entries(byAgent).forEach(([agent, agentEntries]) => {
        const scopes = [...new Set(agentEntries.map(e => e.scope))].slice(0, 3);
        lines.push(`  - ${agent}: ${agentEntries.length} ops (${scopes.join(', ')})`);
    });
    lines.push(`STATUSES: ${Object.entries(statusCounts).map(([k, v]) => `${k}=${v}`).join(', ')}`);

    // Include key notes from entries (first 5 non-empty)
    const keyNotes = entries
        .filter(e => e.notes && e.notes !== 'Auto-captured from session')
        .slice(0, 5)
        .map(e => e.notes?.substring(0, 80));
    if (keyNotes.length > 0) {
        lines.push(`KEY NOTES: ${keyNotes.join(' | ')}`);
    }

    return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Compact oldest entries and move to long-term memory
 * - ST (agentMemory.json): ONLY MB-XXXXXX entries
 * - LT (agentMemoryLD.json): ONLY CMPCT-MB-XXXXXX batches (summary only, NO original_entries)
 */
function compactMemory(root, memory, config) {
    // The file stores entries newest first, so order them before taking the oldest.
    const entries = sortOldestFirst(memory.memory_bank.entries);
    const compactCount = Math.floor(entries.length * CONFIG.compactRatio);

    if (compactCount < 1) return { compacted: false };

    // Get entries to compact (oldest first)
    const toCompact = entries.slice(0, compactCount);
    const toKeep = entries.slice(compactCount);

    // Load or create long-term memory FIRST (to get correct counter)
    let longTermMemory = loadMemory(root, config.longTermPath);
    if (!longTermMemory) {
        longTermMemory = {
            memory_bank: {
                version: '1.0',
                description: 'Long-term memory archive (no FIFO limit)',
                total_compactions: 0,
                entries: []
            }
        };
    }

    if (!longTermMemory.memory_bank) {
        longTermMemory.memory_bank = { version: '1.0', entries: [] };
    }
    if (!longTermMemory.memory_bank.entries) {
        longTermMemory.memory_bank.entries = [];
    }

    // Generate compacted summary (expanded version)
    const summary = generateExpandedSummary(toCompact);
    const timestamp = generateTimestamp();

    // Batch ID from the batches already archived: the normalizer drops counters
    const compactId = nextEntryId(config.compactPrefix, longTermMemory.memory_bank.entries);

    // Create batch entry (summary ONLY, no original_entries)
    const batchEntry = {
        id: compactId,
        timestamp,
        agent: 'system',
        scope: 'memory/compaction',
        metrics: {
            entries_compacted: toCompact.length,
            date_range_start: toCompact[0]?.timestamp || '',
            date_range_end: toCompact[toCompact.length - 1]?.timestamp || '',
            agents_involved: [...new Set(toCompact.map(e => e.agent))].length,
            scopes_involved: [...new Set(toCompact.map(e => e.scope))].length
        },
        refs: [],
        refs_missing: false,
        notes: summary,
        entry_hash: sha256(summary),
        content_hash: sha256(summary).substring(0, 16),
        is_compacted: true
        // NO original_entries - summary only for context efficiency
    };

    // Add batch to LT
    longTermMemory.memory_bank.entries.push(batchEntry);

    // Save long-term memory
    saveMemory(root, config.longTermPath, longTermMemory);

    // Update short-term memory - ONLY keep remaining MB-XXXXXX entries
    memory.memory_bank.entries = toKeep;
    memory.memory_bank.compact_count =
        (memory.memory_bank.compact_count || 0) + 1;
    memory.memory_bank.last_compacted = timestamp;

    // Save short-term memory
    saveMemory(root, config.memoryPath, memory);





    return {
        compacted: true,
        compact_id: compactId,
        entries_compacted: toCompact.length,
        entries_kept: toKeep.length
    };
}

/**
 * @owner mais_ops_docs_one
 * frameworkMemoryLD.json with its entries array, empty when the file does not exist.
 */
function loadFrameworkArchive(root, config) {
    const stored = loadMemory(root, config.longTermPath);
    const knowledgeBase = stored?.knowledge_base || {};
    const entries = Array.isArray(knowledgeBase.entries) ? knowledgeBase.entries : [];
    return {
        ...(stored || {}),
        knowledge_base: {
            version: '1.0',
            description: 'Archived frameworkMemory entries (oldest first, no limit)',
            ...knowledgeBase,
            entries
        }
    };
}

/**
 * @owner mais_ops_docs_one
 * maisMemoryLD.json with its entries array, empty when the file does not exist.
 */
function loadMaisArchive(root, config) {
    const stored = loadMemory(root, config.longTermPath);
    const archive = stored?.archive || {};
    const entries = Array.isArray(archive.entries) ? archive.entries : [];
    return {
        ...(stored || {}),
        archive: {
            version: '1.0',
            description: 'Archived maisMemory patterns (oldest first, no limit)',
            ...archive,
            entries
        }
    };
}

/**
 * @owner mais_ops_docs_one
 * Move the oldest frameworkMemory entries to frameworkMemoryLD.json.
 * Knowledge entries are rules, so they are moved whole (not summarized) and stay
 * searchable; batches written by older versions (CMPCT-K-*) are left as they are.
 */
function compactFrameworkMemory(root, memory, config) {
    const entries = sortOldestFirst(memory.knowledge_base.entries);
    const compactCount = Math.floor(entries.length * CONFIG.compactRatio);

    if (compactCount < 1) return { compacted: false };

    const toArchive = entries.slice(0, compactCount);
    const toKeep = entries.slice(compactCount);

    const longTermMemory = loadFrameworkArchive(root, config);
    const timestamp = generateTimestamp();
    for (const entry of toArchive) {
        const archivedEntry = { ...entry, archived_at: timestamp };
        longTermMemory.knowledge_base.entries.push(archivedEntry);
    }
    saveMemory(root, config.longTermPath, longTermMemory);

    memory.knowledge_base.entries = toKeep;
    memory.knowledge_base.last_compacted = timestamp;
    saveMemory(root, config.memoryPath, memory);

    return {
        compacted: true,
        entries_compacted: toArchive.length,
        entries_kept: toKeep.length
    };
}

// ============================================================================
// Exports
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Archive the oldest maisMemory patterns to maisMemoryLD.json.
 * Patterns are rules, so they are moved whole (not summarized). Protected
 * sections (identity, language) are never archived.
 */
function compactMaisMemory(root, memory, config) {
    const sections = memory.behaviors.sections;
    const candidates = [];
    let totalPatterns = 0;

    for (const [sectionName, section] of Object.entries(sections)) {
        const isProtected = CONFIG.maisProtectedSections.includes(sectionName);
        for (const patternType of ['positive', 'negative']) {
            const patterns = section[patternType] || [];
            totalPatterns += patterns.length;
            if (isProtected) continue;
            for (const pattern of patterns) {
                candidates.push({ sectionName, patternType, pattern });
            }
        }
    }

    if (totalPatterns <= CONFIG.maisMaxPatterns) return { compacted: false };

    const targetTotal = Math.floor(CONFIG.maisMaxPatterns * (1 - CONFIG.compactRatio));
    const wantedCount = totalPatterns - targetTotal;
    const candidatePatterns = candidates.map(candidate => candidate.pattern);
    const oldestFirst = sortOldestFirst(candidatePatterns);
    const toArchive = new Set(oldestFirst.slice(0, wantedCount));

    if (toArchive.size < 1) return { compacted: false };

    const longTermMemory = loadMaisArchive(root, config);

    const timestamp = generateTimestamp();
    for (const candidate of candidates) {
        if (!toArchive.has(candidate.pattern)) continue;
        const archivedEntry = {
            ...candidate.pattern,
            section: candidate.sectionName,
            pattern_type: candidate.patternType,
            archived_at: timestamp
        };
        longTermMemory.archive.entries.push(archivedEntry);
    }
    longTermMemory.archive.total_compactions = (longTermMemory.archive.total_compactions || 0) + 1;
    saveMemory(root, config.longTermPath, longTermMemory);

    for (const section of Object.values(sections)) {
        for (const patternType of ['positive', 'negative']) {
            const patterns = section[patternType] || [];
            section[patternType] = patterns.filter(pattern => !toArchive.has(pattern));
        }
    }
    saveMemory(root, config.memoryPath, memory);

    return {
        compacted: true,
        entries_compacted: toArchive.size,
        entries_kept: totalPatterns - toArchive.size
    };
}

module.exports = {
    compactMaisMemory,
    compactMemory,
    compactFrameworkMemory,
    loadFrameworkArchive,
    loadMaisArchive,
    generateExpandedSummary
};
