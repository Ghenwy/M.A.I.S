'use strict';
/**
 * @owner mais_tech_excell
 * notification-bridge.js - Bridge to MAIS+ Notification System
 * v1.0.0
 *
 * Purpose: Integrates audit scheduler with existing notification infrastructure.
 * Provides graceful degradation - notification failures never block audits.
 *
 * Integration:
 * - Uses telegram-adapter.js for Telegram notifications
 * - Uses notification-config.js for configuration
 * - Falls back to console/FileAdapter if Telegram unavailable
 *
 * Error Handling:
 * - All notification methods are non-blocking
 * - Returns false on failure, never throws
 * - Logs errors for debugging
 */

'use strict';

const { TelegramAdapter, ConsoleAdapter, FileAdapter } = require('../../notifications/telegram-adapter');
const { loadConfig } = require('../../notifications/notification-config');
const { getProjectRoot } = require('../../shared/project-root');
const path = require('path');
const fs = require('fs');

/**
 * Simple logger for audit notifications
 */
const logger = {
  info: (msg, meta) => console.log(`[audit-notification-bridge] INFO: ${msg}`, meta ? JSON.stringify(meta) : ''),
  warn: (msg, meta) => console.warn(`[audit-notification-bridge] WARN: ${msg}`, meta ? JSON.stringify(meta) : ''),
  error: (msg, meta) => console.error(`[audit-notification-bridge] ERROR: ${msg}`, meta ? JSON.stringify(meta) : '')
};

/**
 * @owner mais_tech_excell
 * NotificationBridge - Manages audit notifications with graceful degradation
 */
class NotificationBridge {
  constructor() {
    this.config = null;
    this.adapter = null;
    this._init();
  }

  /**
   * Initialize notification adapter based on config
   * Falls back to ConsoleAdapter if Telegram not configured
   * @private
   */
  _init() {
    try {
      this.config = loadConfig();

      if (this.config.enabled) {
        this.adapter = new TelegramAdapter(this.config);
        logger.info('NotificationBridge: Using TelegramAdapter');
      } else {
        this.adapter = new ConsoleAdapter();
        logger.info('NotificationBridge: Telegram not configured, using ConsoleAdapter');
      }
    } catch (err) {
      logger.error({ err: err.message }, 'NotificationBridge init failed, using ConsoleAdapter');
      this.adapter = new ConsoleAdapter();
    }
  }

  /**
   * Send notification about completed audit
   * Formats results as HTML message with key metrics
   *
   * @param {Object} results - Audit results object
   * @param {string} auditType - Type of audit performed
   * @returns {Promise<boolean>} True if notification sent successfully
   */
  async notifyAuditComplete(results, auditType = 'full') {
    try {
      if (!results || typeof results !== 'object') {
        logger.warn('notifyAuditComplete: Invalid results object');
        return false;
      }

      const timestamp = new Date().toISOString();
      const status = this._getAuditStatus(results);

      let message = `<b>🔍 Token Audit Complete</b>\n`;
      message += `<b>Type:</b> ${auditType}\n`;
      message += `<b>Status:</b> ${status}\n`;
      message += `<b>Time:</b> ${timestamp}\n`;

      // Add key metrics
      if (results.score !== undefined) {
        message += `<b>Score:</b> ${results.score}/100\n`;
      }

      if (results.issues !== undefined) {
        message += `<b>Issues:</b> ${results.issues}\n`;
      }

      if (results.filesScanned !== undefined) {
        message += `<b>Files Scanned:</b> ${results.filesScanned}\n`;
      }

      if (results.warnings !== undefined) {
        message += `<b>Warnings:</b> ${results.warnings}\n`;
      }

      // Add critical issues alert
      if (results.criticalIssues && results.criticalIssues > 0) {
        message += `\n⚠️ <b>${results.criticalIssues} CRITICAL issue(s) found!</b>\n`;
      }

      return await this.adapter.send(message);
    } catch (err) {
      logger.error({ err: err.message }, 'notifyAuditComplete failed');
      return false;
    }
  }

