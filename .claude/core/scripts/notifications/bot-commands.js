'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Bot Commands - Telegram command handlers for bot-daemon
 *
 * Contains all /command registrations extracted from bot-daemon.js:
 *   /status, /help, /stop, /log, /session, /newsession, /sync
 *
 * The /stop handler accepts a shutdownFn parameter (dependency injection)
 * so that bot-daemon.js controls the lifecycle without a circular dependency.
 *
 * Security: SC-001 to SC-011 compliant.
 *
 * @module bot-commands
 * @version 1.0.0
 */
'use strict';

const path = require('path');
const fs = require('fs');
const { InputFile } = require('grammy');
const {
  generateConfirmToken,
  validateConfirmToken,
  appendAuditLog,
  checkCooldown
} = require('./bot-security');
const {
  readState,
  appendBotCommand
} = require('./bot-ipc');
const {
  buildStatusMessage,
  buildConfirmStopMessage,
  buildErrorMessage,
  buildGatewayStatusMessage
} = require('./bot-templates');
const {
  clearGatewaySession,
  getGatewaySessionInfo,
  getCliSessionId,
  syncFromCliSession,
  queryMutex
} = require('./sdk-bridge');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const LOG_FILE = path.join(PROJECT_ROOT, '.claude', 'Framework', 'logs', 'bot-daemon.log');
const AUDIT_LOG = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'bot-ipc', 'bot-audit.jsonl');

/**
 * @owner mais_ops_docs_one
 * Read heartbeat from state and classify liveness.
 * Duplicated here to avoid circular dependency with bot-daemon.js.
 * Source of truth remains in bot-daemon.js; keep in sync if thresholds change.
 *
 * @param {Object} state - State object with last_heartbeat field
 * @param {Function} readHeartbeatStatus - Function from bot-daemon scope
 * @returns {{liveness: string, elapsedSecs: number}}
 */

/**
 * @owner mais_ops_docs_one
 * Register /status command handler.
 * Checks cooldown, reads IPC state, replies with formatted status.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 * @param {Function} readHeartbeatStatus - Function from bot-daemon scope
 */
function registerStatusCommand(bot, ctrlCfg, readHeartbeatStatus) {
  const cooldownMs = ctrlCfg.command_cooldown_seconds * 1000;

  bot.command('status', async (ctx) => {
    try {
      const userId = ctx.from.id;
      if (checkCooldown(userId, 'status', cooldownMs)) {
        await ctx.reply('Espera un momento antes de usar este comando de nuevo.');
        return;
      }
      appendAuditLog({ event: 'CMD_STATUS', userId });
      const state = readState();
      const { liveness, elapsedSecs } = readHeartbeatStatus(state);
      const msg = buildStatusMessage(state, liveness, elapsedSecs);
      await ctx.reply(msg);
    } catch (e) {
      await ctx.reply(buildErrorMessage('/status'));
    }
  });
}

/**
 * @owner mais_ops_docs_one
 * Register /help command handler.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 */
function registerHelpCommand(bot, ctrlCfg) {
  const cooldownMs = ctrlCfg.command_cooldown_seconds * 1000;

  bot.command('help', async (ctx) => {
    try {
      const userId = ctx.from.id;
      if (checkCooldown(userId, 'help', cooldownMs)) {
        await ctx.reply('Espera un momento antes de usar este comando de nuevo.');
        return;
      }
      const helpText = [
        'MAIS+ Telegram Control v2.0',
        '',
        '/status - Estado del proceso',
        '/stop - Parar Claude Code',
        '/log - Ultimas lineas del log',
        '/session - Info de sesion actual',
        '/newsession - Iniciar sesion nueva',
        '/sync - Re-sincronizar con sesion CLI',
        '/help - Esta ayuda',
        '',
        'Texto libre = consulta via Agent SDK',
        '  Claude procesa con contexto completo',
        '  Respuesta directa a Telegram'
      ].join('\n');
      await ctx.reply(helpText);
    } catch (e) {
      await ctx.reply(buildErrorMessage('/help'));
    }
  });
}

