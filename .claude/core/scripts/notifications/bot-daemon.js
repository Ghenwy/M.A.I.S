/**
 * MAIS+ Bot Daemon - Telegram bot for bidirectional CLI control
 *
 * Implements grammy-based long-poll bot with:
 * - Authentication middleware (bot-security.js)
 * - Rate limiting (@grammyjs/ratelimiter)
 * - Commands: /status /help /stop /log
 * - Bidirectional bridge: free text -> Agent SDK query() -> Claude Code
 * - HITL approval gateway via IPC
 * - Heartbeat reader (LIVE/STALE/OFFLINE)
 * - Graceful shutdown on SIGTERM/SIGINT
 * - setMyCommands registration on startup
 * - Global bot.catch() with 3-error-type handling
 *
 * Security: SC-001 to SC-011 compliant.
 * Run as: node bot-daemon.js
 *
 * @module bot-daemon
 * @version 3.0.0
 */
'use strict';

const path = require('path');
const fs = require('fs');
const { Bot, GrammyError, HttpError, InputFile } = require('grammy');
const {
  createAuthMiddleware,
  generateConfirmToken,
  validateConfirmToken,
  cleanExpiredTokens,
  appendAuditLog,
  createRateLimiter,
  checkCooldown
} = require('./bot-security');
const {
  readState,
  writeState,
  appendBotCommand,
  drainBotCommands,
  watchState,
  cleanupIpc,
  writePendingApproval,
  readPendingApproval,
  clearPendingApproval
} = require('./bot-ipc');
const {
  buildStatusMessage,
  buildHitlRequestMessage,
  buildConfirmStopMessage,
  buildErrorMessage,
  buildGatewayStatusMessage
} = require('./bot-templates');
const { loadConfig, getControlConfig, getGatewayConfig } = require('./notification-config');
const {
  executeQuery,
  clearGatewaySession,
  getGatewaySessionInfo,
  getCliSessionId,
  syncFromCliSession,
  queryMutex,
  sendResultToTelegram
} = require('./sdk-bridge');
const { createGatewayServer } = require('./gateway-http');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const LOG_FILE = path.join(PROJECT_ROOT, '.claude', 'Framework', 'logs', 'bot-daemon.log');
const AUDIT_LOG = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'bot-ipc', 'bot-audit.jsonl');

/** Heartbeat thresholds in seconds */
const HB_LIVE_THRESHOLD = 15;
const HB_STALE_THRESHOLD = 60;

/** SIGTERM/SIGINT handler reference (set in main) */
let _bot = null;
let _watcher = null;
let _tokenCleanupInterval = null;
// SMELL-001 fix: heartbeat interval lives here in the long-lived bot-daemon process.
let _heartbeatInterval = null;
/** Gateway HTTP server reference (set in main if gateway_enabled) */
let _gatewayServer = null;

/**
 * Read heartbeat from state and classify liveness.
 *
 * @param {Object} state - State object with last_heartbeat field
 * @returns {{liveness: string, elapsedSecs: number}}
 */
function readHeartbeatStatus(state) {
  if (!state || !state.last_heartbeat) {
    return { liveness: 'OFFLINE', elapsedSecs: -1 };
  }
  const elapsedMs = Date.now() - new Date(state.last_heartbeat).getTime();
  const elapsedSecs = Math.floor(elapsedMs / 1000);
  let liveness = 'OFFLINE';
  if (elapsedSecs < HB_LIVE_THRESHOLD) liveness = 'LIVE';
  else if (elapsedSecs < HB_STALE_THRESHOLD) liveness = 'STALE';
  return { liveness, elapsedSecs };
}

/**
 * Create and configure the grammy Bot instance.
 * Auth middleware FIRST (SC-001), then rate limiter (SC-005).
 * SEC-001 fix: auth must be first so unauthorized users are silently dropped
 * before hitting rate limiter - they must never receive rate limit responses.
 *
 * @param {Object} cfg - loadConfig() result
 * @param {Object} ctrlCfg - getControlConfig() result
 * @returns {Bot}
 */
function createBot(cfg, ctrlCfg) {
  const bot = new Bot(cfg.bot_token);

  // Auth middleware FIRST (SC-001): unauthorized users are silently dropped here.
  const authMiddleware = createAuthMiddleware(ctrlCfg.authorized_users);
  bot.use(authMiddleware);

  // Rate limiter second (SC-005): only applied to authenticated users.
  const rateLimiter = createRateLimiter(ctrlCfg.rate_limit_requests, ctrlCfg.rate_limit_window_seconds * 1000);
  bot.use(rateLimiter);

  return bot;
}

/**
 * Register bot commands in Telegram UI menu.
 * Failure does NOT abort startup.
 *
 * @param {Bot} bot
 */
