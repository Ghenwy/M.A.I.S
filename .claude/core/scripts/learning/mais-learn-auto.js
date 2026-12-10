'use strict';
/**
 * @owner mais_ops_docs_one
 * Auto-Learning Trigger - MAIS+ Framework v10.3.2
 *
 * Automatically triggers /mais-learn for high-confidence structured findings.
 * Integrates with TaskCompleted event hooks.
 *
 * @author MAIS+ Framework
 * @version 2.4.1
 */

const fs = require('fs');
const path = require('path');
const { getFrameworkRoot, loadMemory, checkStructureRequirements } = require('../operativa/memory-utils');
const { writeFrameworkMemory, writeMaisMemory } = require('../operativa/memory-writers');
const { listFrameworkMemoryEntries, listMaisPatterns } = require('../shared/memory-normalizers');

// ============================================================================
// Configuration
// ============================================================================

const AUTO_LEARN_CONFIG = {
    // Minimum confidence to trigger auto-learning
    minConfidence: 0.9,
    // Minimum structure_score to trigger (1-4 scale)
    minStructureScore: 3,
    // Max duplicates to check in history
    duplicateCheckWindow: 10,
    // Auto-write to memory (false = dry run)
    autoWrite: true,
    // Memory types to write to
    targetMemoryTypes: ['framework', 'mais'],
    // Enable/disable auto-learning globally
    enabled: true,
    // Log auto-learn events
    logEvents: true,
    // Event log path
    eventLogPath: '.claude/Memory/auto-learn-events.json',
    version: '2.4.1'
};

// ============================================================================
// State Management
// ============================================================================

let autoLearnState = {
    lastCheck: null,
    processedFindings: [],
    triggeredCount: 0,
    skippedCount: 0
};

// ============================================================================
// Core Functions
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Check if auto-learning should be triggered for a finding
 */
function shouldAutoExtract(finding, options = {}) {
    const config = { ...AUTO_LEARN_CONFIG, ...options };

    // Check if enabled
    if (!config.enabled) {
        return { trigger: false, reason: 'Auto-learning disabled' };
    }

    // Check confidence threshold
    const confidence = finding.confidence ?? 0;
    if (confidence < config.minConfidence) {
        return {
            trigger: false,
            reason: `Confidence ${confidence} below threshold ${config.minConfidence}`
        };
    }

    // Check structure_score threshold
    const structureScore = finding.structure_score ?? 0;
    if (structureScore < config.minStructureScore) {
        return {
            trigger: false,
            reason: `Structure score ${structureScore} below threshold ${config.minStructureScore}`
        };
    }

    // Check for duplicate
    const duplicate = isDuplicate(finding, config.duplicateCheckWindow);
    if (duplicate.isDuplicate) {
        return {
            trigger: false,
            reason: `Duplicate: ${duplicate.reason}`
        };
    }

    // Check for minimum structured data
    if (!finding.structured_data && !hasStructuredContent(finding)) {
        return {
            trigger: false,
            reason: 'Missing structured_data and no structure indicators in content'
        };
    }

    return { trigger: true };
}

/**
 * @owner mais_ops_docs_one
 * Check if content has structural indicators (WHY/HOW/WHAT)
 */
function hasStructuredContent(finding) {
    const content = finding.content_preview || finding.details || finding.notes || '';
    if (!content || content.length < 30) return false;

    // Must have at least 2 structural indicators
    const indicators = [
        /(?:porque|because|ya que|since|dado que)/i,  // WHY
        /(?:decisión|decision|decidido|elegido)/i,    // WHAT
        /(?:cuando|when|en caso de|si)/i,             // WHEN
        /(?:usando|using|implementando|via)/i,        // HOW
        /(?:para|to|con el fin de)/i                  // PURPOSE
    ];

    let matchCount = 0;
    for (const indicator of indicators) {
        if (indicator.test(content)) matchCount++;
    }

    return matchCount >= 2;
}

/**
 * @owner mais_ops_docs_one
 * Check if finding is duplicate of recent entries
 */
function isDuplicate(finding, windowSize = 10) {
    const root = getFrameworkRoot();
    const contentHash = generateContentHashSimple(finding);

    // Check against processed findings in this session
    for (const processed of autoLearnState.processedFindings.slice(-windowSize)) {
        if (processed.hash === contentHash) {
            return { isDuplicate: true, reason: 'Session duplicate' };
        }
    }

    // Check against existing memory entries, read through the canonical layout
    const recentEntries = listRecentEntries(root, windowSize);
    for (const entry of recentEntries) {
        const entryContent = entry.details || entry.notes || entry.pattern || '';
        if (contentHash === hashString(entryContent)) {
            return { isDuplicate: true, reason: `Duplicate of ${entry.id || 'recent entry'}` };
        }
    }

    return { isDuplicate: false };
}