/**
 * @owner mais_ops_docs_one
 * Register /stop command handler (2-step confirmation with InlineKeyboard).
 * Accepts shutdownFn as parameter (dependency injection) to avoid
 * circular reference back to bot-daemon.js.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 * @param {Function} shutdownFn - Graceful shutdown callback from bot-daemon
 */
function registerStopCommand(bot, ctrlCfg, shutdownFn) {
  const cooldownMs = ctrlCfg.command_cooldown_seconds * 1000;
  const ttlMs = ctrlCfg.confirmation_token_ttl_seconds * 1000;

  bot.command('stop', async (ctx) => {
    try {
      const userId = ctx.from.id;
      if (checkCooldown(userId, 'stop', cooldownMs)) {
        await ctx.reply('Espera un momento antes de usar este comando de nuevo.');
        return;
      }
      appendAuditLog({ event: 'CMD_STOP_INIT', userId });
      const token = generateConfirmToken('stop', { userId });
      const { text, reply_markup } = buildConfirmStopMessage(token);
      await ctx.reply(text, { reply_markup });
    } catch (e) {
      await ctx.reply(buildErrorMessage('/stop'));
    }
  });

  // Callback: confirm stop
  bot.callbackQuery(/^stop_confirm:(.+)$/, async (ctx) => {
    try {
      await ctx.answerCallbackQuery(); // SC-009: mandatory
      await ctx.editMessageReplyMarkup({ inline_keyboard: [] }); // SC-008: clear buttons
      const token = ctx.match[1];
      const userId = ctx.from.id;
      // BUG-002 fix: pass userId as expectedUserId to enforce same-user check (SC-011).
      const result = validateConfirmToken(token, ttlMs, userId);
      if (!result) {
        await ctx.reply('Token expirado o invalido. Usa /stop de nuevo.');
        return;
      }
      appendAuditLog({ event: 'CMD_STOP_CONFIRMED', userId, action: 'stop' });
      await ctx.reply('Deteniendo proceso CLI...');
      appendBotCommand({ action: 'stop', userId, ts: new Date().toISOString() });
      // Send /exit to Claude Code via tmux before shutting down bot
      const stopState = readState();
      // SEC-008: Validate tmux target format before exec
      const isValidTmuxTarget = (t) => typeof t === 'string' && /^[a-zA-Z0-9_\-]+:[0-9]+(\.[0-9]+)?$/.test(t);
      if (stopState.tmux_target && isValidTmuxTarget(stopState.tmux_target)) {
        try {
          const { execFileSync } = require('child_process');
          execFileSync('tmux', ['send-keys', '-t', stopState.tmux_target, 'C-c', ''], { timeout: 3000, stdio: 'pipe' });
        } catch (_e) { /* intentional: command handler cleanup */ }
      }
      shutdownFn();
    } catch (e) {
      appendAuditLog({ event: 'CMD_STOP_CONFIRM_ERROR', error: String(e.message || e) });
    }
  });

  // Callback: cancel stop
  bot.callbackQuery(/^stop_cancel:(.+)$/, async (ctx) => {
    try {
      await ctx.answerCallbackQuery({ text: 'Parada cancelada.' }); // SC-009
      await ctx.editMessageReplyMarkup({ inline_keyboard: [] }); // SC-008
    } catch (e) {
      appendAuditLog({ event: 'CMD_STOP_CANCEL_ERROR', error: String(e.message || e) });
    }
  });
}

/**
 * @owner mais_ops_docs_one
 * Register /log command handler. Uses sendDocument for large logs.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 */
