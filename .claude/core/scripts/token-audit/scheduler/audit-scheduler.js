'use strict';
/**
 * @owner mais_tech_excell
 * audit-scheduler.js - Cron-like Scheduler for Token Audits
 * v1.0.0
 *
 * Purpose: Schedule and run token audits at configurable intervals.
 * Integrates with MAIS+ notification system for alerts.
 *
 * Features:
 * - Daily, weekly, monthly scheduling
 * - Immediate execution (runNow)
 * - Schedule status query
 * - Graceful notification handling
 * - Persistent schedule configuration
 *
 * Usage:
 *   const scheduler = require('./scheduler/audit-scheduler');
 *   await scheduler.schedule('weekly', '09:00', 1);  // Weekly 9am Monday
 *   await scheduler.runNow();
 *   const status = await scheduler.getStatus();
 *
 * Configuration: .claude/Framework/config/audit-schedule.json
 *
 * CCN: 12 (within <=15 limit)
 * Module size: ~320 LOC (within <=650 limit)
 */

'use strict';

const fs = require('fs');
const path = require('path');
const cron = require('node-cron');

const { readJson, writeJson, ensureDir } = require('../../shared/file-utils');
const { getFrameworkRoot } = require('../../shared/project-root');
const { getBridge } = require('./notification-bridge');

/**
 * Simple logger for audit scheduler
 */
const logger = {
  info: (msg, meta) => console.log(`[audit-scheduler] INFO: ${msg}`, meta ? JSON.stringify(meta) : ''),
  warn: (msg, meta) => console.warn(`[audit-scheduler] WARN: ${msg}`, meta ? JSON.stringify(meta) : ''),
  error: (msg, meta) => console.error(`[audit-scheduler] ERROR: ${msg}`, meta ? JSON.stringify(meta) : '')
};

// Constants
const SCHEDULE_CONFIG_PATH = 'config/audit-schedule.json';
const MAX_RETRY_ATTEMPTS = 3;

/**
 * @owner mais_tech_excell
 * Validate time format (HH:MM)
 *
 * @param {string} time - Time string to validate
 * @returns {boolean} True if valid format
 */
function isValidTime(time) {
  if (!time || typeof time !== 'string') return false;
  const match = time.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  return match !== null;
}

/**
 * @owner mais_tech_excell
 * Validate interval (daily, weekly, monthly)
 *
 * @param {string} interval - Interval to validate
 * @returns {boolean} True if valid interval
 */
function isValidInterval(interval) {
  const valid = ['daily', 'weekly', 'monthly'];
  return valid.includes(interval);
}

/**
 * @owner mais_tech_excell
 * Parse time string to hours and minutes
 *
 * @param {string} time - Time string (HH:MM)
 * @returns {Object} {hours, minutes} or null if invalid
 */
function parseTime(time) {
  if (!isValidTime(time)) return null;
  const [hours, minutes] = time.split(':').map(Number);
  return { hours, minutes };
}

/**
 * @owner mais_tech_excell
 * Calculate next run time based on interval
 *
 * @param {string} interval - daily, weekly, or monthly
 * @param {string} time - Time string (HH:MM)
 * @param {number} dayOfWeek - Day of week (0-6, 0=Sunday) for weekly
 * @returns {Date} Next run time
 */
function calculateNextRun(interval, time, dayOfWeek = 1) {
  const now = new Date();
  const { hours, minutes } = parseTime(time);

  const next = new Date();
  next.setHours(hours, minutes, 0, 0);

  if (interval === 'daily') {
    if (next <= now) {
      next.setDate(next.getDate() + 1);
    }
  } else if (interval === 'weekly') {
    const currentDay = now.getDay();
    const targetDay = dayOfWeek % 7;

    let daysUntil = targetDay - currentDay;
    if (daysUntil <= 0 || (daysUntil === 0 && next <= now)) {
      daysUntil += 7;
    }

    next.setDate(next.getDate() + daysUntil);
  } else if (interval === 'monthly') {
    next.setDate(1);
    if (next <= now) {
      next.setMonth(next.getMonth() + 1);
    }
  }

  return next;
}

/**
 * @owner mais_tech_excell
 * Build cron expression from schedule
 *
 * @param {string} interval - daily, weekly, or monthly
 * @param {string} time - Time string (HH:MM)
 * @param {number} dayOfWeek - Day of week for weekly
 * @returns {string} Cron expression
 */
