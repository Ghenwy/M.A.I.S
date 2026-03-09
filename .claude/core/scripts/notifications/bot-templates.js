'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Bot Templates - Pure message formatters for Telegram bot
 *
 * All functions are pure (no side effects, no I/O).
 * Returns text strings or grammy reply_markup objects.
 *
 * @module bot-templates
 * @version 1.0.0
 */
'use strict';

/**
 * @owner mais_ops_docs_one
 * Build a notification message with inline action buttons.
 *
 * @param {string} text - Notification message text
 * @param {Array<{text: string, callback_data: string}>} actions - Inline button definitions
 * @returns {{text: string, reply_markup: Object}}
 */
function buildNotificationWithActions(text, actions) {
  if (!Array.isArray(actions) || actions.length === 0) {
    return { text: String(text), reply_markup: undefined };
  }
  const inline_keyboard = [actions.map(a => ({ text: a.text, callback_data: a.callback_data }))];
  return {
    text: String(text),
    reply_markup: { inline_keyboard }
  };
}

/**
 * @owner mais_ops_docs_one
 * Format a status message from bot/CLI state.
 *
 * @param {Object} state - State object from state-sync.json
 * @param {string} liveness - 'LIVE' | 'STALE' | 'OFFLINE'
 * @param {number} [elapsedSecs] - Seconds since last heartbeat
 * @returns {string}
 */
function buildStatusMessage(state, liveness, elapsedSecs) {
  const status = (state && state.status) || 'unknown';
  const phase = (state && state.phase) || '-';
  const sessionId = (state && state.session_id) || '-';
  const lastUpdate = (state && state.last_update) || '-';

  const livenessLabel = liveness === 'LIVE' ? '[LIVE]' : liveness === 'STALE' ? '[STALE]' : '[OFFLINE]';
  const elapsed = typeof elapsedSecs === 'number' ? ` (${elapsedSecs}s ago)` : '';

  return [
    'MAIS+ CLI Status',
    `Status: ${status}`,
    `Phase: ${phase}`,
    `Session: ${sessionId}`,
    `Heartbeat: ${livenessLabel}${elapsed}`,
    `Last update: ${lastUpdate}`
  ].join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Format a HITL (human-in-the-loop) approval request message.
 *
 * @param {string} action - Action being requested (e.g. 'deploy', 'delete')
 * @param {string} description - Human-readable description of the action
 * @param {string} approveToken - Callback data token for approve button
 * @param {string} rejectToken - Callback data token for reject button
 * @returns {{text: string, reply_markup: Object}}
 */
function buildHitlRequestMessage(action, description, approveToken, rejectToken) {
  const text = [
    'MAIS+ Approval Required',
    `Action: ${action}`,
    `Description: ${description}`,
    '',
    'Select an option below:'
  ].join('\n');

  const inline_keyboard = [[
    { text: 'Aprobar', callback_data: `approve:${approveToken}` },
    { text: 'Rechazar', callback_data: `reject:${rejectToken}` }
  ]];

  return { text, reply_markup: { inline_keyboard } };
}

/**
 * @owner mais_ops_docs_one
 * Format a stop confirmation message with inline keyboard.
 *
 * @param {string} token - Confirmation token for the callback
 * @returns {{text: string, reply_markup: Object}}
 */
function buildConfirmStopMessage(token) {
  const text = [
    'MAIS+ CLI - Confirmar parada',
    '',
    'Esta accion detendra el proceso CLI.',
    'El token expira en 60 segundos.',
    '',
    'Confirmar?'
  ].join('\n');

  const inline_keyboard = [[
    { text: 'Confirmar parada', callback_data: `stop_confirm:${token}` },
    { text: 'Cancelar', callback_data: `stop_cancel:${token}` }
  ]];

  return { text, reply_markup: { inline_keyboard } };
}

/**
 * @owner mais_ops_docs_one
 * Format an error message for the user (no stack traces, SC-011).
 *
 * @param {string} context - Context where error occurred
 * @returns {string}
 */
function buildErrorMessage(context) {
  return `MAIS+ Error en: ${context}\nIntenta de nuevo o usa /help.`;
}

/**
 * Extract short session ID suffix (first 8 chars + ...).
 * @param {string|null} fullId
 * @returns {string}
 */
function shortenSessionId(fullId) {
  return (fullId && typeof fullId === 'string') ? fullId.substring(0, 8) + '...' : 'none';
}

/**
 * @owner mais_ops_docs_one
 * Format a Gateway session status message.
 *
 * @param {Object|null} session - Gateway session info {session_id, created, last_used, query_count, channel_last, cli_parent}
 * @param {Object} queueStatus - QueryMutex status {active, queue_depth, current_channel}
 * @param {string|null} [cliSessionId] - Current CLI session ID from state-sync (SH-001)
 * @returns {string}
 */
function buildGatewayStatusMessage(session, queueStatus, cliSessionId) {
  const sid = session && session.session_id ? shortenSessionId(session.session_id) : 'none';
  const created = (session && session.created) || '-';
  const lastUsed = (session && session.last_used) || '-';
  const queries = (session && session.query_count) || 0;
  const lastChannel = (session && session.channel_last) || '-';
  const cliParent = (session && session.cli_parent) || null;
  const active = queueStatus && queueStatus.active ? 'BUSY' : 'IDLE';
  const depth = (queueStatus && queueStatus.queue_depth) || 0;
  const channel = (queueStatus && queueStatus.current_channel) || '-';

  const lines = [
    'MAIS+ Gateway Status',
    `Session: ${sid}`,
    `Created: ${created}`,
    `Last used: ${lastUsed}`,
    `Queries: ${queries}`,
    `Last channel: ${lastChannel}`,
    `Mutex: ${active} (queue: ${depth}, current: ${channel})`
  ];

  if (cliParent) {
    lines.push(`CLI parent: ${shortenSessionId(cliParent)}`);
  }

  if (cliSessionId) {
    lines.push(`CLI session (live): ${shortenSessionId(cliSessionId)}`);
    if (cliParent && cliParent !== cliSessionId) {
      lines.push('! CLI changed since handoff. Use /sync.');
    }
  } else {
    lines.push('CLI session: not detected');
  }

  return lines.join('\n');
}

module.exports = {
  buildNotificationWithActions,
  buildStatusMessage,
  buildHitlRequestMessage,
  buildConfirmStopMessage,
  buildErrorMessage,
  buildGatewayStatusMessage,
  shortenSessionId
};
