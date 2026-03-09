'use strict';
/**
 * @owner mais_tech_excell
 * trends-store.js - SQLite Repository for Token Usage History
 * v1.0.0
 *
 * Purpose: Store and retrieve token usage snapshots with time-series queries.
 *
 * Usage:
 *   const { init, saveSnapshot, getTrends, getLatest } = require('./trends-store');
 *   await init();
 *   await saveSnapshot({ category: 'cascade', tokens: 45000, files_count: 12 });
 *   const trends = await getTrends('7d');
 *
 * Database location: .claude/Framework/data/token-trends.db
 *
 * Exit codes:
 *   0 - Success
 *   1 - Database error
 *   2 - Invalid input
 */

const path = require('path');
const { getProjectRoot } = require('../../shared/project-root');
const { ensureDir } = require('../../shared/file-utils');

// Database path
const DB_DIR = path.join(getProjectRoot(), '.claude', 'Framework', 'data');
const DB_PATH = path.join(DB_DIR, 'token-trends.db');

// SQLite will be loaded lazily
let Database = null;

/**
 * Load better-sqlite3 if available, otherwise sqlite3
 */
function loadDatabase() {
  if (Database) return Database;

  try {
    Database = require('better-sqlite3');
  } catch (e) {
    try {
      Database = require('sqlite3');
    } catch (e2) {
      throw new Error(
        'TRENDS-NO-DRIVER: No SQLite driver found. Install: npm install better-sqlite3'
      );
    }
  }

  return Database;
}

/**
 * Initialize database and create schema if not exists
 *
 * @returns {Promise<void>}
 */
async function init() {
  ensureDir(DB_DIR);

  const Driver = loadDatabase();

  // Detect driver type: better-sqlite3 has default export, sqlite3 does not
  const isBetterSqlite = typeof Driver === 'function';

  if (isBetterSqlite) {
    // better-sqlite3
    const connection = new Driver(DB_PATH);

    connection.pragma('journal_mode = WAL');
    connection.pragma('synchronous = NORMAL');

    connection.exec(`
      CREATE TABLE IF NOT EXISTS token_usage (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        category TEXT NOT NULL,
        tokens INTEGER NOT NULL,
        files_count INTEGER,
        metadata JSON
      );

      CREATE INDEX IF NOT EXISTS idx_token_usage_timestamp
        ON token_usage(timestamp);

      CREATE INDEX IF NOT EXISTS idx_token_usage_category
        ON token_usage(category);
    `);

    connection.close();
  } else {
    // sqlite3 (async API)
    await new Promise((resolve, reject) => {
      const connection = new Driver.Database(DB_PATH, (err) => {
        if (err) return reject(err);

        connection.run('PRAGMA journal_mode = WAL');
        connection.run('PRAGMA synchronous = NORMAL');

        connection.exec(`
          CREATE TABLE IF NOT EXISTS token_usage (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            category TEXT NOT NULL,
            tokens INTEGER NOT NULL,
            files_count INTEGER,
            metadata JSON
          );

          CREATE INDEX IF NOT EXISTS idx_token_usage_timestamp
            ON token_usage(timestamp);

          CREATE INDEX IF NOT EXISTS idx_token_usage_category
            ON token_usage(category);
        `, (err) => {
          if (err) return reject(err);
          connection.close(resolve);
        });
      });
    });
  }
}

/**
 * Save a token usage snapshot
 *
 * @param {Object} data - Snapshot data
 * @param {string} data.category - Category (cascade, memory, sessions, etc.)
 * @param {number} data.tokens - Total tokens in this category
 * @param {number} [data.files_count] - Number of files scanned
 * @param {Object} [data.metadata] - Additional metadata as JSON
 * @returns {Promise<number>} Last insert ID
 */
async function saveSnapshot(data) {
  const { category, tokens, files_count, metadata } = data;

  if (!category || typeof tokens !== 'number') {
    throw new Error('TRENDS-INVALID-INPUT: category and tokens required');
  }

  const Driver = loadDatabase();
  const metadataJson = metadata ? JSON.stringify(metadata) : null;

  // Detect driver type
  const isBetterSqlite = typeof Driver === 'function';

  if (isBetterSqlite) {
    // better-sqlite3
    const connection = new Driver(DB_PATH);
    const stmt = connection.prepare(`
      INSERT INTO token_usage (category, tokens, files_count, metadata)
      VALUES (?, ?, ?, ?)
    `);

    const result = stmt.run(category, tokens, files_count, metadataJson);
    connection.close();
    return result.lastInsertRowid;
  } else {
    // sqlite3 (async API)
    return new Promise((resolve, reject) => {
      const connection = new Driver.Database(DB_PATH);

      connection.run(
        `INSERT INTO token_usage (category, tokens, files_count, metadata)
         VALUES (?, ?, ?, ?)`,
        [category, tokens, files_count, metadataJson],
        function(err) {
          if (err) return reject(err);
          connection.close(() => resolve(this.lastID));
        }
      );
    });
  }
}

