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
 * 6. C16: resuelve el paquete por ruta fija (sin require.resolve).
 * 7. C12: el sha256 de lib/*.js debe coincidir con
 *    scripts/better-sqlite3-12.11.1.lib.sha256.
 *
 * La resolución, el escaneo, C11/C13 y los hashes viven en
 * scripts/better-sqlite3-integrity.js, compartido con trends-store.js.
 *
 * No arranca webos ni Vite. No abre ninguna PTY.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const {
  EXPECTED_VERSION,
  resolvePinnedPackage,
  sha256File,
} = require('./better-sqlite3-integrity.js');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Artefactos que deja `node-gyp rebuild` y que no aparecen con prebuild-install. */
const SOURCE_BUILD_MARKERS = [
  'build/Makefile',
  'build/binding.Makefile',
  'build/config.gypi',
  'build/Release/obj',
  'build/Release/obj.target',
  'build/Release/.deps',
];

function detectSourceBuild(pkgRoot) {
  return SOURCE_BUILD_MARKERS.filter((rel) => fs.existsSync(path.join(pkgRoot, rel)));
}

function loadAndQuery(entry, nodePath) {
  const req = createRequire(entry);
  // lib/index.js no carga el addon; el addon se carga en el constructor.
  const Database = req(entry);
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

const resolved = resolvePinnedPackage(root);
const platformKey = `${process.platform}-${process.arch}-${process.versions.modules}`;

const sourceMarkers = detectSourceBuild(resolved.pkgRoot);
if (sourceMarkers.length > 0) {
  throw new Error(
    `better-sqlite3 parece compilado desde fuente ` +
      `(encontrado: ${sourceMarkers.join(', ')}). Se exige el prebuild oficial.`,
  );
}

loadAndQuery(resolved.entry, resolved.nodePath);

const report = [
  {
    package: 'root',
    ok: true,
    version: resolved.pkg.version,
    platformKey,
    sha256: sha256File(resolved.nodePath),
    path: resolved.nodePath,
  },
];
process.stdout.write(`OK better-sqlite3 ${EXPECTED_VERSION} prebuild y consulta en root\n`);
process.stdout.write(JSON.stringify({ check: 'better-sqlite3', ok: true, results: report }, null, 2) + '\n');
