'use strict';
/**
 * @owner mais_tech_excell
 * audit-scheduler.test.js - Test Suite for Audit Scheduler
 * v1.0.0
 *
 * Test coverage for:
 * - AuditScheduler class functionality
 * - NotificationBridge integration
 * - Schedule calculation logic
 * - Configuration persistence
 * - CLI integration
 *
 * Run: node .claude/core/test/runner.js --suite=audit-scheduler --verbose
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');

const { readJson, writeJson } = require('../../../scripts/shared/file-utils');
const { getFrameworkRoot } = require('../../../scripts/shared/project-root');

// Test utilities
const TEST_CONFIG_PATH = path.join(getFrameworkRoot(), 'config', 'audit-schedule.json');

/**
 * Clean up test config file
 */
function cleanupTestConfig() {
  try {
    if (fs.existsSync(TEST_CONFIG_PATH)) {
      fs.unlinkSync(TEST_CONFIG_PATH);
    }
  } catch (e) {
    // Ignore cleanup errors
  }
}

/**
 * Test suite for NotificationBridge
 */
describe('NotificationBridge', () => {
  const { NotificationBridge } = require('../../../scripts/token-audit/scheduler/notification-bridge');

  it('should create NotificationBridge instance', () => {
    const bridge = new NotificationBridge();
    assert.ok(bridge);
    assert.strictEqual(typeof bridge.send, 'function');
  });

  it('should get singleton bridge instance', () => {
    const { getBridge } = require('../../../scripts/token-audit/scheduler/notification-bridge');
    const bridge1 = getBridge();
    const bridge2 = getBridge();
    assert.strictEqual(bridge1, bridge2, 'Should return same instance');
  });

  it('should handle notifyAuditComplete gracefully', async () => {
    const bridge = new NotificationBridge();
    const results = {
      score: 85,
      issues: 2,
      criticalIssues: 0,
      filesScanned: 100,
      warnings: 1
    };
    const result = await bridge.notifyAuditComplete(results, 'weekly');
    assert.strictEqual(typeof result, 'boolean');
  });

  it('should handle notifyAuditScheduled gracefully', async () => {
    const bridge = new NotificationBridge();
    const nextRun = new Date(Date.now() + 86400000); // Tomorrow
    const result = await bridge.notifyAuditScheduled(nextRun, 'weekly');
    assert.strictEqual(typeof result, 'boolean');
  });

  it('should handle notifyAlert gracefully', async () => {
    const bridge = new NotificationBridge();
    const issue = {
      code: 'TEST-001',
      message: 'Test issue',
      file: 'test.js',
      line: 42
    };
    const result = await bridge.notifyAlert(issue, 'HIGH');
    assert.strictEqual(typeof result, 'boolean');
  });

  it('should handle testConnectivity gracefully', async () => {
    const bridge = new NotificationBridge();
    const result = await bridge.testConnectivity();
    assert.strictEqual(typeof result, 'boolean');
  });
});

/**
 * Test suite for AuditScheduler
 */
describe('AuditScheduler', () => {
  let scheduler;

  beforeEach(() => {
    cleanupTestConfig();
    // Clear require cache to get fresh instance
    delete require.cache[require.resolve('../../../scripts/token-audit/scheduler/audit-scheduler')];
    const { AuditScheduler } = require('../../../scripts/token-audit/scheduler/audit-scheduler');
    scheduler = new AuditScheduler();
  });

  afterEach(() => {
    if (scheduler) {
      scheduler.destroy();
    }
    cleanupTestConfig();
  });

  it('should create AuditScheduler instance', () => {
    assert.ok(scheduler);
    assert.ok(scheduler.config);
  });

  it('should load default config', () => {
    const config = scheduler.config;
    assert.strictEqual(config.enabled, false);
    assert.strictEqual(config.interval, 'weekly');
    assert.strictEqual(config.time, '09:00');
    assert.strictEqual(config.dayOfWeek, 1);
    assert.strictEqual(config.notifications, true);
  });

  it('should get scheduler status', () => {
    const status = scheduler.getStatus();
    assert.ok(status);
    assert.strictEqual(typeof status.enabled, 'boolean');
    assert.strictEqual(typeof status.interval, 'string');
    assert.strictEqual(typeof status.time, 'string');
    assert.strictEqual(typeof status.isRunning, 'boolean');
  });

  it('should enable and disable notifications', () => {
    scheduler.disableNotifications();
    assert.strictEqual(scheduler.config.notifications, false);

    scheduler.enableNotifications();
    assert.strictEqual(scheduler.config.notifications, true);
  });

  it('should disable scheduler', () => {
    scheduler.disable();
    assert.strictEqual(scheduler.config.enabled, false);
  });
});

