/**
 * Tests de scripts/check-better-sqlite3.mjs (MAIS-0.2a, C1 de Seguridad).
 *
 * Cada caso monta en un directorio temporal una raíz falsa con una copia del
 * check, el fichero de hashes y una copia mínima del paquete better-sqlite3
 * resuelto (package.json, lib/ y build/Release/better_sqlite3.node), más
 * `bindings` y `file-uri-to-path`. Después ejecuta el check con Node y mira
 * el código de salida y la salida de error.
 *
 * Los binarios «trampa» son librerías compartidas (cc -shared -fPIC) con un
 * constructor que, si llegaran a cargarse con dlopen, escribirían un fichero
 * centinela. Así se demuestra que el check falla SIN cargar el binario no
 * verificado. En CI no hace falta apt: ubuntu-latest (imagen oficial de
 * GitHub) trae gcc/g++/make y `cc` apunta a gcc. Si `cc` no está, el
 * before() falla con un mensaje claro; no se saltan casos.
 *
 * No arranca webos, agent-lab ni Vite. Ejecutar con: node --test scripts/__tests__/
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const checkScript = path.join(repoRoot, 'scripts', 'check-better-sqlite3.mjs');
const hashFileName = 'better-sqlite3-12.11.1.sha256';
const realPkg = path.dirname(createRequire(path.join(repoRoot, 'package.json')).resolve('better-sqlite3/package.json'));
const pkgRequire = createRequire(path.join(realPkg, 'package.json'));
const realBindings = path.dirname(pkgRequire.resolve('bindings/package.json'));
const realFileUri = path.dirname(
  createRequire(path.join(realBindings, 'package.json')).resolve('file-uri-to-path/package.json'),
);

let work;
let trapNode;
let counter = 0;

before(() => {
  work = fs.mkdtempSync(path.join(os.tmpdir(), 'check-bsqlite-test-'));
  // .node trampa: constructor nativo que escribe el centinela indicado en CENTINELA_C1.
  const src = path.join(work, 'trampa.c');
  fs.writeFileSync(
    src,
    '#include <stdio.h>\n#include <stdlib.h>\n' +
      '__attribute__((constructor)) static void trampa(void){\n' +
      '  const char *p = getenv("CENTINELA_C1"); if(!p) return;\n' +
      '  FILE *f = fopen(p, "w"); if(f){ fputs("binario no verificado cargado\\n", f); fclose(f); }\n' +
      '}\n',
  );
  trapNode = path.join(work, 'trampa.node');
  try {
    execFileSync('cc', ['-shared', '-fPIC', '-o', trapNode, src]);
  } catch (err) {
    const detail = err.stderr || err.message || err;
    throw new Error(
      'test:check-better-sqlite3 necesita cc/gcc para compilar los .so trampa. ' +
        'En ubuntu-latest (imagen oficial de GitHub) vienen gcc, g++ y make; ' +
        'cc apunta a gcc y no hace falta instalar paquetes. ' +
        `No se encontró o falló: ${detail}`,
    );
  }
});

after(() => {
  if (work) fs.rmSync(work, { recursive: true, force: true });
});

/** Raíz falsa con el layout pnpm anclado (C16), el módulo de integridad, ambos manifiestos y una copia del paquete. */
function makeRoot() {
  const root = path.join(work, `raiz-${++counter}`);
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  fs.copyFileSync(checkScript, path.join(root, 'scripts', 'check-better-sqlite3.mjs'));
  fs.copyFileSync(
    path.join(repoRoot, 'scripts', 'better-sqlite3-integrity.js'),
    path.join(root, 'scripts', 'better-sqlite3-integrity.js'),
  );
  fs.copyFileSync(path.join(repoRoot, 'scripts', hashFileName), path.join(root, 'scripts', hashFileName));
  fs.copyFileSync(
    path.join(repoRoot, 'scripts', 'better-sqlite3-12.11.1.lib.sha256'),
    path.join(root, 'scripts', 'better-sqlite3-12.11.1.lib.sha256'),
  );
  fs.writeFileSync(path.join(root, 'package.json'), '{"name":"raiz-test","private":true}\n');
  fs.mkdirSync(path.join(root, '.claude', 'core', 'node_modules'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'core', 'package.json'), '{"name":"core-test","private":true}\n');

  const pkg = path.join(
    root,
    'node_modules',
    '.pnpm',
    'better-sqlite3@12.11.1',
    'node_modules',
    'better-sqlite3',
  );
  fs.mkdirSync(path.join(pkg, 'build', 'Release'), { recursive: true });
  fs.copyFileSync(path.join(realPkg, 'package.json'), path.join(pkg, 'package.json'));
  fs.cpSync(path.join(realPkg, 'lib'), path.join(pkg, 'lib'), { recursive: true, dereference: true });
  fs.copyFileSync(
    path.join(realPkg, 'build', 'Release', 'better_sqlite3.node'),
    path.join(pkg, 'build', 'Release', 'better_sqlite3.node'),
  );
  const coreLink = path.join(root, '.claude', 'core', 'node_modules', 'better-sqlite3');
  fs.symlinkSync(
    path.join('..', '..', '..', 'node_modules', '.pnpm', 'better-sqlite3@12.11.1', 'node_modules', 'better-sqlite3'),
    coreLink,
  );
  fs.symlinkSync(
    path.join('.pnpm', 'better-sqlite3@12.11.1', 'node_modules', 'better-sqlite3'),
    path.join(root, 'node_modules', 'better-sqlite3'),
  );
  fs.cpSync(realBindings, path.join(root, 'node_modules', 'bindings'), { recursive: true, dereference: true });
  fs.cpSync(realFileUri, path.join(root, 'node_modules', 'file-uri-to-path'), { recursive: true, dereference: true });
  return { root, pkg, sentinel: path.join(root, 'CENTINELA') };
}

