#!/usr/bin/env node
/**
 * MAIS+ Notification Hook - Lifecycle event bridge for Claude Code hooks
 *
 * Lightweight standalone script: config check -> render -> send -> exit.
 * No pipeline overhead (single event per invocation, no batch/dedup needed).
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
 * @module notification-hook
 * @version 1.0.0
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

// Build payload per event type
const payload = { time: new Date().toISOString() };

switch (event) {
  case 'session-start':
    payload.version = 'MAIS+ v10.1.0';
    payload.env = process.env.NODE_ENV || 'production';
    break;
  case 'session-end':
    payload.session = process.env.CLAUDE_SESSION_ID || 'N/A';
    payload.tasks = 0;
    break;
  case 'subagent-start':
    payload.agent = 'subagent';
    payload.task = 'Task tool dispatched';
    payload.type = 'Task';
    payload.domain = 'N/A';
    payload.plan = 'N/A';
    payload.subphase = 'N/A';
    break;
  case 'subagent-stop':
    payload.agent = 'subagent';
    payload.task = 'Task tool execution';
    payload.status = 'completed';
    payload.duration = 'N/A';
    break;
  case 'task-completed':
    payload.agent = 'mais_executor';
    payload.duration = 'N/A';
    payload.subphases = 'N/A';
    payload.plan = 'N/A';
    payload.branch = 'N/A';
    break;
  case 'idle':
    payload.prompt = 'Claude Code espera tu respuesta';
    payload.context = 'Idle notification';
    payload.timeout = 'N/A';
    break;
}

(async () => {
  try {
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
