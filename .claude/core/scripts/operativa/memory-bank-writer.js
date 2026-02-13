#!/usr/bin/env node
/**
 * Memory Bank Writer - MAIS+ Framework v9.9.1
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
            idPrefix: 'K',
            operational: false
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
    maxEntries: 200,           // Sweet spot: entries before compaction triggers
    compactRatio: 0.75,        // Compact 75% of oldest entries
    defaultLastN: 200,
    version: '2.1.0'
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
 * Save memory file with formatting
 */
function saveMemory(root, memoryPath, data) {
    const fullPath = path.join(root, memoryPath);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(fullPath, JSON.stringify(data, null, 4), 'utf8');
}

// ============================================================================
// FIFO Compaction System
// ============================================================================

/**
 * Generate compacted summary from entries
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
 * Compact oldest entries and move to long-term memory
 * - ST (agentMemory.json): ONLY MB-XXXXXX entries
 * - LT (agentMemoryLD.json): ONLY CMPCT-MB-XXXXXX batches
 */
function compactMemory(root, memory, config) {
    const entries = memory.memory_bank.entries;
    const compactCount = Math.floor(entries.length * CONFIG.compactRatio);

    if (compactCount < 1) return { compacted: false };

    // Get entries to compact (oldest first)
    const toCompact = entries.slice(0, compactCount);
    const toKeep = entries.slice(compactCount);

    // Generate compacted summary
    const summary = generateCompactedSummary(toCompact);
    const timestamp = generateTimestamp();
    const compactId = generateCompactId(
        (memory.memory_bank.compact_count || 0) + 1
    );

    // Load or create long-term memory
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

    // Add compacted batch to LT (contains CMPCT-MB-XXXXXX + original entries)
    longTermMemory.memory_bank.entries.push({
        id: compactId,
        timestamp,
        agent: 'system',
        scope: 'memory/compaction',
        metrics: {
            entries_compacted: toCompact.length,
            date_range_start: toCompact[0]?.timestamp || '',
            date_range_end: toCompact[toCompact.length - 1]?.timestamp || ''
        },
        refs: [],
        refs_missing: false,
        notes: summary,
        entry_hash: sha256(summary),
        content_hash: sha256(summary).substring(0, 16),
        is_compacted: true,
        original_entries: toCompact
    });

    longTermMemory.memory_bank.total_compactions =
        (longTermMemory.memory_bank.total_compactions || 0) + 1;

    // Save long-term memory
    saveMemory(root, config.longTermPath, longTermMemory);

    // Update short-term memory - ONLY keep remaining MB-XXXXXX entries
    memory.memory_bank.entries = toKeep;
    memory.memory_bank.compact_count =
        (memory.memory_bank.compact_count || 0) + 1;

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
// Framework Memory Operations (PREPARED - NOT OPERATIONAL)
// ============================================================================

/**
 * Write entry to frameworkMemory (knowledge base)
 * @future Implementation for knowledge storage
 */
function writeFrameworkMemory(root, details, trigger, decisionRule, evidence) {
    const config = CONFIG.memoryTypes.framework;

    if (!config.operational) {
        console.log('INFO: frameworkMemory writing is prepared but not operational');
        return { success: false, reason: 'not_operational' };
    }

    // Future implementation
    const template = loadTemplate(root, config.templatePath);
    let memory = loadMemory(root, config.memoryPath);

    if (!memory) {
        memory = template ? JSON.parse(JSON.stringify(template)) : {
            knowledge_base: { version: '1.0', entries: [] }
        };
    }

    // Ensure entries array exists
    if (!memory.knowledge_base) memory.knowledge_base = { version: '1.0', entries: [] };
    if (!memory.knowledge_base.entries) memory.knowledge_base.entries = [];

    const timestamp = generateTimestamp();
    const entryId = generateEntryId(config.idPrefix, memory.knowledge_base.entries.length + 1);

    const entry = {
        id: entryId,
        details: sanitizeField(details),
        trigger: sanitizeField(trigger),
        decision_rule: sanitizeField(decisionRule),
        evidence: {
            user_quote: evidence?.user_quote || '',
            session_id: evidence?.session_id || '',
            timestamp,
            script: evidence?.script || '',
            additional: evidence?.additional || []
        }
    };

    memory.knowledge_base.entries.push(entry);
    saveMemory(root, config.memoryPath, memory);

    return { success: true, entry_id: entryId };
}

// ============================================================================
// MAIS Memory Operations (PREPARED - NOT OPERATIONAL)
// ============================================================================

/**
 * Write pattern to maisMemory (behavior patterns)
 * @future Implementation for behavioral learning
 */
function writeMaisMemory(root, patternType, details, trigger, decisionRule, evidence) {
    const config = CONFIG.memoryTypes.mais;

    if (!config.operational) {
        console.log('INFO: maisMemory writing is prepared but not operational');
        return { success: false, reason: 'not_operational' };
    }

    // Future implementation
    const template = loadTemplate(root, config.templatePath);
    let memory = loadMemory(root, config.memoryPath);

    if (!memory) {
        memory = template ? JSON.parse(JSON.stringify(template)) : {
            behaviors: { version: '1.0', positive: [], negative: [] }
        };
    }

    // Ensure arrays exist
    if (!memory.behaviors) memory.behaviors = { version: '1.0', positive: [], negative: [] };
    if (!memory.behaviors.positive) memory.behaviors.positive = [];
    if (!memory.behaviors.negative) memory.behaviors.negative = [];

    const timestamp = generateTimestamp();
    const prefix = patternType === 'positive' ? config.idPrefix.positive : config.idPrefix.negative;
    const targetArray = patternType === 'positive' ? memory.behaviors.positive : memory.behaviors.negative;
    const entryId = generateEntryId(prefix, targetArray.length + 1);

    const pattern = {
        id: entryId,
        details: sanitizeField(details),
        trigger: sanitizeField(trigger),
        decision_rule: sanitizeField(decisionRule),
        evidence: {
            user_quote: evidence?.user_quote || '',
            session_id: evidence?.session_id || '',
            timestamp,
            learning: evidence?.learning || ''
        }
    };

    targetArray.push(pattern);
    saveMemory(root, config.memoryPath, memory);

    return { success: true, pattern_id: entryId };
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

Example:
  node memory-bank-writer.js "mais_ui_ux_visual" "ui/audit" "status:ok,a11y:95" "ui-report.yaml" "Accessibility audit passed"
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
    compactMemory,
    generateTimestamp,
    generateEntryId,
    generateCompactId,
    normalizeScope,
    sanitizeField,
    CONFIG
};

// Run CLI if executed directly
if (require.main === module) {
    main();
}