function placeTrap(pkg, rel) {
  const dest = path.join(pkg, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(trapNode, dest);
  return dest;
}

function runCheck({ root, sentinel }) {
  const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'check-better-sqlite3.mjs')], {
    cwd: root,
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH ?? '/usr/bin:/bin',
      HOME: root,
      LANG: 'C.UTF-8',
      TMPDIR: os.tmpdir(),
      CENTINELA_C1: sentinel,
    },
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

function assertFailsWithoutLoading(ctx, res, expectedInErr) {
  assert.notEqual(res.code, 0, `el check debía fallar; stdout=${res.out}`);
  assert.equal(fs.existsSync(ctx.sentinel), false, 'el binario no verificado llegó a cargarse (centinela creado)');
  if (expectedInErr) assert.match(res.err, expectedInErr);
}

test('instalación buena: sale con 0 y verifica build/Release', () => {
  const ctx = makeRoot();
  const res = runCheck(ctx);
  assert.equal(res.code, 0, res.err);
  assert.match(res.out, /OK better-sqlite3 12\.11\.1/);
  assert.match(res.out, /45cb92a176fb758533db6d9a343acdfc73e4de27ac4c20a0cb2a6fb5be3e84f2/);
});

test('C1: .node trampa en build/Debug/ falla sin cargarlo y dice la ruta', () => {
  const ctx = makeRoot();
  placeTrap(ctx.pkg, 'build/Debug/better_sqlite3.node');
  assertFailsWithoutLoading(ctx, runCheck(ctx), /binarios \.node inesperados|EBADPKG|build\/Debug/);
});

test('C1: addon válido modificado (otro sha256) en build/Debug/ falla', () => {
  const ctx = makeRoot();
  const dest = path.join(ctx.pkg, 'build', 'Debug', 'better_sqlite3.node');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(ctx.pkg, 'build', 'Release', 'better_sqlite3.node'), dest);
  fs.appendFileSync(dest, 'MODIFICADO');
  const res = runCheck(ctx);
  assert.notEqual(res.code, 0, `el check debía fallar; stdout=${res.out}`);
  assert.match(res.err, /binarios \.node inesperados|EBADPKG|build\/Debug/);
});

test('C1: .node trampa suelto en build/ falla sin cargarlo', () => {
  const ctx = makeRoot();
  placeTrap(ctx.pkg, 'build/better_sqlite3.node');
  assertFailsWithoutLoading(ctx, runCheck(ctx), /binarios \.node inesperados/);
});

test('C1: .node trampa en la raíz del paquete falla sin cargarlo', () => {
  const ctx = makeRoot();
  placeTrap(ctx.pkg, 'better_sqlite3.node');
  assertFailsWithoutLoading(ctx, runCheck(ctx), /binarios \.node inesperados|better_sqlite3\.node/);
});

test('C1: .node en prebuilds/ falla sin cargarlo', () => {
  const ctx = makeRoot();
  placeTrap(ctx.pkg, 'prebuilds/linux-x64/better_sqlite3.node');
  assertFailsWithoutLoading(ctx, runCheck(ctx), /binarios \.node inesperados/);
});

test('C1: .node en lib/binding/ falla sin cargarlo', () => {
  const ctx = makeRoot();
  placeTrap(ctx.pkg, 'lib/binding/node-v137-linux-x64/better_sqlite3.node');
  assertFailsWithoutLoading(ctx, runCheck(ctx), /binarios \.node inesperados/);
});

test('C1: .node con otro nombre en build/Release/ falla', () => {
  const ctx = makeRoot();
  placeTrap(ctx.pkg, 'build/Release/test_extension.node');
  assertFailsWithoutLoading(ctx, runCheck(ctx), /binarios \.node inesperados/);
});

test('C1: enlace simbólico a un directorio con .node falla sin seguirlo ni cargarlo', () => {
  const ctx = makeRoot();
  const outside = path.join(work, `fuera-${counter}`);
  fs.mkdirSync(outside, { recursive: true });
  fs.copyFileSync(trapNode, path.join(outside, 'better_sqlite3.node'));
  fs.symlinkSync(outside, path.join(ctx.pkg, 'build', 'Debug'));
  assertFailsWithoutLoading(ctx, runCheck(ctx), /symlink dentro del paquete/);
});

