'use strict';
/**
 * Comprueba que trends-store carga better-sqlite3 con nativeBinding
 * apuntando a build/Release/better_sqlite3.node del paquete resuelto
 * (la misma ruta que scripts/check-better-sqlite3.mjs).
 *
 * No arranca webos, agent-lab ni Vite. No usa el runner --suite.
 * Ejecutar con: node --test .claude/core/test/hardening/trends-store*.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');

const projectRoot = path.resolve(__dirname, '..', '..', '..', '..');
const storePath = path.join(
  projectRoot,
  '.claude',
  'core',
  'scripts',
  'token-audit',
  'trends',
  'trends-store.js',
);

const pkgRoot = path.dirname(require.resolve('better-sqlite3/package.json'));
const expectedBinding = path.join(pkgRoot, 'build', 'Release', 'better_sqlite3.node');

function fakeBetterSqlite() {
  const calls = [];
  function FakeDatabase(filename, options) {
    calls.push({ filename, options });
  }
  FakeDatabase.prototype.close = function close() {};
  FakeDatabase.prototype.pragma = function pragma() {};
  FakeDatabase.prototype.exec = function exec() {};
  FakeDatabase.prototype.prepare = function prepare() {
    return {
      run() {
        return { lastInsertRowid: 1, changes: 0 };
      },
      get() {
        return {};
      },
      all() {
        return [];
      },
    };
  };
  return { FakeDatabase, calls };
}

async function withMockedSqlite(fake, fn) {
  const orig = Module._load;
  Module._load = function load(request, parent, isMain) {
    if (request === 'better-sqlite3') return fake;
    return orig.call(this, request, parent, isMain);
  };
  try {
    return await fn();
  } finally {
    Module._load = orig;
  }
}

function loadFreshStore() {
  delete require.cache[storePath];
  return require(storePath);
}

test('loadDatabase pasa nativeBinding con build/Release/better_sqlite3.node', async () => {
  const { FakeDatabase, calls } = fakeBetterSqlite();
  try {
    await withMockedSqlite(FakeDatabase, async () => {
      const store = loadFreshStore();
      await store.getLatest();
      assert.ok(calls.length >= 1, `se esperaba al menos una construcción; hubo ${calls.length}`);
      for (const call of calls) {
        assert.equal(call.options && call.options.nativeBinding, expectedBinding);
      }
    });
  } finally {
    delete require.cache[storePath];
  }
});

test('falla con error claro si falta better_sqlite3.node', async () => {
  const { FakeDatabase } = fakeBetterSqlite();
  const origExists = fs.existsSync;
  fs.existsSync = (p) => {
    if (path.resolve(String(p)) === path.resolve(expectedBinding)) return false;
    return origExists(p);
  };
  try {
    await withMockedSqlite(FakeDatabase, async () => {
      const store = loadFreshStore();
      await assert.rejects(() => store.getLatest(), (err) => {
        assert.match(err.message, /no está build\/Release\/better_sqlite3\.node/);
        return true;
      });
    });
  } finally {
    fs.existsSync = origExists;
    delete require.cache[storePath];
  }
});

test('si el .node existe pero está corrupto, falla en cerrado sin fallback', async () => {
  const marker = 'MARCADOR_TRENDS_CORRUPTO_NO_DEBE_APARECER_EN_EL_ERROR';
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'trends-corrupt-'));
  const fakePkg = path.join(work, 'better-sqlite3');
  const nodePath = path.join(fakePkg, 'build', 'Release', 'better_sqlite3.node');
  fs.mkdirSync(path.dirname(nodePath), { recursive: true });
  fs.writeFileSync(
    path.join(fakePkg, 'package.json'),
    JSON.stringify({ name: 'better-sqlite3', version: '12.11.1' }),
  );
  fs.writeFileSync(
    nodePath,
    Buffer.concat([
      Buffer.from('not-an-elf-binary\n'),
      Buffer.from(marker),
      Buffer.from('\n'),
      Buffer.alloc(32, 0x41),
    ]),
  );

  const origResolve = Module._resolveFilename;
  Module._resolveFilename = function resolve(request, parent, isMain, options) {
    if (request === 'better-sqlite3/package.json') {
      return path.join(fakePkg, 'package.json');
    }
    return origResolve.call(this, request, parent, isMain, options);
  };

  let sqlite3Loaded = false;
  const origLoad = Module._load;
  Module._load = function load(request, parent, isMain) {
    if (request === 'sqlite3') sqlite3Loaded = true;
    return origLoad.call(this, request, parent, isMain);
  };

  try {
    const store = loadFreshStore();
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = String((err && err.message) || '');
      const stack = String((err && err.stack) || '');
      const combined = `${msg}\n${stack}`;
      assert.ok(
        msg.includes(nodePath),
        `el error debía incluir la ruta ${nodePath}; mensaje: ${msg}`,
      );
      assert.match(
        msg,
        /dlopen|invalid|ELF|MODULE_|cannot open|not a valid|failed|wrong|ABI|compiled|error/i,
      );
      assert.doesNotMatch(combined, new RegExp(marker));
      return true;
    });
    assert.equal(sqlite3Loaded, false, 'no debía caer al fallback de sqlite3');
  } finally {
    Module._resolveFilename = origResolve;
    Module._load = origLoad;
    delete require.cache[storePath];
    fs.rmSync(work, { recursive: true, force: true });
  }
});

function moduleNotFound(name) {
  const err = new Error(`Cannot find module '${name}'`);
  err.code = 'MODULE_NOT_FOUND';
  return err;
}

test('si falta el paquete better-sqlite3, falla en cerrado y pide pnpm install', async () => {
  const loaded = [];
  const origLoad = Module._load;
  Module._load = function load(request, parent, isMain) {
    loaded.push(request);
    if (request === 'better-sqlite3') throw moduleNotFound('better-sqlite3');
    return origLoad.call(this, request, parent, isMain);
  };
  try {
    const store = loadFreshStore();
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = String((err && err.message) || '');
      assert.match(msg, /better-sqlite3/);
      assert.match(msg, /pnpm install/);
      return true;
    });
    assert.equal(loaded.includes('sqlite3'), false, 'sqlite3 no se debe cargar nunca');
  } finally {
    Module._load = origLoad;
    delete require.cache[storePath];
  }
});

test('MODULE_NOT_FOUND de una dependencia interna (bindings) falla en cerrado y no se confunde con el paquete', async () => {
  const loaded = [];
  const origLoad = Module._load;
  Module._load = function load(request, parent, isMain) {
    loaded.push(request);
    if (request === 'better-sqlite3') throw moduleNotFound('bindings');
    return origLoad.call(this, request, parent, isMain);
  };
  try {
    const store = loadFreshStore();
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = String((err && err.message) || '');
      assert.match(msg, /bindings/);
      assert.match(msg, /dependencia interna/);
      assert.doesNotMatch(msg, /no está el módulo 'better-sqlite3'/);
      return true;
    });
    assert.equal(loaded.includes('sqlite3'), false, 'sqlite3 no se debe cargar nunca');
  } finally {
    Module._load = origLoad;
    delete require.cache[storePath];
  }
});
