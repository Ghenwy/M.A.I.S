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
            operational: true  // Now operational with FIFO support
        },
        mais: {
            name: 'maisMemory',
            templatePath: '.claude/templates/memory/mais/maisMemoryTemplate.json',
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
        console.error(`WARN: Template not found: ${templatePath}`);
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
        return readJson(fullPath);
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
    // Use ToonManager to write JSON and invalidate TOON cache
    ToonManager.write(fullPath, data, { pretty: true });
}

// ============================================================================
// Exports
// ============================================================================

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
    generateCompactId,
    loadTemplate,
    loadMemory,
    saveMemory
};
