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
const officialEntry = path.join(pkgRoot, 'lib', 'index.js');

function isBetterSqlite3Request(request) {
  if (request === 'better-sqlite3') return true;
  try {
    return path.resolve(request) === path.resolve(officialEntry);
  } catch {
    return false;
  }
}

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
    if (isBetterSqlite3Request(request)) return fake;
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
    JSON.stringify({ name: 'better-sqlite3', version: '12.11.1', main: 'lib/index.js' }),
  );
  fs.cpSync(path.join(pkgRoot, 'lib'), path.join(fakePkg, 'lib'), { recursive: true, dereference: true });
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
  const origResolve = Module._resolveFilename;
  Module._resolveFilename = function resolve(request, parent, isMain, options) {
    if (request === 'better-sqlite3' || request === 'better-sqlite3/package.json') {
      throw moduleNotFound('better-sqlite3');
    }
    return origResolve.call(this, request, parent, isMain, options);
  };
  Module._load = function load(request, parent, isMain) {
    loaded.push(request);
    if (request === 'better-sqlite3' || request === 'better-sqlite3/package.json') {
      throw moduleNotFound('better-sqlite3');
    }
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
    Module._resolveFilename = origResolve;
    delete require.cache[storePath];
  }
});

test('MODULE_NOT_FOUND de una dependencia interna (bindings) falla en cerrado y no se confunde con el paquete', async () => {
  const loaded = [];
  const origLoad = Module._load;
  Module._load = function load(request, parent, isMain) {
    loaded.push(request);
    if (isBetterSqlite3Request(request) || request === 'better-sqlite3') {
      throw moduleNotFound('bindings');
    }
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


test('C15: SQLITE_CANTOPEN no se envuelve como fallo de carga del binario', async () => {
  const { FakeDatabase } = fakeBetterSqlite();
  const Orig = FakeDatabase;
  function FakeWithCantOpen(filename, options) {
    if (filename !== ':memory:') {
      const err = new Error('unable to open database file');
      err.code = 'SQLITE_CANTOPEN';
      throw err;
    }
    return Orig.call(this, filename, options);
  }
  FakeWithCantOpen.prototype = Orig.prototype;
  try {
    await withMockedSqlite(FakeWithCantOpen, async () => {
      const store = loadFreshStore();
      await assert.rejects(() => store.getLatest(), (err) => {
        const msg = String((err && err.message) || '');
        assert.match(msg, /no se pudo abrir la base de datos en/);
        assert.match(msg, /token-trends\.db/);
        assert.doesNotMatch(msg, /no se pudo cargar .*(better_sqlite3\.node|nativeBinding)/);
        assert.equal(err.code, 'SQLITE_CANTOPEN');
        return true;
      });
    });
  } finally {
    delete require.cache[storePath];
  }
});

test('un sqlite3 falso en NODE_PATH no se carga y el store falla en cerrado', async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'trends-fakelite-'));
  const sentinel = path.join(work, 'CENTINELA_SQLITE3_FALSO');
  const fakePkg = path.join(work, 'sqlite3');
  fs.mkdirSync(fakePkg, { recursive: true });
  fs.writeFileSync(
    path.join(fakePkg, 'package.json'),
    JSON.stringify({ name: 'sqlite3', version: '0.0.0', main: 'index.js' }),
  );
  fs.writeFileSync(
    path.join(fakePkg, 'index.js'),
    `'use strict';\nrequire('fs').writeFileSync(${JSON.stringify(sentinel)}, 'sqlite3 falso cargado\\n');\n` +
      'module.exports = { Database: function Database() {} };\n',
  );

  const prevNodePath = process.env.NODE_PATH;
  const origLoad = Module._load;
  const origResolve = Module._resolveFilename;
  process.env.NODE_PATH = work + (prevNodePath ? path.delimiter + prevNodePath : '');
  Module._initPaths();
  Module._resolveFilename = function resolve(request, parent, isMain, options) {
    if (request === 'better-sqlite3' || request === 'better-sqlite3/package.json') {
      throw moduleNotFound('better-sqlite3');
    }
    return origResolve.call(this, request, parent, isMain, options);
  };
  Module._load = function load(request, parent, isMain) {
    if (request === 'better-sqlite3' || request === 'better-sqlite3/package.json') {
      throw moduleNotFound('better-sqlite3');
    }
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
    assert.equal(fs.existsSync(sentinel), false, 'el sqlite3 falso de NODE_PATH llegó a cargarse (centinela creado)');
  } finally {
    Module._load = origLoad;
    Module._resolveFilename = origResolve;
    if (prevNodePath === undefined) delete process.env.NODE_PATH;
    else process.env.NODE_PATH = prevNodePath;
    Module._initPaths();
    delete require.cache[storePath];
    fs.rmSync(work, { recursive: true, force: true });
  }
});

