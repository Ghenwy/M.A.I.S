'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Bot HITL - Human-In-The-Loop approval/rejection handlers
 *
 * Watches IPC state for pending approval requests and sends inline
 * keyboard prompts to authorized Telegram users. Handles approve/reject
 * callback queries.
 *
 * The registerHitlHandlers function returns the watcher handle so that
 * bot-daemon.js can store it as module-level state for graceful shutdown.
 *
 * Security: SC-001 to SC-011 compliant.
 *
 * @module bot-hitl
 * @version 1.0.0
 */
'use strict';

const {
  generateConfirmToken,
  validateConfirmToken,
  appendAuditLog
} = require('./bot-security');
const {
  appendBotCommand,
  watchState,
  readPendingApproval,
  clearPendingApproval
} = require('./bot-ipc');
const {
  buildHitlRequestMessage
} = require('./bot-templates');

/**
 * @owner mais_ops_docs_one
 * Register HITL approval/rejection callback handlers.
 * Watches state file for pending approvals and sends inline buttons.
 *
 * Returns the watcher handle so bot-daemon.js can store it as
 * module-level state for graceful shutdown (instead of setting a
 * module-level _watcher variable here).
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 * @returns {Object} watcher - FSWatcher handle from watchState()
 */
function registerHitlHandlers(bot, ctrlCfg) {
  const ttlMs = ctrlCfg.confirmation_token_ttl_seconds * 1000;
  const authorizedUsers = ctrlCfg.authorized_users;

  // Watch state for pending approvals
  const watcher = watchState(() => {
    const approval = readPendingApproval();
    if (!approval || !authorizedUsers.length) return;
    // BUG-006 fix: always generate a fresh token via generateConfirmToken() so it is stored
    // in the bot's _confirmTokens Map. The external token from state-sync.json (approval.token)
    // is NOT in the bot's Map, so validateConfirmToken() would always return null.
    const botToken = generateConfirmToken('hitl', { action: approval.action });
    const { text, reply_markup } = buildHitlRequestMessage(
      approval.action || 'unknown',
      approval.description || '',
      botToken,
      botToken
    );
    bot.api.sendMessage(authorizedUsers[0], text, { reply_markup }).catch(() => {});
  });

  bot.callbackQuery(/^approve:(.+)$/, async (ctx) => {
    try {
      await ctx.answerCallbackQuery(); // SC-009
      await ctx.editMessageReplyMarkup({ inline_keyboard: [] }); // SC-008
      const token = ctx.match[1];
      const userId = ctx.from.id;
      // BUG-002 fix: pass userId as expectedUserId to enforce same-user check (SC-011).
      const result = validateConfirmToken(token, ttlMs, userId);
      if (!result) {
        await ctx.reply('Token expirado. La solicitud fue rechazada automaticamente.');
        return;
      }
      appendAuditLog({ event: 'HITL_APPROVED', userId, action: result.action });
      appendBotCommand({ action: 'approved', token, userId, ts: new Date().toISOString() });
      clearPendingApproval();
      await ctx.reply('Aprobado.');
    } catch (e) {
      appendAuditLog({ event: 'HITL_APPROVE_ERROR', error: String(e.message || e) });
    }
  });

  bot.callbackQuery(/^reject:(.+)$/, async (ctx) => {
    try {
      await ctx.answerCallbackQuery(); // SC-009
      await ctx.editMessageReplyMarkup({ inline_keyboard: [] }); // SC-008
      const token = ctx.match[1];
      const userId = ctx.from.id;
      appendAuditLog({ event: 'HITL_REJECTED', userId });
      appendBotCommand({ action: 'rejected', token, userId, ts: new Date().toISOString() });
      clearPendingApproval();
      await ctx.reply('Rechazado.');
    } catch (e) {
      appendAuditLog({ event: 'HITL_REJECT_ERROR', error: String(e.message || e) });
    }
  });

  return watcher;
}

module.exports = {
  registerHitlHandlers
};