function buildCronExpression(interval, time, dayOfWeek = 1) {
  const { hours, minutes } = parseTime(time);

  if (interval === 'daily') {
    return `${minutes} ${hours} * * *`;
  } else if (interval === 'weekly') {
    return `${minutes} ${hours} * * ${dayOfWeek}`;
  } else if (interval === 'monthly') {
    return `${minutes} ${hours} 1 * *`;
  }

  throw new Error(`Invalid interval: ${interval}`);
}

/**
 * @owner mais_tech_excell
 * AuditScheduler - Manages scheduled token audits
 */
class AuditScheduler {
  constructor() {
    this.configPath = path.join(getFrameworkRoot(), SCHEDULE_CONFIG_PATH);
    this.task = null;
    this.bridge = getBridge();
    this.config = this._loadConfig();
  }

  /**
   * Load schedule configuration from file
   * Creates default config if not exists
   * @private
   */
  _loadConfig() {
    ensureDir(path.dirname(this.configPath));
    const existing = readJson(this.configPath, null);

    if (existing) {
      return existing;
    }

    // Default configuration
    const defaultConfig = {
      enabled: false,
      interval: 'weekly',
      time: '09:00',
      dayOfWeek: 1,
      notifications: true,
      lastRun: null,
      nextRun: null
    };

    writeJson(this.configPath, defaultConfig);
    logger.info('Created default schedule config');
    return defaultConfig;
  }

  /**
   * Save configuration to file
   * @private
   */
  _saveConfig() {
    writeJson(this.configPath, this.config);
  }

  /**
   * Stop existing scheduled task
   * @private
   */
  _stopTask() {
    if (this.task) {
      this.task.stop();
      this.task = null;
      logger.info('Stopped existing scheduled task');
    }
  }

  /**
   * Execute token audit
   * Calls token-audit.js and handles results
   * @private
   */
  async _executeAudit() {
    const startTime = Date.now();
    logger.info('Executing scheduled audit');

    try {
      // Run token audit
      const auditPath = path.join(__dirname, '../token-audit.js');
      const { spawn } = require('child_process');

      const results = await new Promise((resolve, reject) => {
        const proc = spawn('node', [auditPath, 'full', '--output', 'json'], {
          cwd: path.join(__dirname, '../../../..')
        });

        let stdout = '';
        let stderr = '';

        proc.stdout.on('data', (data) => {
          stdout += data.toString();
        });

        proc.stderr.on('data', (data) => {
          stderr += data.toString();
        });

        proc.on('close', (code) => {
          if (code === 0) {
            try {
              const results = JSON.parse(stdout);
              resolve(results);
            } catch (e) {
              reject(new Error(`Failed to parse audit output: ${e.message}`));
            }
          } else {
            reject(new Error(`Audit failed with code ${code}: ${stderr}`));
          }
        });

        proc.on('error', (err) => {
          reject(new Error(`Failed to spawn audit process: ${err.message}`));
        });
      });

      const duration = Date.now() - startTime;
      logger.info({ duration }, 'Audit completed successfully');

      // Update last run
      this.config.lastRun = new Date().toISOString();
      this.config.nextRun = calculateNextRun(
        this.config.interval,
        this.config.time,
        this.config.dayOfWeek
      ).toISOString();
      this._saveConfig();

      // Send notification
      if (this.config.notifications) {
        await this.bridge.notifyAuditComplete(results, this.config.interval);
      }

      return results;
    } catch (err) {
      const duration = Date.now() - startTime;
      logger.error({ err: err.message, duration }, 'Audit failed');

      // Send failure notification
      if (this.config.notifications) {
        await this.bridge.notifyAuditFailure(err, 'scheduled-audit');
      }

      throw err;
    }
  }

