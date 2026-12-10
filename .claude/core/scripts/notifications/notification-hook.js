#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Notification Hook - Lifecycle event bridge for Claude Code hooks
 *
 * Lightweight standalone script: read stdin -> config check -> render -> send -> exit.
 * Reads JSON from stdin (Claude Code hook data) to extract real context.
 * stdout is kept empty to avoid polluting Claude's context.
 *
 * Usage:
 *   node notification-hook.js <event>
 *
 * Events:
 *   session-start    -> framework.started   (SessionStart hook)
 *   session-end      -> framework.shutdown  (SessionEnd hook)
 *   subagent-start   -> agent.dispatched    (SubagentStart hook)
 *   subagent-stop    -> agent.completed     (SubagentStop hook)
 *   task-completed   -> task.completed      (TaskCompleted hook)
 *   idle             -> input.required      (Notification hook, matcher: idle_prompt)
 *   status-busy      -> (no notification)   (UserPromptSubmit: marks Claude as busy)
 *
 * Bidirectional bridge (v1.3.0):
 *   session-start: detects tmux session, stores target in state-sync.json
 *   idle: marks claude_status='idle', extracts last response from transcript, sends to Telegram
 *   status-busy: marks claude_status='busy' (no notification)
 *
 * Heartbeat: writes PID + updates heartbeat in state-sync.json on session-start.
 * Cleanup: removes PID on session-end.
 *
 * @module notification-hook
 * @version 1.3.0
 */
'use strict';

const event = process.argv[2];
if (!event) process.exit(0);

// Special events: state management only, no notification sent.
if (event === 'status-busy') {
  try {
    const { updateState } = require('./bot-ipc');
    updateState({ claude_status: 'busy' });
  } catch (_e) { /* intentional: state update must not crash hook */ }
  process.exit(0);
}

const EVENT_MAP = {
  'session-start':  'framework.started',
  'session-end':    'framework.shutdown',
  'subagent-start': 'agent.dispatched',
  'subagent-stop':  'agent.completed',
  'task-completed': 'task.completed',
  'idle':           'input.required'
};

const notifType = EVENT_MAP[event];
if (!notifType) process.exit(0);

/**
 * @owner mais_ops_docs_one
 * Read JSON from stdin (Claude Code passes hook context as JSON).
 * Returns null if stdin is a TTY or parsing fails.
 */
function readStdinJson() {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) {
      resolve(null);
      return;
    }
    let data = '';
    const timeout = setTimeout(() => resolve(null), 2000);
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => { data += chunk; });
    process.stdin.on('end', () => {
      clearTimeout(timeout);
      try {
        resolve(data.trim() ? JSON.parse(data) : null);
      } catch (e) {
        resolve(null);
      }
    });
    process.stdin.on('error', () => {
      clearTimeout(timeout);
      resolve(null);
    });
  });
}

/**
 * @owner mais_ops_docs_one
 * Map well-known agent_type values to human-friendly labels.
 */
