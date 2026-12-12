#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Framework - Pattern Extractor
 *
 * Extracts error patterns from self-correction sessions for learning.
 *
 * Usage:
 *   node pattern-extractor.js --session <session_file>
 *   node pattern-extractor.js --all
 *   node pattern-extractor.js --from-memory
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson, writeJson } = require('../shared/file-utils');

// --from-session is how the PreCompact hook runs this script, and Claude Code
// takes a PreCompact hook's stdout as compaction instructions. Log lines must
// go to the log file only, so the shared logger is silenced before it loads.
if (process.argv.includes('--from-session')) {
  process.env.MAIS_SILENT_LOGGER = 'true';
}
const logger = require('../../utils/logger');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const EXECUTOR_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/executor_memory.json');
const SESSIONS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/sessions');

// Parse args
const args = process.argv.slice(2);
const sessionIndex = args.indexOf('--session');
const sessionFile = sessionIndex !== -1 && args[sessionIndex + 1] ? args[sessionIndex + 1] : null;
const extractAll = args.includes('--all');
const fromMemory = args.includes('--from-memory');
const fromSession = args.includes('--from-session'); // NEW: Auto-detect current Claude session
const dryRun = args.includes('--dry-run');
const verbose = args.includes('--verbose');

/**
 * @owner mais_tech_one
 * Generate a pattern ID from error signature
 */
function generatePatternId(errorType, signature) {
  const hash = crypto.createHash('md5').update(signature).digest('hex').substring(0, 8);
  return `FP-${errorType}-${hash}`.toUpperCase();
}

/**
 * @owner mais_tech_one
 * Normalize error message for pattern matching
 */
function normalizeSignature(errorType, message) {
  // Replace numbers with N
  let normalized = message.substring(0, 50);
  normalized = normalized.replace(/\d+/g, 'N');
  // Replace specific paths with generic
  normalized = normalized.replace(/\/[\w\/\-\.]+/g, '/PATH');
  normalized = normalized.replace(/[a-zA-Z]:\\[\w\\\-\.]+/g, 'PATH');
  return `${errorType}:${normalized}`;
}

/**
 * @owner mais_tech_one
 * Extract subphase type from subphase_id
 */
function extractSubphaseType(subphaseId) {
  if (!subphaseId) return 'unknown';
  const match = subphaseId.match(/SP-(\w+)-/);
  return match ? match[1].toLowerCase() : 'unknown';
}

/**
 * @owner mais_tech_one
 * Detect error type from content
 */
function detectErrorType(content) {
  const lower = content.toLowerCase();
  if (lower.includes('syntax') || lower.includes('parse')) return 'SYNTAX';
  if (lower.includes('type') || lower.includes('typeerror')) return 'TYPE';
  if (lower.includes('reference') || lower.includes('undefined')) return 'REFERENCE';
  if (lower.includes('timeout') || lower.includes('etimedout')) return 'TIMEOUT';
  if (lower.includes('permission') || lower.includes('eacces')) return 'PERMISSION';
  if (lower.includes('not found') || lower.includes('enoent')) return 'ENOENT';
  if (lower.includes('contract') || lower.includes('validation')) return 'CONTRACT';
  if (lower.includes('rate limit') || lower.includes('429')) return 'RATE_LIMIT';
  return 'RUNTIME';
}

/**
 * @owner mais_tech_one
 * Extract patterns from a single session
 */
function extractPatternsFromSession(session) {
  const patterns = [];

  if (!session.errors_encountered || session.errors_encountered.length === 0) {
    return patterns;
  }

  for (const error of session.errors_encountered) {
    const signature = normalizeSignature(error.type, error.message);
    const patternId = generatePatternId(error.type, signature);

    // Find resolution
    const resolution = findResolution(session, error);

    patterns.push({
      pattern_id: patternId,
      subphase_type: extractSubphaseType(session.task?.subphase_id),
      error_signature: signature,
      error_type: error.type,
      error_severity: error.severity || 'MEDIUM',
      occurrences: 1,
      known_fixes: resolution.success ? [resolution.description] : [],
      success_rate: resolution.success ? 1.0 : 0.0,
      auto_recoverable: resolution.success,
      first_seen: session.started_at || new Date().toISOString(),
      last_seen: session.completed_at || new Date().toISOString(),
      context: {
        stack: session.context?.stack,
        phase: session.task?.type
      }
    });
  }

  return patterns;
}