async function registerCommands(bot) {
  try {
    await bot.api.setMyCommands([
      { command: 'status', description: 'Ver estado del proceso' },
      { command: 'session', description: 'Info de sesion SDK activa' },
      { command: 'newsession', description: 'Iniciar sesion nueva' },
      { command: 'sync', description: 'Re-sincronizar con sesion CLI' },
      { command: 'help', description: 'Lista de comandos' },
      { command: 'stop', description: 'Parar el proceso' },
      { command: 'log', description: 'Ver ultimas lineas del log' }
    ]);
  } catch (e) {
    // warning only - do not abort startup (P3.2 requirement)
    appendAuditLog({ event: 'SETMYCOMMANDS_FAIL', error: String(e.message || e) });
  }
}

/**
 * Send startup self-test message to first authorized user.
 *
 * @param {Bot} bot
 * @param {number[]} authorizedUsers
 */
async function selfTest(bot, authorizedUsers) {
  if (!authorizedUsers || authorizedUsers.length === 0) return;
  try {
    await bot.api.sendMessage(authorizedUsers[0], 'MAIS+ Bot iniciado - self-test OK');
  } catch (e) {
    appendAuditLog({ event: 'SELFTEST_FAIL', error: String(e.message || e) });
  }
}

/**
 * Register /status command handler.
 * Checks cooldown, reads IPC state, replies with formatted status.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 */
function registerStatusCommand(bot, ctrlCfg) {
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
 * Register /stop command handler (2-step confirmation with InlineKeyboard).
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 */
function registerStopCommand(bot, ctrlCfg) {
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
        } catch (_e) {}
      }
      gracefulShutdown();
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
 * Register /log command handler. Uses sendDocument for large logs.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 */
