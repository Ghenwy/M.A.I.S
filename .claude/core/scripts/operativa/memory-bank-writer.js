#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Memory Bank Writer - MAIS+ Framework
 *
 * Writes entries to the three-tier memory system using templates.
 * Modes: --agent (default), --framework, --mais --type positive|negative
 *
 * Usage: node memory-bank-writer.js [mode] <agent> <scope> <metrics> <refs> <notes>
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
    loadTemplate,
    loadMemory,
    saveMemory
} = require('./memory-utils');
const logger = require('../../utils/logger');

const {
    compactMemory,
    compactFrameworkMemory,
    generateExpandedSummary
} = require('./memory-compaction');

const {
    writeAgentMemory,
    writeFrameworkMemory,
    writeMaisMemory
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
                Positionals: "" <trigger> <decision_rule> "" <details>
  --mais        Write to maisMemory (behavior patterns, requires --type positive|negative)
                Positionals: "" <trigger> <decision_rule> "" <details>
                Optional: --section identity|framework|technical|language|legacy

  The lesson is <trigger> (when it applies, 3+ chars) and <decision_rule>
  (what to do, 15+ chars). <details> is optional context, cut to 200 chars.
  The same trigger and rule already stored, live or archived, is a duplicate.

Output:
  One JSON line on stdout: {"status":"written|duplicate|rejected|error", ...}
  Exit 0 for written and duplicate. Exit 1 for rejected (quality gate) and error.

Examples:
  node memory-bank-writer.js "mais_styles" "ui/audit" "status:ok,a11y:95" "ui-report.yaml" "Accessibility audit passed"
  node memory-bank-writer.js --framework "" "state in React components" "Use hooks for component state, not classes" "" "Decided while porting the dashboard"
  node memory-bank-writer.js --mais --type negative "" "logging in core scripts" "Never use console.log in core; use the pino logger" "" "User correction"
`);
}

/**
 * @owner mais_ops_docs_one
 * Split argv into mode flags and the five positional arguments.
 */
function parseCliArgs(args) {
    const parsed = { mode: 'agent', patternType: null, section: null, positional: [] };
    for (let index = 0; index < args.length; index++) {
        const arg = args[index];
        if (arg === '--agent' || arg === '--framework' || arg === '--mais') {
            parsed.mode = arg.slice(2);
        } else if (arg === '--type') {
            index += 1;
            parsed.patternType = args[index] || null;
        } else if (arg === '--section') {
            index += 1;
            parsed.section = args[index] || null;
        } else {
            parsed.positional.push(arg);
        }
    }
    return parsed;
}

/**
 * @owner mais_ops_docs_one
 * Run the write for the parsed mode. Positionals keep the documented order:
 * agent mode:           <agent> <scope> <metrics> <refs> <notes>
 * framework/mais mode:  <unused> <trigger> <decision_rule> <unused> <details>
 */
function runWrite(root, parsed) {
    const [first, second, third, fourth, fifth] = parsed.positional;
    if (parsed.mode === 'framework') {
        const evidence = { script: 'memory-bank-writer' };
        return writeFrameworkMemory(root, fifth, second, third, evidence);
    }
    if (parsed.mode === 'mais') {
        const evidence = { learning: fifth };
        return writeMaisMemory(root, parsed.patternType, fifth, second, third, evidence, parsed.section);
    }
    return writeAgentMemory(root, first, second, third, fourth, fifth);
}

/**
 * @owner mais_ops_docs_one
 * Map a writer result to the CLI contract: one JSON line on stdout and an exit code.
 * written and duplicate exit 0; rejected and error exit 1, so a caller cannot
 * mistake a discarded entry for a saved one.
 */
function buildCliOutcome(mode, result) {
    const target = CONFIG.memoryTypes[mode].memoryPath;
    if (!result || result.success === false) {
        return { exitCode: 1, payload: { status: 'error', mode, target, reason: result?.reason || 'write_failed' } };
    }
    if (result.rejected) {
        return { exitCode: 1, payload: { status: 'rejected', mode, target, reason: result.reason } };
    }
    const entryId = result.entry_id || result.pattern_id;
    if (result.duplicate) {
        return { exitCode: 0, payload: { status: 'duplicate', mode, target, entry_id: entryId } };
    }
    const payload = { status: 'written', mode, target, entry_id: entryId };
    if (result.section) payload.section = result.section;
    if (result.compaction?.compacted) payload.compaction = result.compaction;
    return { exitCode: 0, payload };
}

function main() {
    const args = process.argv.slice(2);

    if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
        printUsage();
        process.exit(0);
    }

    const parsed = parseCliArgs(args);

    if (parsed.positional.length < 5) {
        logger.error('ERROR: Missing required arguments');
        printUsage();
        process.exit(1);
    }

    if (parsed.mode === 'mais' && parsed.patternType !== 'positive' && parsed.patternType !== 'negative') {
        const payload = { status: 'error', mode: 'mais', reason: '--mais requires --type positive|negative' };
        process.stdout.write(`${JSON.stringify(payload)}\n`);
        process.exit(1);
    }

    const root = getFrameworkRoot();
    const result = runWrite(root, parsed);
    const outcome = buildCliOutcome(parsed.mode, result);

    // stdout carries only the JSON result (inter-process contract). The reason for a
    // rejection travels in the payload: the shared logger also writes to stdout.
    process.stdout.write(`${JSON.stringify(outcome.payload)}\n`);
    process.exit(outcome.exitCode);
}

// ============================================================================
// Exports (facade re-exports)
// ============================================================================

module.exports = {
    writeAgentMemory,
    writeFrameworkMemory,
    writeMaisMemory,
    compactMemory,
    compactFrameworkMemory,
    generateExpandedSummary,
    generateTimestamp,
    generateEntryId,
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
        logger.error(`[ERROR] ${error.message}`);
        process.exit(1);
    }
}