function friendlyAgentType(agentType) {
  if (!agentType) return '';
  const MAP = {
    'Explore': 'Explorer',
    'Plan': 'Planner',
    'general-purpose': 'General',
    // v2.1.1 Challenger
    'mais_cto': 'CTO',
    // v2.1.1 Masters
    'mais_tech_excell': 'Tech Excellence',
    'mais_front_master': 'Frontend Master',
    'mais_back_master': 'Backend Master',
    'mais_qa_master': 'QA Master',
    'mais_security_master': 'Security Master',
    'mais_ops_docs_master': 'Ops/Docs Master',
    'mais_styles_master': 'Styles Master',
    // v2.1.1 Diamonds
    'mais_tech_one': 'Tech Diamond',
    'mais_front_one': 'Frontend Diamond',
    'mais_front_two': 'Frontend Diamond 2',
    'mais_back_one': 'Backend Diamond',
    'mais_back_two': 'Backend Diamond 2',
    'mais_qa_one': 'QA Diamond',
    'mais_qa_two': 'QA Diamond 2',
    'mais_sec_one': 'Security Diamond',
    'mais_sec_two': 'Security Diamond 2',
    'mais_ops_docs_one': 'Ops/Docs Diamond',
    'mais_styles_one': 'Styles Diamond',
    'mais_researcher': 'Researcher',
    // v2.1.1 Emeralds
    'mais_front_worker_one': 'Front Worker 1',
    'mais_front_worker_two': 'Front Worker 2',
    'mais_front_worker_three': 'Front Worker 3',
    'mais_back_worker_one': 'Back Worker 1',
    'mais_back_worker_two': 'Back Worker 2',
    'mais_back_worker_three': 'Back Worker 3',
    'mais_qa_worker_one': 'QA Worker 1',
    'mais_qa_worker_two': 'QA Worker 2',
    'mais_qa_worker_three': 'QA Worker 3',
    'mais_sec_worker_one': 'Sec Worker 1',
    'mais_sec_worker_two': 'Sec Worker 2',
    'mais_tech_worker_one': 'Tech Worker 1',
    'mais_styles_worker_one': 'Styles Worker 1',
    'mais_ops_docs_worker_one': 'Ops Worker 1'
  };
  if (MAP[agentType]) return MAP[agentType];
  return agentType;
}

/**
 * @owner mais_ops_docs_one
 * Truncate a string to maxLen, adding ellipsis if needed.
 */
function truncate(str, maxLen) {
  if (!str || str.length <= maxLen) return str || '';
  return str.substring(0, maxLen - 3) + '...';
}

/**
 * Build payload for session-start event.
 * Captures environment, heartbeat, session ID, and tmux target.
 */
function buildSessionStartPayload(hookData) {
  const { getFrameworkVersion } = require('../shared/framework-version');
  const frameworkVersion = getFrameworkVersion();
  const updates = { version: `MAIS+ v${frameworkVersion}`, env: process.env.NODE_ENV || 'production' };
  if (hookData) {
    updates.env = hookData.source || updates.env;
    updates.model = hookData.model || '';
  }
  writeInitialHeartbeat();
  if (hookData && hookData.session_id) {
    try {
      const { updateState: us1 } = require('./bot-ipc');
      us1({ cli_session_id: hookData.session_id, cli_session_ts: new Date().toISOString() });
    } catch (_e) { /* intentional: non-blocking hook */ }
  }
  if (process.env.TMUX) {
    try {
      const { execFileSync } = require('child_process');
      const tmuxTarget = execFileSync('tmux',
        ['display-message', '-p', '#{session_name}:#{window_index}'],
        { encoding: 'utf8', timeout: 3000 }).trim();
      if (tmuxTarget) {
        const { updateState: us2 } = require('./bot-ipc');
        us2({ tmux_target: tmuxTarget, cli_pid: process.ppid });
      }
    } catch (_e) { /* intentional: non-blocking hook */ }
  }
  return updates;
}

/**
 * Build payload for session-end event.
 */
function buildSessionEndPayload(hookData) {
  const updates = {
    session: (hookData && hookData.session_id) || '',
    tasks: 0,
    reason: (hookData && hookData.reason) || ''
  };
  cleanupHeartbeat();
  try {
    const { readState: rs3, writeState: ws3 } = require('./bot-ipc');
    const s3 = rs3();
    delete s3.cli_session_id;
    delete s3.cli_session_ts;
    ws3(s3);
  } catch (_e) { /* intentional: non-blocking hook */ }
  return updates;
}

/**
 * Build payload for subagent-start event.
 */
function buildSubagentStartPayload(hookData) {
  const aType = (hookData && hookData.agent_type) || '';
  return {
    agent: friendlyAgentType(aType) || aType || 'subagent',
    task: (hookData && hookData.task_description) || '',
    type: aType,
    agent_id: (hookData && hookData.agent_id) || ''
  };
}

/**
 * Build payload for subagent-stop event.
 */
function buildSubagentStopPayload(hookData) {
  const aType = (hookData && hookData.agent_type) || '';
  return {
    agent: friendlyAgentType(aType) || aType || 'subagent',
    task: truncate((hookData && hookData.last_assistant_message) || '', 2000),
    status: 'completed',
    agent_id: (hookData && hookData.agent_id) || ''
  };
}

