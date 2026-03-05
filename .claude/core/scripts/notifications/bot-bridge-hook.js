#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Bot Bridge Hook - Drains Telegram messages into Claude Code context
 *
 * Runs on UserPromptSubmit: reads bot-commands.jsonl via drainBotCommands(),
 * outputs user_message entries to stdout. Claude Code adds stdout as context
 * alongside the user's prompt (documented behavior for UserPromptSubmit hooks).
 *
 * stdout format:
 *   [TELEGRAM] Mensajes pendientes:\n> message1\n> message2
 *
 * Empty stdout when no messages (transparent, zero overhead).
 *
 * @module bot-bridge-hook
 * @version 1.0.0
 */
'use strict';

try {
  const { drainBotCommands } = require('./bot-ipc');
  const { getControlConfig } = require('./notification-config');

  const cfg = getControlConfig();
  if (!cfg.control_enabled) process.exit(0);

  const cmds = drainBotCommands();
  const messages = cmds.filter(c => c.action === 'user_message');

  if (messages.length > 0) {
    const lines = messages.map(m => '> ' + String(m.text || '').substring(0, 1000));
    // stdout -> Claude Code context (UserPromptSubmit documented behavior)
    console.log('[TELEGRAM] ' + messages.length + ' mensaje(s) pendiente(s) de Telegram:');
    lines.forEach(l => console.log(l));
  }
  // No messages: empty stdout = transparent to Claude
} catch (_e) {
  // Silent: must never block user prompt submission
}