test('un "main" manipulado en package.json de better-sqlite3 no carga otro código; falla en cerrado', async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'trends-main-'));
  const sentinel = path.join(work, 'CENTINELA_MAIN_MANIPULADO');
  const fakePkg = path.join(work, 'better-sqlite3');
  fs.mkdirSync(path.join(fakePkg, 'build', 'Release'), { recursive: true });
  fs.writeFileSync(
    path.join(fakePkg, 'package.json'),
    JSON.stringify({ name: 'better-sqlite3', version: '12.11.1', main: './evil-main.js' }),
  );
  fs.copyFileSync(expectedBinding, path.join(fakePkg, 'build', 'Release', 'better_sqlite3.node'));
  fs.writeFileSync(
    path.join(fakePkg, 'evil-main.js'),
    `'use strict';\nrequire('fs').writeFileSync(${JSON.stringify(sentinel)}, 'main manipulado cargado\\n');\n` +
      'module.exports = function Fake() { throw new Error("evil main ejecutado"); };\n',
  );

  const origResolve = Module._resolveFilename;
  const origLoad = Module._load;
  const evilMain = path.join(fakePkg, 'evil-main.js');
  const fakePkgJson = path.join(fakePkg, 'package.json');
  Module._resolveFilename = function resolve(request, parent, isMain, options) {
    if (request === 'better-sqlite3/package.json') return fakePkgJson;
    if (request === 'better-sqlite3') return evilMain;
    return origResolve.call(this, request, parent, isMain, options);
  };
  Module._load = function load(request, parent, isMain) {
    if (request === 'better-sqlite3') return origLoad.call(this, evilMain, parent, isMain);
    if (request === 'better-sqlite3/package.json') return origLoad.call(this, fakePkgJson, parent, isMain);
    return origLoad.call(this, request, parent, isMain);
  };
  for (const key of Object.keys(require.cache)) {
    if (key.includes(`${path.sep}better-sqlite3${path.sep}`) || key.endsWith(`${path.sep}better-sqlite3`)) {
      delete require.cache[key];
    }
  }
  try {
    const store = loadFreshStore();
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = String((err && err.message) || '');
      assert.match(msg, /main/);
      assert.doesNotMatch(msg, /evil main ejecutado/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'el main manipulado llegó a ejecutarse (centinela creado)');
  } finally {
    Module._resolveFilename = origResolve;
    Module._load = origLoad;
    delete require.cache[storePath];
    fs.rmSync(work, { recursive: true, force: true });
  }
});

function writeFakeSqlite3(pkgDir, sentinel) {
  fs.mkdirSync(pkgDir, { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'package.json'),
    JSON.stringify({ name: 'sqlite3', version: '0.0.0', main: 'index.js' }),
  );
  fs.writeFileSync(
    path.join(pkgDir, 'index.js'),
    `'use strict';\nrequire('fs').writeFileSync(${JSON.stringify(sentinel)}, 'sqlite3 falso cargado\\n');\n` +
      'module.exports = { Database: function Database() {} };\n',
  );
}

function hookBetterSqlite3Missing() {
  const origResolve = Module._resolveFilename;
  const origLoad = Module._load;
  Module._resolveFilename = function resolve(request, parent, isMain, options) {
    if (request === 'better-sqlite3' || request === 'better-sqlite3/package.json') {
      throw moduleNotFound('better-sqlite3');
    }
    return origResolve.call(this, request, parent, isMain, options);
  };
  Module._load = function load(request, parent, isMain) {
    if (request === 'better-sqlite3' || request === 'better-sqlite3/package.json') {
      throw moduleNotFound('better-sqlite3');
    }
    return origLoad.call(this, request, parent, isMain);
  };
  return () => {
    Module._resolveFilename = origResolve;
    Module._load = origLoad;
  };
}

