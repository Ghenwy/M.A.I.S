'use strict';
/**
 * @owner mais_ops_docs_one
 * Memory Writers - MAIS+ Framework
 *
 * Write operations for all three memory tiers: agentMemory, frameworkMemory, maisMemory.
 * Extracted from memory-bank-writer.js to comply with 650 LOC module limit.
 *
 * @author MAIS+ Framework
 * @version 2.0.0
 */

const {
    CONFIG,
    generateTimestamp,
    generateContentHash,
    generateEntryHash,
    generateLogId,
    sanitizeField,
    normalizeScope,
    parseMetrics,
    parseRefs,
    checkMissingRefs,
    nextEntryId,
    sortOldestFirst,
    loadTemplate,
    loadMemory,
    saveMemory,
    validateLesson,
    lessonKey,
    entryLessonKey,
} = require('./memory-utils');

const { listMaisPatterns } = require('../shared/memory-normalizers');

const {
    compactMemory,
    compactFrameworkMemory,
    compactMaisMemory,
    loadFrameworkArchive,
    loadMaisArchive
} = require('./memory-compaction');

// ============================================================================
// Agent Memory Operations (OPERATIONAL)
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Write entry to agentMemory
 */
function writeAgentMemory(root, agent, scope, metrics, refs, notes) {
    const config = CONFIG.memoryTypes.agent;
    const template = loadTemplate(root, config.templatePath);

    // Load or initialize memory
    let memory = loadMemory(root, config.memoryPath);
    if (!memory) {
        memory = template ? JSON.parse(JSON.stringify(template)) : {
            memory_bank: { version: '1.0', compact_count: 0, last_compressed: null, entries: [] }
        };
    }

    // Ensure entries array exists
    if (!memory.memory_bank) memory.memory_bank = { version: '1.0', compact_count: 0, last_compressed: null, entries: [] };
    if (!memory.memory_bank.entries) memory.memory_bank.entries = [];
    if (typeof memory.memory_bank.compact_count !== 'number') memory.memory_bank.compact_count = 0;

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

    // Check for duplicates in the newest N entries (the file stores newest first)
    const lastN = parseInt(process.env.MEMORY_BANK_LAST_N || CONFIG.defaultLastN, 10);
    const oldestFirst = sortOldestFirst(memory.memory_bank.entries);
    const recentEntries = oldestFirst.slice(-lastN);
    const isDuplicate = recentEntries.some(e => e.entry_hash === entryHash);

    if (isDuplicate) {

        return { success: true, duplicate: true };
    }

    // Generate timestamp and IDs
    const timestamp = generateTimestamp();
    const entryId = nextEntryId(config.idPrefix, memory.memory_bank.entries);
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

    // NOTE: B-005 FIX - Removed duplicate root fields (see testremoto.md)
    // Entries belong in memory_bank.entries[] only, NOT in root object

    // Save
    saveMemory(root, config.memoryPath, memory);

    // Log warnings for missing refs
    if (missingRefs.length > 0) {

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

function buildFrameworkEvidenceObj(evidence, timestamp) {
    return {
        user_quote: sanitizeField(evidence?.user_quote || ''),
        session_id: evidence?.session_id || '',
        timestamp,
        script: evidence?.script || '',
        source_file: evidence?.source_file || '',
        line: evidence?.line || null,
        column: evidence?.column || null,
        additional: evidence?.additional || []
    };
}

/**
 * @owner mais_ops_docs_one
 * Evidence block of a maisMemory pattern, with every field present.
 */
function buildMaisEvidenceObj(evidence, timestamp) {
    return {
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
}

/**
 * @owner mais_ops_docs_one
 * The live or archived entry that already holds this lesson (same trigger and rule), or undefined.
 */
function findLesson(entries, key) {
    return entries.find(entry => entryLessonKey(entry) === key);
}

/**
 * @owner mais_ops_docs_one
 * Write entry to frameworkMemory (knowledge base).
 * The lesson is trigger + decision_rule; details is optional context.
 */
function writeFrameworkMemory(root, details, trigger, decisionRule, evidence) {
    const config = CONFIG.memoryTypes.framework;

    const gate = validateLesson(trigger, decisionRule, details);
    if (!gate.valid) {
        return { success: true, rejected: true, reason: gate.reason };
    }

    const template = loadTemplate(root, config.templatePath);

    let memory = loadMemory(root, config.memoryPath);
    if (!memory) {
        memory = template ? JSON.parse(JSON.stringify(template)) : {
            knowledge_base: { version: '1.0', entries: [] }
        };
    }

    if (!memory.knowledge_base) memory.knowledge_base = { version: '1.0', entries: [] };
    if (!memory.knowledge_base.entries) memory.knowledge_base.entries = [];

    const archivedEntries = loadFrameworkArchive(root, config).knowledge_base.entries;
    const knownEntries = memory.knowledge_base.entries.concat(archivedEntries);
    const key = lessonKey(trigger, decisionRule);
    const existing = findLesson(knownEntries, key);
    if (existing) {
        return { success: true, duplicate: true, entry_id: existing.id };
    }

    const timestamp = generateTimestamp();
    // Archived entries keep their ID, so a new one must not reuse it
    const entryId = nextEntryId(config.idPrefix, knownEntries);
    const evidenceObj = buildFrameworkEvidenceObj(evidence, timestamp);

    const entry = {
        id: entryId,
        timestamp,
        details: sanitizeField(gate.details),
        trigger: sanitizeField(trigger),
        decision_rule: sanitizeField(decisionRule),
        evidence: evidenceObj
    };

    memory.knowledge_base.entries.push(entry);

    let compactResult = null;
    if (memory.knowledge_base.entries.length >= CONFIG.maxEntries) {
        compactResult = compactFrameworkMemory(root, memory, config);
    }

    saveMemory(root, config.memoryPath, memory);

    return { success: true, entry_id: entryId, compaction: compactResult };
}

// ============================================================================
// MAIS Memory Operations (OPERATIONAL)
// ============================================================================

/**
 * @owner mais_ops_docs_one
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

function validateMaisPatternType(patternType) {
    if (patternType !== 'positive' && patternType !== 'negative') {
        console.error('ERROR: patternType must be "positive" or "negative"');
        return false;
    }
    return true;
}

function ensureMaisBehaviorsStructure(memory) {
    if (!memory.behaviors) memory.behaviors = { version: '2.0', sections: {} };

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

    const defaultSections = ['identity', 'framework', 'technical', 'language', 'legacy'];
    for (const sec of defaultSections) {
        if (!memory.behaviors.sections[sec]) {
            memory.behaviors.sections[sec] = { positive: [], negative: [] };
        }
    }
}

function validateMaisSection(targetSection) {
    const defaultSections = ['identity', 'framework', 'technical', 'language', 'legacy'];
    if (!defaultSections.includes(targetSection)) {
        console.error(`ERROR: Invalid section "${targetSection}". Valid: ${defaultSections.join(', ')}`);
        return false;
    }
    return true;
}

/**
 * @owner mais_ops_docs_one
 * Write pattern to maisMemory (behavior patterns)
 */
function writeMaisMemory(root, patternType, details, trigger, decisionRule, evidence, section = null) {
    const config = CONFIG.memoryTypes.mais;
    const template = loadTemplate(root, config.templatePath);

    if (!validateMaisPatternType(patternType)) {
        return { success: false, reason: 'invalid_pattern_type' };
    }

    const gate = validateLesson(trigger, decisionRule, details);
    if (!gate.valid) {
        return { success: true, rejected: true, reason: gate.reason };
    }

    let memory = loadMemory(root, config.memoryPath);
    if (!memory) {
        memory = template ? JSON.parse(JSON.stringify(template)) : {
            behaviors: { version: '2.0', sections: {} }
        };
    }

    ensureMaisBehaviorsStructure(memory);

    const entryPreview = { id: '', details, trigger, source: evidence?.source_file || '' };
    const targetSection = section || categorizeMaisEntry(entryPreview);

    if (!validateMaisSection(targetSection)) {
        return { success: false, reason: 'invalid_section' };
    }

    const timestamp = generateTimestamp();
    const prefix = patternType === 'positive' ? config.idPrefix.positive : config.idPrefix.negative;
    const targetArray = memory.behaviors.sections[targetSection][patternType];
    // IDs are unique across sections, not per section
    const allPatterns = listMaisPatterns(memory);
    const livePatterns = allPatterns.positive.concat(allPatterns.negative);
    const archivedPatterns = loadMaisArchive(root, config).archive.entries;
    const key = lessonKey(trigger, decisionRule);
    const existing = findLesson(livePatterns.concat(archivedPatterns), key);
    if (existing) {
        return { success: true, duplicate: true, pattern_id: existing.id };
    }
    const samePrefixPatterns = patternType === 'positive' ? allPatterns.positive : allPatterns.negative;
    // Archived patterns keep their ID, so a new one must not reuse it
    const knownPatterns = samePrefixPatterns.concat(archivedPatterns);
    const entryId = nextEntryId(prefix, knownPatterns);

    const evidenceObj = buildMaisEvidenceObj(evidence, timestamp);

    const pattern = {
        id: entryId,
        timestamp,
        details: sanitizeField(gate.details),
        trigger: sanitizeField(trigger),
        decision_rule: sanitizeField(decisionRule),
        evidence: evidenceObj
    };

    targetArray.push(pattern);
    saveMemory(root, config.memoryPath, memory);

    const compactResult = compactMaisMemory(root, memory, config);

    return { success: true, pattern_id: entryId, pattern_type: patternType, section: targetSection, compaction: compactResult };
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
    writeAgentMemory,
    writeFrameworkMemory,
    categorizeMaisEntry,
    writeMaisMemory
};
