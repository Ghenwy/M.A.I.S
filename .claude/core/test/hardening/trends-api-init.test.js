'use strict';
/**
 * C15 / servidor: initialize() relanza el error de init() y createRouter
 * no monta el router si init() falla (binario ausente o corrupto).
 * No arranca un servidor HTTP ni Vite. No usa el runner --suite.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { makePinnedRepo, loadFrom } = require('./trends-pinned-fixture');

test('initialize() relanza el error de init() si falta el binario nativo', async () => {
  const fx = makePinnedRepo({ omitNode: true });
  try {
    const api = loadFrom(fx.apiPath);
    await assert.rejects(() => api.initialize(), (err) => {
      const msg = String((err && err.message) || '');
      assert.match(msg, /better_sqlite3\.node|better-sqlite3|binarios \.node inesperados/);
      assert.notEqual(err && err.status, 'error');
      assert.equal(err && err.status, undefined);
      return true;
    });
  } finally {
    delete require.cache[fx.apiPath];
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('createRouter no monta el router si init() falla por binario ausente', async () => {
  const fx = makePinnedRepo({ omitNode: true });
  try {
    const api = loadFrom(fx.apiPath);
    let router;
    await assert.rejects(
      async () => {
        router = await api.createRouter({ autoInit: true });
      },
      (err) => {
        const msg = String((err && err.message) || '');
        assert.match(msg, /better_sqlite3\.node|better-sqlite3|binarios \.node inesperados/);
        return true;
      },
    );
    assert.equal(router, undefined, 'createRouter no debía devolver un router si init() falla');
  } finally {
    delete require.cache[fx.apiPath];
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});
