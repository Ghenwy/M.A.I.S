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

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../../shared/project-root');
const { ensureDir } = require('../../shared/file-utils');

// Database path
const DB_DIR = path.join(getProjectRoot(), '.claude', 'Framework', 'data');
const DB_PATH = path.join(DB_DIR, 'token-trends.db');
const MEMORY_SENTINEL = 'memory-fallback';

// SQLite will be loaded lazily
let Database = null;
let memoryStore = [];

/**
 * Ruta exacta del addon que verifica scripts/check-better-sqlite3.mjs.
 * No se deja que `bindings` elija otro .node.
 */
const BETTER_SQLITE3_BINDING = 'build/Release/better_sqlite3.node';

function resolveBetterSqlite3Binding() {
  const pkgRoot = path.dirname(require.resolve('better-sqlite3/package.json'));
  const nodePath = path.join(pkgRoot, BETTER_SQLITE3_BINDING);
  if (!fs.existsSync(nodePath)) {
    throw new Error(
      `better-sqlite3: no está ${BETTER_SQLITE3_BINDING} en el paquete resuelto (${pkgRoot})`
    );
  }
  return nodePath;
}

function isMissingBetterSqlite3(err) {
  return Boolean(
    err &&
      err.code === 'MODULE_NOT_FOUND' &&
      /Cannot find module 'better-sqlite3'/.test(String(err.message || '')),
  );
}

function wrapLoadError(nodePath, err) {
  const prefix = `better-sqlite3: no se pudo cargar ${nodePath}: `;
  if (err && typeof err.message === 'string' && err.message.startsWith(prefix)) {
    return err;
  }
  const code = err && err.code ? String(err.code) : '';
  const reason = err && err.message ? String(err.message) : String(err);
  const detail = code && !reason.includes(code) ? `${code}: ${reason}` : reason;
  const wrapped = new Error(prefix + detail);
  if (code) wrapped.code = code;
  return wrapped;
}

function withNativeBinding(BetterSqlite, nodePath) {
  return function DatabaseWithNativeBinding(filename, options) {
    const opts = Object.assign({}, options, { nativeBinding: nodePath });
    try {
      return new BetterSqlite(filename, opts);
    } catch (e) {
      throw wrapLoadError(nodePath, e);
    }
  };
}

function fallbackDriver() {
  try {
    return require('sqlite3');
  } catch (e2) {
    return MEMORY_SENTINEL;
  }
}

/**
 * Load better-sqlite3 if available, otherwise sqlite3
 */
function loadDatabase() {
  if (Database) return Database;

  let BetterSqlite;
  try {
    BetterSqlite = require('better-sqlite3');
  } catch (e) {
    // Fallback solo si el paquete better-sqlite3 no está instalado.
    // Si el .node existe y no carga, se falla en cerrado: sin sqlite3,
    // sin memoria, sin modo degradado ni aviso.
    if (!isMissingBetterSqlite3(e)) throw e;
    Database = fallbackDriver();
    return Database;
  }

  // Si el fichero no existe, resolveBetterSqlite3Binding ya falla cerrado.
  // Si existe y la sonda o la carga fallan, withNativeBinding relanza
  // con la ruta y el motivo (mensaje o código de dlopen), sin el contenido.
  const Bound = withNativeBinding(BetterSqlite, resolveBetterSqlite3Binding());
  const probe = new Bound(':memory:');
  probe.close();
  Database = Bound;
  return Database;
}

function isMemoryDriver(Driver) {
  return Driver === MEMORY_SENTINEL;
}

function normalizeSnapshot(snapshot, id = memoryStore.length + 1) {
  return {
    id,
    timestamp: snapshot.timestamp || new Date().toISOString(),
    category: snapshot.category,
    tokens: snapshot.tokens,
    files_count: snapshot.files_count ?? null,
    metadata: snapshot.metadata ?? null
  };
}

/**
 * Initialize database and create schema if not exists
 *
 * @returns {Promise<void>}
 */
async function init() {
  ensureDir(DB_DIR);

  const Driver = loadDatabase();
  if (isMemoryDriver(Driver)) {
    memoryStore = [];
    return;
  }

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
  if (isMemoryDriver(Driver)) {
    const row = normalizeSnapshot({ category, tokens, files_count, metadata });
    memoryStore.push(row);
    return row.id;
  }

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
  if (isMemoryDriver(Driver)) {
    const periodMap = { '7d': 7, '30d': 30, '90d': 90, all: 0 };
    const days = periodMap[period] ?? 7;
    const minTimestamp = days > 0 ? Date.now() - (days * 24 * 60 * 60 * 1000) : 0;
    return memoryStore
      .filter((row) => (!category || row.category === category) && new Date(row.timestamp).getTime() > minTimestamp)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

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
  if (isMemoryDriver(Driver)) {
    const latestByCategory = new Map();
    for (const row of memoryStore) {
      const current = latestByCategory.get(row.category);
      if (!current || row.id > current.id) {
        latestByCategory.set(row.category, row);
      }
    }
    return [...latestByCategory.values()].sort((a, b) => a.category.localeCompare(b.category));
  }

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
  if (isMemoryDriver(Driver)) {
    const trends = await getTrends(period);
    const grouped = new Map();
    for (const row of trends) {
      const current = grouped.get(row.category) ?? {
        category: row.category,
        snapshots: 0,
        total_tokens: 0,
        min_tokens: row.tokens,
        max_tokens: row.tokens,
        total_files_count: 0,
        files_count_entries: 0
      };
      current.snapshots += 1;
      current.total_tokens += row.tokens;
      current.min_tokens = Math.min(current.min_tokens, row.tokens);
      current.max_tokens = Math.max(current.max_tokens, row.tokens);
      if (typeof row.files_count === 'number') {
        current.total_files_count += row.files_count;
        current.files_count_entries += 1;
      }
      grouped.set(row.category, current);
    }
    return [...grouped.values()]
      .map((row) => ({
        category: row.category,
        snapshots: row.snapshots,
        total_tokens: row.total_tokens,
        avg_tokens: row.snapshots > 0 ? row.total_tokens / row.snapshots : 0,
        min_tokens: row.min_tokens,
        max_tokens: row.max_tokens,
        avg_files_count: row.files_count_entries > 0 ? row.total_files_count / row.files_count_entries : null
      }))
      .sort((a, b) => a.category.localeCompare(b.category));
  }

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
  if (isMemoryDriver(Driver)) {
    const threshold = Date.now() - (days * 24 * 60 * 60 * 1000);
    const before = memoryStore.length;
    memoryStore = memoryStore.filter((row) => new Date(row.timestamp).getTime() >= threshold);
    return before - memoryStore.length;
  }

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
