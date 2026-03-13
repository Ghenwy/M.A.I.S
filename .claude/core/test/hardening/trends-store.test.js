'use strict';
/**
 * @owner mais_tech_excell
 * trends-store.test.js - SQLite Trend Store Tests
 * v1.0.0
 *
 * Test suite for token usage trends store with SQLite operations.
 *
 * Usage:
 *   node .claude/core/test/runner.js --suite=trends-store --verbose
 *
 * Dependencies: better-sqlite3 or sqlite3
 */

const fs = require('fs');
const path = require('path');
const { test, describe, before, after } = require('node:test');

// Use absolute paths for modules
const projectRoot = path.resolve(__dirname, '..', '..', '..', '..');
const { init, saveSnapshot, getTrends, getLatest, getStatsByCategory, cleanup } = require(path.join(projectRoot, '.claude', 'core', 'scripts', 'token-audit', 'trends', 'trends-store'));
const { aggregate, calculateTrends, categorizeUsage, calculateDelta, generateSummary, detectAnomalies } = require(path.join(projectRoot, '.claude', 'core', 'scripts', 'token-audit', 'trends', 'trends-aggregator'));

// Test database path
const TEST_DB_PATH = path.join(projectRoot, '.claude', 'Framework', 'data', 'token-trends-test.db');

/**
 * Clean up test database before and after tests
 */
function cleanupTestDb() {
  if (fs.existsSync(TEST_DB_PATH)) {
    fs.unlinkSync(TEST_DB_PATH);
  }
}

describe('trends-store - SQLite Operations', async (t) => {
  before(async () => {
    cleanupTestDb();
    // init() configures WAL mode synchronously (better-sqlite3) or via promise
    // (sqlite3). Either way, awaiting it is sufficient — no sleep needed.
    await init();
  });

  after(async () => {
    cleanupTestDb();
  });

  await test('saveSnapshot - should save a valid snapshot', async () => {
    const id = await saveSnapshot({
      category: 'cascade',
      tokens: 45000,
      files_count: 12,
      metadata: { healthy: true }
    });

    if (typeof id !== 'number' || id < 1) {
      throw new Error(`TRENDS-TEST-FAIL: Expected valid ID, got ${id}`);
    }
  });

  await test('saveSnapshot - should reject invalid input', async () => {
    try {
      await saveSnapshot({ category: 'test' }); // Missing tokens
      throw new Error('TRENDS-TEST-FAIL: Should have thrown error');
    } catch (error) {
      if (!error.message.includes('TRENDS-INVALID-INPUT')) {
        throw new Error(`TRENDS-TEST-FAIL: Expected TRENDS-INVALID-INPUT error, got ${error.message}`);
      }
    }
  });

  await test('getTrends - should retrieve snapshots by period', async () => {
    await saveSnapshot({ category: 'memory', tokens: 15000, files_count: 3 });
    await saveSnapshot({ category: 'cascade', tokens: 47000, files_count: 12 });

    const trends = await getTrends('7d');

    if (!Array.isArray(trends)) {
      throw new Error(`TRENDS-TEST-FAIL: Expected array, got ${typeof trends}`);
    }

    if (trends.length < 2) {
      throw new Error(`TRENDS-TEST-FAIL: Expected at least 2 trends, got ${trends.length}`);
    }
  });

  await test('getLatest - should retrieve latest snapshot per category', async () => {
    // Add a new category to avoid conflicts.
    // getLatest() uses MAX(id) per category — no sleep needed between inserts:
    // AUTOINCREMENT guarantees the second insert gets a higher id regardless
    // of wall-clock time (AP-QA-005: removed sleep(10)).
    await saveSnapshot({ category: 'sessions', tokens: 25000, files_count: 5 });
    await saveSnapshot({ category: 'sessions', tokens: 26000, files_count: 5 });

    const latest = await getLatest();

    if (!Array.isArray(latest)) {
      throw new Error(`TRENDS-TEST-FAIL: Expected array, got ${typeof latest}`);
    }

    const sessions = latest.find(l => l.category === 'sessions');
    if (!sessions) {
      throw new Error('TRENDS-TEST-FAIL: Expected sessions category in latest');
    }

    if (sessions.tokens !== 26000) {
      throw new Error(`TRENDS-TEST-FAIL: Expected 26000 tokens, got ${sessions.tokens}`);
    }
  });

  await test('getStatsByCategory - should aggregate stats', async () => {
    const stats = await getStatsByCategory('7d');

    if (!Array.isArray(stats)) {
      throw new Error(`TRENDS-TEST-FAIL: Expected array, got ${typeof stats}`);
    }

    if (stats.length === 0) {
      throw new Error('TRENDS-TEST-FAIL: Expected at least 1 category');
    }

    const cascade = stats.find(s => s.category === 'cascade');
    if (!cascade) {
      throw new Error('TRENDS-TEST-FAIL: Expected cascade category in stats');
    }

    if (typeof cascade.total_tokens !== 'number') {
      throw new Error(`TRENDS-TEST-FAIL: Expected total_tokens as number, got ${typeof cascade.total_tokens}`);
    }
  });

  await test('cleanup - should delete old snapshots', async () => {
    // Add a snapshot
    await saveSnapshot({ category: 'test_cleanup', tokens: 1000 });

    // Run cleanup for 0 days (should delete everything)
    const deleted = await cleanup(0);

    if (typeof deleted !== 'number') {
      throw new Error(`TRENDS-TEST-FAIL: Expected number, got ${typeof deleted}`);
    }

    if (deleted < 0) {
      throw new Error(`TRENDS-TEST-FAIL: Deleted count should be >= 0, got ${deleted}`);
    }
  });
});

