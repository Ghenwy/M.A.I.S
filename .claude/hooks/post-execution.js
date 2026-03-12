#!/usr/bin/env node
/**
 * MAIS+ Framework - Post-Execution Hook
 *
 * Hook que se ejecuta después de cada sesión de ejecución para:
 * 1. Extraer patrones de error
 * 2. Actualizar executor_memory
 * 3. Sincronizar con maisMemory (cada N sesiones)
 * 4. Registrar métricas
 * 5. Enviar notificaciones Telegram (MAIS+ notification system)
 *
 * Usage:
 *   const postExecution = require('./post-execution');
 *   await postExecution(session);
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  readVersionedJsonFile,
  writeVersionedJsonFile
} = require('../core/scripts/shared/versioned-persistence');
const {
  normalizeMaisMemory,
  normalizeExecutorMemory
} = require('../core/scripts/shared/memory-normalizers');

// MAIS+ Notification integration (additive - does not modify existing logic)
// Lazy singleton: init() called once, subsequent calls are noop
let notifications = null;
let _notifInitialized = false;
try {
  notifications = require('../core/scripts/notifications/index.js');
} catch (e) {
  // Notifications module not available - no-op
}

const PROJECT_ROOT = path.resolve(__dirname, '../../');
const EXECUTOR_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/executor_memory.json');
const MAIS_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Memory/maisMemory.json');
const METRICS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/metrics/self_correction');

// Config
const SYNC_INTERVAL = 10; // Sincronizar a maisMemory cada N sesiones
const PROMOTION_THRESHOLD = 3; // Ocurrencias para promover a auto_recoverable
const MIN_CONFIDENCE = 0.7; // Confianza mínima para promover

/**
 * Main hook function
 */
async function postExecution(session) {
  if (!session || !session.session_id) {
    console.log('[HOOK] Invalid session, skipping');
    return { success: false, reason: 'invalid_session' };
  }

  console.log(`[HOOK] Post-execution for session: ${session.session_id}`);

  const results = {
    session_id: session.session_id,
    patterns_extracted: 0,
    patterns_promoted: 0,
    memory_updated: false,
    sync_performed: false,
    metrics_logged: false
  };

  try {
    // 1. Extract patterns from session
    const patterns = extractPatterns(session);
    results.patterns_extracted = patterns.length;

    // 2. Update executor_memory
    const memory = loadExecutorMemory();
    const mergeResult = mergePatterns(memory, patterns, session);
    results.patterns_promoted = mergeResult.promoted;
    saveExecutorMemory(memory);
    results.memory_updated = true;

    // 3. Check if sync needed
    const sessionsSinceSync = (memory.sessions_since_sync || 0) + 1;
    if (sessionsSinceSync >= SYNC_INTERVAL) {
      syncToMaisMemory(memory);
      memory.sessions_since_sync = 0;
      memory.last_sync_to_mais_memory = new Date().toISOString();
      results.sync_performed = true;
    } else {
      memory.sessions_since_sync = sessionsSinceSync;
    }

    // 4. Update session history
    updateSessionHistory(memory, session);
    saveExecutorMemory(memory);

    // 5. Log metrics
    logMetrics(session);
    results.metrics_logged = true;

    // 6. Send Telegram notification (ADDITIVE - after all existing logic)
    // Lazy init: only call init() once across all invocations (prevents timer leak)
    try {
      if (notifications) {
        if (!_notifInitialized) {
          await notifications.init();
          _notifInitialized = true;
        }
        const eventType = session.status === 'COMPLETED' ? 'task.completed' : 'task.failed';
        const payload = {
          agent: 'mais_executor',
          plan: (session.task && session.task.subphase_id) || 'N/A',
          branch: (session.context && session.context.branch) || 'N/A',
          duration: session.total_time_ms ? `${Math.round(session.total_time_ms / 1000)}s` : 'N/A',
          subphases: (session.task && session.task.subphase_id) || 'N/A',
          error: (session.errors_encountered && session.errors_encountered[0] && session.errors_encountered[0].message) || 'N/A',
          snapshot: 'N/A'
        };
        notifications.notify(eventType, payload);
      }
    } catch (notifErr) {
      // Notification errors are swallowed - never affect hook result
    }

    console.log(`[HOOK] Complete: ${results.patterns_extracted} patterns, ${results.patterns_promoted} promoted`);

    return { success: true, results };

  } catch (error) {
    console.error('[HOOK] Error:', error.message);
    return { success: false, reason: error.message, results };
  }
}

