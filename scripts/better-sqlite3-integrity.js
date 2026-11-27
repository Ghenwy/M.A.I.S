'use strict';
/**
 * Integridad de better-sqlite3 12.11.1 (C16, C13, C12, C11).
 *
 * Resolución por ruta fija bajo el repo (sin require.resolve, sin NODE_PATH,
 * sin HOME/.node_modules ni directorios padre). Escaneo y hashes ANTES de
 * cualquier require del paquete o del .node.
 *
 * Lo usan trends-store.js (en ejecución) y check-better-sqlite3.mjs (CI).
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const EXPECTED_VERSION = '12.11.1';
const EXPECTED_MAIN = 'lib/index.js';
const BINDING = 'build/Release/better_sqlite3.node';
const PNPM_SEGMENTS = ['node_modules', '.pnpm', `better-sqlite3@${EXPECTED_VERSION}`, 'node_modules', 'better-sqlite3'];
const CORE_LINK_SEGMENTS = ['.claude', 'core', 'node_modules', 'better-sqlite3'];

function integrityError(code, message) {
  return Object.assign(new Error(message), { code });
}

function missingModuleError() {
  return integrityError(
    'MODULE_NOT_FOUND',
    "better-sqlite3: no está el módulo 'better-sqlite3'. Ejecuta pnpm install.",
  );
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function normalizePackageMain(main) {
  return String(main || '').replace(/^\.\//, '').split(path.sep).join('/');
}

function parseBinaryHashes(filePath) {
  const map = new Map();
  const text = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    if (parts.length < 3) {
      throw new Error(`línea inválida en ${filePath}: ${rawLine}`);
    }
    const [platformKey, sha256, relPath] = parts;
    if (!/^[0-9a-f]{64}$/.test(sha256)) {
      throw new Error(`sha256 inválido en ${filePath} para ${platformKey}`);
    }
    map.set(platformKey, { sha256, relPath });
  }
  return map;
}

function parseLibManifest(filePath) {
  const map = new Map();
  const text = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    if (parts.length < 2) {
      throw new Error(`línea inválida en ${filePath}: ${rawLine}`);
    }
    const [sha256, relPath] = parts;
    if (!/^[0-9a-f]{64}$/.test(sha256)) {
      throw new Error(`sha256 inválido en ${filePath} para ${relPath}`);
    }
    map.set(relPath, sha256);
  }
  return map;
}

function listLibJs(pkgRoot) {
  const lib = path.join(pkgRoot, 'lib');
  const files = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isSymbolicLink()) {
        throw integrityError('EBADPKG', 'better-sqlite3: symlink dentro del paquete. Se rechaza.');
      }
      if (ent.isDirectory()) {
        walk(full);
      } else {
        // C19: TODO fichero de lib/ (sin extensión, .json, .cjs, FIFO...)
        // cuenta; require('./database') carga antes 'lib/database' que 'database.js'.
        if (!ent.isFile()) {
          throw integrityError('EBADLIB', 'better-sqlite3: entrada no regular en lib/. Se rechaza.');
        }
        files.push(path.relative(pkgRoot, full).split(path.sep).join('/'));
      }
    }
  };
  walk(lib);
  files.sort();
  return files;
}

function scanPackage(pkgRoot) {
  const nodeFiles = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isSymbolicLink()) {
        throw integrityError('EBADPKG', 'better-sqlite3: symlink dentro del paquete. Se rechaza.');
      }
      if (ent.isDirectory()) {
        if (ent.name.endsWith('.node')) nodeFiles.push(full);
        else walk(full);
      } else if (ent.name.endsWith('.node')) {
        nodeFiles.push(full);
      }
    }
  };
  walk(pkgRoot);
  return nodeFiles;
}

function verifyLibJs(pkgRoot, manifestPath) {
  let expected;
  try {
    expected = parseLibManifest(manifestPath);
  } catch (e) {
    throw integrityError(
      'EBADLIB',
      `better-sqlite3: no se pudo leer el manifiesto de lib/*.js (${manifestPath}). Se rechaza.`,
    );
  }
  const actual = listLibJs(pkgRoot);
  const expSet = new Set(expected.keys());
  const extra = actual.filter((f) => !expSet.has(f));
  const missing = [...expSet].filter((f) => !actual.includes(f));
  const changed = [];
  for (const rel of actual) {
    if (!expSet.has(rel)) continue;
    const got = sha256File(path.join(pkgRoot, rel));
    if (got !== expected.get(rel)) changed.push(rel);
  }
  if (extra.length || missing.length || changed.length) {
    throw integrityError(
      'EBADLIB',
      'better-sqlite3: sha256 de lib/*.js no coincide con el manifiesto ' +
        `(añadidos: ${extra.join(', ') || '—'}; faltantes: ${missing.join(', ') || '—'}; alterados: ${changed.join(', ') || '—'}). Se rechaza.`,
    );
  }
}

/**
 * Resuelve y verifica el paquete anclado. No hace require del JS ni dlopen.
 *
 * @param {string} repoRoot
 * @returns {{ pkgRoot: string, entry: string, nodePath: string, pkg: object }}
 */