/**
 * @owner mais_ops_docs_one
 * Newest entries of the knowledge and behaviour tiers (windowSize per list).
 */
function listRecentEntries(root, windowSize) {
    const framework = loadMemory(root, '.claude/Memory/frameworkMemory.json');
    const mais = loadMemory(root, '.claude/Memory/maisMemory.json');
    const knowledge = framework ? listFrameworkMemoryEntries(framework) : [];
    const patterns = mais ? listMaisPatterns(mais) : { positive: [], negative: [] };
    const recentKnowledge = knowledge.slice(-windowSize);
    const recentPositive = patterns.positive.slice(-windowSize);
    const recentNegative = patterns.negative.slice(-windowSize);
    return [...recentKnowledge, ...recentPositive, ...recentNegative];
}

/**
 * @owner mais_ops_docs_one
 * Score free text the same way the manual write path does, so hook-built
 * findings carry a measured score instead of a fixed one.
 * structure_score: how many of decision/reasoning/context/constraint appear (0-4).
 */
function scoreContent(content) {
    const text = typeof content === 'string' ? content : '';
    const structure = checkStructureRequirements(text);
    const structureScore = structure.structureScore || Object.keys(structure.foundStructure || {}).length;
    const confidenceByScore = { 4: 0.95, 3: 0.9, 2: 0.8 };
    const confidence = confidenceByScore[structureScore] || 0.6;
    return { structure_score: structureScore, confidence };
}

/**
 * @owner mais_ops_docs_one
 * Generate simple content hash
 */
function generateContentHashSimple(finding) {
    const content = finding.content_preview || finding.details || finding.notes || finding.matched_text || '';
    return hashString(content);
}

/**
 * @owner mais_ops_docs_one
 * Simple string hash
 */
function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
}

/**
 * @owner mais_ops_docs_one
 * Execute auto-learning for a finding
 */
function executeAutoLearn(finding, options = {}) {
    const config = { ...AUTO_LEARN_CONFIG, ...options };

    // Determine memory type based on finding type
    let memoryType = 'framework';
    if (finding.type === 'positive') memoryType = 'mais';
    if (finding.type === 'negative') memoryType = 'mais';

    const root = getFrameworkRoot();
    const result = {
        triggered: true,
        memory_type: memoryType,
        finding_id: finding.id || `AUTO-${Date.now()}`,
        timestamp: new Date().toISOString()
    };

    if (!config.autoWrite) {
        result.dry_run = true;
        result.message = 'Auto-write disabled (dry run)';
        return result;
    }

    // Write to memory
    try {
        const writeResult = writeToMemory(finding, memoryType, root);
        result.written = writeResult.success;
        result.entry_id = writeResult.entry_id;
        result.path = writeResult.path;
        if (writeResult.reason) result.reason = writeResult.reason;
    } catch (error) {
        result.error = error.message;
        result.written = false;
    }

    // Track processed finding
    autoLearnState.processedFindings.push({
        hash: generateContentHashSimple(finding),
        timestamp: result.timestamp,
        finding_id: result.finding_id
    });
    autoLearnState.triggeredCount++;

    // Log event
    if (config.logEvents) {
        logAutoLearnEvent(result);
    }

    return result;
}

/**
 * @owner mais_ops_docs_one
 * Write finding to appropriate memory file
 */
function writeToMemory(finding, memoryType, root) {
    const details = finding.content_preview || finding.details || '';
    const trigger = finding.heuristic || finding.category || 'auto_learn';
    const evidence = {
        session_id: finding.session_id || '',
        script: 'mais-learn-auto',
        heuristic: finding.heuristic || '',
        confidence: finding.confidence || 0
    };

    if (memoryType === 'framework') {
        const decisionRule = `Auto-captured (${finding.category || 'auto_extracted'})`;
        const result = writeFrameworkMemory(root, details, trigger, decisionRule, evidence, finding.structured_data || null);
        return toWriteOutcome(result, result.entry_id, '.claude/Memory/frameworkMemory.json');
    }

    if (memoryType === 'mais') {
        const patternType = finding.type === 'negative' ? 'negative' : 'positive';
        const decisionRule = `Auto-captured (${finding.category || patternType})`;
        const result = writeMaisMemory(root, patternType, details, trigger, decisionRule, evidence);
        return toWriteOutcome(result, result.pattern_id, '.claude/Memory/maisMemory.json');
    }

    throw new Error(`Unknown memory type: ${memoryType}`);
}

/**
 * @owner mais_ops_docs_one
 * A rejected or duplicate write is not a written entry.
 */