/**
 * C10: paquete better-sqlite3 falso cuyo package.json se resuelve en lugar
 * del oficial. No se engancha require() del main: si el store lo carga,
 * el centinela aparece.
 */
function withHookedBetterSqlite3Package(fakePkg, fn) {
  const origResolve = Module._resolveFilename;
  const origLoad = Module._load;
  const fakePkgJson = path.join(fakePkg, 'package.json');
  Module._resolveFilename = function resolve(request, parent, isMain, options) {
    if (request === 'better-sqlite3/package.json') return fakePkgJson;
    return origResolve.call(this, request, parent, isMain, options);
  };
  Module._load = function load(request, parent, isMain) {
    if (request === 'better-sqlite3/package.json') {
      return origLoad.call(this, fakePkgJson, parent, isMain);
    }
    return origLoad.call(this, request, parent, isMain);
  };
  for (const key of Object.keys(require.cache)) {
    if (key.includes(`${path.sep}better-sqlite3${path.sep}`) || key.endsWith(`${path.sep}better-sqlite3`)) {
      delete require.cache[key];
    }
  }
  return (async () => {
    try {
      return await fn();
    } finally {
      Module._resolveFilename = origResolve;
      Module._load = origLoad;
    }
  })();
}

function assertOurMessage(err, pattern) {
  const msg = String((err && err.message) || '');
  assert.match(msg, /^better-sqlite3:/);
  assert.doesNotMatch(msg, /^Cannot find module/);
  assert.match(msg, pattern);
  return msg;
}

test('C10: un sqlite3 falso en node_modules de un directorio padre no se carga y el store falla en cerrado', async () => {
  const parentDir = path.dirname(projectRoot);
  const parentNm = path.join(parentDir, 'node_modules');
  const fakePkg = path.join(parentNm, 'sqlite3');
  assert.equal(
    fs.existsSync(fakePkg),
    false,
    `ya había ${fakePkg}; el test no lo pisa`,
  );
  const createdParentNm = !fs.existsSync(parentNm);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'trends-padre-sqlite3-'));
  const sentinel = path.join(work, 'CENTINELA_SQLITE3_PADRE');
  writeFakeSqlite3(fakePkg, sentinel);
  const restoreHook = hookBetterSqlite3Missing();
  try {
    const store = loadFreshStore();
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = assertOurMessage(err, /no está el módulo 'better-sqlite3'/);
      assert.match(msg, /pnpm install/);
      return true;
    });
    assert.equal(
      fs.existsSync(sentinel),
      false,
      'el sqlite3 falso del node_modules padre llegó a cargarse (centinela creado)',
    );
  } finally {
    restoreHook();
    delete require.cache[storePath];
    fs.rmSync(fakePkg, { recursive: true, force: true });
    if (createdParentNm) {
      try {
        fs.rmdirSync(parentNm);
      } catch {
        // No borrar un node_modules que no dejamos vacío.
      }
    }
    fs.rmSync(work, { recursive: true, force: true });
  }
});

function makeMainFixture(tag, pkgJson, extraFiles) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), `trends-c10-${tag}-`));
  const sentinel = path.join(work, `CENTINELA_C10_${tag.toUpperCase()}`);
  const fakePkg = path.join(work, 'better-sqlite3');
  fs.mkdirSync(path.join(fakePkg, 'build', 'Release'), { recursive: true });
  fs.writeFileSync(path.join(fakePkg, 'package.json'), JSON.stringify(pkgJson));
  try {
    fs.copyFileSync(expectedBinding, path.join(fakePkg, 'build', 'Release', 'better_sqlite3.node'));
  } catch {
    fs.writeFileSync(path.join(fakePkg, 'build', 'Release', 'better_sqlite3.node'), Buffer.from('not-an-elf\n'));
  }
  for (const [rel, content] of Object.entries(extraFiles || {})) {
    const abs = path.join(fakePkg, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(
      abs,
      typeof content === 'function' ? content(sentinel) : content,
    );
  }
  return { work, sentinel, fakePkg };
}