describe('trends-aggregator - Trend Calculations', async (t) => {
  await test('aggregate - should aggregate audit results', () => {
    const results = {
      cascade: { total_tokens: 45000, files: [{}, {}], healthy: true },
      memory: { tokens: 15000, files_count: 3, over_limit: false }
    };

    const aggregated = aggregate(results);

    if (typeof aggregated !== 'object') {
      throw new Error(`TRENDS-TEST-FAIL: Expected object, got ${typeof aggregated}`);
    }

    if (!aggregated.cascade || !aggregated.memory) {
      throw new Error('TRENDS-TEST-FAIL: Expected cascade and memory categories');
    }

    if (aggregated.cascade.tokens !== 45000) {
      throw new Error(`TRENDS-TEST-FAIL: Expected 45000 cascade tokens, got ${aggregated.cascade.tokens}`);
    }
  });

  await test('calculateTrends - should calculate trend direction', () => {
    const historical = [
      { category: 'cascade', timestamp: '2026-03-01T10:00:00Z', tokens: 40000 },
      { category: 'cascade', timestamp: '2026-03-02T10:00:00Z', tokens: 42000 },
      { category: 'cascade', timestamp: '2026-03-03T10:00:00Z', tokens: 45000 }
    ];

    const trends = calculateTrends(historical);

    if (!trends.cascade) {
      throw new Error('TRENDS-TEST-FAIL: Expected cascade category');
    }

    if (trends.cascade.direction !== 'increasing') {
      throw new Error(`TRENDS-TEST-FAIL: Expected increasing trend, got ${trends.cascade.direction}`);
    }

    if (trends.cascade.current !== 45000) {
      throw new Error(`TRENDS-TEST-FAIL: Expected 45000 current, got ${trends.cascade.current}`);
    }
  });

  await test('categorizeUsage - should categorize by severity', () => {
    const low = categorizeUsage(50000, 200000);
    const critical = categorizeUsage(200000, 200000);

    if (low.category !== 'low') {
      throw new Error(`TRENDS-TEST-FAIL: Expected low category, got ${low.category}`);
    }

    if (critical.category !== 'critical') {
      throw new Error(`TRENDS-TEST-FAIL: Expected critical category, got ${critical.category}`);
    }

    if (critical.action !== 'immediate_cleanup_required') {
      throw new Error(`TRENDS-TEST-FAIL: Expected immediate_cleanup_required action, got ${critical.action}`);
    }
  });

  await test('calculateDelta - should calculate percentage delta', () => {
    const delta = calculateDelta(55000, 50000);

    if (delta.delta_percent !== 10) {
      throw new Error(`TRENDS-TEST-FAIL: Expected 10% delta, got ${delta.delta_percent}%`);
    }

    if (delta.direction !== 'increased') {
      throw new Error(`TRENDS-TEST-FAIL: Expected increased direction, got ${delta.direction}`);
    }
  });

  await test('generateSummary - should generate summary statistics', () => {
    const snapshots = [
      { tokens: 40000, category: 'cascade', timestamp: '2026-03-01T10:00:00Z' },
      { tokens: 15000, category: 'memory', timestamp: '2026-03-01T10:00:00Z' },
      { tokens: 30000, category: 'sessions', timestamp: '2026-03-01T10:00:00Z' }
    ];

    const summary = generateSummary(snapshots);

    if (summary.total_tokens !== 85000) {
      throw new Error(`TRENDS-TEST-FAIL: Expected 85000 total tokens, got ${summary.total_tokens}`);
    }

    if (summary.categories !== 3) {
      throw new Error(`TRENDS-TEST-FAIL: Expected 3 categories, got ${summary.categories}`);
    }
  });

  await test('detectAnomalies - should detect spikes and drops', () => {
    const snapshots = [
      { tokens: 40000, category: 'cascade', timestamp: '2026-03-01T10:00:00Z' },
      { tokens: 80000, category: 'cascade', timestamp: '2026-03-02T10:00:00Z' },
      { tokens: 42000, category: 'cascade', timestamp: '2026-03-03T10:00:00Z' }
    ];

    const anomalies = detectAnomalies(snapshots, 50);

    if (!Array.isArray(anomalies)) {
      throw new Error(`TRENDS-TEST-FAIL: Expected array, got ${typeof anomalies}`);
    }

    if (anomalies.length === 0) {
      throw new Error('TRENDS-TEST-FAIL: Expected at least 1 anomaly (100% spike)');
    }

    if (anomalies[0].type !== 'spike') {
      throw new Error(`TRENDS-TEST-FAIL: Expected spike type, got ${anomalies[0].type}`);
    }
  });
});

console.log('[trends-store.test.js] All test suites defined');
