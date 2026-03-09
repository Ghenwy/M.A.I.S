'use strict';
/** @owner mais_ops_docs_one */
/**
 * MAIS+ Bot Daemon - Telegram bot for bidirectional CLI control
 *
 * Implements grammy-based long-poll bot with:
 * - Authentication middleware (bot-security.js)
 * - Rate limiting (@grammyjs/ratelimiter)
 * - Commands: /status /help /stop /log (via bot-commands.js)
 * - Bidirectional bridge: free text -> Agent SDK query() -> Claude Code
 * - HITL approval gateway via IPC (via bot-hitl.js)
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
const { Bot, GrammyError, HttpError } = require('grammy');
const {
  createAuthMiddleware,
  cleanExpiredTokens,
  appendAuditLog,
  createRateLimiter
} = require('./bot-security');
const {
  readState,
  writeState,
  cleanupIpc
} = require('./bot-ipc');
const { loadConfig, getControlConfig, getGatewayConfig } = require('./notification-config');
const {
  executeQuery,
  clearGatewaySession,
  getGatewaySessionInfo,
  queryMutex,
  sendResultToTelegram
} = require('./sdk-bridge');
const { createGatewayServer } = require('./gateway-http');
const {
  registerStatusCommand,
  registerHelpCommand,
  registerStopCommand,
  registerLogCommand,
  registerSessionCommand,
  registerNewSessionCommand,
  registerSyncCommand
} = require('./bot-commands');
const { registerHitlHandlers } = require('./bot-hitl');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');

/** Heartbeat thresholds in seconds */
const HB_LIVE_THRESHOLD = 15;
const HB_STALE_THRESHOLD = 60;

/** SIGTERM/SIGINT handler reference (set in main) */
let _bot = null;
let _watcher = null;
let _tokenCleanupInterval = null;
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
  const bot = new Bot(cfg.bot_token, {
    client: { timeoutSeconds: 30 }
  });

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
 * Graceful shutdown: stop bot, cleanup IPC, exit.
 */
function gracefulShutdown() {
  if (_gatewayServer) {
    try { _gatewayServer.close(); } catch (_e) { appendAuditLog({ event: 'SHUTDOWN_ERR', component: 'gateway', error: String(_e && _e.message || _e) }); }
    _gatewayServer = null;
  }
  if (_watcher) {
    try { _watcher.close(); } catch (_e) { appendAuditLog({ event: 'SHUTDOWN_ERR', component: 'watcher', error: String(_e && _e.message || _e) }); }
    _watcher = null;
  }
  if (_tokenCleanupInterval) {
    clearInterval(_tokenCleanupInterval);
    _tokenCleanupInterval = null;
  }
  if (_heartbeatInterval) {
    clearInterval(_heartbeatInterval);
    _heartbeatInterval = null;
  }
  cleanupIpc();
  if (_bot) {
    try { _bot.stop(); } catch (_e) { appendAuditLog({ event: 'SHUTDOWN_ERR', component: 'bot', error: String(_e && _e.message || _e) }); }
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

  // Register commands (pass readHeartbeatStatus to status handler via bot-commands)
  registerStatusCommand(bot, ctrlCfg, readHeartbeatStatus);
  registerHelpCommand(bot, ctrlCfg);
  registerStopCommand(bot, ctrlCfg, gracefulShutdown);
  registerLogCommand(bot, ctrlCfg);
  registerSessionCommand(bot, ctrlCfg);
  registerNewSessionCommand(bot, ctrlCfg);
  registerSyncCommand(bot, ctrlCfg);
  _watcher = registerHitlHandlers(bot, ctrlCfg);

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
        const { appendBotCommand } = require('./bot-ipc');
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

  const hbIntervalSecs = ctrlCfg.heartbeat_interval_seconds || 10;
  const heartbeatTick = () => {
    try {
      const state = readState();
      writeState(Object.assign({}, state, { last_heartbeat: new Date().toISOString() }));
    } catch (_e) { appendAuditLog({ event: 'HEARTBEAT_ERR', error: String(_e && _e.message || _e) }); }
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
