'use strict';
/**
 * C15 / servidor: initialize() relanza el error de init() y createRouter
 * no monta el router si init() falla (binario ausente o corrupto).
 * No arranca un servidor HTTP ni Vite. No usa el runner --suite.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');

const projectRoot = path.resolve(__dirname, '..', '..', '..', '..');
const apiPath = path.join(projectRoot, '.claude', 'core', 'scripts', 'token-audit', 'trends', 'trends-api.js');
const storePath = path.join(projectRoot, '.claude', 'core', 'scripts', 'token-audit', 'trends', 'trends-store.js');

function clearCaches() {
  delete require.cache[apiPath];
  delete require.cache[storePath];
}

function hookMissingNode() {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'trends-api-missing-'));
  const fakePkg = path.join(work, 'better-sqlite3');
  fs.mkdirSync(path.join(fakePkg, 'build', 'Release'), { recursive: true });
  fs.writeFileSync(
    path.join(fakePkg, 'package.json'),
    JSON.stringify({ name: 'better-sqlite3', version: '12.11.1', main: 'lib/index.js' }),
  );
  const origResolve = Module._resolveFilename;
  Module._resolveFilename = function resolve(request, parent, isMain, options) {
    if (request === 'better-sqlite3/package.json') return path.join(fakePkg, 'package.json');
    return origResolve.call(this, request, parent, isMain, options);
  };
  return () => {
    Module._resolveFilename = origResolve;
    clearCaches();
    fs.rmSync(work, { recursive: true, force: true });
  };
}

function loadFreshApi() {
  clearCaches();
  return require(apiPath);
}

test('initialize() relanza el error de init() si falta el binario nativo', async () => {
  const restore = hookMissingNode();
  try {
    const api = loadFreshApi();
    await assert.rejects(() => api.initialize(), (err) => {
      const msg = String((err && err.message) || '');
      assert.match(msg, /better_sqlite3\.node|better-sqlite3/);
      assert.notEqual(err && err.status, 'error');
      assert.equal(err && err.status, undefined);
      return true;
    });
  } finally {
    restore();
  }
});

test('createRouter no monta el router si init() falla por binario ausente', async () => {
  const restore = hookMissingNode();
  try {
    const api = loadFreshApi();
    let router;
    await assert.rejects(
      async () => {
        router = await api.createRouter({ autoInit: true });
      },
      (err) => {
        const msg = String((err && err.message) || '');
        assert.match(msg, /better_sqlite3\.node|better-sqlite3/);
        return true;
      },
    );
    assert.equal(router, undefined, 'createRouter no debía devolver un router si init() falla');
  } finally {
    restore();
  }
});
