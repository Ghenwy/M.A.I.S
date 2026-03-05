#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Memory Bank Writer - MAIS+ Framework v10.3.2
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

'use strict';

// ============================================================================
// Sub-module imports
// ============================================================================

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
    getFrameworkRoot,
    checkMissingRefs,
    generateEntryId,
    generateCompactId,
    loadTemplate,
    loadMemory,
    saveMemory
} = require('./memory-utils');

const {
    compactMemory,
    compactFrameworkMemory,
    checkTimeBasedCompaction,
    generateExpandedSummary,
    generateFrameworkSummary
} = require('./memory-compaction');

const {
    writeAgentMemory,
    writeFrameworkMemory,
    categorizeMaisEntry,
    writeMaisMemory,
    writeBatchFromAnalysis
} = require('./memory-writers');

// ============================================================================
// CLI Entry Point
// ============================================================================

function printUsage() {
    console.log(`
Memory Bank Writer - MAIS+ Framework v${CONFIG.version}

Usage: node memory-bank-writer.js <agent> <scope> <metrics> <refs> <notes>

Arguments:
  agent    Agent identifier (e.g., mais_back_one)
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
  node memory-bank-writer.js "mais_styles_one" "ui/audit" "status:ok,a11y:95" "ui-report.yaml" "Accessibility audit passed"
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

// ============================================================================
// Exports (facade re-exports)
// ============================================================================

module.exports = {
    writeAgentMemory,
    writeFrameworkMemory,
    writeMaisMemory,
    writeBatchFromAnalysis,
    compactMemory,
    compactFrameworkMemory,
    checkTimeBasedCompaction,
    generateExpandedSummary,
    generateFrameworkSummary,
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