function resolvePinnedPackage(repoRoot) {
  const link = path.join(repoRoot, ...CORE_LINK_SEGMENTS);
  const storeLexical = path.join(fs.realpathSync(repoRoot), ...PNPM_SEGMENTS);

  let pkgRoot;
  try {
    pkgRoot = fs.realpathSync(link);
  } catch {
    throw missingModuleError();
  }

  if (pkgRoot !== storeLexical && !pkgRoot.startsWith(storeLexical + path.sep)) {
    throw integrityError(
      'EBADPKG',
      'better-sqlite3: el paquete no está en node_modules/.pnpm del repo. Se rechaza.',
    );
  }

  let storeReal;
  try {
    storeReal = fs.realpathSync(path.join(repoRoot, ...PNPM_SEGMENTS));
  } catch {
    throw integrityError(
      'EBADPKG',
      'better-sqlite3: el paquete no está en node_modules/.pnpm del repo. Se rechaza.',
    );
  }
  if (pkgRoot !== storeReal) {
    throw integrityError(
      'EBADPKG',
      'better-sqlite3: el paquete no está en node_modules/.pnpm del repo. Se rechaza.',
    );
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8'));
  if (
    pkg.version !== EXPECTED_VERSION ||
    normalizePackageMain(pkg.main) !== EXPECTED_MAIN ||
    pkg.exports !== undefined
  ) {
    throw integrityError(
      'EBADPKG',
      'better-sqlite3: package.json alterado (version/main/exports). Se rechaza.',
    );
  }

  // C13 / C11: sin symlinks; un único .node, fichero regular, ruta oficial.
  const nodeFiles = scanPackage(pkgRoot);
  const nodePath = path.join(pkgRoot, BINDING);
  if (nodeFiles.length !== 1 || nodeFiles[0] !== nodePath || !fs.lstatSync(nodePath).isFile()) {
    throw integrityError(
      'EBADPKG',
      'better-sqlite3: binarios .node inesperados en el paquete. Se rechaza.',
    );
  }

  const binHashFile = path.join(repoRoot, 'scripts', `better-sqlite3-${EXPECTED_VERSION}.sha256`);
  const libHashFile = path.join(repoRoot, 'scripts', `better-sqlite3-${EXPECTED_VERSION}.lib.sha256`);
  const expected = parseBinaryHashes(binHashFile);
  const key = `${process.platform}-${process.arch}-${process.versions.modules}`;
  const pinned = expected.get(key);
  const got = sha256File(nodePath);
  if (!pinned) {
    throw integrityError(
      'EBADBINARY',
      `better-sqlite3: no hay hash fijado para ${key}. Se rechaza.`,
    );
  }
  if (got !== pinned.sha256) {
    throw integrityError(
      'EBADBINARY',
      `better-sqlite3: sha256 del binario no coincide con el prebuild oficial (${key}). Se rechaza.`,
    );
  }

  // C12: hashes de lib/*.js antes de cualquier require.
  verifyLibJs(pkgRoot, libHashFile);

  const entry = path.join(pkgRoot, EXPECTED_MAIN);
  if (!fs.lstatSync(entry).isFile()) {
    throw integrityError(
      'EBADPKG',
      'better-sqlite3: package.json alterado (version/main/exports). Se rechaza.',
    );
  }

  return { pkgRoot, entry, nodePath, pkg };
}

module.exports = {
  EXPECTED_VERSION,
  EXPECTED_MAIN,
  BINDING,
  resolvePinnedPackage,
  sha256File,
  parseBinaryHashes,
  parseLibManifest,
  verifyLibJs,
  scanPackage,
  normalizePackageMain,
  missingModuleError,
};