function toWriteOutcome(result, entryId, memoryPath) {
    const written = Boolean(result.success && entryId && !result.rejected && !result.duplicate);
    const outcome = { success: written, entry_id: entryId || null, path: memoryPath };
    if (result.rejected) outcome.reason = result.reason;
    if (result.duplicate) outcome.reason = 'duplicate';
    return outcome;
}

/**
 * @owner mais_ops_docs_one
 * Log auto-learn event for audit
 */
function logAutoLearnEvent(event) {
    const root = getFrameworkRoot();
    const logPath = path.join(root, AUTO_LEARN_CONFIG.eventLogPath);
    const dir = path.dirname(logPath);

    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    let events = [];
    if (fs.existsSync(logPath)) {
        try {
            events = JSON.parse(fs.readFileSync(logPath, 'utf8'));
        } catch (e) {
            events = [];
        }
    }

    events.push({
        ...event,
        logged_at: new Date().toISOString()
    });

    // Keep last 100 events
    if (events.length > 100) {
        events = events.slice(-100);
    }

    fs.writeFileSync(logPath, JSON.stringify(events, null, 2), 'utf8');
}

/**
 * @owner mais_ops_docs_one
 * Process a batch of findings, auto-extracting high-quality ones
 */
function processFindingsBatch(findings, options = {}) {
    const results = {
        processed: findings.length,
        triggered: 0,
        skipped: 0,
        details: []
    };

    for (const finding of findings) {
        const check = shouldAutoExtract(finding, options);

        if (check.trigger) {
            const result = executeAutoLearn(finding, options);
            results.triggered++;
            results.details.push(result);
        } else {
            results.skipped++;
            results.details.push({
                triggered: false,
                finding_id: finding.id,
                reason: check.reason
            });
        }
    }

    autoLearnState.lastCheck = new Date().toISOString();

    return results;
}

/**
 * @owner mais_ops_docs_one
 * Get auto-learn statistics
 */
function getStats() {
    return {
        ...autoLearnState,
        config: {
            enabled: AUTO_LEARN_CONFIG.enabled,
            minConfidence: AUTO_LEARN_CONFIG.minConfidence,
            minStructureScore: AUTO_LEARN_CONFIG.minStructureScore
        }
    };
}

/**
 * @owner mais_ops_docs_one
 * Reset state (for testing)
 */
function resetState() {
    autoLearnState = {
        lastCheck: null,
        processedFindings: [],
        triggeredCount: 0,
        skippedCount: 0
    };
    return { reset: true };
}

// ============================================================================
// Hook Integration
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Hook handler for TaskCompleted events
 * Usage: Call this from notification hooks or session-end handlers
 */
function onTaskCompleted(findings, context = {}) {
    if (!AUTO_LEARN_CONFIG.enabled) {
        return { enabled: false };
    }

    return processFindingsBatch(findings, context);
}

// ============================================================================
// CLI Interface
// ============================================================================

function runCLI(args) {
    const command = args[2] || '--help';



    switch (command) {
        case '--test':


            // Reset state
            resetState();

            // Create test findings
            const testFindings = [
                {
                    id: 'FIND-001',
                    type: 'knowledge',
                    category: 'architecture',
                    content_preview: 'Decisión: usar Clean Architecture porque es más mantenible y escalable para proyectos enterprise',
                    confidence: 0.95,
                    structure_score: 4,
                    structured_data: { decision: 'Clean Architecture', reason: 'mantenible y escalable' }
                },
                {
                    id: 'FIND-002',
                    type: 'knowledge',
                    content_preview: 'Summary: Session completed',
                    confidence: 0.5,
                    structure_score: 1
                },
                {
                    id: 'FIND-003',
                    type: 'positive',
                    category: 'success',
                    content_preview: 'Tests passing after refactor porque se aislaron las dependencias correctamente',
                    confidence: 0.92,
                    structure_score: 3
                }
            ];



            // Dry run first
            const dryRunResult = processFindingsBatch(testFindings, { autoWrite: false });





            for (const detail of dryRunResult.details) {

            }


            break;

        case '--status':


            break;

        case '--enable':
            AUTO_LEARN_CONFIG.enabled = true;

            break;

        case '--disable':
            AUTO_LEARN_CONFIG.enabled = false;

            break;

        case '--reset':

            break;

        case '--help':
        default:









            break;
    }
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
    AUTO_LEARN_CONFIG,
    shouldAutoExtract,
    executeAutoLearn,
    processFindingsBatch,
    scoreContent,
    onTaskCompleted,
    getStats,
    resetState
};

// Run CLI if executed directly
if (require.main === module) {
    runCLI(process.argv);
}
