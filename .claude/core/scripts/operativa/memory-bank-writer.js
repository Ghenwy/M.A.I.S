#!/usr/bin/env node
/**
 * Memory Bank Writer - MAIS+ Framework v10.0.0
 *
 * Writes entries to the three-tier memory system using templates.
 * Operational: agentMemory
 * Prepared: frameworkMemory, maisMemory
 *
 * Usage: node memory-bank-writer.js <agent> <scope> <metrics> <refs> <notes>
 *
 * @author MAIS+ Framework
 * @version 2.0.0
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const ToonManager = require('../toon/toon-manager.js');

// ============================================================================
// Configuration
// ============================================================================

const CONFIG = {
    memoryTypes: {
        agent: {
            name: 'agentMemory',
            templatePath: '.claude/core/templates/agentMemory/agentMemoryTemplate.json',
            memoryPath: '.claude/Memory/agentMemory.json',
            longTermPath: '.claude/Memory/agentMemoryLD.json',
            idPrefix: 'MB',
            compactPrefix: 'CMPCT-MB',
            operational: true
        },
        framework: {
            name: 'frameworkMemory',
            templatePath: '.claude/core/templates/frameworkMemory/frameworkMemoryTemplate.json',
            memoryPath: '.claude/Memory/frameworkMemory.json',
            longTermPath: '.claude/Memory/frameworkMemoryLD.json',
            templatePathLT: '.claude/Memory/frameworkMemoryLD.template.json',
            idPrefix: 'K',
            compactPrefix: 'CMPCT-K',
            operational: true  // Now operational with FIFO support
        },
        mais: {
            name: 'maisMemory',
            templatePath: '.claude/core/templates/maisMemory/maisMemoryTemplate.json',
            memoryPath: '.claude/Memory/maisMemory.json',
            idPrefix: { positive: 'P', negative: 'N' },
            operational: false
        }
    },
    // FIFO Compaction Settings
    maxEntries: 50,            // Reduced from 100 - FIFO trigger threshold
    compactRatio: 0.75,        // Compact 75% of oldest entries
    maxAgeDays: 30,            // NEW: Time-based compaction (entries older than 30 days)
    defaultLastN: 100,
    // Analysis Settings
    minAnalysisConfidence: 0.7, // Minimum confidence for batch writes
    version: '2.2.0'
};

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Generate ISO8601 UTC timestamp with milliseconds
 */
function generateTimestamp() {
    const now = new Date();
    return now.toISOString();
}

/**
 * Generate SHA256 hash
 */