/**
 * Get trends for a specific period
 *
 * @param {string} period - '7d', '30d', '90d', 'all'
 * @param {string} [category] - Filter by category (optional)
 * @returns {Promise<Array>} Array of snapshots
 */
async function getTrends(period, category) {
  const Driver = loadDatabase();

  const periodMap = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
    'all': 0
  };

  const days = periodMap[period] ?? 7;
  const timestampFilter = days > 0
    ? `datetime('now', '-${days} days')`
    : 'datetime(0)';

  const categoryFilter = category ? 'WHERE category = ?' : '';
  const params = category ? [category] : [];

  const query = `
    SELECT
      id,
      timestamp,
      category,
      tokens,
      files_count,
      metadata
    FROM token_usage
    WHERE timestamp > ${timestampFilter}
      ${category ? `AND category = ?` : ''}
    ORDER BY timestamp ASC
  `;

  const isBetterSqlite = typeof Driver === 'function';
  if (isBetterSqlite) {
    // better-sqlite3
    const connection = new Driver(DB_PATH, { readonly: true });
    const stmt = connection.prepare(query);
    const rows = category ? stmt.all(category) : stmt.all();
    connection.close();
    return rows;
  } else {
    // sqlite3 (async API)
    return new Promise((resolve, reject) => {
      const connection = new Driver.Database(DB_PATH, { readonly: true });

      connection.all(query, params, (err, rows) => {
        if (err) return reject(err);
        connection.close(() => resolve(rows));
      });
    });
  }
}

/**
 * Get the latest snapshot for each category
 *
 * @returns {Promise<Array>} Array of latest snapshots
 */
async function getLatest() {
  const Driver = loadDatabase();

  const query = `
    SELECT
      t1.id,
      t1.timestamp,
      t1.category,
      t1.tokens,
      t1.files_count,
      t1.metadata
    FROM token_usage t1
    INNER JOIN (
      SELECT category, MAX(id) as max_id
      FROM token_usage
      GROUP BY category
    ) t2 ON t1.category = t2.category AND t1.id = t2.max_id
    ORDER BY t1.category ASC
  `;

  const isBetterSqlite = typeof Driver === 'function';
  if (isBetterSqlite) {
    // better-sqlite3
    const connection = new Driver(DB_PATH, { readonly: true });
    const stmt = connection.prepare(query);
    const rows = stmt.all();
    connection.close();
    return rows;
  } else {
    // sqlite3 (async API)
    return new Promise((resolve, reject) => {
      const connection = new Driver.Database(DB_PATH, { readonly: true });

      connection.all(query, [], (err, rows) => {
        if (err) return reject(err);
        connection.close(() => resolve(rows));
      });
    });
  }
}

/**
 * Get aggregated stats by category for a period
 *
 * @param {string} period - '7d', '30d', '90d', 'all'
 * @returns {Promise<Array>} Array of category stats
 */
async function getStatsByCategory(period) {
  const Driver = loadDatabase();

  const periodMap = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
    'all': 0
  };

  const days = periodMap[period] ?? 7;
  const timestampFilter = days > 0
    ? `datetime('now', '-${days} days')`
    : 'datetime(0)';

  const query = `
    SELECT
      category,
      COUNT(*) as snapshots,
      SUM(tokens) as total_tokens,
      AVG(tokens) as avg_tokens,
      MIN(tokens) as min_tokens,
      MAX(tokens) as max_tokens,
      AVG(files_count) as avg_files_count
    FROM token_usage
    WHERE timestamp > ${timestampFilter}
    GROUP BY category
    ORDER BY category ASC
  `;

  const isBetterSqlite = typeof Driver === 'function';
  if (isBetterSqlite) {
    // better-sqlite3
    const connection = new Driver(DB_PATH, { readonly: true });
    const stmt = connection.prepare(query);
    const rows = stmt.all();
    connection.close();
    return rows;
  } else {
    // sqlite3 (async API)
    return new Promise((resolve, reject) => {
      const connection = new Driver.Database(DB_PATH, { readonly: true });

      connection.all(query, [], (err, rows) => {
        if (err) return reject(err);
        connection.close(() => resolve(rows));
      });
    });
  }
}

/**
 * Delete old snapshots beyond retention period
 *
 * @param {number} days - Retention period in days (default: 90)
 * @returns {Promise<number>} Number of deleted rows
 */
async function cleanup(days = 90) {
  const Driver = loadDatabase();

  const query = `
    DELETE FROM token_usage
    WHERE timestamp < datetime('now', '-${days} days')
  `;

  const isBetterSqlite = typeof Driver === 'function';
  if (isBetterSqlite) {
    // better-sqlite3
    const connection = new Driver(DB_PATH);
    const stmt = connection.prepare(query);
    const result = stmt.run();
    connection.close();
    return result.changes;
  } else {
    // sqlite3 (async API)
    return new Promise((resolve, reject) => {
      const connection = new Driver.Database(DB_PATH);

      connection.run(query, [], function(err) {
        if (err) return reject(err);
        connection.close(() => resolve(this.changes));
      });
    });
  }
}

module.exports = {
  init,
  saveSnapshot,
  getTrends,
  getLatest,
  getStatsByCategory,
  cleanup
};
