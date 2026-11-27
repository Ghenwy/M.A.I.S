#!/usr/bin/env node
/**
 * Comprobación de better-sqlite3 (MAIS-0.2a, control pedido por Seguridad).
 *
 * 1. La versión instalada debe ser exactamente 12.11.1.
 * 2. El sha256 de build/Release/better_sqlite3.node debe coincidir con el
 *    prebuild oficial versionado en scripts/better-sqlite3-12.11.1.sha256
 *    para esta plataforma y ABI. Otras plataformas/ABI fallan cerrado.
 * 3. Falla si detecta que se compiló desde fuente (artefactos de node-gyp).
 * 4. C1 (Seguridad): falla cerrado si dentro del paquete resuelto hay
 *    cualquier `.node` distinto de build/Release/better_sqlite3.node, o
 *    cualquier enlace simbólico (no se siguen). `bindings`, que usa
 *    better-sqlite3 cuando no recibe `nativeBinding`, prueba build/,
 *    build/Debug/, out/, Release/, compiled/, addon-build/ y lib/binding/
 *    antes o además de build/Release: un addon ahí se cargaría sin verificar.
 * 5. Comprueba el sha256 ANTES de cargar nada y carga exactamente ese fichero
 *    con `new Database(':memory:', { nativeBinding })`, nunca dejando que
 *    `bindings` elija el binario. Ejecuta una consulta trivial en memoria.
 *
 * No arranca webos ni Vite. No abre ninguna PTY.
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXPECTED_VERSION = '12.11.1';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hashFile = path.join(root, 'scripts', `better-sqlite3-${EXPECTED_VERSION}.sha256`);
const manifests = [
  { name: 'root', manifest: path.join(root, 'package.json') },
  { name: 'mais-framework-deps', manifest: path.join(root, '.claude', 'core', 'package.json') },
];

/** Artefactos que deja `node-gyp rebuild` y que no aparecen con prebuild-install. */
const SOURCE_BUILD_MARKERS = [
  'build/Makefile',
  'build/binding.Makefile',
  'build/config.gypi',
  'build/Release/obj',
  'build/Release/obj.target',
  'build/Release/.deps',
];

function resolvePackage(manifest) {
  const req = createRequire(manifest);
  const pkgJson = req.resolve('better-sqlite3/package.json');
  return path.dirname(pkgJson);
}

function parseExpectedHashes(filePath) {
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

function sha256File(filePath) {
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function detectSourceBuild(pkgRoot) {
  return SOURCE_BUILD_MARKERS.filter((rel) => fs.existsSync(path.join(pkgRoot, rel)));
}

/**
 * Recorre el paquete (sin seguir enlaces y sin entrar en su node_modules de
 * primer nivel, que solo trae .bin) y devuelve los `.node` y los enlaces
 * simbólicos que encuentre. Rutas relativas al paquete, con `/`.
 */
function scanPackage(pkgRoot) {
  const nodeFiles = [];
  const symlinks = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      const rel = path.relative(pkgRoot, full).split(path.sep).join('/');
      if (e.isSymbolicLink()) {
        symlinks.push(rel);
        continue;
      }
      if (e.isDirectory()) {
        if (rel === 'node_modules') continue;
        walk(full);
      } else if (e.name.endsWith('.node')) {
        nodeFiles.push(rel);
      }
    }
  };
  walk(pkgRoot);
  return { nodeFiles, symlinks };
}

function loadAndQuery(pkgRoot, nodePath) {
  const req = createRequire(path.join(pkgRoot, 'package.json'));
  // lib/index.js no carga el addon; el addon se carga en el constructor.
  const Database = req('better-sqlite3');
  // Carga EXACTAMENTE el fichero cuyo hash se acaba de comprobar.
  const db = new Database(':memory:', { nativeBinding: nodePath });
  try {
    const row = db.prepare('SELECT 1 AS ok').get();
    if (!row || row.ok !== 1) {
      throw new Error(`consulta trivial inesperada: ${JSON.stringify(row)}`);
    }
  } finally {
    db.close();
  }
}

const expected = parseExpectedHashes(hashFile);
const platformKey = `${process.platform}-${process.arch}-${process.versions.modules}`;
const pinned = expected.get(platformKey);
if (!pinned) {
  const known = [...expected.keys()].join(', ') || '(ninguna)';
  throw new Error(
    `better-sqlite3: no hay hash fijado para ${platformKey}. ` +
      `Plataformas cubiertas: ${known}. El check falla cerrado en el resto.`,
  );
}

const report = [];
let lastPkgRoot = null;

for (const entry of manifests) {
  const pkgRoot = resolvePackage(entry.manifest);
  const pkg = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8'));
  if (pkg.version !== EXPECTED_VERSION) {
    throw new Error(
      `${entry.name}: better-sqlite3 ${pkg.version} != ${EXPECTED_VERSION} (versión exacta exigida)`,
    );
  }

  const sourceMarkers = detectSourceBuild(pkgRoot);
  if (sourceMarkers.length > 0) {
    throw new Error(
      `${entry.name}: better-sqlite3 parece compilado desde fuente ` +
        `(encontrado: ${sourceMarkers.join(', ')}). Se exige el prebuild oficial.`,
    );
  }

  const nodePath = path.join(pkgRoot, pinned.relPath);
  if (!fs.existsSync(nodePath)) {
    throw new Error(`${entry.name}: no está ${pinned.relPath}`);
  }

  // C1: ningún otro .node ni enlace simbólico en el paquete. Va antes del
  // hash y de cualquier carga.
  const { nodeFiles, symlinks } = scanPackage(pkgRoot);
  if (symlinks.length > 0) {
    throw new Error(
      `${entry.name}: enlace simbólico dentro de better-sqlite3 (${pkgRoot}), ` +
        `no se sigue y no se admite: ${symlinks.join(', ')}`,
    );
  }
  const extra = nodeFiles.filter((rel) => rel !== pinned.relPath);
  if (extra.length > 0) {
    throw new Error(
      `${entry.name}: binarios .node no verificados en better-sqlite3 (${pkgRoot}): ` +
        `${extra.join(', ')}. Solo se admite ${pinned.relPath}.`,
    );
  }

  const actual = sha256File(nodePath);
  if (actual !== pinned.sha256) {
    throw new Error(
      `${entry.name}: sha256 de ${pinned.relPath} no coincide ` +
        `(esperado ${pinned.sha256}, obtenido ${actual}) para ${platformKey}`,
    );
  }

  loadAndQuery(pkgRoot, nodePath);
  lastPkgRoot = pkgRoot;
  report.push({
    package: entry.name,
    ok: true,
    version: pkg.version,
    platformKey,
    sha256: actual,
    path: nodePath,
  });
  process.stdout.write(`OK better-sqlite3 ${EXPECTED_VERSION} prebuild y consulta en ${entry.name}\n`);
}

// Ambos manifiestos deben resolver al mismo paquete físico del workspace.
if (report.length === 2 && report[0].path !== report[1].path) {
  process.stdout.write(
    `AVISO: root y .claude/core resolvieron rutas distintas de better-sqlite3\n`,
  );
}

void lastPkgRoot;
process.stdout.write(JSON.stringify({ check: 'better-sqlite3', ok: true, results: report }, null, 2) + '\n');
