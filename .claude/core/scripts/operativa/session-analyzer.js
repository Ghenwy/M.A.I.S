#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Session Analyzer - MAIS+ Framework
 *
 * Parses session JSONL files with BRUTAL heuristics to extract:
 * - Knowledge patterns (frameworkMemory)
 * - Positive behavior patterns (maisMemory positive)
 * - Negative behavior patterns (maisMemory negative)
 *
 * Output: JSON summary with line/column references for model categorization
 *
 * Usage: node session-analyzer.js <session_jsonl_path> [output_path]
 *
 * @author MAIS+ Framework
 * @version 1.0.0
 */

'use strict';

// ============================================================================
// Sub-module imports
// ============================================================================

const {
    CONFIG,
    KNOWLEDGE_HEURISTICS,
    POSITIVE_HEURISTICS,
    NEGATIVE_HEURISTICS,
    MEMORY_HEURISTICS,
} = require('./session-heuristics');

const {
    analyzeLine,
    processFindings,
    generateStats,
} = require('./session-core');

const {
    analyzeSession,
    findCurrentSessionFile,
    getClaudeProjectsDir,
    getProjectSlug,
} = require('./session-io');
const logger = require('../../utils/logger');

// ============================================================================
// CLI
// ============================================================================

function printUsage() {
    console.log(`
Session Analyzer - MAIS+ Framework v${CONFIG.version}

Parses session JSONL files with BRUTAL heuristics to extract memory patterns.

Usage: node session-analyzer.js [session_jsonl_path] [output_path]

Arguments:
  session_jsonl_path  Optional: Path to session JSONL file
                      If not provided, auto-detects current session
  output_path         Optional output file or directory (default: .claude/Framework/temp/agents/)

Auto-Detection:
  1. Uses CLAUDE_SESSION_FILE env var if set
  2. Searches in ~/.claude/projects/<slug>/, where <slug> is the full working
     directory with every non-alphanumeric character replaced by '-'
     (/home/user/app -> -home-user-app)
  3. Finds most recent .jsonl file (excludes subagent files)

Output:
  One JSON line on stdout: {"status":"ok","output_path":"...","stats":{...}}
  Tool output is read only when the tool call failed (is_error).

Environment:
  CLAUDE_SESSION_FILE  Path to a session JSONL (Claude Code does not set it)
  FRAMEWORK_ROOT       Override framework root detection

Examples:
  # Auto-detect current session
  node session-analyzer.js

  # Specific session file
  node session-analyzer.js /path/to/session.jsonl

  # With custom output
  node session-analyzer.js session.jsonl ./output/analysis.json
`);
}

async function main() {
    const args = process.argv.slice(2);

    if (args[0] === '--help' || args[0] === '-h') {
        printUsage();
        process.exit(0);
    }

    // Auto-detect session file if not provided
    let jsonlPath = args[0] || null;
    const outputPath = args[1] || null;

    if (!jsonlPath) {

        jsonlPath = findCurrentSessionFile();
        if (!jsonlPath) {
            logger.error('ERROR: Could not auto-detect session file.');
            logger.error('       Please provide a path or set CLAUDE_SESSION_FILE');
            process.exit(1);
        }
    }

    try {
        const result = await analyzeSession(jsonlPath, outputPath);
        const payload = { status: 'ok', output_path: result.outputPath, stats: result.stats };
        process.stdout.write(`${JSON.stringify(payload)}\n`);
        process.exit(0);
    } catch (error) {
        logger.error(`ERROR: ${error.message}`);
        process.exit(1);
    }
}

// Export for module usage
module.exports = {
    analyzeSession,
    analyzeLine,
    processFindings,
    generateStats,
    findCurrentSessionFile,
    getClaudeProjectsDir,
    getProjectSlug,
    KNOWLEDGE_HEURISTICS,
    POSITIVE_HEURISTICS,
    NEGATIVE_HEURISTICS,
    MEMORY_HEURISTICS,
    CONFIG
};

// Run CLI if executed directly
if (require.main === module) {
    main();
}
