'use strict';
/** @owner mais_ops_docs_one */
/**
 * MAIS+ Telegram Gateway - Shared Constants
 *
 * Centralizes magic numbers used across bot-daemon, sdk-bridge,
 * and notification-hook to prevent divergence.
 *
 * Telegram API hard limit: 4096 characters per message.
 * We use 4000 as safe margin for Markdown formatting overhead.
 */
'use strict';

/** Max characters per Telegram message (safe margin below API limit of 4096) */
const TELEGRAM_MAX_MSG_LEN = 4000;

/** Typing indicator refresh interval (ms) */
const TYPING_INTERVAL_MS = 4000;

/** Max agentic turns per SDK query */
const MAX_TURNS = 25;

module.exports = {
  TELEGRAM_MAX_MSG_LEN,
  TYPING_INTERVAL_MS,
  MAX_TURNS
};