function registerLogCommand(bot, ctrlCfg) {
  const cooldownMs = ctrlCfg.command_cooldown_seconds * 1000;
  const MAX_REPLY_LEN = 4096;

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
        if (fs.existsSync(LOG_FILE)) {
          content = fs.readFileSync(LOG_FILE, 'utf8');
          const lines = content.split('\n');
          content = lines.slice(-50).join('\n');
        } else if (fs.existsSync(AUDIT_LOG)) {
          // Fallback: show audit log (human-readable summary)
          const raw = fs.readFileSync(AUDIT_LOG, 'utf8').trim();
          const entries = raw.split('\n').slice(-20);
          content = 'Audit log (ultimas ' + entries.length + ' entradas):\n' +
            entries.map(l => { try { const e = JSON.parse(l); return e.ts + ' ' + e.event + (e.userId ? ' u:' + e.userId : ''); } catch(_) { return l; } }).join('\n');
        } else {
          content = 'Log no disponible. No hay bot-daemon.log ni audit log.';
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

/**
 * Register HITL approval/rejection callback handlers.
 * Watches state file for pending approvals and sends inline buttons.
 *
 * @param {Bot} bot
 * @param {Object} ctrlCfg
 */
function registerHitlHandlers(bot, ctrlCfg) {
  const ttlMs = ctrlCfg.confirmation_token_ttl_seconds * 1000;
  const authorizedUsers = ctrlCfg.authorized_users;

  // Watch state for pending approvals
  _watcher = watchState(() => {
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
}

/**
 * Graceful shutdown: stop bot, cleanup IPC, exit.
 */
function gracefulShutdown() {
  if (_gatewayServer) {
    try { _gatewayServer.close(); } catch (_e) {}
    _gatewayServer = null;
  }
  if (_watcher) {
    try { _watcher.close(); } catch (_e) {}
    _watcher = null;
  }
  if (_tokenCleanupInterval) {
    clearInterval(_tokenCleanupInterval);
    _tokenCleanupInterval = null;
  }
  // SMELL-001 fix: clear heartbeat interval on shutdown.
  if (_heartbeatInterval) {
    clearInterval(_heartbeatInterval);
    _heartbeatInterval = null;
  }
  cleanupIpc();
  if (_bot) {
    try { _bot.stop(); } catch (_e) {}
    _bot = null;
  }
  process.exit(0);
}

/**
 * Main entry point. Loads config, creates bot, registers all handlers, starts long-poll.
 */
async function main() {
  const cfg = loadConfig();
  const ctrlCfg = getControlConfig();

  if (!cfg.bot_token || !ctrlCfg.control_enabled) {
    process.exit(0);
  }

  const bot = createBot(cfg, ctrlCfg);
  _bot = bot;

  // Global error handler (Gem6) - SC-011: no secrets in error messages
  // BUG-004 fix: do NOT re-throw HttpError - it causes unhandled rejection and crashes the bot.
  // The spec requires the bot to never crash on network errors.
  bot.catch((err) => {
    const ctx = err.ctx;
    if (err.error instanceof GrammyError) {
      appendAuditLog({ event: 'GRAMMY_ERROR', description: err.error.description });
      if (ctx) ctx.reply('Error al procesar el comando.').catch(() => {});
    } else if (err.error instanceof HttpError) {
      appendAuditLog({ event: 'HTTP_ERROR', message: String(err.error.message || err.error) });
      // Log and return - do NOT re-throw, bot must not crash on HTTP errors.
    } else {
      appendAuditLog({ event: 'GENERIC_ERROR', error: String(err.error && err.error.message || err.error) });
    }
  });

  // Register commands
  registerStatusCommand(bot, ctrlCfg);
  registerHelpCommand(bot, ctrlCfg);
  registerStopCommand(bot, ctrlCfg);
  registerLogCommand(bot, ctrlCfg);
  registerSessionCommand(bot, ctrlCfg);
  registerNewSessionCommand(bot, ctrlCfg);
  registerSyncCommand(bot, ctrlCfg);
  registerHitlHandlers(bot, ctrlCfg);

  // Gateway bridge: free text -> QueryMutex -> Agent SDK query() -> response to Telegram.
  // Uses shared global session (Gateway mode). Fallback: IPC queue.
  bot.on('message:text', async (ctx) => {
    try {
      const userId = ctx.from.id;
      const chatId = ctx.chat.id;
      const text = String(ctx.message.text || '').trim();
      if (!text) return;
      appendAuditLog({ event: 'USER_MESSAGE', userId, channel: 'telegram', text: text.substring(0, 200) });

      const state = readState();
      writeState(Object.assign({}, state, {
        claude_status: 'busy',
        last_inject_ts: new Date().toISOString()
      }));

      const queueStatus = queryMutex.getStatus();
      if (queueStatus.active) {
        await ctx.reply('En cola (posicion ' + (queueStatus.queue_depth + 1) + '). Esperando turno...');
      } else {
        await ctx.reply('Procesando via Gateway...');
      }

      // Typing target adapter for Telegram channel
      const typingTarget = {
        sendTyping: () => bot.api.sendChatAction(chatId, 'typing').catch(() => {})
      };

      try {
        const result = await executeQuery(text, 'telegram', typingTarget);
        await sendResultToTelegram(bot, chatId, result.result, {
          sessionId: result.sessionId,
          cost: result.cost,
          turns: result.turns
        });
        writeState(Object.assign({}, readState(), { claude_status: 'idle' }));
      } catch (sdkErr) {
        const errMsg = String(sdkErr.message || sdkErr).substring(0, 300);
        appendAuditLog({ event: 'SDK_FALLBACK', userId, channel: 'telegram', error: errMsg });

        // Fallback: IPC queue for deferred processing.
        appendBotCommand({ action: 'user_message', text, userId, ts: new Date().toISOString() });
        await ctx.reply('Gateway no disponible. Mensaje en cola IPC.\nError: ' + errMsg.substring(0, 100));
        writeState(Object.assign({}, readState(), { claude_status: 'idle' }));
      }
    } catch (_e) {
      appendAuditLog({ event: 'MESSAGE_HANDLER_ERROR', error: String(_e.message || _e).substring(0, 200) });
    }
  });

  // Setup commands in Telegram menu + self-test
  await registerCommands(bot);
  await selfTest(bot, ctrlCfg.authorized_users);

  // Schedule token cleanup every 5 minutes
  const ttlMs = ctrlCfg.confirmation_token_ttl_seconds * 1000;
  _tokenCleanupInterval = setInterval(() => cleanExpiredTokens(ttlMs), 5 * 60 * 1000);

  // SMELL-001 fix: heartbeat runs here in the long-lived daemon process.
  // notification-hook.js only writes the initial tick; periodic writes belong here.
  const hbIntervalSecs = ctrlCfg.heartbeat_interval_seconds || 10;
  const heartbeatTick = () => {
    try {
      const state = readState();
      writeState(Object.assign({}, state, { last_heartbeat: new Date().toISOString() }));
    } catch (_e) {}
  };
  _heartbeatInterval = setInterval(heartbeatTick, hbIntervalSecs * 1000);

  // Start Gateway HTTP server if enabled
  const gatewayCfg = getGatewayConfig();
  if (gatewayCfg.gateway_enabled) {
    const gwDeps = {
      executeQuery,
      getGatewaySessionInfo,
      clearGatewaySession,
      getQueueStatus: () => queryMutex.getStatus()
    };
    const gw = createGatewayServer(gatewayCfg, gwDeps);
    _gatewayServer = gw;
    appendAuditLog({ event: 'GATEWAY_STARTED', port: gatewayCfg.local_port });
  }

  // Graceful shutdown signals
  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);

  // Start long polling (blocking)
  await bot.start();
}

main().catch((err) => {
  appendAuditLog({ event: 'STARTUP_ERROR', error: String(err && err.message || err) });
  process.exit(1);
});
