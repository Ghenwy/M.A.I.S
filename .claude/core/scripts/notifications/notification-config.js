/**
 * MAIS+ Notification Config - Cargador de configuracion
 *
 * Lee settings.local.json y retorna configuracion tipada.
 * NUNCA accede a process.env directamente (NJS-CONF-001).
 * Detecta token placeholder y retorna config con enabled:false.
 *
 * @module notification-config
 * @version 1.0.0
 */

'use strict';

const path = require('path');
const { readJson } = require('../shared/file-utils');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SETTINGS_LOCAL_PATH = path.join(PROJECT_ROOT, '.claude', 'settings.local.json');
const SETTINGS_TEMPLATE_PATH = path.join(PROJECT_ROOT, '.claude', 'settings.template.json');

const DEFAULT_CONFIG = {
  enabled: false,
  bot_token: '',
  chat_id: '',
  verbosity: 'normal',
  batch_window_ms: 30000,
  digest_interval_ms: 300000,
  allowed_chat_ids: []
};

const PLACEHOLDER_TOKENS = ['YOUR_BOT_TOKEN_HERE', 'YOUR_CHAT_ID_HERE', '__'];

/**
 * Detect if a value is a placeholder (not configured yet).
 *
 * @param {string} value
 * @returns {boolean}
 */
function isPlaceholder(value) {
  if (!value || typeof value !== 'string') return true;
  return PLACEHOLDER_TOKENS.some(p => value.includes(p));
}

/**
 * Mask bot token for safe logging.
 *
 * @param {string} token
 * @returns {string}
 */
function maskToken(token) {
  if (!token || typeof token !== 'string' || token.length < 4) return 'tg:****';
  return 'tg:****' + token.slice(-4);
}

/**
 * Load and validate notification configuration.
 * Reads settings.local.json first, falls back to template schema.
 * Returns config with enabled:false when token is placeholder.
 *
 * @returns {Object} Typed config object with 7 fields
 */
function loadConfig() {
  const settings = readJson(SETTINGS_LOCAL_PATH, null) ||
                   readJson(SETTINGS_TEMPLATE_PATH, {});

  const secrets = settings.secrets || {};
  const notif = settings.notifications || {};

  const botToken = (secrets.telegram_bot_token && secrets.telegram_bot_token.value) || '';
  const chatId = (secrets.telegram_chat_id && secrets.telegram_chat_id.value) || '';

  const tokenOk = !isPlaceholder(botToken);
  const chatOk = !isPlaceholder(chatId);
  const configuredOk = tokenOk && chatOk;

  return {
    enabled: configuredOk ? (notif.enabled !== false) : false,
    bot_token: botToken,
    chat_id: chatId,
    verbosity: notif.verbosity || DEFAULT_CONFIG.verbosity,
    batch_window_ms: typeof notif.batch_window_ms === 'number' ? notif.batch_window_ms : DEFAULT_CONFIG.batch_window_ms,
    digest_interval_ms: typeof notif.digest_interval_ms === 'number' ? notif.digest_interval_ms : DEFAULT_CONFIG.digest_interval_ms,
    allowed_chat_ids: Array.isArray(notif.allowed_chat_ids) ? notif.allowed_chat_ids : DEFAULT_CONFIG.allowed_chat_ids
  };
}

/**
 * Check if notifications are fully configured (non-placeholder token and chat_id).
 *
 * @returns {boolean}
 */
function isConfigured() {
  const config = loadConfig();
  return !isPlaceholder(config.bot_token) && !isPlaceholder(config.chat_id);
}

const DEFAULT_CONTROL_CONFIG = {
  control_enabled: false,
  authorized_users: [],
  confirmation_token_ttl_seconds: 60,
  rate_limit_requests: 3,
  rate_limit_window_seconds: 2,
  command_cooldown_seconds: 30,
  heartbeat_interval_seconds: 10,
  ipc_dir: '.claude/Framework/temp/bot-ipc/'
};

/**
 * Load bidirectional control configuration from settings.local.json.
 * Returns defaults if not configured.
 *
 * @returns {Object} Control config with authorized_users, TTL, rate limits, etc.
 */
function getControlConfig() {
  const settings = readJson(SETTINGS_LOCAL_PATH, null) ||
                   readJson(SETTINGS_TEMPLATE_PATH, {});

  const tg = settings.telegram || {};
  const ctrl = tg.bidirectional_control || {};

  return {
    control_enabled: typeof ctrl.control_enabled === 'boolean' ? ctrl.control_enabled : DEFAULT_CONTROL_CONFIG.control_enabled,
    authorized_users: Array.isArray(ctrl.authorized_users) ? ctrl.authorized_users : DEFAULT_CONTROL_CONFIG.authorized_users,
    confirmation_token_ttl_seconds: typeof ctrl.confirmation_token_ttl_seconds === 'number' ? ctrl.confirmation_token_ttl_seconds : DEFAULT_CONTROL_CONFIG.confirmation_token_ttl_seconds,
    rate_limit_requests: typeof ctrl.rate_limit_requests === 'number' ? ctrl.rate_limit_requests : DEFAULT_CONTROL_CONFIG.rate_limit_requests,
    rate_limit_window_seconds: typeof ctrl.rate_limit_window_seconds === 'number' ? ctrl.rate_limit_window_seconds : DEFAULT_CONTROL_CONFIG.rate_limit_window_seconds,
    command_cooldown_seconds: typeof ctrl.command_cooldown_seconds === 'number' ? ctrl.command_cooldown_seconds : DEFAULT_CONTROL_CONFIG.command_cooldown_seconds,
    heartbeat_interval_seconds: typeof ctrl.heartbeat_interval_seconds === 'number' ? ctrl.heartbeat_interval_seconds : DEFAULT_CONTROL_CONFIG.heartbeat_interval_seconds,
    ipc_dir: typeof ctrl.ipc_dir === 'string' ? ctrl.ipc_dir : DEFAULT_CONTROL_CONFIG.ipc_dir
  };
}

module.exports = { loadConfig, isConfigured, maskToken, DEFAULT_CONFIG, getControlConfig, DEFAULT_CONTROL_CONFIG };
