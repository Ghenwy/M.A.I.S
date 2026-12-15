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
    'mais_backend': 'Backend',
    'mais_frontend': 'Frontend',
    'mais_qa': 'QA',
    'mais_security': 'Security',
    'mais_ops_docs': 'Ops/Docs',
    'mais_styles': 'Styles',
    'mais_tech_quality': 'Tech Quality',
    'mais_researcher': 'Researcher',
    'mais_reviewer': 'Reviewer'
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
 * Record a finished subagent in agentMemory.json (the WebOS Agent Observatory reads it).
 * Goes through the shared writer, so ids, duplicates and compaction follow the same rules
 * as every other entry. A repeated SubagentStop for the same agent_id is a duplicate.
 * Never throws: a hook must not block Claude Code.
 */
function writeSubagentToMemory(hookData) {
  try {
    const path = require('path');
    const { writeAgentMemory } = require('../operativa/memory-writers');
    const root = process.env.FRAMEWORK_ROOT || path.resolve(__dirname, '../../../..');
    const agentType = hookData.agent_type || 'general-purpose';
    const agentId = hookData.agent_id || '';
    // SubagentStop sends no task description: the closing message says what was done
    const closingMessage = String(hookData.last_assistant_message || '').trim();
    const firstLine = closingMessage.split('\n')[0];
    const scope = truncate(firstLine, 80) || 'agent-execution';
    const metrics = `status:completed,agent_type:${agentType},agent_id:${agentId}`;
    const flatMessage = closingMessage.replace(/\s+/g, ' ');
    const notes = truncate(flatMessage, 400);
    writeAgentMemory(root, agentType, scope, metrics, '', notes);
  } catch (_e) {
    // Silent: hooks must never block Claude Code
  }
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

    // The agentMemory write does not depend on Telegram being configured.
    if (event === 'subagent-stop' && hookData) {
      writeSubagentToMemory(hookData);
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
