'use strict';
/**
 * Comprueba que trends-store carga better-sqlite3 con nativeBinding
 * apuntando a build/Release/better_sqlite3.node del paquete anclado
 * (C16/C13/C12), la misma ruta que scripts/check-better-sqlite3.mjs.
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
const { makePinnedRepo, loadFrom, officialPkg, repoRoot } = require('./trends-pinned-fixture');

const storePath = path.join(
  repoRoot,
  '.claude',
  'core',
  'scripts',
  'token-audit',
  'trends',
  'trends-store.js',
);

const expectedBinding = path.join(officialPkg, 'build', 'Release', 'better_sqlite3.node');
const officialEntry = path.join(officialPkg, 'lib', 'index.js');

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

function moduleNotFound(name) {
  const err = new Error(`Cannot find module '${name}'`);
  err.code = 'MODULE_NOT_FOUND';
  return err;
}

function assertOurMessage(err, pattern) {
  const msg = String((err && err.message) || '');
  assert.match(msg, /^better-sqlite3:/);
  assert.doesNotMatch(msg, /^Cannot find module/);
  assert.match(msg, pattern);
  return msg;
}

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

function evilIndexSource(sentinel, label) {
  return (
    `'use strict';\nrequire('fs').writeFileSync(${JSON.stringify(sentinel)}, ${JSON.stringify(`${label}\n`)});\n` +
    `module.exports = function Fake() { throw new Error(${JSON.stringify(label)}); };\n`
  );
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
  const fx = makePinnedRepo({ omitNode: true });
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assertOurMessage(err, /binarios \.node inesperados|no está build\/Release\/better_sqlite3\.node/);
      return true;
    });
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('si el .node existe pero está corrupto, falla en cerrado sin fallback', async () => {
  const marker = 'MARCADOR_TRENDS_CORRUPTO_NO_DEBE_APARECER_EN_EL_ERROR';
  const fx = makePinnedRepo({
    mutate({ nodePath }) {
      fs.writeFileSync(
        nodePath,
        Buffer.concat([
          Buffer.from('not-an-elf-binary\n'),
          Buffer.from(marker),
          Buffer.from('\n'),
          Buffer.alloc(32, 0x41),
        ]),
      );
    },
  });
  let sqlite3Loaded = false;
  const origLoad = Module._load;
  Module._load = function load(request, parent, isMain) {
    if (request === 'sqlite3') sqlite3Loaded = true;
    return origLoad.call(this, request, parent, isMain);
  };
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = String((err && err.message) || '');
      const stack = String((err && err.stack) || '');
      assert.equal(err.code, 'EBADBINARY');
      assert.match(msg, /sha256 del binario no coincide/);
      assert.doesNotMatch(`${msg}\n${stack}`, new RegExp(marker));
      return true;
    });
    assert.equal(sqlite3Loaded, false, 'no debía caer al fallback de sqlite3');
  } finally {
    Module._load = origLoad;
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('si falta el paquete better-sqlite3, falla en cerrado y pide pnpm install', async () => {
  const fx = makePinnedRepo({ omitLink: true, omitStore: true });
  const loaded = [];
  const origLoad = Module._load;
  Module._load = function load(request, parent, isMain) {
    loaded.push(request);
    return origLoad.call(this, request, parent, isMain);
  };
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = assertOurMessage(err, /better-sqlite3/);
      assert.match(msg, /pnpm install/);
      return true;
    });
    assert.equal(loaded.includes('sqlite3'), false, 'sqlite3 no se debe cargar nunca');
  } finally {
    Module._load = origLoad;
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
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
  const fx = makePinnedRepo({ omitLink: true, omitStore: true });
  const sentinel = path.join(fx.work, 'CENTINELA_SQLITE3_FALSO');
  const np = fs.mkdtempSync(path.join(os.tmpdir(), 'trends-fakelite-np-'));
  writeFakeSqlite3(path.join(np, 'sqlite3'), sentinel);
  const prevNodePath = process.env.NODE_PATH;
  process.env.NODE_PATH = np + (prevNodePath ? path.delimiter + prevNodePath : '');
  Module._initPaths();
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = assertOurMessage(err, /better-sqlite3/);
      assert.match(msg, /pnpm install/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'el sqlite3 falso de NODE_PATH llegó a cargarse (centinela creado)');
  } finally {
    if (prevNodePath === undefined) delete process.env.NODE_PATH;
    else process.env.NODE_PATH = prevNodePath;
    Module._initPaths();
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
    fs.rmSync(np, { recursive: true, force: true });
  }
});

test('un "main" manipulado en package.json de better-sqlite3 no carga otro código; falla en cerrado', async () => {
  const fx = makePinnedRepo();
  const sentinel = path.join(fx.work, 'CENTINELA_MAIN_MANIPULADO');
  const pkgJson = JSON.parse(fs.readFileSync(path.join(fx.pkgRoot, 'package.json'), 'utf8'));
  pkgJson.main = './evil-main.js';
  fs.writeFileSync(path.join(fx.pkgRoot, 'package.json'), JSON.stringify(pkgJson));
  fs.writeFileSync(path.join(fx.pkgRoot, 'evil-main.js'), evilIndexSource(sentinel, 'evil main ejecutado'));
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = assertOurMessage(err, /main|alterado/);
      assert.doesNotMatch(msg, /evil main ejecutado/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'el main manipulado llegó a ejecutarse (centinela creado)');
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C10: un sqlite3 falso en node_modules de un directorio padre no se carga y el store falla en cerrado', async () => {
  const parentDir = fs.mkdtempSync(path.join(os.tmpdir(), 'trends-padre-wrap-'));
  const fx = makePinnedRepo({ omitLink: true, omitStore: true, baseDir: parentDir });
  const parentNm = path.join(parentDir, 'node_modules');
  const fakePkg = path.join(parentNm, 'sqlite3');
  const sentinel = path.join(fx.work, 'CENTINELA_SQLITE3_PADRE');
  writeFakeSqlite3(fakePkg, sentinel);
  try {
    const store = loadFrom(fx.storePath);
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
    delete require.cache[fx.storePath];
    fs.rmSync(parentDir, { recursive: true, force: true });
  }
});

test('C10: un "main" vacío ("") en package.json de better-sqlite3 se rechaza y no carga otro código', async () => {
  const fx = makePinnedRepo();
  const sentinel = path.join(fx.work, 'CENTINELA_C10_MAIN_VACIO');
  const pkgJson = JSON.parse(fs.readFileSync(path.join(fx.pkgRoot, 'package.json'), 'utf8'));
  pkgJson.main = '';
  fs.writeFileSync(path.join(fx.pkgRoot, 'package.json'), JSON.stringify(pkgJson));
  fs.writeFileSync(path.join(fx.pkgRoot, 'index.js'), evilIndexSource(sentinel, 'evil index por main vacio'));
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = assertOurMessage(err, /main|alterado/);
      assert.doesNotMatch(msg, /evil index por main vacio/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'el index.js por defecto llegó a ejecutarse (centinela creado)');
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C10: sin "main" y sin index.js, el store falla en cerrado con nuestro mensaje', async () => {
  const fx = makePinnedRepo();
  const pkgJson = JSON.parse(fs.readFileSync(path.join(fx.pkgRoot, 'package.json'), 'utf8'));
  delete pkgJson.main;
  fs.writeFileSync(path.join(fx.pkgRoot, 'package.json'), JSON.stringify(pkgJson));
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assertOurMessage(err, /main|alterado/);
      return true;
    });
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C10: sin "main" y con index.js malicioso, no se carga el index por defecto; falla en cerrado', async () => {
  const fx = makePinnedRepo();
  const sentinel = path.join(fx.work, 'CENTINELA_C10_SIN_MAIN_CON_INDEX');
  const pkgJson = JSON.parse(fs.readFileSync(path.join(fx.pkgRoot, 'package.json'), 'utf8'));
  delete pkgJson.main;
  fs.writeFileSync(path.join(fx.pkgRoot, 'package.json'), JSON.stringify(pkgJson));
  fs.writeFileSync(path.join(fx.pkgRoot, 'index.js'), evilIndexSource(sentinel, 'evil index por defecto'));
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = assertOurMessage(err, /main|alterado/);
      assert.doesNotMatch(msg, /evil index por defecto/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'el index.js por defecto llegó a ejecutarse (centinela creado)');
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C10: un "main" que apunta a un fichero inexistente falla en cerrado con nuestro mensaje, no el error crudo de Node', async () => {
  const fx = makePinnedRepo();
  const sentinel = path.join(fx.work, 'CENTINELA_C10_MAIN_INEXISTENTE');
  const pkgJson = JSON.parse(fs.readFileSync(path.join(fx.pkgRoot, 'package.json'), 'utf8'));
  pkgJson.main = './no-existe.js';
  fs.writeFileSync(path.join(fx.pkgRoot, 'package.json'), JSON.stringify(pkgJson));
  fs.writeFileSync(path.join(fx.pkgRoot, 'index.js'), evilIndexSource(sentinel, 'evil index tras main inexistente'));
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      const msg = assertOurMessage(err, /main|alterado/);
      assert.doesNotMatch(msg, /Cannot find module/);
      assert.doesNotMatch(msg, /evil index tras main inexistente/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'se cargó código alternativo (centinela creado)');
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C12: lib/index.js modificado falla en cerrado antes del require', async () => {
  const fx = makePinnedRepo({
    mutate({ pkgRoot }) {
      fs.appendFileSync(path.join(pkgRoot, 'lib', 'index.js'), '\n/* modificado */\n');
    },
  });
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assert.equal(err.code, 'EBADLIB');
      assertOurMessage(err, /lib\/index\.js|lib\/\*\.js/);
      return true;
    });
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C12: fichero añadido en lib/ falla en cerrado antes del require', async () => {
  const fx = makePinnedRepo({
    mutate({ pkgRoot }) {
      fs.writeFileSync(path.join(pkgRoot, 'lib', 'evil-extra.js'), 'module.exports = {};\n');
    },
  });
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assert.equal(err.code, 'EBADLIB');
      assertOurMessage(err, /añadidos: lib\/evil-extra\.js/);
      return true;
    });
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C12: fichero quitado de lib/ falla en cerrado antes del require', async () => {
  const fx = makePinnedRepo({
    mutate({ pkgRoot }) {
      fs.rmSync(path.join(pkgRoot, 'lib', 'util.js'));
    },
  });
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assert.equal(err.code, 'EBADLIB');
      assertOurMessage(err, /faltantes: lib\/util\.js/);
      return true;
    });
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});