/**
 * Test suite for schedule calculation logic
 */
describe('Schedule Calculation', () => {
  const { calculateNextRun, buildCronExpression } = require('../../../scripts/token-audit/scheduler/audit-scheduler');

  it('should calculate next daily run', () => {
    const next = calculateNextRun('daily', '09:00');
    assert.ok(next instanceof Date);
    assert.ok(next.getTime() > Date.now());
  });

  it('should calculate next weekly run', () => {
    const next = calculateNextRun('weekly', '09:00', 1);
    assert.ok(next instanceof Date);
    assert.ok(next.getTime() > Date.now());
  });

  it('should calculate next monthly run', () => {
    const next = calculateNextRun('monthly', '09:00');
    assert.ok(next instanceof Date);
    assert.ok(next.getTime() > Date.now());
  });

  it('should build cron expression for daily', () => {
    const expr = buildCronExpression('daily', '09:00');
    assert.strictEqual(expr, '0 9 * * *');
  });

  it('should build cron expression for weekly', () => {
    const expr = buildCronExpression('weekly', '09:00', 1);
    assert.strictEqual(expr, '0 9 * * 1');
  });

  it('should build cron expression for monthly', () => {
    const expr = buildCronExpression('monthly', '09:00');
    assert.strictEqual(expr, '0 9 1 * *');
  });

  it('should throw error for invalid interval', () => {
    assert.throws(() => {
      buildCronExpression('invalid', '09:00');
    });
  });
});

/**
 * Test suite for validation functions
 */
describe('Validation Functions', () => {
  const { isValidTime, isValidInterval, parseTime } = require('../../../scripts/token-audit/scheduler/audit-scheduler');

  it('should validate time format', () => {
    assert.strictEqual(isValidTime('09:00'), true);
    assert.strictEqual(isValidTime('23:59'), true);
    assert.strictEqual(isValidTime('00:00'), true);
    assert.strictEqual(isValidTime('24:00'), false);
    assert.strictEqual(isValidTime('9:00'), false);
    assert.strictEqual(isValidTime('09:60'), false);
    assert.strictEqual(isValidTime('invalid'), false);
  });

  it('should validate interval', () => {
    assert.strictEqual(isValidInterval('daily'), true);
    assert.strictEqual(isValidInterval('weekly'), true);
    assert.strictEqual(isValidInterval('monthly'), true);
    assert.strictEqual(isValidInterval('invalid'), false);
  });

  it('should parse time string', () => {
    const result = parseTime('09:30');
    assert.deepStrictEqual(result, { hours: 9, minutes: 30 });
  });

  it('should return null for invalid time', () => {
    const result = parseTime('invalid');
    assert.strictEqual(result, null);
  });
});

/**
 * Test suite for convenience functions
 */
describe('Convenience Functions', () => {
  beforeEach(() => {
    cleanupTestConfig();
    // Clear require cache
    delete require.cache[require.resolve('../../../scripts/token-audit/scheduler/audit-scheduler')];
  });

  afterEach(() => {
    cleanupTestConfig();
  });

  it('should get scheduler status via convenience function', () => {
    const { getStatus } = require('../../../scripts/token-audit/scheduler/audit-scheduler');
    const status = getStatus();
    assert.ok(status);
    assert.strictEqual(typeof status.enabled, 'boolean');
  });
});

/**
 * Test suite for CLI integration
 */
describe('CLI Integration', () => {
  it('should have schedule subcommand in token-audit.js', () => {
    const tokenAuditPath = path.join(__dirname, '../../../scripts/token-audit/token-audit.js');
    const content = fs.readFileSync(tokenAuditPath, 'utf8');
    assert.ok(content.includes('schedule'), 'token-audit.js should have schedule subcommand');
    assert.ok(content.includes('--daily'), 'token-audit.js should have --daily flag');
    assert.ok(content.includes('--weekly'), 'token-audit.js should have --weekly flag');
    assert.ok(content.includes('--monthly'), 'token-audit.js should have --monthly flag');
  });

  it('should have schedule CLI flags registered', () => {
    const tokenAuditPath = path.join(__dirname, '../../../scripts/token-audit/token-audit.js');
    const content = fs.readFileSync(tokenAuditPath, 'utf8');
    assert.ok(content.includes('--time'), 'token-audit.js should have --time flag');
    assert.ok(content.includes('--day'), 'token-audit.js should have --day flag');
    assert.ok(content.includes('--run-now'), 'token-audit.js should have --run-now flag');
    assert.ok(content.includes('--status'), 'token-audit.js should have --status flag');
    assert.ok(content.includes('--test-notif'), 'token-audit.js should have --test-notif flag');
  });
});

console.log('[audit-scheduler] Test suite loaded');