  /**
   * Send notification about scheduled audit
   *
   * @param {Date} nextRun - Next scheduled run time
   * @param {string} interval - Schedule interval (daily, weekly, monthly)
   * @returns {Promise<boolean>} True if notification sent successfully
   */
  async notifyAuditScheduled(nextRun, interval = 'weekly') {
    try {
      if (!nextRun) {
        logger.warn('notifyAuditScheduled: Invalid nextRun');
        return false;
      }

      const nextRunStr = nextRun.toISOString();
      const localTime = nextRun.toLocaleString();

      let message = `<b>📅 Token Audit Scheduled</b>\n`;
      message += `<b>Interval:</b> ${interval}\n`;
      message += `<b>Next Run:</b> ${localTime}\n`;
      message += `<b>UTC:</b> ${nextRunStr}\n`;

      return await this.adapter.send(message);
    } catch (err) {
      logger.error({ err: err.message }, 'notifyAuditScheduled failed');
      return false;
    }
  }

  /**
   * Send alert for critical audit issues
   * High-priority notification for urgent problems
   *
   * @param {Object} issue - Issue object with details
   * @param {string} severity - Issue severity (CRITICAL, HIGH, MEDIUM, LOW)
   * @returns {Promise<boolean>} True if notification sent successfully
   */
  async notifyAlert(issue, severity = 'HIGH') {
    try {
      if (!issue || typeof issue !== 'object') {
        logger.warn('notifyAlert: Invalid issue object');
        return false;
      }

      const emoji = this._getSeverityEmoji(severity);
      const timestamp = new Date().toISOString();

      let message = `${emoji} <b>Token Audit Alert</b>\n`;
      message += `<b>Severity:</b> ${severity}\n`;
      message += `<b>Time:</b> ${timestamp}\n`;

      if (issue.code) {
        message += `<b>Code:</b> ${issue.code}\n`;
      }

      if (issue.message) {
        message += `<b>Message:</b> ${issue.message}\n`;
      }

      if (issue.file) {
        message += `<b>File:</b> ${issue.file}\n`;
      }

      if (issue.line) {
        message += `<b>Line:</b> ${issue.line}\n`;
      }

      return await this.adapter.send(message);
    } catch (err) {
      logger.error({ err: err.message }, 'notifyAlert failed');
      return false;
    }
  }

  /**
   * Send notification about audit failure
   *
   * @param {Error} error - Error object
   * @param {string} context - Context where failure occurred
   * @returns {Promise<boolean>} True if notification sent successfully
   */
  async notifyAuditFailure(error, context = 'unknown') {
    try {
      const timestamp = new Date().toISOString();

      let message = `<b>❌ Token Audit Failed</b>\n`;
      message += `<b>Context:</b> ${context}\n`;
      message += `<b>Time:</b> ${timestamp}\n`;

      if (error) {
        const errorMessage = error.message || String(error);
        // Sanitize error message for HTML
        const sanitized = errorMessage
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        message += `<b>Error:</b> ${sanitized}\n`;
      }

      return await this.adapter.send(message);
    } catch (err) {
      logger.error({ err: err.message }, 'notifyAuditFailure failed');
      return false;
    }
  }

  /**
   * Get status emoji for audit results
   * @private
   */
  _getAuditStatus(results) {
    if (results.criticalIssues && results.criticalIssues > 0) {
      return '🔴 CRITICAL';
    }
    if (results.issues && results.issues > 0) {
      return '🟡 WARNINGS';
    }
    return '🟢 OK';
  }

  /**
   * Get emoji for severity level
   * @private
   */
  _getSeverityEmoji(severity) {
    const emojis = {
      'CRITICAL': '🔴',
      'HIGH': '🟠',
      'MEDIUM': '🟡',
      'LOW': '🔵'
    };
    return emojis[severity] || '⚪';
  }

  /**
   * Test notification connectivity
   * Useful for verifying notification setup
   *
   * @returns {Promise<boolean>} True if test notification successful
   */
  async testConnectivity() {
    try {
      const message = `<b>🔔 Notification Test</b>\n`;
      message += `Token Audit notification system is working.\n`;
      message += `Time: ${new Date().toISOString()}\n`;

      return await this.adapter.send(message);
    } catch (err) {
      logger.error({ err: err.message }, 'testConnectivity failed');
      return false;
    }
  }
}

/**
 * @owner mais_tech_excell
 * Create singleton instance
 */
let bridgeInstance = null;

/**
 * @owner mais_tech_excell
 * Get singleton NotificationBridge instance
 *
 * @returns {NotificationBridge} Singleton instance
 */
function getBridge() {
  if (!bridgeInstance) {
    bridgeInstance = new NotificationBridge();
  }
  return bridgeInstance;
}

module.exports = { NotificationBridge, getBridge };