/**
 * @owner mais_tech_one
 * Find resolution for an error in session
 */
function findResolution(session, error) {
  if (!session.corrections_applied || session.corrections_applied.length === 0) {
    return { success: false, description: null };
  }

  // Find correction for this error
  const correction = session.corrections_applied.find(c =>
    c.error_type === error.type &&
    c.iteration >= error.first_occurrence
  );

  if (correction && correction.success) {
    return {
      success: true,
      description: correction.patch_description || 'Applied fix'
    };
  }

  return { success: false, description: null };
}

/**
 * @owner mais_tech_one
 * Merge pattern into memory
 */
function mergePattern(memory, pattern) {
  const existing = memory.failure_patterns.find(p => p.pattern_id === pattern.pattern_id);

  if (existing) {
    existing.occurrences++;
    existing.last_seen = pattern.last_seen;

    if (pattern.known_fixes.length > 0) {
      for (const fix of pattern.known_fixes) {
        if (!existing.known_fixes.includes(fix)) {
          existing.known_fixes.push(fix);
        }
      }
    }

    // Update success rate
    const totalAttempts = existing.occurrences;
    const successfulAttempts = pattern.auto_recoverable ? 1 : 0;
    existing.success_rate = ((existing.success_rate * (totalAttempts - 1)) + successfulAttempts) / totalAttempts;

    // Promote to auto_recoverable if enough success
    if (existing.occurrences >= 3 && existing.known_fixes.length >= 1 && existing.success_rate >= 0.6) {
      existing.auto_recoverable = true;
      if (verbose) logger.info(`[PROMOTE] ${pattern.pattern_id} now auto_recoverable`);
    }
  } else {
    memory.failure_patterns.push(pattern);
    memory.learning_stats.patterns_learned++;
    if (verbose) logger.info(`[NEW] ${pattern.pattern_id}: ${pattern.error_signature}`);
  }
}

/**
 * @owner mais_tech_one
 * Parse a single JSONL entry for errors and corrections
 */
function parseSessionEntry(line, errors, corrections) {
  let entry;
  try { entry = JSON.parse(line); } catch (e) { return; }

  if (entry.type !== 'tool_result' || !entry.content) return;

  const text = typeof entry.content === 'string' ? entry.content : JSON.stringify(entry.content);

  if (text.includes('error') || text.includes('Error') || text.includes('FAIL')) {
    errors.push({
      type: detectErrorType(text),
      message: text.substring(0, 100),
      severity: text.includes('CRITICAL') ? 'CRITICAL' : 'HIGH'
    });
  }
  if (text.includes('fix') || text.includes('correct') || text.includes('PASS')) {
    corrections.push({ type: 'AUTO_FIX', description: 'Automatic correction applied' });
  }
}

/**
 * @owner mais_tech_one
 * Extract patterns from current Claude Code session file (JSONL)
 * Returns a pseudo-session object or null
 */
function extractFromSessionFile() {
  const sessionFilePath = process.env.CLAUDE_SESSION_FILE;
  if (!sessionFilePath || !fs.existsSync(sessionFilePath)) {
    logger.warn('No CLAUDE_SESSION_FILE found or file does not exist');
    return null;
  }

  let content;
  try { content = fs.readFileSync(sessionFilePath, 'utf8'); } catch (e) {
    if (verbose) logger.error(`[ERROR] Could not parse session: ${e.message}`);
    return null;
  }

  const lines = content.trim().split('\n');
  const errors = [];
  const corrections = [];

  for (const line of lines) {
    parseSessionEntry(line, errors, corrections);
  }

  if (errors.length === 0) return null;

  return {
    session_id: path.basename(sessionFilePath, '.jsonl'),
    started_at: new Date(Date.now() - 60000).toISOString(),
    completed_at: new Date().toISOString(),
    errors_encountered: errors,
    corrections_applied: corrections.map((c, i) => ({
      error_type: errors[i % errors.length]?.type || 'UNKNOWN',
      iteration: 1,
      success: true,
      patch_description: c.description
    })),
    task: { subphase_id: 'SP-AUTO-01', type: 'auto' },
    context: { stack: 'unknown' }
  };
}