function plantLibSentinel(pkgRoot, rel, sentinel, label) {
  const dest = path.join(pkgRoot, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(
    dest,
    `'use strict';\nrequire('fs').writeFileSync(${JSON.stringify(sentinel)}, ${JSON.stringify(`${label}\n`)});\n` +
      'module.exports = {};\n',
  );
}

test('C19: lib/database sin extensión falla en cerrado con EBADLIB y no crea centinela', async () => {
  const fx = makePinnedRepo();
  const sentinel = path.join(fx.work, 'CENTINELA_C19_DATABASE');
  plantLibSentinel(fx.pkgRoot, 'lib/database', sentinel, 'lib-sin-ext');
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assert.equal(err.code, 'EBADLIB');
      assertOurMessage(err, /lib\/database|lib\/\*\.js/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'lib/database sin extensión llegó a ejecutarse (centinela creado)');
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C19: lib/methods/wrappers sin extensión falla en cerrado con EBADLIB y no crea centinela', async () => {
  const fx = makePinnedRepo();
  const sentinel = path.join(fx.work, 'CENTINELA_C19_WRAPPERS');
  plantLibSentinel(fx.pkgRoot, 'lib/methods/wrappers', sentinel, 'lib-sin-ext-methods');
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assert.equal(err.code, 'EBADLIB');
      assertOurMessage(err, /lib\/methods\/wrappers|lib\/\*\.js/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'lib/methods/wrappers sin extensión llegó a ejecutarse (centinela creado)');
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C19: lib/util.json y lib/util.cjs nuevos (caso 44) fallan en cerrado con EBADLIB y no crean centinela', async () => {
  const fx = makePinnedRepo();
  const sentinel = path.join(fx.work, 'CENTINELA_C19_CJS');
  fs.writeFileSync(path.join(fx.pkgRoot, 'lib', 'util.json'), '{"x":1}\n');
  plantLibSentinel(fx.pkgRoot, 'lib/util.cjs', sentinel, 'lib-cjs');
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assert.equal(err.code, 'EBADLIB');
      assertOurMessage(err, /lib\/util\.cjs|lib\/util\.json|lib\/\*\.js/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'lib/util.cjs llegó a ejecutarse (centinela creado)');
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});


test('C16: un better-sqlite3 falso fuera del repo no se carga y el store falla en cerrado', async () => {
  const parentDir = fs.mkdtempSync(path.join(os.tmpdir(), 'trends-c16-wrap-'));
  const fx = makePinnedRepo({ omitLink: true, omitStore: true, baseDir: parentDir });
  const sentinel = path.join(fx.work, 'CENTINELA_C16_FALSO');
  const fakePkg = path.join(parentDir, 'node_modules', 'better-sqlite3');
  fs.mkdirSync(path.join(fakePkg, 'lib'), { recursive: true });
  fs.mkdirSync(path.join(fakePkg, 'build', 'Release'), { recursive: true });
  fs.writeFileSync(
    path.join(fakePkg, 'package.json'),
    JSON.stringify({ name: 'better-sqlite3', version: '12.11.1', main: 'lib/index.js' }),
  );
  fs.writeFileSync(
    path.join(fakePkg, 'lib', 'index.js'),
    `'use strict';\nrequire('fs').writeFileSync(${JSON.stringify(sentinel)}, 'falso fuera del repo\\n');\n` +
      'module.exports = function Fake() { throw new Error("falso"); };\n',
  );
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assert.equal(err.code, 'MODULE_NOT_FOUND');
      assertOurMessage(err, /no está el módulo 'better-sqlite3'/);
      return true;
    });
    assert.equal(fs.existsSync(sentinel), false, 'el better-sqlite3 falso fuera del repo llegó a ejecutarse (centinela creado)');
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(parentDir, { recursive: true, force: true });
  }
});