/**
 * Build payload for task-completed event.
 */
function buildTaskCompletedPayload(hookData) {
  return {
    agent: (hookData && hookData.teammate_name) || 'executor',
    task_subject: (hookData && hookData.task_subject) || '',
    task_description: truncate(
      (hookData && hookData.task_description) || '', 320
    ),
    team_name: (hookData && hookData.team_name) || ''
  };
}

/**
 * Build payload for idle event.
 */
function buildIdlePayload(hookData) {
  try {
    const { updateState: us3 } = require('./bot-ipc');
    us3({ claude_status: 'idle', last_idle_ts: new Date().toISOString() });
  } catch (_e) { /* intentional: non-blocking hook */ }
  return {
    prompt: (hookData && hookData.message) || 'Claude Code espera tu respuesta',
    context: (hookData && hookData.notification_type) || 'idle'
  };
}

/**
 * @owner mais_ops_docs_one
 * Trigger auto-learning for high-quality structured findings.
 * Called on task-completed and subagent-stop events.
 * NON-BLOCKING: wrapped in try-catch, never throws, logs errors silently.
 * @param {Object} hookData - Hook data from Claude Code
 * @param {string} eventType - Event type (task-completed, subagent-stop)
 */
function triggerAutoLearn(hookData, eventType) {
  try {
    // Only proceed if we have meaningful data
    if (!hookData) return;

    const autoLearn = require('../learning/mais-learn-auto');
    const sessionMetrics = require('../operativa/session-metrics');

    // Build finding from hook data. The score is measured on the text itself.
    const contentPreview = truncate(
      (hookData.task_description || hookData.last_assistant_message || hookData.task_subject || ''),
      200
    );
    const contentScore = autoLearn.scoreContent(contentPreview);
    const finding = {
      id: `HOOK-${Date.now().toString(36)}`,
      // A task summary or a subagent's closing message is knowledge, never a user-approved behaviour
      type: 'knowledge',
      category: eventType,
      content_preview: contentPreview,
      confidence: contentScore.confidence,
      structure_score: contentScore.structure_score,
      session_id: hookData.session_id || null,
      agent: hookData.agent_type || hookData.teammate_name || 'unknown'
    };

    // Check if should auto-extract
    const check = autoLearn.shouldAutoExtract(finding);
    if (check.trigger) {
      // Execute auto-learn (dry run to avoid polluting memory in tests)
      autoLearn.executeAutoLearn(finding, { autoWrite: true });

      // Record metrics
      sessionMetrics.recordExtractionMetrics([finding], [finding], []);
    }
  } catch (_e) {
    // Silent: auto-learn must never block or crash the hook
    // Errors are logged to auto-learn-events.json for debugging
  }
}

/**
 * @owner mais_ops_docs_one
 * Write subagent execution to agentMemory.json for Agent Observatory.
 * Called on subagent-stop to record agent activity in the dashboard.
 */
function writeSubagentToMemory(hookData) {
  try {
    buildAndWriteMemoryEntry(hookData);
  } catch (_e) {
    // Silent: hooks must never block Claude Code
  }
}

/**
 * Build memory entry and write to agentMemory.json if not duplicate.
 */
function buildAndWriteMemoryEntry(hookData) {
  const fs = require('fs');
  const path = require('path');

  // Extract agent data
  const aType = (hookData && hookData.agent_type) || 'general-purpose';
  const agentName = friendlyAgentType(aType) || aType || 'subagent';
  // SubagentStop sends no task description: the closing message says what was done
  const closingMessage = String((hookData && hookData.last_assistant_message) || '').trim();
  const firstLine = closingMessage.split('\n')[0];
  const scope = firstLine || 'Agent execution';
  const agentId = (hookData && hookData.agent_id) || '';

  // Build entry
  const entry = buildMemoryEntry(agentName, scope, aType, agentId, hookData);

  // Load existing memory and check for duplicates
  const memoryPath = getMemoryPath();
  const memory = loadExistingMemory(memoryPath);

  if (!isDuplicateEntry(memory, entry, agentId)) {
    writeMemoryEntry(memory, entry, memoryPath);
  }
}

