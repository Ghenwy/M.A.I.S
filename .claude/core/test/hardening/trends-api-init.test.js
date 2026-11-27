'use strict';
/**
 * C15 / servidor: initialize() relanza el error de init() y createRouter
 * no monta el router si init() falla (binario ausente o corrupto).
 * No arranca un servidor HTTP ni Vite. No usa el runner --suite.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const Module = require('module');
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


function stubExpress() {
  const handlers = new Map();
  const router = {
    get(route, fn) { handlers.set(`GET ${route}`, fn); },
    post(route, fn) { handlers.set(`POST ${route}`, fn); },
    delete(route, fn) { handlers.set(`DELETE ${route}`, fn); },
  };
  const orig = Module._load;
  Module._load = function load(request, parent, isMain) {
    if (request === 'express') {
      return { Router() { return router; } };
    }
    return orig.call(this, request, parent, isMain);
  };
  return {
    handlers,
    restore() { Module._load = orig; },
  };
}

function createExpressRes() {
  let statusCode = 200;
  let body = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      body = data;
      return this;
    },
  };
  return {
    res,
    read() { return { statusCode, body }; },
  };
}

test('C21: el cuerpo 500 de trends-api es genérico (TRENDS_STORE_UNAVAILABLE) y no filtra rutas', async () => {
  const fx = makePinnedRepo({ omitNode: true });
  const stub = stubExpress();
  try {
    const api = loadFrom(fx.apiPath);
    const router = await api.createRouter({ autoInit: false });
    assert.ok(router, 'con autoInit false debe devolver el router');
    const handler = stub.handlers.get('GET /trends');
    assert.equal(typeof handler, 'function');
    const { res, read } = createExpressRes();
    await handler({ query: { period: '7d' } }, res);
    const { statusCode, body } = read();
    assert.equal(statusCode, 500);
    assert.equal(body && body.ok, false);
    assert.equal(body && body.error, 'almacén de tendencias no disponible');
    assert.equal(body && body.code, 'TRENDS_STORE_UNAVAILABLE');
    const serialized = JSON.stringify(body);
    assert.equal(serialized.includes(fx.nodePath), false);
    assert.doesNotMatch(serialized, /\/tmp\/|\/home\/|\/workspace\//);
  } finally {
    stub.restore();
    delete require.cache[fx.apiPath];
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});
