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
