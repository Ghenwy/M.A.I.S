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

// El driver se carga de forma perezosa en la primera operación, no al importar.
let Database = null;

/**
 * Ruta exacta del addon que verifica scripts/check-better-sqlite3.mjs.
 * No se deja que `bindings` elija otro .node.
 */
const BETTER_SQLITE3_BINDING = 'build/Release/better_sqlite3.node';

const EXPECTED_MAIN = 'lib/index.js';

function normalizePackageMain(main) {
  return String(main || '').replace(/^\.\//, '').split(path.sep).join('/');
}

function resolveBetterSqlite3Package() {
  let pkgJsonPath;
  try {
    pkgJsonPath = require.resolve('better-sqlite3/package.json');
  } catch (e) {
    throw wrapMissingModuleError(e);
  }
  const pkgRoot = path.dirname(pkgJsonPath);
  const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
  const main = normalizePackageMain(pkg.main);
  if (main !== EXPECTED_MAIN) {
    throw new Error(
      `better-sqlite3: package.json "main" no es ${EXPECTED_MAIN} (se encontró '${pkg.main}'). Se rechaza el paquete.`
    );
  }
  const nodePath = path.join(pkgRoot, BETTER_SQLITE3_BINDING);
  if (!fs.existsSync(nodePath)) {
    throw new Error(
      `better-sqlite3: no está ${BETTER_SQLITE3_BINDING} en el paquete resuelto (${pkgRoot})`
    );
  }
  return { pkgRoot, entry: path.join(pkgRoot, EXPECTED_MAIN), nodePath };
}

function resolveBetterSqlite3Binding() {
  return resolveBetterSqlite3Package().nodePath;
}

function missingModuleName(err) {
  const msg = String((err && err.message) || '');
  const match = msg.match(/Cannot find module '([^']+)'/);
  return match ? match[1] : null;
}

function wrapMissingModuleError(err) {
  const missing = missingModuleName(err);
  if (missing === 'better-sqlite3' || missing === 'better-sqlite3/package.json') {
    const wrapped = new Error(
      "better-sqlite3: no está el módulo 'better-sqlite3'. Ejecuta pnpm install."
    );
    wrapped.code = 'MODULE_NOT_FOUND';
    return wrapped;
  }
  if (missing) {
    const wrapped = new Error(
      `better-sqlite3: falta la dependencia interna '${missing}'. Ejecuta pnpm install.`
    );
    wrapped.code = 'MODULE_NOT_FOUND';
    return wrapped;
  }
  return err;
}

function errorCode(err) {
  return err && err.code != null ? String(err.code) : '';
}

function errorReason(err) {
  return err && err.message ? String(err.message) : String(err);
}

function isDatabaseOpenError(err) {
  const code = errorCode(err);
  const msg = errorReason(err);
  // Solo en el constructor: un fallo de abrir la BD, no un dlopen del addon.
  if (/^SQLITE_(CANTOPEN|NOTADB|IOERR)/.test(code)) return true;
  if (/unable to open database/i.test(msg)) return true;
  return false;
}

function wrapOpenError(dbPath, err) {
  const prefix = `better-sqlite3: no se pudo abrir la base de datos en ${dbPath}: `;
  if (err && typeof err.message === 'string' && err.message.startsWith(prefix)) {
    return err;
  }
  const code = errorCode(err);
  const reason = errorReason(err);
  const detail = code && !reason.includes(code) ? `${code}: ${reason}` : reason;
  const wrapped = new Error(prefix + detail);
  if (code) wrapped.code = code;
  return wrapped;
}

function wrapLoadError(nodePath, err) {
  if (isDatabaseOpenError(err)) {
    return err;
  }
  const prefix = `better-sqlite3: no se pudo cargar ${nodePath}: `;
  if (err && typeof err.message === 'string' && err.message.startsWith(prefix)) {
    return err;
  }
  const code = errorCode(err);
  const reason = errorReason(err);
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
      if (isDatabaseOpenError(e)) {
        throw wrapOpenError(filename, e);
      }
      throw wrapLoadError(nodePath, e);
    }
  };
}

/**
 * Carga better-sqlite3 en la primera operación (init, saveSnapshot,
 * getTrends, getLatest, getStatsByCategory, cleanup). Importar el
 * módulo no carga el driver. Sin fallback a sqlite3 ni a memoria.
 */
function loadDatabase() {
  if (Database) return Database;

  const resolved = resolveBetterSqlite3Package();
  let BetterSqlite;
  try {
    // Se carga la entrada oficial (lib/index.js), nunca un "main" distinto.
    BetterSqlite = require(resolved.entry);
  } catch (e) {
    throw wrapMissingModuleError(e);
  }

  // Si el fichero no existe, resolveBetterSqlite3Package ya falla cerrado.
  // Si existe y la sonda o la carga fallan, withNativeBinding relanza
  // con la ruta y el motivo (mensaje o código de dlopen), sin el contenido.
  const Bound = withNativeBinding(BetterSqlite, resolved.nodePath);
  const probe = new Bound(':memory:');
  probe.close();
  Database = Bound;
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
  const connection = new Driver(DB_PATH);
  const stmt = connection.prepare(`
    INSERT INTO token_usage (category, tokens, files_count, metadata)
    VALUES (?, ?, ?, ?)
  `);

  const result = stmt.run(category, tokens, files_count, metadataJson);
  connection.close();
  return result.lastInsertRowid;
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

  const connection = new Driver(DB_PATH, { readonly: true });
  const stmt = connection.prepare(query);
  const rows = category ? stmt.all(category) : stmt.all();
  connection.close();
  return rows;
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

  const connection = new Driver(DB_PATH, { readonly: true });
  const stmt = connection.prepare(query);
  const rows = stmt.all();
  connection.close();
  return rows;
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

  const connection = new Driver(DB_PATH, { readonly: true });
  const stmt = connection.prepare(query);
  const rows = stmt.all();
  connection.close();
  return rows;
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

  const connection = new Driver(DB_PATH);
  const stmt = connection.prepare(query);
  const result = stmt.run();
  connection.close();
  return result.changes;
}

module.exports = {
  init,
  saveSnapshot,
  getTrends,
  getLatest,
  getStatsByCategory,
  cleanup
};
