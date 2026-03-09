'use strict';
/**
 * @owner mais_ops_docs_one
 * Memory Writers - MAIS+ Framework v10.3.2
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
    sha256,
    generateContentHash,
    generateEntryHash,
    generateLogId,
    sanitizeField,
    normalizeScope,
    parseMetrics,
    parseRefs,
    checkMissingRefs,
    generateEntryId,
    loadTemplate,
    loadMemory,
    saveMemory,
    // NEW v2.3.0 - Quality gates
    validateEntryQuality,
    deduplicateEntries,
} = require('./memory-utils');

const {
    compactMemory,
    compactFrameworkMemory,
    checkTimeBasedCompaction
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

    // NOTE: B-005 FIX - Removed duplicate root fields (see testremoto.md)
    // Entries belong in memory_bank.entries[] only, NOT in root object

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

function checkFrameworkDuplicate(memory, details) {
    const detailsHash = sha256(sanitizeField(details));
    return memory.knowledge_base.entries.some(e => sha256(e.details) === detailsHash);
}

/**
 * @owner mais_ops_docs_one
 * Write entry to frameworkMemory (knowledge base)
 * v2.4.0 - Now supports structured data with WHY/HOW/CONTEXT
 */
function writeFrameworkMemory(root, details, trigger, decisionRule, evidence, structuredData = null) {
    const config = CONFIG.memoryTypes.framework;

    // QUALITY GATE v2.4.0 - Reject low-value entries, require structure
    const qualityCheck = validateEntryQuality(details);
    if (!qualityCheck.valid) {
        console.log(`SKIP: Entry rejected - ${qualityCheck.reason}`);
        return { success: true, rejected: true, reason: qualityCheck.reason };
    }

    // Use truncated version if needed
    const finalDetails = qualityCheck.truncated || details;

    const template = loadTemplate(root, config.templatePath);

    let memory = loadMemory(root, config.memoryPath);
    if (!memory) {
        memory = template ? JSON.parse(JSON.stringify(template)) : {
            knowledge_base: { version: '1.0', entries: [] }
        };
    }

    if (!memory.knowledge_base) memory.knowledge_base = { version: '1.0', entries: [] };
    if (!memory.knowledge_base.entries) memory.knowledge_base.entries = [];

    const timestamp = generateTimestamp();
    const entryId = generateEntryId(config.idPrefix, memory.knowledge_base.entries.length + 1);
    const evidenceObj = buildFrameworkEvidenceObj(evidence, timestamp);

    // v2.4.0 - Build structured entry with WHY/HOW/CONTEXT when available
    const entry = {
        id: entryId,
        timestamp,
        details: sanitizeField(finalDetails),
        trigger: sanitizeField(trigger),
        decision_rule: sanitizeField(decisionRule),
        evidence: evidenceObj
    };

    // v2.4.0 - Add structured data if provided (from session analysis)
    if (structuredData) {
        entry.structured = {
            decision: structuredData.decision || null,
            reason: structuredData.reason || null,
            context: structuredData.context || null,
            structure_score: qualityCheck.structure_score || 0,
            structure_types: qualityCheck.structured || {}
        };
        // Log structured capture
        console.log(`INFO: Structured knowledge captured (score: ${qualityCheck.structure_score})`);
    } else if (qualityCheck.structured && Object.keys(qualityCheck.structured).length > 0) {
        // v2.4.0 - Add structure metadata even without explicit structuredData
        entry.structured = {
            structure_score: qualityCheck.structure_score,
            structure_types: qualityCheck.structured
        };
    }

    // Enhanced duplicate check
    const dupCheck = deduplicateEntries(memory.knowledge_base.entries, entry);
    if (dupCheck.isDuplicate || checkFrameworkDuplicate(memory, finalDetails)) {
        console.log('WARN: Duplicate frameworkMemory entry detected. Skipping.');
        return { success: true, duplicate: true };
    }

    memory.knowledge_base.entries.push(entry);

    let compactResult = null;
    if (memory.knowledge_base.entries.length >= CONFIG.maxEntries) {
        compactResult = compactFrameworkMemory(root, memory, config);
    } else {
        const timeCheck = checkTimeBasedCompaction(memory, config);
        if (timeCheck.compacted) {
            console.log('INFO: Time-based compaction triggered (' + timeCheck.reason + ')');
            compactResult = compactFrameworkMemory(root, memory, config);
        }
    }

    saveMemory(root, config.memoryPath, memory);
    console.log(`INFO: frameworkMemory entry written: ${entryId}`);
    return { success: true, entry_id: entryId, compaction: compactResult, structured: !!structuredData };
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

    if (memory.behaviors.version === '1.0' && memory.behaviors.positive) {
        console.log('INFO: maisMemory v1.0 detected, run migration script');
        if (!memory.behaviors.positive) memory.behaviors.positive = [];
        if (!memory.behaviors.negative) memory.behaviors.negative = [];
    }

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
    const entryId = generateEntryId(prefix, targetArray.length + 1);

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

    const detailsHash = sha256(sanitizeField(details));
    const isDuplicate = targetArray.some(p => sha256(p.details || p.pattern || '') === detailsHash);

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
 * @owner mais_ops_docs_one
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
// Exports
// ============================================================================

module.exports = {
    writeAgentMemory,
    writeFrameworkMemory,
    categorizeMaisEntry,
    writeMaisMemory,
    writeBatchFromAnalysis
};