/**
 * Extract patterns from session errors
 */
function extractPatterns(session) {
  const patterns = [];

  if (!session.errors_encountered || session.errors_encountered.length === 0) {
    return patterns;
  }

  for (const error of session.errors_encountered) {
    const signature = normalizeSignature(error.type, error.message);
    const patternId = generatePatternId(error.type, signature);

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
 * Normalize error signature for pattern matching
 */
function normalizeSignature(type, message) {
  let normalized = (message || '').substring(0, 50);
  normalized = normalized.replace(/\d+/g, 'N');
  normalized = normalized.replace(/\/[\w\/\-\.]+/g, '/PATH');
  normalized = normalized.replace(/[a-zA-Z]:\\[\w\\\-\.]+/g, 'PATH');
  return `${type}:${normalized}`;
}

/**
 * Generate pattern ID
 */
function generatePatternId(type, signature) {
  const hash = crypto.createHash('md5').update(signature).digest('hex').substring(0, 8);
  return `FP-${type}-${hash}`.toUpperCase();
}

/**
 * Extract subphase type
 */
function extractSubphaseType(subphaseId) {
  if (!subphaseId) return 'unknown';
  const match = subphaseId.match(/SP-(\w+)-/);
  return match ? match[1].toLowerCase() : 'unknown';
}

/**
 * Find resolution for error in session
 */
function findResolution(session, error) {
  if (!session.corrections_applied || session.corrections_applied.length === 0) {
    return { success: false, description: null };
  }

  const correction = session.corrections_applied.find(c =>
    c.error_type === error.type &&
    c.iteration >= (error.first_occurrence || 1)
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
 * Load executor memory
 */
function loadExecutorMemory() {
  return normalizeExecutorMemory(readVersionedJsonFile(EXECUTOR_MEMORY_PATH, null));
}

/**
 * Save executor memory
 */
function saveExecutorMemory(memory) {
  const dir = path.dirname(EXECUTOR_MEMORY_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  writeVersionedJsonFile(EXECUTOR_MEMORY_PATH, normalizeExecutorMemory(memory), {
    schema: 'executor-memory.v1',
    producer: 'post-execution-hook'
  });
}

/**
 * Merge patterns into memory
 */
function mergePatterns(memory, patterns, session) {
  let promoted = 0;

  for (const pattern of patterns) {
    const existing = memory.failure_patterns.find(p => p.pattern_id === pattern.pattern_id);

    if (existing) {
      existing.occurrences++;
      existing.last_seen = pattern.last_seen;

      // Add new fixes
      for (const fix of pattern.known_fixes) {
        if (!existing.known_fixes.includes(fix)) {
          existing.known_fixes.push(fix);
        }
      }

      // Update success rate
      const successIncrement = pattern.auto_recoverable ? 1 : 0;
      existing.success_rate = ((existing.success_rate * (existing.occurrences - 1)) + successIncrement) / existing.occurrences;

      // Promote if thresholds met
      if (!existing.auto_recoverable &&
          existing.occurrences >= PROMOTION_THRESHOLD &&
          existing.known_fixes.length >= 1 &&
          existing.success_rate >= MIN_CONFIDENCE) {
        existing.auto_recoverable = true;
        promoted++;
        console.log(`[HOOK] Promoted pattern: ${pattern.pattern_id}`);
      }
    } else {
      memory.failure_patterns.push(pattern);
      memory.learning_stats.patterns_learned++;
    }
  }

  memory.learning_stats.patterns_promoted += promoted;
  return { promoted };
}

/**
 * Update session history
 */
function updateSessionHistory(memory, session) {
  // Keep last 100 sessions
  if (!memory.session_history) {
    memory.session_history = [];
  }

  memory.session_history.push({
    session_id: session.session_id,
    started_at: session.started_at,
    completed_at: session.completed_at,
    status: session.status,
    errors_count: (session.errors_encountered || []).length,
    corrections_count: (session.corrections_applied || []).length,
    iterations: session.iterations_count || 1
  });

  // Trim to last 100
  if (memory.session_history.length > 100) {
    memory.session_history = memory.session_history.slice(-100);
  }

  memory.sessions_analyzed++;
}

/**
 * Sync to maisMemory
 */
function syncToMaisMemory(executorMemory) {
  let maisMemory = normalizeMaisMemory(readVersionedJsonFile(MAIS_MEMORY_PATH, null));

  if (!maisMemory.learning) {
    maisMemory.learning = {};
  }

  // Extract positive patterns (successful fixes with >= PROMOTION_THRESHOLD occurrences)
  const positivePatterns = executorMemory.failure_patterns
    .filter(p => p.known_fixes && p.known_fixes.length > 0 && p.occurrences >= PROMOTION_THRESHOLD)
    .map(p => ({
      pattern: `error:${p.error_type}:${p.subphase_type}`,
      behavior: `apply_fix:${p.known_fixes[0].substring(0, 50)}`,
      confidence: Math.min(0.9, p.success_rate || (p.known_fixes.length * 0.3)),
      occurrences: p.occurrences,
      auto_recoverable: p.auto_recoverable
    }));

  // Extract escalation patterns
  const escalationPatterns = (executorMemory.escalation_history || [])
    .filter(e => e.occurrences >= 2)
    .map(e => ({
      pattern: `escalate:${e.reason}`,
      behavior: `require_manual:${e.context ? e.context.join(',') : 'any'}`,
      confidence: 0.8,
      occurrences: e.occurrences
    }));

  maisMemory.learning.self_correction = {
    last_sync: new Date().toISOString(),
    sessions_analyzed: executorMemory.sessions_analyzed || 0,
    positive_patterns: positivePatterns,
    negative_patterns: escalationPatterns,
    stats: {
      total_patterns: executorMemory.failure_patterns.length,
      auto_recoverable: executorMemory.failure_patterns.filter(p => p.auto_recoverable).length,
      positive_learned: positivePatterns.length,
      escalation_learned: escalationPatterns.length
    }
  };

  writeVersionedJsonFile(MAIS_MEMORY_PATH, normalizeMaisMemory(maisMemory), {
    schema: 'mais-memory.v1',
    producer: 'post-execution-hook'
  });
  executorMemory.learning_stats.syncs_to_mais_memory++;
  console.log('[HOOK] Synced to maisMemory');
}

/**
 * Log metrics
 */
function logMetrics(session) {
  if (!fs.existsSync(METRICS_DIR)) {
    fs.mkdirSync(METRICS_DIR, { recursive: true });
  }

  const metrics = {
    session_id: session.session_id,
    timestamp: new Date().toISOString(),
    status: session.status,
    correction_success_rate: calculateSuccessRate(session),
    first_iteration_fix: (session.corrections_applied || []).some(c => c.iteration === 1 && c.success),
    iterations_count: session.iterations_count || 1,
    escalation_triggered: session.escalation_triggered || false,
    regression_occurred: session.regression_occurred || false,
    time_to_correction_ms: session.total_time_ms || 0,
    errors_before: session.errors_before || (session.errors_encountered || []).length,
    errors_after: session.errors_after || 0,
    rollback_count: session.rollback_count || 0
  };

  const date = new Date().toISOString().split('T')[0];
  const filename = `metrics_${date}.jsonl`;
  const filepath = path.join(METRICS_DIR, filename);

  fs.appendFileSync(filepath, JSON.stringify(metrics) + '\n');
}

/**
 * Calculate success rate for session
 */
function calculateSuccessRate(session) {
  const errorsBefore = session.errors_before || (session.errors_encountered || []).length;
  const errorsAfter = session.errors_after || 0;

  if (errorsBefore === 0) return 1.0;
  return Math.max(0, (errorsBefore - errorsAfter) / errorsBefore);
}

// CLI support
if (require.main === module) {
  const args = process.argv.slice(2);
  const sessionFile = args[0];

  if (!sessionFile) {
    console.log('Usage: node post-execution.js <session_file.json>');
    console.log('       node post-execution.js --test');
    process.exit(1);
  }

  if (sessionFile === '--test') {
    // Test with mock session
    const mockSession = {
      session_id: 'TEST-SESSION-001',
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      status: 'COMPLETED',
      task: { subphase_id: 'SP-CORE-01', type: 'implement' },
      context: { stack: 'typescript' },
      errors_encountered: [
        { type: 'SYNTAX', message: 'Unexpected token at line 42', severity: 'HIGH', first_occurrence: 1 }
      ],
      corrections_applied: [
        { error_type: 'SYNTAX', iteration: 1, success: true, patch_description: 'Added missing closing bracket' }
      ],
      iterations_count: 2,
      total_time_ms: 5000
    };

    postExecution(mockSession).then(result => {
      console.log('Test result:', JSON.stringify(result, null, 2));
    });
  } else {
    const session = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
    postExecution(session).then(result => {
      console.log('Result:', JSON.stringify(result, null, 2));
    });
  }
}

module.exports = postExecution;
