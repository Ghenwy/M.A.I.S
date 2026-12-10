'use strict';
/**
 * @owner mais_ops_docs_one
 * Memory Compaction - MAIS+ Framework v10.3.2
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
    generateCompactId,
    sortOldestFirst,
    loadMemory,
    loadTemplate,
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

    // Use LT counter for batch ID (not ST counter)
    const nextCompactNum = (longTermMemory.memory_bank.total_compactions || 0) + 1;
    const compactId = generateCompactId(nextCompactNum);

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
    longTermMemory.memory_bank.total_compactions = nextCompactNum;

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
 * Generate detailed summary for frameworkMemory LT archive
 * More detailed than agentMemory summary - includes triggers, decision_rules
 */
function generateFrameworkSummary(entries) {
    if (!entries || entries.length === 0) return '';

    // Group by trigger type
    const byTrigger = {};
    entries.forEach(e => {
        const trigger = e.trigger || 'unknown';
        if (!byTrigger[trigger]) byTrigger[trigger] = [];
        byTrigger[trigger].push(e);
    });

    // Group by decision rule
    const byDecisionRule = {};
    entries.forEach(e => {
        const rule = e.decision_rule || 'unknown';
        if (!byDecisionRule[rule]) byDecisionRule[rule] = [];
        byDecisionRule[rule].push(e);
    });

    // Build detailed summary
    const lines = [];
    const dateRange = {
        start: entries[0]?.timestamp?.split('T')[0] || 'unknown',
        end: entries[entries.length - 1]?.timestamp?.split('T')[0] || 'unknown'
    };

    lines.push(`KNOWLEDGE BATCH: ${entries.length} entries (${dateRange.start} to ${dateRange.end})`);

    // Trigger breakdown
    lines.push(`TRIGGERS [${Object.keys(byTrigger).length}]:`);
    Object.entries(byTrigger).forEach(([trigger, triggerEntries]) => {
        const details = triggerEntries.slice(0, 2).map(e =>
            (e.details || '').substring(0, 50)
        );
        lines.push(`  - ${trigger}: ${triggerEntries.length} entries`);
        details.forEach(d => {
            if (d) lines.push(`    > ${d}...`);
        });
    });

    // Decision rules summary
    const topRules = Object.entries(byDecisionRule)
        .sort((a, b) => b[1].length - a[1].length)
        .slice(0, 5);
    lines.push(`TOP DECISION RULES: ${topRules.map(([r, e]) => `${r}(${e.length})`).join(', ')}`);

    // Key knowledge snippets (first 3 non-empty details)
    const keyDetails = entries
        .filter(e => e.details && e.details.length > 20)
        .slice(0, 3)
        .map(e => e.details.substring(0, 100));
    if (keyDetails.length > 0) {
        lines.push(`KEY KNOWLEDGE:`);
        keyDetails.forEach(d => lines.push(`  - ${d}...`));
    }

    return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Check if time-based compaction needed
 * Compacts entries older than maxAgeDays
 *
 * @param {object} memory - Framework memory object
 * @param {object} config - Configuration object
 * @returns {object} - { compacted: boolean, toCompact: array, reason: string }
 */
function checkTimeBasedCompaction(memory, config) {
    if (!CONFIG.maxAgeDays) return { compacted: false };

    const entries = memory.knowledge_base.entries;
    if (entries.length < CONFIG.maxEntries * 0.5) return { compacted: false };

    // Calculate cutoff time (maxAgeDays ago)
    const cutoffTime = new Date(Date.now() - CONFIG.maxAgeDays * 24 * 60 * 60 * 1000);

    // Find entries older than cutoff
    const oldEntries = entries.filter(e => {
        if (!e.timestamp) return false;
        const entryTime = new Date(e.timestamp);
        return entryTime < cutoffTime;
    });

    // Only compact if we have enough old entries (>= compactRatio)
    if (oldEntries.length < entries.length * CONFIG.compactRatio) {
        return { compacted: false };
    }

    return {
        compacted: true,
        toCompact: oldEntries,
        reason: 'time_based'
    };
}

/**
 * @owner mais_ops_docs_one
 * Compact oldest frameworkMemory entries and move to LT archive
 * - ST (frameworkMemory.json): ONLY K-XXXXXX entries (max 100)
 * - LT (frameworkMemoryLD.json): ONLY CMPCT-K-XXXXXX batches (detailed summary)
 */
function compactFrameworkMemory(root, memory, config) {
    const entries = sortOldestFirst(memory.knowledge_base.entries);
    const compactCount = Math.floor(entries.length * CONFIG.compactRatio);

    if (compactCount < 1) return { compacted: false };

    // Get entries to compact (oldest first)
    const toCompact = entries.slice(0, compactCount);
    const toKeep = entries.slice(compactCount);

    // Load or create long-term memory FIRST
    let longTermMemory = loadMemory(root, config.longTermPath);
    if (!longTermMemory) {
        // Try template
        const template = loadTemplate(root, config.templatePathLT);
        longTermMemory = template ? JSON.parse(JSON.stringify(template)) : {
            knowledge_base: {
                version: '1.0',
                description: 'Long-term framework knowledge archive (no FIFO limit)',
                total_compactions: 0,
                entries: []
            }
        };
    }

    if (!longTermMemory.knowledge_base) {
        longTermMemory.knowledge_base = { version: '1.0', entries: [] };
    }
    if (!longTermMemory.knowledge_base.entries) {
        longTermMemory.knowledge_base.entries = [];
    }

    // Generate detailed summary for framework
    const summary = generateFrameworkSummary(toCompact);
    const timestamp = generateTimestamp();

    // Use LT counter for batch ID
    const nextCompactNum = (longTermMemory.knowledge_base.total_compactions || 0) + 1;
    const compactId = `${config.compactPrefix}-${String(nextCompactNum).padStart(6, '0')}`;

    // Create batch entry with detailed metrics
    const batchEntry = {
        id: compactId,
        timestamp,
        scope: 'knowledge/compaction',
        metrics: {
            entries_compacted: toCompact.length,
            date_range_start: toCompact[0]?.timestamp || '',
            date_range_end: toCompact[toCompact.length - 1]?.timestamp || '',
            unique_triggers: [...new Set(toCompact.map(e => e.trigger))].length,
            unique_decision_rules: [...new Set(toCompact.map(e => e.decision_rule))].length
        },
        summary,
        is_compacted: true
    };

    // Add batch to LT
    longTermMemory.knowledge_base.entries.push(batchEntry);
    longTermMemory.knowledge_base.total_compactions = nextCompactNum;

    // Save long-term memory
    saveMemory(root, config.longTermPath, longTermMemory);

    // Update short-term memory - keep remaining K-XXXXXX entries
    memory.knowledge_base.entries = toKeep;
    memory.knowledge_base.compact_count =
        (memory.knowledge_base.compact_count || 0) + 1;
    memory.knowledge_base.last_compacted = timestamp;

    // Save short-term memory
    saveMemory(root, config.memoryPath, memory);





    return {
        compacted: true,
        compact_id: compactId,
        entries_compacted: toCompact.length,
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

    let longTermMemory = loadMemory(root, config.longTermPath);
    if (!longTermMemory || !longTermMemory.archive) {
        longTermMemory = {
            archive: {
                version: '1.0',
                description: 'Archived maisMemory patterns (oldest first, no limit)',
                total_compactions: 0,
                entries: []
            }
        };
    }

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
    checkTimeBasedCompaction,
    generateExpandedSummary,
    generateFrameworkSummary
};