function registerLogCommand(bot, ctrlCfg) {
  const cooldownMs = ctrlCfg.command_cooldown_seconds * 1000;
  const { TELEGRAM_MAX_MSG_LEN: MAX_REPLY_LEN } = require('./constants');

  bot.command('log', async (ctx) => {
    try {
      const userId = ctx.from.id;
      if (checkCooldown(userId, 'log', cooldownMs)) {
        await ctx.reply('Espera un momento antes de usar este comando de nuevo.');
        return;
      }
      appendAuditLog({ event: 'CMD_LOG', userId });
      let content = '';
      try {
        if (!fs.existsSync(LOG_FILE) && !fs.existsSync(AUDIT_LOG)) {
          content = 'Log no disponible. No hay bot-daemon.log ni audit log.';
        } else if (fs.existsSync(LOG_FILE)) {
          const raw = fs.readFileSync(LOG_FILE, 'utf8');
          const lines = raw.split('\n');
          content = lines.slice(-50).join('\n');
        } else {
          // Fallback: show audit log (human-readable summary)
          const raw = fs.readFileSync(AUDIT_LOG, 'utf8').trim();
          const entries = raw.split('\n').slice(-20);
          content = 'Audit log (ultimas ' + entries.length + ' entradas):\n' +
            entries.map(l => { try { const e = JSON.parse(l); return e.ts + ' ' + e.event + (e.userId ? ' u:' + e.userId : ''); } catch(_) { return l; } }).join('\n');
        }
      } catch (_e) {
        content = 'Error leyendo logs.';
      }
      if (content.length > MAX_REPLY_LEN) {
        await bot.api.sendDocument(ctx.chat.id, new InputFile(Buffer.from(content, 'utf8'), 'log.txt'), {
          caption: 'Log (archivo adjunto)'
        });
      } else {
        await ctx.reply(content || 'Log vacio.');
      }
    } catch (e) {
      await ctx.reply(buildErrorMessage('/log'));
    }
  });
}

/**
 * @owner mais_ops_docs_one
 * Register /session command - show current SDK session info.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 */
function registerSessionCommand(bot, ctrlCfg) {
  const cooldownMs = ctrlCfg.command_cooldown_seconds * 1000;

  bot.command('session', async (ctx) => {
    try {
      const userId = ctx.from.id;
      if (checkCooldown(userId, 'session', cooldownMs)) {
        await ctx.reply('Espera un momento antes de usar este comando de nuevo.');
        return;
      }
      const info = getGatewaySessionInfo();
      if (!info) {
        await ctx.reply('Sin sesion activa. Envia un mensaje para iniciar una.');
        return;
      }
      const cliSession = getCliSessionId();
      const msg = buildGatewayStatusMessage(info, queryMutex.getStatus(), cliSession);
      await ctx.reply(msg);
    } catch (e) {
      await ctx.reply('Error obteniendo info de sesion.');
    }
  });
}

/**
 * @owner mais_ops_docs_one
 * Register /newsession command - clear session and start fresh.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 */
function registerNewSessionCommand(bot, ctrlCfg) {
  const cooldownMs = ctrlCfg.command_cooldown_seconds * 1000;

  bot.command('newsession', async (ctx) => {
    try {
      const userId = ctx.from.id;
      if (checkCooldown(userId, 'newsession', cooldownMs)) {
        await ctx.reply('Espera un momento antes de usar este comando de nuevo.');
        return;
      }
      clearGatewaySession();
      appendAuditLog({ event: 'SESSION_CLEARED', userId });
      await ctx.reply('Sesion limpiada. El proximo mensaje iniciara una sesion nueva.');
    } catch (e) {
      await ctx.reply('Error limpiando sesion.');
    }
  });
}

/**
 * @owner mais_ops_docs_one
 * Register /sync command - re-sync gateway session from CLI session (SH-001).
 * Clears current session so next query inherits the active CLI session.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 */
function registerSyncCommand(bot, ctrlCfg) {
  const cooldownMs = ctrlCfg.command_cooldown_seconds * 1000;

  bot.command('sync', async (ctx) => {
    try {
      const userId = ctx.from.id;
      if (checkCooldown(userId, 'sync', cooldownMs)) {
        await ctx.reply('Espera un momento antes de usar este comando de nuevo.');
        return;
      }
      appendAuditLog({ event: 'CMD_SYNC', userId });

      const result = syncFromCliSession();
      if (result.success) {
        await ctx.reply(
          'Sync completado.\n' +
          'CLI session: ' + (result.cli_session || '').substring(0, 8) + '...\n' +
          'Proximo mensaje heredara contexto CLI.'
        );
      } else {
        await ctx.reply('Sync fallido: ' + (result.error || 'unknown'));
      }
    } catch (e) {
      await ctx.reply(buildErrorMessage('/sync'));
    }
  });
}

module.exports = {
  registerStatusCommand,
  registerHelpCommand,
  registerStopCommand,
  registerLogCommand,
  registerSessionCommand,
  registerNewSessionCommand,
  registerSyncCommand
};