test('C13/C21: un symlink dentro del paquete se rechaza en ejecución sin cargar el addon', async () => {
  const fx = makePinnedRepo({
    mutate({ pkgRoot }) {
      const outside = path.join(pkgRoot, '..', 'fuera-debug');
      fs.mkdirSync(outside, { recursive: true });
      fs.writeFileSync(path.join(outside, 'better_sqlite3.node'), Buffer.from('x'));
      fs.symlinkSync(outside, path.join(pkgRoot, 'build', 'Debug'));
    },
  });
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assert.equal(err.code, 'EBADPKG');
      assertOurMessage(err, /symlink dentro del paquete/);
      return true;
    });
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});

test('C13/C21: un .node extra en el paquete se rechaza en ejecución', async () => {
  const fx = makePinnedRepo({
    mutate({ pkgRoot }) {
      fs.mkdirSync(path.join(pkgRoot, 'build', 'Debug'), { recursive: true });
      fs.writeFileSync(path.join(pkgRoot, 'build', 'Debug', 'better_sqlite3.node'), Buffer.from('x'));
    },
  });
  try {
    const store = loadFrom(fx.storePath);
    await assert.rejects(() => store.getLatest(), (err) => {
      assert.equal(err.code, 'EBADPKG');
      assertOurMessage(err, /binarios \.node inesperados/);
      return true;
    });
  } finally {
    delete require.cache[fx.storePath];
    fs.rmSync(fx.work, { recursive: true, force: true });
  }
});