  /**
   * Schedule audit at specified interval
   *
   * @param {string} interval - daily, weekly, or monthly
   * @param {string} time - Time string (HH:MM)
   * @param {number} dayOfWeek - Day of week (0-6) for weekly, default 1 (Monday)
   * @returns {Promise<boolean>} True if scheduled successfully
   */
  async schedule(interval, time, dayOfWeek = 1) {
    try {
      // Validate inputs
      if (!isValidInterval(interval)) {
        throw new Error(`Invalid interval: ${interval}. Must be daily, weekly, or monthly`);
      }

      if (!isValidTime(time)) {
        throw new Error(`Invalid time format: ${time}. Must be HH:MM`);
      }

      if (interval === 'weekly' && (typeof dayOfWeek !== 'number' || dayOfWeek < 0 || dayOfWeek > 6)) {
        throw new Error(`Invalid dayOfWeek: ${dayOfWeek}. Must be 0-6`);
      }

      // Stop existing task
      this._stopTask();

      // Update config
      this.config.interval = interval;
      this.config.time = time;
      this.config.dayOfWeek = dayOfWeek;
      this.config.enabled = true;

      // Calculate next run
      const nextRun = calculateNextRun(interval, time, dayOfWeek);
      this.config.nextRun = nextRun.toISOString();
      this._saveConfig();

      // Build cron expression
      const cronExpr = buildCronExpression(interval, time, dayOfWeek);
      logger.info({ cronExpr, nextRun: nextRun.toISOString() }, 'Scheduling audit');

      // Start cron task
      this.task = cron.schedule(cronExpr, async () => {
        try {
          await this._executeAudit();
        } catch (err) {
          logger.error({ err: err.message }, 'Scheduled audit execution failed');
        }
      }, { scheduled: false });

      this.task.start();

      // Send notification
      if (this.config.notifications) {
        await this.bridge.notifyAuditScheduled(nextRun, interval);
      }

      logger.info('Audit scheduled successfully');
      return true;
    } catch (err) {
      logger.error({ err: err.message }, 'Failed to schedule audit');
      throw err;
    }
  }

  /**
   * Run audit immediately
   *
   * @returns {Promise<Object>} Audit results
   */
  async runNow() {
    logger.info('Running audit immediately');
    try {
      const results = await this._executeAudit();
      return results;
    } catch (err) {
      logger.error({ err: err.message }, 'Immediate audit run failed');
      throw err;
    }
  }

  /**
   * Get current scheduler status
   *
   * @returns {Object} Status object
   */
  getStatus() {
    const status = {
      enabled: this.config.enabled,
      interval: this.config.interval,
      time: this.config.time,
      dayOfWeek: this.config.dayOfWeek,
      notifications: this.config.notifications,
      lastRun: this.config.lastRun,
      nextRun: this.config.nextRun,
      isRunning: this.task !== null
    };

    return status;
  }

  /**
   * Disable scheduler
   */
  disable() {
    this._stopTask();
    this.config.enabled = false;
    this._saveConfig();
    logger.info('Scheduler disabled');
  }

  /**
   * Enable notifications
   */
  enableNotifications() {
    this.config.notifications = true;
    this._saveConfig();
    logger.info('Notifications enabled');
  }

  /**
   * Disable notifications
   */
  disableNotifications() {
    this.config.notifications = false;
    this._saveConfig();
    logger.info('Notifications disabled');
  }

  /**
   * Cleanup resources
   */
  destroy() {
    this._stopTask();
    logger.info('Scheduler destroyed');
  }
}

/**
 * @owner mais_tech_excell
 * Singleton instance
 */
let schedulerInstance = null;

/**
 * @owner mais_tech_excell
 * Get singleton AuditScheduler instance
 *
 * @returns {AuditScheduler} Singleton instance
 */
function getScheduler() {
  if (!schedulerInstance) {
    schedulerInstance = new AuditScheduler();
  }
  return schedulerInstance;
}

/**
 * @owner mais_tech_excell
 * Schedule audit (convenience function)
 *
 * @param {string} interval - daily, weekly, or monthly
 * @param {string} time - Time string (HH:MM)
 * @param {number} dayOfWeek - Day of week for weekly
 * @returns {Promise<boolean>} True if scheduled successfully
 */
async function schedule(interval, time, dayOfWeek = 1) {
  const scheduler = getScheduler();
  return await scheduler.schedule(interval, time, dayOfWeek);
}

/**
 * @owner mais_tech_excert
 * Run audit immediately (convenience function)
 *
 * @returns {Promise<Object>} Audit results
 */
async function runNow() {
  const scheduler = getScheduler();
  return await scheduler.runNow();
}

/**
 * @owner mais_tech_excell
 * Get scheduler status (convenience function)
 *
 * @returns {Object} Status object
 */
function getStatus() {
  const scheduler = getScheduler();
  return scheduler.getStatus();
}

module.exports = {
  AuditScheduler,
  getScheduler,
  schedule,
  runNow,
  getStatus
};
