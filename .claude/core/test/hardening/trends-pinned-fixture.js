'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const officialPkg = fs.realpathSync(path.join(repoRoot, 'node_modules', 'better-sqlite3'));

/**
 * Repositorio temporal con el layout anclado C16 (enlace en
 * .claude/core/node_modules/better-sqlite3 → .pnpm/better-sqlite3@12.11.1/...).
 * Copia store, api, shared, integridad y manifiestos para que getProjectRoot()
 * del store copiado apunte a este árbol.
 */
function makePinnedRepo(opts = {}) {
  const base = opts.baseDir || os.tmpdir();
  const work = fs.mkdtempSync(path.join(base, 'trends-pinned-'));
  fs.writeFileSync(path.join(work, '.gitignore'), '\n');

  fs.mkdirSync(path.join(work, 'scripts'), { recursive: true });
  for (const name of [
    'better-sqlite3-integrity.js',
    'better-sqlite3-12.11.1.sha256',
    'better-sqlite3-12.11.1.lib.sha256',
  ]) {
    fs.copyFileSync(path.join(repoRoot, 'scripts', name), path.join(work, 'scripts', name));
  }

  const copyTree = (rel) => {
    const dest = path.join(work, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.cpSync(path.join(repoRoot, rel), dest, { recursive: true, dereference: true });
  };
  copyTree(path.join('.claude', 'core', 'scripts', 'shared'));
  copyTree(path.join('.claude', 'core', 'scripts', 'token-audit', 'trends'));

  const pkgRoot = path.join(
    work,
    'node_modules',
    '.pnpm',
    'better-sqlite3@12.11.1',
    'node_modules',
    'better-sqlite3',
  );
  const nodePath = path.join(pkgRoot, 'build', 'Release', 'better_sqlite3.node');

  if (!opts.omitStore) {
    fs.mkdirSync(path.join(pkgRoot, 'build', 'Release'), { recursive: true });
    fs.copyFileSync(path.join(officialPkg, 'package.json'), path.join(pkgRoot, 'package.json'));
    fs.cpSync(path.join(officialPkg, 'lib'), path.join(pkgRoot, 'lib'), { recursive: true, dereference: true });
    if (!opts.omitNode) {
      fs.copyFileSync(
        path.join(officialPkg, 'build', 'Release', 'better_sqlite3.node'),
        nodePath,
      );
    }
  }

  if (!opts.omitLink) {
    const coreNm = path.join(work, '.claude', 'core', 'node_modules');
    fs.mkdirSync(coreNm, { recursive: true });
    fs.symlinkSync(
      path.join('..', '..', '..', 'node_modules', '.pnpm', 'better-sqlite3@12.11.1', 'node_modules', 'better-sqlite3'),
      path.join(coreNm, 'better-sqlite3'),
    );
    fs.mkdirSync(path.join(work, 'node_modules'), { recursive: true });
    const rootLink = path.join(work, 'node_modules', 'better-sqlite3');
    if (!fs.existsSync(rootLink)) {
      fs.symlinkSync(
        path.join('.pnpm', 'better-sqlite3@12.11.1', 'node_modules', 'better-sqlite3'),
        rootLink,
      );
    }
  }

  if (typeof opts.mutate === 'function') {
    opts.mutate({ work, pkgRoot, nodePath });
  }

  return {
    work,
    pkgRoot,
    nodePath,
    storePath: path.join(work, '.claude', 'core', 'scripts', 'token-audit', 'trends', 'trends-store.js'),
    apiPath: path.join(work, '.claude', 'core', 'scripts', 'token-audit', 'trends', 'trends-api.js'),
  };
}

function loadFrom(filePath) {
  delete require.cache[filePath];
  return require(filePath);
}

module.exports = { makePinnedRepo, loadFrom, officialPkg, repoRoot };