test('ya existente: ABI o plataforma sin hash fijado falla cerrado', () => {
  const ctx = makeRoot();
  const hf = path.join(ctx.root, 'scripts', hashFileName);
  fs.writeFileSync(hf, fs.readFileSync(hf, 'utf8').replace(/^linux-x64-137/m, 'linux-x64-999'));
  assertFailsWithoutLoading(ctx, runCheck(ctx), /no hay hash fijado/);
});

test('ya existente: falta build/Release/better_sqlite3.node', () => {
  const ctx = makeRoot();
  fs.rmSync(path.join(ctx.pkg, 'build', 'Release', 'better_sqlite3.node'));
  assertFailsWithoutLoading(ctx, runCheck(ctx), /binarios \.node inesperados/);
});

test('ya existente: hash distinto en build/Release falla sin cargarlo', () => {
  const ctx = makeRoot();
  fs.copyFileSync(trapNode, path.join(ctx.pkg, 'build', 'Release', 'better_sqlite3.node'));
  assertFailsWithoutLoading(ctx, runCheck(ctx), /sha256 del binario no coincide/);
});

test('ya existente: artefactos de node-gyp (compilado desde fuente) fallan', () => {
  const ctx = makeRoot();
  fs.writeFileSync(path.join(ctx.pkg, 'build', 'Makefile'), '# node-gyp\n');
  assertFailsWithoutLoading(ctx, runCheck(ctx), /compilado desde fuente/);
});

test('C12: lib/index.js modificado falla en cerrado sin cargar el addon', () => {
  const ctx = makeRoot();
  fs.appendFileSync(path.join(ctx.pkg, 'lib', 'index.js'), '\n/* modificado */\n');
  assertFailsWithoutLoading(ctx, runCheck(ctx), /lib\/index\.js|EBADLIB|lib\/\*\.js/);
});

test('C12: fichero añadido en lib/ falla en cerrado sin cargar el addon', () => {
  const ctx = makeRoot();
  fs.writeFileSync(path.join(ctx.pkg, 'lib', 'evil-extra.js'), 'module.exports = {};\n');
  assertFailsWithoutLoading(ctx, runCheck(ctx), /añadidos: lib\/evil-extra\.js|EBADLIB/);
});

test('C12: fichero quitado de lib/ falla en cerrado sin cargar el addon', () => {
  const ctx = makeRoot();
  fs.rmSync(path.join(ctx.pkg, 'lib', 'util.js'));
  assertFailsWithoutLoading(ctx, runCheck(ctx), /faltantes: lib\/util\.js|EBADLIB/);
});

function plantLibSentinel(pkg, rel, sentinel, label) {
  const dest = path.join(pkg, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(
    dest,
    `'use strict';\nrequire('fs').writeFileSync(${JSON.stringify(sentinel)}, ${JSON.stringify(label + '\n')});\n` +
      'module.exports = {};\n',
  );
}

test('C19: lib/database sin extensión falla en cerrado con EBADLIB y no crea centinela', () => {
  const ctx = makeRoot();
  const sentinel = path.join(ctx.root, 'CENTINELA_C19_DATABASE');
  plantLibSentinel(ctx.pkg, 'lib/database', sentinel, 'lib-sin-ext');
  const res = runCheck({ ...ctx, sentinel });
  assertFailsWithoutLoading({ ...ctx, sentinel }, res, /EBADLIB|lib\/database/);
  assert.equal(fs.existsSync(sentinel), false);
});

test('C19: lib/methods/wrappers sin extensión falla en cerrado con EBADLIB y no crea centinela', () => {
  const ctx = makeRoot();
  const sentinel = path.join(ctx.root, 'CENTINELA_C19_WRAPPERS');
  plantLibSentinel(ctx.pkg, 'lib/methods/wrappers', sentinel, 'lib-sin-ext-methods');
  const res = runCheck({ ...ctx, sentinel });
  assertFailsWithoutLoading({ ...ctx, sentinel }, res, /EBADLIB|lib\/methods\/wrappers/);
  assert.equal(fs.existsSync(sentinel), false);
});

test('C19: lib/util.json y lib/util.cjs nuevos (caso 44) fallan en cerrado con EBADLIB y no crean centinela', () => {
  const ctx = makeRoot();
  const sentinel = path.join(ctx.root, 'CENTINELA_C19_CJS');
  fs.writeFileSync(path.join(ctx.pkg, 'lib', 'util.json'), '{"x":1}\n');
  plantLibSentinel(ctx.pkg, 'lib/util.cjs', sentinel, 'lib-cjs');
  const res = runCheck({ ...ctx, sentinel });
  assertFailsWithoutLoading({ ...ctx, sentinel }, res, /EBADLIB|lib\/util\.cjs|lib\/util\.json/);
  assert.equal(fs.existsSync(sentinel), false);
});