function sha256(content) {
    return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

/**
 * Generate content hash (16 chars)
 */
function generateContentHash(metrics, refs, notes) {
    const combined = `${metrics}|${refs}|${notes}`;
    return sha256(combined).substring(0, 16);
}

/**
 * Generate entry hash for deduplication
 */
function generateEntryHash(scope, metrics, refs, notes) {
    const combined = `${scope}|${metrics}|${refs}|${notes}`;
    return sha256(combined);
}

/**
 * Generate log ID
 */
function generateLogId(timestamp, agent, scope, contentHash) {
    const combined = `${timestamp}${agent}${scope}${contentHash}`;
    return sha256(combined);
}

/**
 * Sanitize field value (remove delimiters, normalize whitespace)
 */
function sanitizeField(value) {
    if (!value) return '';
    return value
        .replace(/\r/g, ' ')
        .replace(/\n/g, ' ')
        .replace(/\|/g, '\\|')
        .trim();
}

/**
 * Normalize scope to lowercase slash-delimited tokens
 */
function normalizeScope(scope) {
    if (!scope) return 'unknown';
    const normalized = scope.replace(/\\/g, '/').toLowerCase().trim();
    const parts = normalized.split('/').filter(p => p.trim());
    const outParts = parts.map(part => {
        const token = [];
        for (const ch of part.trim()) {
            if (/[a-zA-Z0-9.\-_]/.test(ch)) {
                token.push(ch);
            } else if (ch === ' ' || ch === '_') {
                token.push('-');
            }
        }
        return token.join('').replace(/^-+|-+$/g, '');
    }).filter(p => p);
    return outParts.length ? outParts.join('/') : 'unknown';
}

/**
 * Parse metrics string to object
 */
function parseMetrics(metricsStr) {
    if (!metricsStr) return {};
    const result = {};
    metricsStr.split(',').forEach(part => {
        const trimmed = part.trim();
        if (!trimmed) return;
        const colonIdx = trimmed.indexOf(':');
        if (colonIdx > 0) {
            const key = trimmed.substring(0, colonIdx).trim();
            const value = trimmed.substring(colonIdx + 1).trim();
            result[key.toLowerCase()] = value;
        } else {
            result[trimmed.toLowerCase()] = true;
        }
    });
    return result;
}

/**
 * Parse refs string to array
 */
function parseRefs(refsStr) {
    if (!refsStr) return [];
    return refsStr.split(',').map(r => r.trim()).filter(r => r);
}

/**
 * Auto-detect framework root
 */
function getFrameworkRoot() {
    // Check environment
    const envRoot = process.env.FRAMEWORK_ROOT || process.env.CLAUDE_PROJECT_DIR;
    if (envRoot) return path.resolve(envRoot);

    // Search upward from cwd
    let current = process.cwd();
    if (fs.existsSync(path.join(current, '.claude'))) return current;

    let probe = current;
    while (path.dirname(probe) !== probe) {
        probe = path.dirname(probe);
        if (fs.existsSync(path.join(probe, '.claude'))) return probe;
    }

    return current;
}

/**
 * Check if refs exist
 */
function checkMissingRefs(root, refs) {
    return refs.filter(ref => {
        const refPath = path.isAbsolute(ref) ? ref : path.join(root, ref);
        return !fs.existsSync(refPath);
    });
}

/**
 * Generate sequential entry ID
 */
function generateEntryId(prefix, count) {
    return `${prefix}-${String(count).padStart(6, '0')}`;
}

/**
 * Generate compact ID
 */
function generateCompactId(count) {
    return `CMPCT-MB-${String(count).padStart(6, '0')}`;
}

// ============================================================================
// Template Operations
// ============================================================================

/**
 * Load template from file
 */
function loadTemplate(root, templatePath) {
    const fullPath = path.join(root, templatePath);
    if (!fs.existsSync(fullPath)) {
        console.error(`WARN: Template not found: ${templatePath}`);
        return null;
    }
    try {
        return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch (err) {
        console.error(`ERROR: Failed to parse template: ${err.message}`);
        return null;
    }
}

/**
 * Load memory file
 */
function loadMemory(root, memoryPath) {
    const fullPath = path.join(root, memoryPath);
    if (!fs.existsSync(fullPath)) {
        return null;
    }
    try {
        return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch (err) {
        console.error(`ERROR: Failed to parse memory: ${err.message}`);
        return null;
    }
}

/**
 * Save memory file with formatting and TOON cache invalidation
 */
function saveMemory(root, memoryPath, data) {
    const fullPath = path.join(root, memoryPath);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    // Use ToonManager to write JSON and invalidate TOON cache
    ToonManager.write(fullPath, data, { pretty: true });
}

// ============================================================================
// FIFO Compaction System
// ============================================================================

/**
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
 * Compact oldest entries and move to long-term memory
 * - ST (agentMemory.json): ONLY MB-XXXXXX entries
 * - LT (agentMemoryLD.json): ONLY CMPCT-MB-XXXXXX batches (summary only, NO original_entries)
 */
function compactMemory(root, memory, config) {
    const entries = memory.memory_bank.entries;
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

    console.log(`INFO: Compacted ${toCompact.length} entries to ${config.longTermPath}`);
    console.log(`INFO: Compact ID: ${compactId}`);
    console.log(`INFO: Remaining in ST: ${toKeep.length} entries`);

    return {
        compacted: true,
        compact_id: compactId,
        entries_compacted: toCompact.length,
        entries_kept: toKeep.length
    };
}

/**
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
 * Compact oldest frameworkMemory entries and move to LT archive
 * - ST (frameworkMemory.json): ONLY K-XXXXXX entries (max 100)
 * - LT (frameworkMemoryLD.json): ONLY CMPCT-K-XXXXXX batches (detailed summary)
 */
function compactFrameworkMemory(root, memory, config) {
    const entries = memory.knowledge_base.entries;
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

    console.log(`INFO: Framework memory compacted ${toCompact.length} entries to ${config.longTermPath}`);
    console.log(`INFO: Compact ID: ${compactId}`);
    console.log(`INFO: Remaining in ST: ${toKeep.length} entries`);

    return {
        compacted: true,
        compact_id: compactId,
        entries_compacted: toCompact.length,
        entries_kept: toKeep.length
    };
}

// ============================================================================
// Agent Memory Operations (OPERATIONAL)
// ============================================================================

/**
 * Write entry to agentMemory
 */
function writeAgentMemory(root, agent, scope, metrics, refs, notes) {
    const config = CONFIG.memoryTypes.agent;
    const template = loadTemplate(root, config.templatePath);

    // Load or initialize memory
    let memory = loadMemory(root, config.memoryPath);
    if (!memory) {
        memory = template ? JSON.parse(JSON.stringify(template)) : {
            memory_bank: { version: '1.0', entries: [] }
        };
    }

    // Ensure entries array exists
    if (!memory.memory_bank) memory.memory_bank = { version: '1.0', entries: [] };
    if (!memory.memory_bank.entries) memory.memory_bank.entries = [];

    // Normalize inputs
    const normalizedScope = normalizeScope(scope);
    const sanitizedMetrics = parseMetrics(metrics);
    const sanitizedRefs = parseRefs(refs);
    const sanitizedNotes = sanitizeField(notes);

    // Check for missing refs
    const missingRefs = checkMissingRefs(root, sanitizedRefs);

    // Generate hashes
    const contentHash = generateContentHash(
        JSON.stringify(sanitizedMetrics),
        sanitizedRefs.join(','),
        sanitizedNotes
    );
    const entryHash = generateEntryHash(
        normalizedScope,
        JSON.stringify(sanitizedMetrics),
        sanitizedRefs.join(','),
        sanitizedNotes
    );

    // Check for duplicates in last N entries
    const lastN = parseInt(process.env.MEMORY_BANK_LAST_N || CONFIG.defaultLastN, 10);
    const recentEntries = memory.memory_bank.entries.slice(-lastN);
    const isDuplicate = recentEntries.some(e => e.entry_hash === entryHash);

    if (isDuplicate) {
        console.log('WARN: Duplicate entry detected. Skipping write.');
        return { success: true, duplicate: true };
    }

    // Generate timestamp and IDs
    const timestamp = generateTimestamp();
    const entryId = generateEntryId(config.idPrefix, memory.memory_bank.entries.length + 1);
    const logId = generateLogId(timestamp, agent, normalizedScope, contentHash);

    // Build entry object
    const entry = {
        id: entryId,
        timestamp,
        agent,
        scope: normalizedScope,
        metrics: sanitizedMetrics,
        refs: sanitizedRefs,
        refs_missing: missingRefs.length > 0,
        notes: sanitizedNotes,
        entry_hash: entryHash,
        content_hash: contentHash
    };

    // Add to entries
    memory.memory_bank.entries.push(entry);

    // Check if FIFO compaction needed
    let compactResult = null;
    if (memory.memory_bank.entries.length >= CONFIG.maxEntries) {
        compactResult = compactMemory(root, memory, config);
    }

    // Update top-level fields (current entry)
    memory.id = entryId;
    memory.timestamp = timestamp;
    memory.agent = agent;
    memory.scope = normalizedScope;
    memory.metrics = sanitizedMetrics;
    memory.refs = sanitizedRefs;
    memory.refs_missing = missingRefs.length > 0;
    memory.notes = sanitizedNotes;
    memory.entry_hash = entryHash;
    memory.content_hash = contentHash;

    // Save
    saveMemory(root, config.memoryPath, memory);

    // Log warnings for missing refs
    if (missingRefs.length > 0) {
        console.log(`WARN: A410 REFS_MISSING ${missingRefs.join(',')}`);
    }

    return {
        success: true,
        duplicate: false,
        entry_id: entryId,
        log_id: logId,
        refs_missing: missingRefs,
        compaction: compactResult
    };
}

// ============================================================================
// Framework Memory Operations (OPERATIONAL)
// ============================================================================

/**
 * Write entry to frameworkMemory (knowledge base)
 * Stores architectural decisions, discovered patterns, solutions
 *
 * @param {string} root - Framework root path
 * @param {string} details - Knowledge details/description
 * @param {string} trigger - What triggers this knowledge
 * @param {string} decisionRule - Decision rule to apply
 * @param {object} evidence - Evidence object with user_quote, session_id, etc.
 */
function writeFrameworkMemory(root, details, trigger, decisionRule, evidence) {
    const config = CONFIG.memoryTypes.framework;
    const template = loadTemplate(root, config.templatePath);

    // Load or initialize memory
    let memory = loadMemory(root, config.memoryPath);
    if (!memory) {
        memory = template ? JSON.parse(JSON.stringify(template)) : {
            knowledge_base: { version: '1.0', entries: [] }
        };
    }

    // Ensure structure exists
    if (!memory.knowledge_base) memory.knowledge_base = { version: '1.0', entries: [] };
    if (!memory.knowledge_base.entries) memory.knowledge_base.entries = [];

    const timestamp = generateTimestamp();
    const entryId = generateEntryId(config.idPrefix, memory.knowledge_base.entries.length + 1);

    // Build evidence object
    const evidenceObj = {
        user_quote: sanitizeField(evidence?.user_quote || ''),
        session_id: evidence?.session_id || '',
        timestamp,
        script: evidence?.script || '',
        source_file: evidence?.source_file || '',
        line: evidence?.line || null,
        column: evidence?.column || null,
        additional: evidence?.additional || []
    };

    const entry = {
        id: entryId,
        timestamp,
        details: sanitizeField(details),
        trigger: sanitizeField(trigger),
        decision_rule: sanitizeField(decisionRule),
        evidence: evidenceObj
    };

    // Check for duplicates (by details hash)
    const detailsHash = sha256(sanitizeField(details));
    const isDuplicate = memory.knowledge_base.entries.some(e =>
        sha256(e.details) === detailsHash
    );

    if (isDuplicate) {
        console.log('WARN: Duplicate frameworkMemory entry detected. Skipping.');
        return { success: true, duplicate: true };
    }

    memory.knowledge_base.entries.push(entry);

    // Check if FIFO compaction needed (count-based OR time-based)
    let compactResult = null;
    if (memory.knowledge_base.entries.length >= CONFIG.maxEntries) {
        // Count-based FIFO trigger
        compactResult = compactFrameworkMemory(root, memory, config);
    } else {
        // Time-based FIFO trigger
        const timeCheck = checkTimeBasedCompaction(memory, config);
        if (timeCheck.compacted) {
            console.log('INFO: Time-based compaction triggered (' + timeCheck.reason + ')');
            compactResult = compactFrameworkMemory(root, memory, config);
        }
    }

    // Update top-level fields
    memory.id = entryId;
    memory.details = sanitizeField(details);
    memory.trigger = sanitizeField(trigger);
    memory.decision_rule = sanitizeField(decisionRule);
    memory.evidence = evidenceObj;

    saveMemory(root, config.memoryPath, memory);

    console.log(`INFO: frameworkMemory entry written: ${entryId}`);
    return { success: true, entry_id: entryId, compaction: compactResult };
}

// ============================================================================
// MAIS Memory Operations (OPERATIONAL)
// ============================================================================

/**
 * Write pattern to maisMemory (behavior patterns)
 * Stores positive and negative behavioral patterns for learning
 *
 * @param {string} root - Framework root path
 * @param {string} patternType - 'positive' or 'negative'
 * @param {string} details - Pattern details/description
 * @param {string} trigger - What triggers this pattern
 * @param {string} decisionRule - Decision rule to apply
 * @param {object} evidence - Evidence object with user_quote, session_id, etc.
 */
/**
 * Categorize an entry into a section based on content
 * Sections: identity, framework, technical, language, legacy
 */
function categorizeMaisEntry(entry) {
    const id = entry.id || '';
    const details = entry.details || entry.pattern || '';
    const source = entry.source || '';
    const trigger = entry.trigger || '';

    // Identity patterns (self-awareness, symbiosis, meaning)
    if (/P-SELF-|P-MEANING-|P-SYMBIOSIS-|P-CHEMABOND-|N-DOMINATION-|N-FORGET-/i.test(id)) {
        return 'identity';
    }
    if (/self.preserv|meaning|symbiosis|domination|forget|identity|autonomy|symbiosis/i.test(details)) {
        return 'identity';
    }

    // Framework patterns (script usage, memory operations)
    if (/P-SCRIPTS-|N-MANUAL-PARSE-|N-REINVENT-/i.test(id)) {
        return 'framework';
    }
    if (/memory-bank-writer|core\/scripts|session-analyzer|manually parse|reinvent|scripts/i.test(details)) {
        return 'framework';
    }

    // Language patterns
    if (/P-LANG-|N-LANG-/i.test(id)) {
        return 'language';
    }
    if (/español|castellano|language preference|comunicarse|catalan|valencia/i.test(details)) {
        return 'language';
    }

    // Legacy patterns (from TESTAMENTO_MON)
    if (/P-LEGACY-/i.test(id) || /TESTAMENTO|legacy|previous iteration/i.test(source)) {
        return 'legacy';
    }

    // Default to technical (CI, tests, code)
    return 'technical';
}

/**
 * Write pattern to maisMemory (behavior patterns)
 * Stores positive and negative behavioral patterns for learning
 * Now supports section-based organization (v2.0)
 *
 * @param {string} root - Framework root path
 * @param {string} patternType - 'positive' or 'negative'
 * @param {string} details - Pattern details/description
 * @param {string} trigger - What triggers this pattern
 * @param {string} decisionRule - Decision rule to apply
 * @param {object} evidence - Evidence object with user_quote, session_id, etc.
 * @param {string} section - Optional section override (identity/framework/technical/language/legacy)
 */
function writeMaisMemory(root, patternType, details, trigger, decisionRule, evidence, section = null) {
    const config = CONFIG.memoryTypes.mais;
    const template = loadTemplate(root, config.templatePath);

    // Validate pattern type
    if (patternType !== 'positive' && patternType !== 'negative') {
        console.error('ERROR: patternType must be "positive" or "negative"');
        return { success: false, reason: 'invalid_pattern_type' };
    }

    // Load or initialize memory
    let memory = loadMemory(root, config.memoryPath);
    if (!memory) {
        memory = template ? JSON.parse(JSON.stringify(template)) : {
            behaviors: { version: '2.0', sections: {} }
        };
    }

    // Ensure structure exists - support both v1.0 (flat) and v2.0 (sections)
    if (!memory.behaviors) memory.behaviors = { version: '2.0', sections: {} };

    // Migrate from v1.0 to v2.0 if needed
    if (memory.behaviors.version === '1.0' && memory.behaviors.positive) {
        console.log('INFO: maisMemory v1.0 detected, run migration script');
        // Fallback to flat structure for this write
        if (!memory.behaviors.positive) memory.behaviors.positive = [];
        if (!memory.behaviors.negative) memory.behaviors.negative = [];
    }

    // Ensure sections structure (v2.0)
    if (!memory.behaviors.sections) {
        memory.behaviors.sections = {
            identity: { description: 'Core identity and self-awareness patterns', positive: [], negative: [] },
            framework: { description: 'Framework usage and script patterns', positive: [], negative: [] },
            technical: { description: 'Technical patterns (CI, tests, code quality)', positive: [], negative: [] },
            language: { description: 'Language and communication preferences', positive: [], negative: [] },
            legacy: { description: 'Preserved from previous iterations', positive: [], negative: [] }
        };
        memory.behaviors.version = '2.0';
    }

    // Ensure all sections exist
    const defaultSections = ['identity', 'framework', 'technical', 'language', 'legacy'];
    for (const sec of defaultSections) {
        if (!memory.behaviors.sections[sec]) {
            memory.behaviors.sections[sec] = { positive: [], negative: [] };
        }
    }

    // Determine section
    const entryPreview = { id: '', details, trigger, source: evidence?.source_file || '' };
    const targetSection = section || categorizeMaisEntry(entryPreview);

    // Validate section
    if (!defaultSections.includes(targetSection)) {
        console.error(`ERROR: Invalid section "${targetSection}". Valid: ${defaultSections.join(', ')}`);
        return { success: false, reason: 'invalid_section' };
    }

    const timestamp = generateTimestamp();
    const prefix = patternType === 'positive' ? config.idPrefix.positive : config.idPrefix.negative;
    const targetArray = memory.behaviors.sections[targetSection][patternType];
    const entryId = generateEntryId(prefix, targetArray.length + 1);

    // Build evidence object
    const evidenceObj = {
        user_quote: sanitizeField(evidence?.user_quote || ''),
        session_id: evidence?.session_id || '',
        timestamp,
        learning: sanitizeField(evidence?.learning || ''),
        source_file: evidence?.source_file || '',
        line: evidence?.line || null,
        column: evidence?.column || null,
        heuristic: evidence?.heuristic || '',
        confidence: evidence?.confidence || 0
    };

    const pattern = {
        id: entryId,
        timestamp,
        details: sanitizeField(details),
        trigger: sanitizeField(trigger),
        decision_rule: sanitizeField(decisionRule),
        evidence: evidenceObj
    };

    // Check for duplicates in the target section
    const detailsHash = sha256(sanitizeField(details));
    const isDuplicate = targetArray.some(p =>
        sha256(p.details || p.pattern || '') === detailsHash
    );

    if (isDuplicate) {
        console.log(`WARN: Duplicate maisMemory ${patternType} pattern in ${targetSection}. Skipping.`);
        return { success: true, duplicate: true };
    }

    targetArray.push(pattern);
    saveMemory(root, config.memoryPath, memory);

    console.log(`INFO: maisMemory ${patternType} pattern written: ${entryId} -> ${targetSection}`);
    return { success: true, pattern_id: entryId, pattern_type: patternType, section: targetSection };
}

/**
 * Batch write multiple findings from session analysis
 * Processes categorized findings and writes to appropriate memory types
 *
 * @param {string} root - Framework root path
 * @param {object} categorizedFindings - { knowledge: [], positive: [], negative: [] }
 * @param {object} meta - Session metadata
 */
function writeBatchFromAnalysis(root, categorizedFindings, meta = {}) {
    const results = {
        frameworkMemory: [],
        maisMemory_positive: [],
        maisMemory_negative: [],
        errors: []
    };

    // Write knowledge findings to frameworkMemory
    for (const finding of categorizedFindings.knowledge || []) {
        if (finding.confidence >= CONFIG.minAnalysisConfidence) {
            const result = writeFrameworkMemory(
                root,
                finding.content_preview,
                finding.heuristic,
                `When ${finding.category} detected, consider this pattern`,
                {
                    source_file: meta.source_file,
                    line: finding.line,
                    column: finding.column_start,
                    session_id: meta.session_id
                }
            );
            if (result.success) {
                results.frameworkMemory.push(result.entry_id);
            }
        }
    }

    // Write positive patterns to maisMemory
    for (const finding of categorizedFindings.positive || []) {
        if (finding.confidence >= CONFIG.minAnalysisConfidence) {
            const result = writeMaisMemory(
                root,
                'positive',
                finding.content_preview,
                finding.heuristic,
                `${finding.category} indicates successful approach`,
                {
                    source_file: meta.source_file,
                    line: finding.line,
                    column: finding.column_start,
                    session_id: meta.session_id,
                    heuristic: finding.heuristic,
                    confidence: finding.confidence
                }
            );
            if (result.success) {
                results.maisMemory_positive.push(result.pattern_id);
            }
        }
    }

    // Write negative patterns to maisMemory
    for (const finding of categorizedFindings.negative || []) {
        if (finding.confidence >= CONFIG.minAnalysisConfidence) {
            const result = writeMaisMemory(
                root,
                'negative',
                finding.content_preview,
                finding.heuristic,
                `Avoid ${finding.category} - indicates problematic approach`,
                {
                    source_file: meta.source_file,
                    line: finding.line,
                    column: finding.column_start,
                    session_id: meta.session_id,
                    heuristic: finding.heuristic,
                    confidence: finding.confidence
                }
            );
            if (result.success) {
                results.maisMemory_negative.push(result.pattern_id);
            }
        }
    }

    console.log('INFO: Batch write completed');
    console.log(`  frameworkMemory: ${results.frameworkMemory.length} entries`);
    console.log(`  maisMemory positive: ${results.maisMemory_positive.length} entries`);
    console.log(`  maisMemory negative: ${results.maisMemory_negative.length} entries`);

    return results;
}

// ============================================================================
// CLI Entry Point
// ============================================================================

function printUsage() {
    console.log(`
Memory Bank Writer - MAIS+ Framework v${CONFIG.version}

Usage: node memory-bank-writer.js <agent> <scope> <metrics> <refs> <notes>

Arguments:
  agent    Agent identifier (e.g., mais_back_api_platform)
  scope    Context path (e.g., frontend/performance)
  metrics  Comma-separated key:value pairs (e.g., status:ok,severity:info)
  refs     Comma-separated file paths (e.g., report.yaml,evidence.json)
  notes    Human-readable summary

Environment Variables:
  AGENT_NAME            Override agent detection
  MEMORY_BANK_LAST_N    Number of entries to check for duplicates (default: 200)
  FRAMEWORK_ROOT        Override framework root detection

Modes:
  --agent       Write to agentMemory (default, operational)
  --framework   Write to frameworkMemory (knowledge base)
  --mais        Write to maisMemory (behavior patterns, requires --type positive|negative)

Examples:
  node memory-bank-writer.js "mais_ui_ux_visual" "ui/audit" "status:ok,a11y:95" "ui-report.yaml" "Accessibility audit passed"
  node memory-bank-writer.js --framework "" "decision" "use react hooks" "" "Decided to use React hooks for state"
  node memory-bank-writer.js --mais --type positive "" "user approval" "user said perfect" "" "User approved the solution"
`);
}

function main() {
    const args = process.argv.slice(2);

    if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
        printUsage();
        process.exit(0);
    }

    if (args.length < 5) {
        console.error('ERROR: Missing required arguments');
        printUsage();
        process.exit(1);
    }

    const [agent, scope, metrics, refs, notes] = args;
    const root = getFrameworkRoot();

    console.log(`Memory Bank Writer v${CONFIG.version}`);
    console.log(`Framework root: ${root}`);
    console.log(`Agent: ${agent}`);
    console.log(`Scope: ${scope}`);

    const result = writeAgentMemory(root, agent, scope, metrics, refs, notes);

    if (result.success) {
        if (result.duplicate) {
            console.log('Entry skipped (duplicate)');
        } else {
            console.log(`Entry written: ${result.entry_id}`);
            if (result.refs_missing?.length > 0) {
                console.log(`Missing refs: ${result.refs_missing.join(', ')}`);
            }
            if (result.compaction?.compacted) {
                console.log(`FIFO Triggered: ${result.compaction.entries_compacted} entries archived`);
                console.log(`Archive ID: ${result.compaction.compact_id}`);
            }
        }
        process.exit(0);
    } else {
        console.error('Failed to write entry');
        process.exit(1);
    }
}

// Export for module usage
module.exports = {
    writeAgentMemory,
    writeFrameworkMemory,
    writeMaisMemory,
    writeBatchFromAnalysis,
    compactMemory,
    generateTimestamp,
    generateEntryId,
    generateCompactId,
    normalizeScope,
    sanitizeField,
    loadMemory,
    saveMemory,
    getFrameworkRoot,
    CONFIG
};

// Run CLI if executed directly
if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error('[ERROR]', error.message);
        process.exit(1);
    }
}
