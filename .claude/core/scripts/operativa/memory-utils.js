'use strict';
/**
 * @owner mais_ops_docs_one
 * Memory Utils - MAIS+ Framework v10.3.2
 *
 * Shared configuration and utility functions for the memory bank system.
 * Extracted from memory-bank-writer.js to comply with 650 LOC module limit.
 *
 * @author MAIS+ Framework
 * @version 2.0.0
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const ToonManager = require('../toon/toon-manager.js');
const { readJson } = require('../shared/file-utils');
const { writeVersionedJsonFile } = require('../shared/versioned-persistence');
const {
    normalizeAgentMemory,
    normalizeFrameworkMemory,
    normalizeMaisMemory
} = require('../shared/memory-normalizers');

// ============================================================================
// Configuration
// ============================================================================

const CONFIG = {
    memoryTypes: {
        agent: {
            name: 'agentMemory',
            templatePath: '.claude/templates/memory/agent/agentMemoryTemplate.json',
            memoryPath: '.claude/Memory/agentMemory.json',
            longTermPath: '.claude/Memory/agentMemoryLD.json',
            idPrefix: 'MB',
            compactPrefix: 'CMPCT-MB',
            operational: true
        },
        framework: {
            name: 'frameworkMemory',
            templatePath: '.claude/templates/memory/framework/frameworkMemoryTemplate.json',
            memoryPath: '.claude/Memory/frameworkMemory.json',
            longTermPath: '.claude/Memory/frameworkMemoryLD.json',
            templatePathLT: '.claude/Memory/frameworkMemoryLD.template.json',
            idPrefix: 'K',
            compactPrefix: 'CMPCT-K',
            operational: true
        },
        mais: {
            name: 'maisMemory',
            templatePath: '.claude/templates/memory/mais/maisMemoryTemplate.json',
            memoryPath: '.claude/Memory/maisMemory.json',
            longTermPath: '.claude/Memory/maisMemoryLD.json',
            idPrefix: { positive: 'P', negative: 'N' },
            operational: false
        }
    },
    // FIFO Compaction Settings - MORE AGGRESSIVE
    maxEntries: 30,            // REDUCED from 50 to 30
    // maisMemory: total patterns across sections before the oldest are archived
    maisMaxPatterns: 60,
    // Sections that are never archived (who the framework is, how to talk to the user)
    maisProtectedSections: ['identity', 'language'],
    compactRatio: 0.6,         // REDUCED from 0.75 to 0.6 (compact 60%)
    maxAgeDays: 14,            // REDUCED from 30 to 14 days
    defaultLastN: 50,
    // Analysis Settings - STRICTER
    minAnalysisConfidence: 0.85,  // INCREASED from 0.7 to 0.85
    // Quality Gates
    minDetailsLength: 50,     // NEW: Minimum details length
    maxDetailsLength: 200,   // NEW: Maximum details length (truncate)
    version: '2.3.0'
};

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Generate ISO8601 UTC timestamp with milliseconds
 */
function generateTimestamp() {
    const now = new Date();
    return now.toISOString();
}

/**
 * @owner mais_ops_docs_one
 * Generate SHA256 hash
 */