/**
 * @owner mais_tech_one
 * Process a single session file, merge patterns into memory
 */
function processSessionFile(file, memory, verbose) {
  try {
    const session = readJson(path.join(SESSIONS_DIR, file));
    const patterns = extractPatternsFromSession(session);
    for (const pattern of patterns) mergePattern(memory, pattern);
    return patterns.length;
  } catch (e) {
    if (verbose) logger.error(`[SKIP] ${file}: ${e.message}`);
    return null;
  }
}

/**
 * @owner mais_tech_one
 * Main extraction function
 */
function runExtraction() {
  logger.info('=== MAIS+ Pattern Extractor ===\n');

  let memory;
  try {
    memory = readJson(EXECUTOR_MEMORY_PATH);
    // Defensive init: file may exist without all required keys
    memory.failure_patterns = memory.failure_patterns || [];
    memory.sessions_analyzed = memory.sessions_analyzed || 0;
    memory.learning_stats = memory.learning_stats || { patterns_learned: 0, patterns_promoted: 0 };
  } catch (e) {
    logger.error('ERROR: Could not read executor_memory.json');
    logger.error('Creating new memory file...');
    memory = {
      sessions_analyzed: 0,
      failure_patterns: [],
      learning_stats: { patterns_learned: 0, patterns_promoted: 0 }
    };
  }

  let sessionsProcessed = 0;
  let patternsExtracted = 0;

  if (sessionFile) {
    // Single session
    const session = readJson(sessionFile);
    const patterns = extractPatternsFromSession(session);

    for (const pattern of patterns) {
      mergePattern(memory, pattern);
      patternsExtracted++;
    }
    sessionsProcessed = 1;

  } else if (fromMemory) {
    // Extract from session_history in memory
    if (memory.session_history && memory.session_history.length > 0) {
      for (const session of memory.session_history) {
        const patterns = extractPatternsFromSession(session);
        for (const pattern of patterns) {
          mergePattern(memory, pattern);
          patternsExtracted++;
        }
      }
      sessionsProcessed = memory.session_history.length;
    }

  } else if (fromSession) {
    const result = extractFromSessionFile();
    if (result) {
      const patterns = extractPatternsFromSession(result);
      for (const pattern of patterns) {
        mergePattern(memory, pattern);
        patternsExtracted++;
      }
      sessionsProcessed = 1;
    }

  } else if (extractAll) {
    // Extract from all session files
    if (fs.existsSync(SESSIONS_DIR)) {
      const files = fs.readdirSync(SESSIONS_DIR).filter(f => f.endsWith('.json'));
      for (const file of files) {
        const count = processSessionFile(file, memory, verbose);
        if (count !== null) { patternsExtracted += count; sessionsProcessed++; }
      }
    }
  }

  memory.sessions_analyzed += sessionsProcessed;

  // Summary
  logger.info(`Sessions processed: ${sessionsProcessed}`);
  logger.info(`Patterns extracted: ${patternsExtracted}`);
  logger.info(`Total patterns: ${memory.failure_patterns.length}`);
  logger.info(`Auto-recoverable: ${memory.failure_patterns.filter(p => p.auto_recoverable).length}`);

  if (!dryRun) {
    writeJson(EXECUTOR_MEMORY_PATH, memory);
    logger.info('\nMemory updated.');
  } else {
    logger.info('\n[DRY RUN] No changes written.');
  }
}

// Run
runExtraction();
