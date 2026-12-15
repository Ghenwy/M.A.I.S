'use strict';
/**
 * Unit tests -- global wrapper written by scripts/register.js
 * Runs the generated ~/.mais/mcp/server.js against fake M.A.I.S trees in a temp dir.
 */

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { WRAPPER_CONTENT } = require('../../scripts/register');

const SERVER_PARTS = ['.claude', 'core', 'software', 'MaisMcp', 'src', 'server'];

function makeFakeClone(root) {
  const serverDir = path.join(root, ...SERVER_PARTS);
  fs.mkdirSync(serverDir, { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'CLAUDE.md'), '# fake\n');
  const serverSource = "module.exports = { start() { process.stdout.write('STARTED ' + __filename); } };\n";
  fs.writeFileSync(path.join(serverDir, 'server.js'), serverSource);
}

function runWrapper(wrapperPath, cwd, home, extraEnv) {
  const { MAIS_PROJECT_ROOT: _inherited, ...baseEnv } = process.env;
  const env = { ...baseEnv, HOME: home, USERPROFILE: home, ...extraEnv };
  return spawnSync(process.execPath, [wrapperPath], { cwd, env, encoding: 'utf8', timeout: 10000 });
}

function startedFrom(root) {
  return 'STARTED ' + path.join(fs.realpathSync(root), ...SERVER_PARTS, 'server.js');
}

describe('global MCP wrapper discovery', function () {
  let tmp;
  let home;
  let wrapperPath;

  beforeEach(function () {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-wrapper-'));
    home = path.join(tmp, 'home');
    fs.mkdirSync(home);
    wrapperPath = path.join(tmp, 'wrapper.js');
    fs.writeFileSync(wrapperPath, WRAPPER_CONTENT);
  });

  afterEach(function () {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('should start the clone that contains the working directory', function () {
    const clone = path.join(tmp, 'Desktop', 'Projects', 'mais');
    makeFakeClone(clone);
    const subdir = path.join(clone, 'webos', 'src');
    fs.mkdirSync(subdir, { recursive: true });

    const result = runWrapper(wrapperPath, subdir, home);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, startedFrom(clone));
  });

  it('should prefer the working directory clone over MAIS_PROJECT_ROOT', function () {
    const clone = path.join(tmp, 'work', 'mais');
    const other = path.join(tmp, 'other', 'mais');
    makeFakeClone(clone);
    makeFakeClone(other);

    const result = runWrapper(wrapperPath, clone, home, { MAIS_PROJECT_ROOT: other });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, startedFrom(clone));
  });

  it('should fall back to MAIS_PROJECT_ROOT outside any clone', function () {
    const other = path.join(tmp, 'other', 'mais');
    makeFakeClone(other);
    const outside = path.join(tmp, 'unrelated');
    fs.mkdirSync(outside);

    const result = runWrapper(wrapperPath, outside, home, { MAIS_PROJECT_ROOT: other });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, startedFrom(other));
  });

  it('should fall back to a clone under ~/projects', function () {
    const clone = path.join(home, 'projects', 'any-name');
    makeFakeClone(clone);
    const outside = path.join(tmp, 'unrelated');
    fs.mkdirSync(outside);

    const result = runWrapper(wrapperPath, outside, home);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, startedFrom(clone));
  });

  it('should fail with MAIS_NOT_FOUND when nothing matches', function () {
    const outside = path.join(tmp, 'unrelated');
    fs.mkdirSync(outside);

    const result = runWrapper(wrapperPath, outside, home);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MAIS_NOT_FOUND/);
  });
});
