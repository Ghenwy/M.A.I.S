#!/usr/bin/env node
/**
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
 *
 * Heartbeat: writes PID + updates heartbeat in state-sync.json on session-start.
 * Cleanup: removes PID on session-end.
 *
 * @module notification-hook
 * @version 1.2.0
 */
'use strict';

const event = process.argv[2];
if (!event) process.exit(0);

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
 * Map well-known agent_type values to human-friendly labels.
 */
function friendlyAgentType(agentType) {
  if (!agentType) return '';
  const MAP = {
    'Explore': 'Explorer',
    'Plan': 'Planner',
    'general-purpose': 'General',
    'mais_master_orchestrator': 'Orchestrator',
    'mais_technical_excellence': 'Tech Excellence',
    'mais_quality_assurance': 'QA',
    'mais_security_specialist': 'Security',
    'mais_deep_researcher': 'Deep Research',
    'mais_back_api_platform': 'Backend API',
    'mais_frontend_ui_platform': 'Frontend UI',
    'mais_ui_ux_visual': 'UI/UX Visual',
    'mais_ops_guardian': 'Ops Guardian',
    'mais_mobile_platform': 'Mobile'
  };
  if (MAP[agentType]) return MAP[agentType];
  if (agentType.startsWith('mais_z_legion')) {
    const num = agentType.replace('mais_z_legion', '');
    return 'Legion #' + num;
  }
  return agentType;
}

/**
 * Truncate a string to maxLen, adding ellipsis if needed.
 */
function truncate(str, maxLen) {
  if (!str || str.length <= maxLen) return str || '';
  return str.substring(0, maxLen - 3) + '...';
}

/**
 * Write a single heartbeat tick and PID to state-sync.json on session-start.
 * SMELL-001 fix: the original startHeartbeat() used setInterval() in this short-lived
 * hook process that exits immediately with process.exit(0). The interval never fires.
 * Heartbeat scheduling (periodic ticks) belongs in bot-daemon.js which is long-lived.
 * This function only performs the one-time PID registration and initial heartbeat write.
 */
function writeInitialHeartbeat() {
  try {
    const { writeState, readState, writePid } = require('./bot-ipc');
    const { getControlConfig } = require('./notification-config');
    const cfg = getControlConfig();
    if (!cfg.control_enabled) return;

    writePid(process.pid);
    const state = readState();
    writeState(Object.assign({}, state, { last_heartbeat: new Date().toISOString() }));
  } catch (_e) {
    // Silent: heartbeat must not crash hook
  }
}

/**
 * Cleanup IPC PID file on session-end.
 * SMELL-001 fix: clearInterval removed - no interval is registered in this process.
 */
function cleanupHeartbeat() {
  try {
    const { cleanupIpc } = require('./bot-ipc');
    const { getControlConfig } = require('./notification-config');
    const cfg = getControlConfig();
    if (cfg.control_enabled) cleanupIpc();
  } catch (_e) {}
}

(async () => {
  try {
    const hookData = await readStdinJson();

    // Build payload per event type, enriched with stdin data
    const payload = { time: new Date().toISOString() };

    switch (event) {
      case 'session-start':
        payload.version = 'MAIS+ v10.1.0';
        payload.env = process.env.NODE_ENV || 'production';
        if (hookData) {
          payload.env = hookData.source || payload.env;
          payload.model = hookData.model || '';
        }
        // P3.3: Write initial heartbeat + PID on session start.
        // Periodic ticks live in bot-daemon.js (long-lived process).
        writeInitialHeartbeat();
        break;
      case 'session-end':
        payload.session = (hookData && hookData.session_id) || '';
        payload.tasks = 0;
        if (hookData) {
          payload.reason = hookData.reason || '';
        }
        // P3.3: Cleanup PID on session end.
        cleanupHeartbeat();
        break;
      case 'subagent-start': {
        const aType = (hookData && hookData.agent_type) || '';
        payload.agent = friendlyAgentType(aType) || aType || 'subagent';
        payload.task = (hookData && hookData.task_description) || '';
        payload.type = aType;
        payload.agent_id = (hookData && hookData.agent_id) || '';
        break;
      }
      case 'subagent-stop': {
        const aType = (hookData && hookData.agent_type) || '';
        payload.agent = friendlyAgentType(aType) || aType || 'subagent';
        payload.task = truncate((hookData && hookData.last_assistant_message) || '', 320);
        payload.status = 'completed';
        payload.agent_id = (hookData && hookData.agent_id) || '';
        break;
      }
      case 'task-completed':
        payload.agent = (hookData && hookData.teammate_name) || 'executor';
        payload.task_subject = (hookData && hookData.task_subject) || '';
        payload.task_description = truncate(
          (hookData && hookData.task_description) || '', 320
        );
        payload.team_name = (hookData && hookData.team_name) || '';
        break;
      case 'idle':
        payload.prompt = (hookData && hookData.message) || 'Claude Code espera tu respuesta';
        payload.context = (hookData && hookData.notification_type) || 'idle';
        break;
    }

    const { loadConfig, isConfigured } = require('./notification-config');
    if (!isConfigured()) process.exit(0);

    const cfg = loadConfig();
    if (!cfg.enabled) process.exit(0);

    const { renderTemplate } = require('./templates');
    const { TelegramAdapter } = require('./telegram-adapter');

    const adapter = new TelegramAdapter(cfg);
    const message = renderTemplate(notifType, payload);
    await adapter.send(message);
  } catch (e) {
    // Silent: hooks must never block Claude Code
  }
  process.exit(0);
})();
