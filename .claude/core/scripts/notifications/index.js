/**
 * MAIS+ Notifications - Public API
 * init/notify/shutdown - ALL NEVER throw (graceful degradation).
 * @module notifications @version 1.0.0
 */
'use strict';

const pino = require('pino');
const { loadConfig, isConfigured, maskToken } = require('./notification-config');
const { renderTemplate } = require('./templates');
const { TelegramAdapter, ConsoleAdapter, FileAdapter } = require('./telegram-adapter');
const pipeline = require('./notification-pipeline');
const bus = require('./notification-bus');

const logger = pino({ name: 'notifications', level: 'info' });
let _initialized = false;
let _noop = true;

async function init(config) {
  try {
    const cfg = config || loadConfig();
    _noop = !isConfigured() && !(config && config.bot_token && !config.bot_token.includes('YOUR_'));
    if (_noop) {
      logger.info({ mode: 'noop' }, 'Notifications noop mode');
      _initialized = true; return;
    }
    let adapter;
    if (cfg.use_file_adapter) adapter = new FileAdapter();
    else if (process.env.NODE_ENV === 'development') adapter = new ConsoleAdapter();
    else adapter = new TelegramAdapter(cfg);
    pipeline.init(adapter, renderTemplate, cfg);
    // Connect bus to pipeline for direct emissions (bypasses eventBus colon-mapping)
    bus.subscribe({ on: function() {} }, pipeline);
    logger.info({ token: maskToken(cfg.bot_token), adapter: adapter.constructor.name }, 'Notifications initialized');
    _initialized = true;
  } catch (e) {
    logger.error({ err: e.message }, 'init() failed - noop mode');
    _noop = true; _initialized = true;
  }
}

function notify(eventType, payload) {
  try {
    if (_noop || !_initialized || !eventType) return;
    bus.emit(eventType, payload || {});
  } catch (e) {
    logger.error({ err: e.message, eventType }, 'notify() error');
  }
}

async function shutdown() {
  try {
    if (!_initialized) return;
    bus.unsubscribe();
    pipeline.shutdown();
    _initialized = false; _noop = true;
    logger.info('Notifications shutdown');
  } catch (e) {
    logger.error({ err: e.message }, 'shutdown() error');
  }
}

// TODO Phase 2: CommandGateway for remote control via Telegram bot commands

module.exports = { init, notify, shutdown };