function sha256(content) {
    return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

/**
 * @owner mais_ops_docs_one
 * Generate content hash (16 chars)
 */
function generateContentHash(metrics, refs, notes) {
    const combined = `${metrics}|${refs}|${notes}`;
    return sha256(combined).substring(0, 16);
}

/**
 * @owner mais_ops_docs_one
 * Generate entry hash for deduplication
 */
function generateEntryHash(scope, metrics, refs, notes) {
    const combined = `${scope}|${metrics}|${refs}|${notes}`;
    return sha256(combined);
}

/**
 * @owner mais_ops_docs_one
 * Generate log ID
 */
function generateLogId(timestamp, agent, scope, contentHash) {
    const combined = `${timestamp}${agent}${scope}${contentHash}`;
    return sha256(combined);
}

/**
 * @owner mais_ops_docs_one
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
 * @owner mais_ops_docs_one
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
 * @owner mais_ops_docs_one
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
 * @owner mais_ops_docs_one
 * Parse refs string to array
 */
function parseRefs(refsStr) {
    if (!refsStr) return [];
    return refsStr.split(',').map(r => r.trim()).filter(r => r);
}

/**
 * @owner mais_ops_docs_one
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
 * @owner mais_ops_docs_one
 * Check if refs exist
 */
function checkMissingRefs(root, refs) {
    return refs.filter(ref => {
        const refPath = path.isAbsolute(ref) ? ref : path.join(root, ref);
        return !fs.existsSync(refPath);
    });
}

/**
 * @owner mais_ops_docs_one
 * Generate sequential entry ID
 */
function generateEntryId(prefix, count) {
    return `${prefix}-${String(count).padStart(6, '0')}`;
}

/**
 * @owner mais_ops_docs_one
 * Next sequential ID for a prefix: highest numeric suffix already used + 1.
 * Counting entries is not enough: after a compaction the live file is shorter
 * and a count-based ID repeats one that is still in use.
 */
function nextEntryId(prefix, entries) {
    const pattern = new RegExp(`^${prefix}-(\\d+)$`);
    let highest = 0;
    for (const entry of entries || []) {
        const match = pattern.exec(String(entry?.id || ''));
        if (!match) continue;
        const value = parseInt(match[1], 10);
        if (value > highest) highest = value;
    }
    return generateEntryId(prefix, highest + 1);
}

/**
 * @owner mais_ops_docs_one
 * Copy of entries ordered oldest first, whatever order the file stores them in.
 */
function sortOldestFirst(entries) {
    return [...(entries || [])].sort((left, right) => {
        const leftTs = String(left?.timestamp || '');
        const rightTs = String(right?.timestamp || '');
        return leftTs.localeCompare(rightTs);
    });
}

/**
 * @owner mais_ops_docs_one
 * Generate compact ID
 */
function generateCompactId(count) {
    return `CMPCT-MB-${String(count).padStart(6, '0')}`;
}

// ============================================================================
// Template Operations
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Load template from file
 */
function loadTemplate(root, templatePath) {
    const fullPath = path.join(root, templatePath);
    if (!fs.existsSync(fullPath)) {
        // A missing template is expected outside the repo root: callers fall back to an empty structure
        return null;
    }
    try {
        return readJson(fullPath);
    } catch (err) {
        console.error(`ERROR: Failed to parse template: ${err.message}`);
        return null;
    }
}

/**
 * @owner mais_ops_docs_one
 * Load memory file
 */
function loadMemory(root, memoryPath) {
    const fullPath = path.join(root, memoryPath);
    if (!fs.existsSync(fullPath)) {
        return null;
    }
    try {
        const raw = readJson(fullPath);
        if (memoryPath.endsWith('agentMemory.json') || memoryPath.endsWith('agentMemoryLD.json')) {
            return normalizeAgentMemory(raw);
        }
        if (memoryPath.endsWith('frameworkMemory.json') || memoryPath.endsWith('frameworkMemoryLD.json')) {
            return normalizeFrameworkMemory(raw);
        }
        if (memoryPath.endsWith('maisMemory.json')) {
            return normalizeMaisMemory(raw);
        }
        return raw;
    } catch (err) {
        console.error(`ERROR: Failed to parse memory: ${err.message}`);
        return null;
    }
}

/**
 * @owner mais_ops_docs_one
 * Save memory file with formatting and TOON cache invalidation
 */
function saveMemory(root, memoryPath, data) {
    const fullPath = path.join(root, memoryPath);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    let normalized = data;
    if (memoryPath.endsWith('agentMemory.json') || memoryPath.endsWith('agentMemoryLD.json')) {
        normalized = normalizeAgentMemory(data);
    } else if (memoryPath.endsWith('frameworkMemory.json') || memoryPath.endsWith('frameworkMemoryLD.json')) {
        normalized = normalizeFrameworkMemory(data);
    } else if (memoryPath.endsWith('maisMemory.json')) {
        normalized = normalizeMaisMemory(data);
    }
    writeVersionedJsonFile(fullPath, normalized, {
        producer: 'memory-bank-writer'
    });
    ToonManager._generateCacheAsync(fullPath, normalized);
}

// ============================================================================
// Exports
// ============================================================================

// ============================================================================
// Quality Validation - NEW in v2.3.0
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Validate entry quality before writing
 * Returns { valid: boolean, reason: string, truncated?: string, structured?: object }
 *
 * v2.4.0 - STRUCTURED KNOWLEDGE EXTRACTION
 * Requirement: Every entry must have WHY/HOW/CONTEXT or be rejected
 */
function validateEntryQuality(details, options = {}) {
    // Check minimum length
    const lengthValidation = checkMinimumLength(details);
    if (!lengthValidation.valid) {
        return lengthValidation;
    }

    // Check reject patterns
    const rejectValidation = checkRejectPatterns(details);
    if (!rejectValidation.valid) {
        return rejectValidation;
    }

    // Check narrative indicators
    const narrativeValidation = checkNarrativeIndicators(details);
    if (!narrativeValidation.valid) {
        return narrativeValidation;
    }

    // Check structure requirements
    const structureValidation = checkStructureRequirements(details);
    if (!structureValidation.valid) {
        return structureValidation;
    }

    // Final validation with truncation
    return finalizeValidation(details, structureValidation.foundStructure);
}

/**
 * @owner mais_ops_docs_one
 * Check minimum length requirement
 */
function checkMinimumLength(details) {
    const minLen = CONFIG.minDetailsLength || 50;
    if (!details || details.length < minLen) {
        return { valid: false, reason: `Details too short (${details?.length || 0} < ${minLen})` };
    }
    return { valid: true };
}

/**
 * @owner mais_ops_docs_one
 * Check reject patterns - session dumps, fillers, low-value content
 */
function checkRejectPatterns(details) {
    const rejectPatterns = [
        /^Summary:/i,
        /^Compacted/i,
        /^Let me/i,
        /^Now I/i,
        /^Now let me/i,
        /^I need to/i,
        /^I'll /i,
        /^The user wants me to/i,
        /^The user asked/i,
        /^This session is being continued/i,
        /<local-command-stdout>/i,
        /\[2mCompacted/i,
        /running node/i,
        /node \.claude/i,
        // v2.4.0 - Reject pure narratives without reasoning
        /^Voy a /i,
        /^Vamos a /i,
        /^I'm going to /i,
        /^I will /i,
        /^Primero /i,
        /^First /i,
    ];

    for (const pattern of rejectPatterns) {
        if (pattern.test(details)) {
            return { valid: false, reason: `Rejected narrative pattern: ${pattern.source}` };
        }
    }
    return { valid: true };
}

/**
 * @owner mais_ops_docs_one
 * Check for action-to-text ratio (should be declarative, not narrative)
 */
function checkNarrativeIndicators(details) {
    const narrativeIndicators = [
        /will check/i,
        /going to/i,
        /need to look/i,
        /let me see/i,
        /first, I/i,
        /then I/i,
        /voy a revisar/i,
        /tengo que/i,
        /hay que ver/i,
    ];

    let narrativeCount = 0;
    for (const indicator of narrativeIndicators) {
        if (indicator.test(details)) narrativeCount++;
    }

    if (narrativeCount >= 2) {
        return { valid: false, reason: 'Too narrative (action-oriented, not knowledge)' };
    }
    return { valid: true };
}

/**
 * @owner mais_ops_docs_one
 * Check structured knowledge requirements
 */
function checkStructureRequirements(details) {
    const structureIndicators = {
        decision: [
            /(?:decisión|decision|decidido|elegido|seleccionado|adoptado)/i,
            /(?:usaremos|utilizaremos|implementaremos|aplicaremos)/i,
            /(?:la solución es|el enfoque es|el patrón es)/i,
            /(?:architecture|pattern|approach)[:\s]+(?:is|will be)/i,
        ],
        reasoning: [
            /(?:porque|because|ya que|dado que|puesto que|debido a)/i,
            /(?:para|to|con el fin de|con objeto de)/i,
            /(?:la razón|the reason|el motivo|motivo)/i,
            /(?:más eficiente|more efficient|mejor|better|más rápido)/i,
            /(?:evitar|avoid|prevenir|prevent|reducir)/i,
        ],
        context: [
            /(?:cuando|when|siempre que|siempre que|en caso de)/i,
            /(?:en este|in this|para este|for this|en el contexto)/i,
            /(?:proyecto|project|codebase|framework|módulo|module)/i,
            /(?:escenario|scenario|caso|case|situación)/i,
        ],
        constraint: [
            /(?:restricción|constraint|limitación|limitation)/i,
            /(?:requiere|requires|necesita|needs|debe|must)/i,
            /(?:no puede|cannot|no se debe|should not)/i,
            /(?:máximo|máx| mínimo|min|límite|limit)/i,
        ]
    };

    let structureScore = 0;
    const foundStructure = {};

    for (const [type, patterns] of Object.entries(structureIndicators)) {
        for (const pattern of patterns) {
            if (pattern.test(details)) {
                structureScore++;
                foundStructure[type] = true;
                break;
            }
        }
    }

    // Must have at least 2 structure types OR explicit reasoning
    const hasReasoning = foundStructure.reasoning || false;
    const hasMultipleTypes = Object.keys(foundStructure).length >= 2;

    if (!hasReasoning && !hasMultipleTypes) {
        return {
            valid: false,
            reason: 'Missing WHY/HOW structure: entry lacks reasoning, context, or decision justification',
            structure_hint: 'Add: porque/because, para/to, cuando/when, or explicit reasoning'
        };
    }

    return { valid: true, foundStructure, structureScore };
}

/**
 * @owner mais_ops_docs_one
 * Final validation with truncation if needed
 */
function finalizeValidation(details, foundStructure) {
    const maxLen = CONFIG.maxDetailsLength || 200;
    const result = { valid: true, reason: '' };

    // Truncate if too long
    if (details.length > maxLen) {
        result.truncated = details.substring(0, maxLen - 3) + '...';
    }

    // Include structure metadata
    result.structured = foundStructure;

    return result;
}

/**
 * @owner mais_ops_docs_one
 * Deduplicate entries by content hash
 */
function deduplicateEntries(entries, newEntry) {
    const newHash = sha256(newEntry.details || newEntry.notes || '');
    const newPatternShort = (newEntry.pattern || newEntry.details || '').substring(0, 80);

    for (const existing of entries) {
        // Exact hash match
        const existingHash = existing.entry_hash || existing.content_hash;
        if (existingHash && existingHash === newHash.substring(0, 16)) {
            return { isDuplicate: true, reason: 'Exact content hash match' };
        }

        // Pattern similarity check
        const existingPattern = (existing.pattern || existing.details || '').substring(0, 80);
        if (existingPattern === newPatternShort) {
            return { isDuplicate: true, reason: 'Pattern similarity match' };
        }
    }

    return { isDuplicate: false };
}

module.exports = {
    CONFIG,
    generateTimestamp,
    sha256,
    generateContentHash,
    generateEntryHash,
    generateLogId,
    sanitizeField,
    normalizeScope,
    parseMetrics,
    parseRefs,
    getFrameworkRoot,
    checkMissingRefs,
    generateEntryId,
    nextEntryId,
    sortOldestFirst,
    generateCompactId,
    loadTemplate,
    loadMemory,
    saveMemory,
    validateEntryQuality,
    deduplicateEntries,
    // New helper functions for CCN reduction
    checkMinimumLength,
    checkRejectPatterns,
    checkNarrativeIndicators,
    checkStructureRequirements,
    finalizeValidation
};