/**
 * Build a single memory entry object.
 */
function buildMemoryEntry(agentName, scope, aType, agentId, hookData) {
  const closingMessage = String(hookData?.last_assistant_message || '').trim();
  const flatMessage = closingMessage.replace(/\s+/g, ' ');
  return {
    id: `MB-${Date.now().toString(36).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    agent: agentName.toLowerCase().replace(/\s+/g, '_'),
    scope: scope.slice(0, 120),
    metrics: {
      status: 'completed',
      agent_type: aType
    },
    notes: truncate(flatMessage, 400),
    agent_id: agentId
  };
}

/**
 * Get the path to agentMemory.json.
 */
function getMemoryPath() {
  const frameworkRoot = process.env.FRAMEWORK_ROOT ||
    require('path').resolve(__dirname, '../../../..');
  return require('path').join(frameworkRoot, '.claude', 'Memory', 'agentMemory.json');
}

/**
 * Load existing memory from file or create default structure.
 */
function loadExistingMemory(memoryPath) {
  const { readVersionedJsonFile } = require('../shared/versioned-persistence');
  const { normalizeAgentMemory } = require('../shared/memory-normalizers');
  const defaultMemory = { memory_bank: { version: '1.0', entries: [] } };

  try {
    return normalizeAgentMemory(readVersionedJsonFile(memoryPath, defaultMemory));
  } catch (_e) {
    return defaultMemory;
  }
}

/**
 * Check if entry is a duplicate within threshold.
 */
function isDuplicateEntry(memory, entry, agentId) {
  const now = Date.now();
  const recentThreshold = 60000; // 60 seconds

  return memory.memory_bank.entries.some(e => {
    if (e.agent_id && e.agent_id === agentId && agentId) return true;
    if (e.scope === entry.scope && e.agent === entry.agent) {
      const entryTime = new Date(e.timestamp).getTime();
      if (now - entryTime < recentThreshold) return true;
    }
    return false;
  });
}

/**
 * Write memory entry to file with size limit.
 */
function writeMemoryEntry(memory, entry, memoryPath) {
  const { writeVersionedJsonFile } = require('../shared/versioned-persistence');
  const { normalizeAgentMemory } = require('../shared/memory-normalizers');

  // Add entry and enforce size limit
  memory.memory_bank.entries.unshift(entry);
  if (memory.memory_bank.entries.length > 100) {
    memory.memory_bank.entries = memory.memory_bank.entries.slice(0, 100);
  }
  memory.memory_bank.last_modified = new Date().toISOString();

  // Write back to file
  writeVersionedJsonFile(memoryPath, normalizeAgentMemory(memory), {
    schema: 'agent-memory.v1',
    producer: 'notification-hook'
  });
}

/**
 * @owner mais_ops_docs_one
 * Write a single heartbeat tick and PID to state-sync.json on session-start.
 * This function only performs the one-time PID registration and initial heartbeat write.
 * Periodic heartbeat ticks run in bot-daemon.js (long-lived process).
 */
function writeInitialHeartbeat() {
  try {
    const { updateState, writePid } = require('./bot-ipc');
    const { getControlConfig } = require('./notification-config');
    const cfg = getControlConfig();
    if (!cfg.control_enabled) return;

    writePid(process.pid);
    updateState({ last_heartbeat: new Date().toISOString() });
  } catch (_e) {
    // Silent: heartbeat must not crash hook
  }
}

/**
 * @owner mais_ops_docs_one
 * Cleanup IPC PID file on session-end.
 */
function cleanupHeartbeat() {
  try {
    const { cleanupIpc } = require('./bot-ipc');
    const { getControlConfig } = require('./notification-config');
    const cfg = getControlConfig();
    if (cfg.control_enabled) cleanupIpc();
  } catch (_e) { /* intentional: cleanup must not crash hook */ }
}

/**
 * @owner mais_ops_docs_one
 * Extract last assistant text response from Claude Code transcript JSONL.
 * Reads last 200 lines efficiently via tail for large transcripts.
 *
 * @param {string} transcriptPath - Absolute path to transcript JSONL
 * @returns {string|null} Last assistant text response or null
 */
function extractLastResponse(transcriptPath) {
  try {
    const fs = require('fs');
    if (!fs.existsSync(transcriptPath)) return null;
    const { execFileSync } = require('child_process');
    let content;
    try {
      content = execFileSync('tail', ['-n', '200', transcriptPath],
        { encoding: 'utf8', maxBuffer: 512 * 1024, timeout: 5000 });
    } catch (_e) {
      return null;
    }
    const lines = content.split('\n').filter(l => l.trim());
    for (let i = lines.length - 1; i >= 0; i--) {
      try {
        const entry = JSON.parse(lines[i]);
        if (entry.type === 'assistant' && entry.message && entry.message.content) {
          const blocks = Array.isArray(entry.message.content)
            ? entry.message.content.filter(c => c.type === 'text').map(c => c.text)
            : [String(entry.message.content)];
          const text = blocks.join('\n').trim();
          if (text.length > 0) return text;
        }
      } catch (_e) { /* intentional: non-blocking hook */ }
    }
    return null;
  } catch (_e) {
    return null;
  }
}

(async () => {
  try {
    const hookData = await readStdinJson();

    // Build payload per event type using dispatch table (CCN reduction)
    const payload = { time: new Date().toISOString() };

    const PAYLOAD_BUILDERS = {
      'session-start':  buildSessionStartPayload,
      'session-end':    buildSessionEndPayload,
      'subagent-start': buildSubagentStartPayload,
      'subagent-stop':  buildSubagentStopPayload,
      'task-completed': buildTaskCompletedPayload,
      'idle':           buildIdlePayload
    };

    const builder = PAYLOAD_BUILDERS[event];
    if (builder) {
      const updates = builder(hookData);
      Object.assign(payload, updates);
    }

    // GAP-1 FIX: Memory writes are unconditional -- independent of Telegram config.
    // writeSubagentToMemory + triggerAutoLearn must execute regardless of whether
    // Telegram is configured/enabled. Moved BEFORE the isConfigured() guard.
    if (event === 'subagent-stop' && hookData) {
      writeSubagentToMemory(hookData);
      // v2.4.1 - Trigger auto-learn for structured knowledge extraction
      triggerAutoLearn(hookData, 'subagent-stop');
    }

    // v2.4.1 - Trigger auto-learn on task-completed (unconditional)
    if (event === 'task-completed' && hookData) {
      triggerAutoLearn(hookData, 'task-completed');
    }

    const { loadConfig, isConfigured } = require('./notification-config');
    if (!isConfigured()) process.exit(0);

    const cfg = loadConfig();
    if (!cfg.enabled) process.exit(0);

    const { renderTemplate } = require('./templates');
    const { TelegramAdapter } = require('./telegram-adapter');

    const adapter = new TelegramAdapter(cfg);

    // Skip [WAIT] notification for idle event - only send [MARVIS] response
    if (event !== 'idle') {
      const message = renderTemplate(notifType, payload);
      await adapter.send(message);
    }

    // Bidirectional bridge: send last Claude response to Telegram on idle.
    if (event === 'idle' && hookData && hookData.transcript_path) {
      try {
        const responseText = extractLastResponse(hookData.transcript_path);
        if (responseText) {
          const TELEGRAM_MAX_MSG_LEN = require('./constants').TELEGRAM_MAX_MSG_LEN;
          const truncd = responseText.length > TELEGRAM_MAX_MSG_LEN
            ? responseText.substring(0, TELEGRAM_MAX_MSG_LEN) + '\n[...truncado]'
            : responseText;
          const escapeHtml = require('./templates').escapeHtml;
          const escaped = escapeHtml(truncd);
          await adapter.send('<b>[MARVIS]</b>\n<pre>' + escaped + '</pre>');
        }
      } catch (_e) { /* intentional: non-blocking hook */ }
    }
  } catch (e) {
    // Silent: hooks must never block Claude Code
  }
  process.exit(0);
})();
