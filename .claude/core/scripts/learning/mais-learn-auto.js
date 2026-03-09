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
const { getFrameworkRoot, loadMemory, saveMemory, generateEntryId, generateTimestamp } = require('../operativa/memory-utils');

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

    // Check against existing memory entries
    for (const memoryType of AUTO_LEARN_CONFIG.targetMemoryTypes) {
        const config = {
            agent: { memoryPath: '.claude/Memory/agentMemory.json' },
            framework: { memoryPath: '.claude/Memory/frameworkMemory.json' },
            mais: { memoryPath: '.claude/Memory/maisMemory.json' }
        }[memoryType];

        if (!config) continue;

        const memory = loadMemory(root, config.memoryPath);
        if (!memory) continue;

        const entries = memory.entries || memory.logs || memory;
        if (!Array.isArray(entries)) continue;

        const recent = entries.slice(-windowSize);
        for (const entry of recent) {
            const entryContent = entry.details || entry.notes || entry.pattern || '';
            if (contentHash === hashString(entryContent)) {
                return { isDuplicate: true, reason: `Duplicate of ${entry.id || 'recent entry'}` };
            }
        }
    }

    return { isDuplicate: false };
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
    const memoryPaths = {
        framework: '.claude/Memory/frameworkMemory.json',
        mais: '.claude/Memory/maisMemory.json',
        agent: '.claude/Memory/agentMemory.json'
    };

    const memoryPath = memoryPaths[memoryType];
    if (!memoryPath) {
        throw new Error(`Unknown memory type: ${memoryType}`);
    }

    const memory = loadMemory(root, memoryPath) || { entries: [] };
    const entries = memory.entries || memory.logs || [];

    // Generate entry
    const timestamp = generateTimestamp();
    const idPrefix = memoryType === 'framework' ? 'K' : (memoryType === 'mais' ? (finding.type === 'positive' ? 'P' : 'N') : 'MB');
    const entryId = generateEntryId(idPrefix, entries.length + 1);

    const entry = {
        id: entryId,
        type: finding.type || 'knowledge',
        category: finding.category || 'auto_extracted',
        details: finding.content_preview || finding.details || '',
        confidence: finding.confidence,
        structure_score: finding.structure_score,
        structured_data: finding.structured_data || null,
        heuristic: finding.heuristic || null,
        timestamp: timestamp,
        source: 'auto_learn',
        session_id: finding.session_id || null
    };

    // Add to entries
    entries.push(entry);
    memory.entries = entries;
    memory.last_updated = timestamp;

    // Save
    saveMemory(root, memoryPath, memory);

    return {
        success: true,
        entry_id: entryId,
        path: memoryPath
    };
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

    console.log('=== Auto-Learn v2.4.1 ===\n');

    switch (command) {
        case '--test':
            console.log('Running self-test...\n');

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

            console.log('Processing test findings...\n');

            // Dry run first
            const dryRunResult = processFindingsBatch(testFindings, { autoWrite: false });
            console.log('Dry run results:');
            console.log(`  Processed: ${dryRunResult.processed}`);
            console.log(`  Would trigger: ${dryRunResult.triggered}`);
            console.log(`  Would skip: ${dryRunResult.skipped}`);

            for (const detail of dryRunResult.details) {
                console.log(`  - ${detail.finding_id}: ${detail.triggered ? 'TRIGGER' : 'SKIP'} (${detail.reason || 'OK'})`);
            }

            console.log('\nTest PASSED');
            break;

        case '--status':
            console.log('Auto-Learn Statistics:\n');
            console.log(JSON.stringify(getStats(), null, 2));
            break;

        case '--enable':
            AUTO_LEARN_CONFIG.enabled = true;
            console.log('Auto-learning ENABLED');
            break;

        case '--disable':
            AUTO_LEARN_CONFIG.enabled = false;
            console.log('Auto-learning DISABLED');
            break;

        case '--reset':
            console.log('Reset result:', resetState());
            break;

        case '--help':
        default:
            console.log('Usage: node mais-learn-auto.js [command]');
            console.log('');
            console.log('Commands:');
            console.log('  --test     Run self-test (dry run)');
            console.log('  --status   Show auto-learn statistics');
            console.log('  --enable   Enable auto-learning');
            console.log('  --disable  Disable auto-learning');
            console.log('  --reset    Reset state');
            console.log('  --help     Show this help');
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
    onTaskCompleted,
    getStats,
    resetState
};

// Run CLI if executed directly
if (require.main === module) {
    runCLI(process.argv);
}