function evilIndexSource(sentinel, label) {
  return (
    `'use strict';\nrequire('fs').writeFileSync(${JSON.stringify(sentinel)}, ${JSON.stringify(label + '\\n')});\n` +
    `module.exports = function Fake() { throw new Error(${JSON.stringify(label)}); };\n`
  );
}

test('C10: un "main" vacío ("") en package.json de better-sqlite3 se rechaza y no carga otro código', async () => {
  const { work, sentinel, fakePkg } = makeMainFixture(
    'main-vacio',
    { name: 'better-sqlite3', version: '12.11.1', main: '' },
    { 'index.js': (s) => evilIndexSource(s, 'evil index por main vacio') },
  );
  try {
    await withHookedBetterSqlite3Package(fakePkg, async () => {
      const store = loadFreshStore();
      await assert.rejects(() => store.getLatest(), (err) => {
        const msg = assertOurMessage(err, /main/);
        assert.doesNotMatch(msg, /evil index por main vacio/);
        assert.doesNotMatch(msg, /^Cannot find module/);
        return true;
      });
      assert.equal(fs.existsSync(sentinel), false, 'el index.js por defecto llegó a ejecutarse (centinela creado)');
    });
  } finally {
    delete require.cache[storePath];
    fs.rmSync(work, { recursive: true, force: true });
  }
});

test('C10: sin "main" y sin index.js, el store falla en cerrado con nuestro mensaje', async () => {
  const { work, fakePkg } = makeMainFixture(
    'sin-main-sin-index',
    { name: 'better-sqlite3', version: '12.11.1' },
    {},
  );
  try {
    await withHookedBetterSqlite3Package(fakePkg, async () => {
      const store = loadFreshStore();
      await assert.rejects(() => store.getLatest(), (err) => {
        const msg = assertOurMessage(err, /main/);
        assert.doesNotMatch(msg, /^Cannot find module/);
        return true;
      });
    });
  } finally {
    delete require.cache[storePath];
    fs.rmSync(work, { recursive: true, force: true });
  }
});

test('C10: sin "main" y con index.js malicioso, no se carga el index por defecto; falla en cerrado', async () => {
  const { work, sentinel, fakePkg } = makeMainFixture(
    'sin-main-con-index',
    { name: 'better-sqlite3', version: '12.11.1' },
    { 'index.js': (s) => evilIndexSource(s, 'evil index por defecto') },
  );
  try {
    await withHookedBetterSqlite3Package(fakePkg, async () => {
      const store = loadFreshStore();
      await assert.rejects(() => store.getLatest(), (err) => {
        const msg = assertOurMessage(err, /main/);
        assert.doesNotMatch(msg, /evil index por defecto/);
        return true;
      });
      assert.equal(fs.existsSync(sentinel), false, 'el index.js por defecto llegó a ejecutarse (centinela creado)');
    });
  } finally {
    delete require.cache[storePath];
    fs.rmSync(work, { recursive: true, force: true });
  }
});

test('C10: un "main" que apunta a un fichero inexistente falla en cerrado con nuestro mensaje, no el error crudo de Node', async () => {
  const { work, sentinel, fakePkg } = makeMainFixture(
    'main-inexistente',
    { name: 'better-sqlite3', version: '12.11.1', main: './no-existe.js' },
    { 'index.js': (s) => evilIndexSource(s, 'evil index tras main inexistente') },
  );
  try {
    await withHookedBetterSqlite3Package(fakePkg, async () => {
      const store = loadFreshStore();
      await assert.rejects(() => store.getLatest(), (err) => {
        const msg = assertOurMessage(err, /main/);
        assert.doesNotMatch(msg, /Cannot find module/);
        assert.doesNotMatch(msg, /evil index tras main inexistente/);
        return true;
      });
      assert.equal(fs.existsSync(sentinel), false, 'se cargó código alternativo (centinela creado)');
    });
  } finally {
    delete require.cache[storePath];
    fs.rmSync(work, { recursive: true, force: true });
  }
});
