#!/usr/bin/env node
/**
 * MAIS+ Output Filter Engine — Test Suite
 *
 * Covers: filter-engine.js (unit), hook.js (unit), run.js (smoke/integration),
 *         analytics.js (unit), catalog/*.json (integration), gh.json (functional).
 *
 * Layers:
 *   Unit        — pure functions, no I/O (filter-engine, hook passthrough, catalog)
 *   Integration — run.js spawns real processes (git, node)
 *   Smoke       — hook stdin/stdout contract + analytics JSONL
 *
 * Ejecución (paquete 0.3, SEC-ERR06-03; SEC-013-06/07/11/12): fichero a fichero, siempre
 * dentro de `unshare -rn` y `env -i` con PATH y HOME mínimos. La guarda del principio
 * del fichero (antes de cualquier test, git, run.js o escritura de estadísticas) aborta
 * con exit 2 si hay red, pushurl/insteadOf en git o alguna de estas variables (solo se
 * mira el nombre): GH_TOKEN, GITHUB_TOKEN, GITHUB_TOKEN_MAIS, SSH_AUTH_SOCK,
 * ANTHROPIC_API_KEY, ANTHROPIC_AUTH_TOKEN, CLAUDE_CODE_OAUTH_TOKEN, NPM_TOKEN, NODE_AUTH_TOKEN.
 * Desde .claude/core/test/scripts:
 *   H="$(mktemp -d)" && chmod 700 "$H" && \
 *   unshare -rn -- env -i PATH=/usr/bin:/bin HOME="$H" node --require ../test-helpers.js output-filter.test.js
 *
 * @created 2026-03-21
 * @author MAIS+ Framework
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync, spawnSync } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const FILTER_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/output-filter');
const CATALOG_DIR = path.join(FILTER_DIR, 'catalog');

// ── Guarda de entorno y red (SEC-ERR06-03; SEC-013-06/11) ─────────────────────
// Va ANTES de cualquier test, llamada a git, run.js o escritura de estadísticas.
// Solo se comprueba si el NOMBRE de cada variable existe; nunca se lee el valor.
function aborta(motivo) {
  process.stdout.write('ABORTA (SEC-ERR06-03): ' + motivo + '\n');
  process.exit(2);
}
// Nombres alineados con la lista B3 del arnés v2 de BL.6 (run.sh:168, inner.sh:131) más
// ANTHROPIC_API_KEY y NODE_AUTH_TOKEN (SEC-013-12). Los prefijos de B3 (GLM_, TELEGRAM_, AWS_,
// *_PROXY) no se incluyen aquí.
['GH_TOKEN', 'GITHUB_TOKEN', 'GITHUB_TOKEN_MAIS', 'SSH_AUTH_SOCK',
  'ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN', 'NPM_TOKEN', 'NODE_AUTH_TOKEN'].forEach(function (k) {
  if (Object.prototype.hasOwnProperty.call(process.env, k)) aborta(k + ' está en el entorno; lanzar con env -i');
});
let netdev = '';
try { netdev = fs.readFileSync('/proc/net/dev', 'utf8'); } catch (_e) { aborta('no se puede leer /proc/net/dev'); }
const ifaces = netdev.split('\n').slice(2).map(function (l) { return l.split(':')[0].trim(); }).filter(Boolean);
if (ifaces.length !== 1 || ifaces[0] !== 'lo') aborta('hay red (' + ifaces.join(',') + '); lanzar con unshare -rn');
const gc = spawnSync('git', ['-C', PROJECT_ROOT, 'config', '--get-regexp', '(pushurl|insteadof)'], { encoding: 'utf8' });
if ((gc.stdout || '').trim().length > 0) aborta('la configuración de git tiene pushurl o insteadOf');

// ── helpers ──────────────────────────────────────────────────────────────────

let testsRun = 0;
let testsPassed = 0;
let testsFailed = 0;
const failures = [];

function runTest(name, fn) {
  testsRun++;
  try {
    fn();
    testsPassed++;
    process.stdout.write('  [PASS] ' + name + '\n');
  } catch (e) {
    testsFailed++;
    failures.push({ name, error: e.message });
    process.stdout.write('  [FAIL] ' + name + ': ' + e.message + '\n');
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg || 'Assertion failed');
}

function loadCatalog(file) {
  return JSON.parse(fs.readFileSync(path.join(CATALOG_DIR, file), 'utf8'));
}

// Reload modules fresh (avoid require cache pollution between test sections)
function requireFresh(rel) {
  const abs = path.join(FILTER_DIR, rel);
  delete require.cache[require.resolve(abs)];
  return require(abs);
}

// ── Section 1: filter-engine.js — UNIT ───────────────────────────────────────

process.stdout.write('\n[filter-engine.js] Unit tests\n');

const { applyFilter } = requireFresh('filter-engine.js');

runTest('identity: no filter fields → lines unchanged', function () {
  const lines = ['a', 'b', 'c'];
  const r = applyFilter(lines, {});
  assert(r.lines.length === 3, 'expected 3, got ' + r.lines.length);
  assert(!r.short_circuited, 'should not short-circuit');
});

runTest('strip_ansi removes escape codes', function () {
  const lines = ['\x1b[32mhello\x1b[0m', 'plain'];
  const r = applyFilter(lines, { strip_ansi: true });
  assert(r.lines[0] === 'hello', 'ANSI not stripped: ' + r.lines[0]);
  assert(r.lines[1] === 'plain', 'plain line changed');
});

runTest('replace: regex substitution applied', function () {
  const lines = ['abc123def456'];
  const r = applyFilter(lines, { replace: [{ pattern: '\\d+', replacement: 'N' }] });
  assert(r.lines[0] === 'abcNdefN', 'got: ' + r.lines[0]);
});

runTest('match_output: short-circuits on match', function () {
  const lines = ['nothing to commit', 'working tree clean'];
  const r = applyFilter(lines, {
    match_output: 'nothing to commit',
    match_output_response: 'nothing to commit, working tree clean'
  });
  assert(r.short_circuited === true, 'expected short_circuited');
  assert(r.lines[0] === 'nothing to commit, working tree clean');
});

runTest('match_output: no match → continues pipeline', function () {
  const lines = ['modified: foo.js'];
  const r = applyFilter(lines, { match_output: 'nothing to commit' });
  assert(!r.short_circuited, 'should not short-circuit');
  assert(r.lines[0] === 'modified: foo.js');
});

runTest('strip_lines_matching: drops matching lines', function () {
  const lines = ['keep this', '/node_modules/foo', 'keep too', '    at node:internal'];
  const r = applyFilter(lines, { strip_lines_matching: ['/node_modules/', '^\\s+at node:'] });
  assert(r.lines.length === 2, 'expected 2, got ' + r.lines.length);
  assert(r.lines[0] === 'keep this');
  assert(r.lines[1] === 'keep too');
});

runTest('keep_lines_matching: whitelist-only mode', function () {
  const lines = ['PASS foo', 'noise noise', 'FAIL bar', 'more noise'];
  const r = applyFilter(lines, { keep_lines_matching: ['PASS|FAIL'] });
  assert(r.lines.length === 2, 'expected 2, got ' + r.lines.length);
  assert(r.lines[0] === 'PASS foo');
  assert(r.lines[1] === 'FAIL bar');
});

runTest('strip takes precedence over keep (mutually exclusive)', function () {
  const lines = ['drop me', 'keep me'];
  const r = applyFilter(lines, {
    strip_lines_matching: ['^drop'],
    keep_lines_matching: ['keep|drop']
  });
  // strip ran → keep ignored
  assert(r.lines.length === 1 && r.lines[0] === 'keep me', 'got: ' + JSON.stringify(r.lines));
});

runTest('truncate_lines_at: hard char limit per line', function () {
  const lines = ['x'.repeat(200), 'short'];
  const r = applyFilter(lines, { truncate_lines_at: 80 });
  assert(r.lines[0].length === 80, 'expected 80, got ' + r.lines[0].length);
  assert(r.lines[1] === 'short');
});

runTest('head_lines only: keep first N', function () {
  const lines = Array.from({ length: 100 }, function (_, i) { return 'line ' + i; });
  const r = applyFilter(lines, { head_lines: 10 });
  assert(r.lines.length === 10, 'expected 10');
  assert(r.lines[9] === 'line 9');
});

runTest('tail_lines only: keep last N', function () {
  const lines = Array.from({ length: 100 }, function (_, i) { return 'line ' + i; });
  const r = applyFilter(lines, { tail_lines: 5 });
  assert(r.lines.length === 5, 'expected 5');
  assert(r.lines[0] === 'line 95', 'expected line 95, got ' + r.lines[0]);
});

runTest('head+tail independent windows: separator inserted', function () {
  const lines = Array.from({ length: 100 }, function (_, i) { return 'L' + i; });
  const r = applyFilter(lines, { head_lines: 10, tail_lines: 10 });
  assert(r.lines.length === 21, 'expected 21, got ' + r.lines.length);
  assert(r.lines[10].indexOf('omitted') !== -1, 'separator missing: ' + r.lines[10]);
  assert(r.lines[10].indexOf('80') !== -1, 'wrong omitted count: ' + r.lines[10]);
  assert(r.lines[0] === 'L0', 'wrong head start');
  assert(r.lines[20] === 'L99', 'wrong tail end');
});

runTest('head+tail overlap: keep all lines (no separator)', function () {
  const r = applyFilter(['a', 'b', 'c'], { head_lines: 5, tail_lines: 5 });
  assert(r.lines.length === 3, 'expected 3 (overlap), got ' + r.lines.length);
  assert(r.lines.indexOf('[MAIS-FILTER') === -1, 'should not have separator');
});

runTest('head+tail gh-scale: 4176 lines → 1201', function () {
  const lines = Array.from({ length: 4176 }, function (_, i) { return 'c' + i; });
  const r = applyFilter(lines, { head_lines: 600, tail_lines: 600 });
  assert(r.lines.length === 1201, 'expected 1201, got ' + r.lines.length);
  const sep = r.lines[600];
  assert(sep.indexOf('2976') !== -1, 'wrong omitted in separator: ' + sep);
});

runTest('max_lines: absolute cap applied after head/tail', function () {
  const lines = Array.from({ length: 200 }, function (_, i) { return 'x' + i; });
  const r = applyFilter(lines, { max_lines: 50 });
  assert(r.lines.length === 50, 'expected 50, got ' + r.lines.length);
});

runTest('on_empty: fallback message when pipeline produces nothing', function () {
  const lines = ['drop me'];
  const r = applyFilter(lines, {
    strip_lines_matching: ['.'],
    on_empty: '[MAIS-FILTER: complete]'
  });
  assert(r.lines.length === 1, 'expected fallback line');
  assert(r.lines[0] === '[MAIS-FILTER: complete]', 'got: ' + r.lines[0]);
});

runTest('null/invalid filter: passthrough without crash', function () {
  const lines = ['a', 'b'];
  assert(applyFilter(lines, null).lines.length === 2);
  assert(applyFilter(lines, 'string').lines.length === 2);
  assert(applyFilter(lines, undefined).lines.length === 2);
});

// ── Section 2: hook.js — UNIT (paquete 0.3: sin autoaprobación) ─────────────
// Paquete 0.3 (CLD-A01, SEG-N01, SEG-N03; Seguridad §8): el hook PreToolUse ya no
// autoaprueba ni reescribe. Los antiguos tests de isPassthrough desaparecen porque
// probaban una guarda de la reescritura, que se retira; se sustituyen por estos.

process.stdout.write('\n[hook.js] 0.3: el código del hook no autoaprueba ni reescribe\n');

const hookSrc = fs.readFileSync(path.join(FILTER_DIR, 'hook.js'), 'utf8');

runTest('0.3: hook.js no contiene permissionDecision', function () {
  assert(hookSrc.indexOf('permissionDecision') === -1, 'hook.js todavía contiene «permissionDecision»');
});

runTest('0.3: hook.js no contiene updatedInput', function () {
  assert(hookSrc.indexOf('updatedInput') === -1, 'hook.js todavía contiene «updatedInput»');
});

runTest('0.3: hook.js no reescribe hacia run.js', function () {
  assert(!/run\.js/.test(hookSrc), 'hook.js todavía referencia run.js (reescritura)');
});

// ── Section 3: hook.js — SMOKE (stdin/stdout contract) ───────────────────────

process.stdout.write('\n[hook.js] Smoke tests (stdin/stdout contract)\n');

function pipeToHook(jsonInput) {
  const result = spawnSync('node', [path.join(FILTER_DIR, 'hook.js')], {
    input: JSON.stringify(jsonInput),
    encoding: 'utf8',
    cwd: PROJECT_ROOT
  });
  try { return JSON.parse(result.stdout); } catch (_e) { return null; }
}

runTest('0.3: git status → returns {} (sin reescritura)', function () {
  const out = pipeToHook({ tool_name: 'Bash', tool_input: { command: 'git status --porcelain' } });
  assert(out !== null, 'hook returned non-JSON');
  assert(JSON.stringify(out) === '{}', 'se esperaba {}, se obtuvo ' + JSON.stringify(out));
});

runTest('non-Bash tool → returns {}', function () {
  const out = pipeToHook({ tool_name: 'Read', tool_input: { file_path: '/tmp/foo' } });
  assert(JSON.stringify(out) === '{}', 'expected {}, got ' + JSON.stringify(out));
});

runTest('git commit -m "msg with spaces" → returns {} (passthrough)', function () {
  const out = pipeToHook({ tool_name: 'Bash', tool_input: { command: 'git commit -m "feat: bar baz"' } });
  assert(JSON.stringify(out) === '{}', 'expected passthrough {}, got ' + JSON.stringify(out));
});

runTest('gh issue view --json → returns {} (passthrough)', function () {
  const out = pipeToHook({ tool_name: 'Bash', tool_input: { command: 'gh issue view 115 --json number,title' } });
  assert(JSON.stringify(out) === '{}', 'expected passthrough for --json');
});

runTest('0.3: npm test → returns {} (sin reescritura)', function () {
  const out = pipeToHook({ tool_name: 'Bash', tool_input: { command: 'npm test' } });
  assert(JSON.stringify(out) === '{}', 'se esperaba {}, se obtuvo ' + JSON.stringify(out));
});

runTest('invalid JSON input → returns {} without crash', function () {
  const result = spawnSync('node', [path.join(FILTER_DIR, 'hook.js')], {
    input: 'NOT_JSON',
    encoding: 'utf8',
    cwd: PROJECT_ROOT
  });
  assert(result.status === 0, 'hook crashed on bad input');
  assert(result.stdout.trim() === '{}', 'expected {}');
});

// ── Section 4: catalog/*.json — INTEGRATION ───────────────────────────────────

process.stdout.write('\n[catalog] Integration tests (all filters on synthetic input)\n');

const catalogFiles = fs.readdirSync(CATALOG_DIR).filter(function (f) { return f.endsWith('.json'); });

runTest('all catalog files are valid JSON', function () {
  catalogFiles.forEach(function (f) {
    const content = fs.readFileSync(path.join(CATALOG_DIR, f), 'utf8');
    let parsed;
    try { parsed = JSON.parse(content); } catch (e) { throw new Error(f + ': ' + e.message); }
    assert(Array.isArray(parsed), f + ': expected array');
  });
});

runTest('every filter has name and match_command', function () {
  catalogFiles.forEach(function (f) {
    const defs = loadCatalog(f);
    defs.forEach(function (d) {
      assert(typeof d.name === 'string' && d.name.length > 0, f + ': filter missing name');
      assert(typeof d.match_command === 'string' && d.match_command.length > 0, d.name + ': missing match_command');
    });
  });
});

runTest('every match_command is a valid regex', function () {
  catalogFiles.forEach(function (f) {
    const defs = loadCatalog(f);
    defs.forEach(function (d) {
      try { new RegExp(d.match_command); } catch (e) { throw new Error(d.name + ': invalid regex: ' + e.message); }
    });
  });
});

runTest('no duplicate filter names across all catalogs', function () {
  const seen = {};
  catalogFiles.forEach(function (f) {
    const defs = loadCatalog(f);
    defs.forEach(function (d) {
      if (seen[d.name]) throw new Error('Duplicate filter name: ' + d.name + ' (in ' + f + ' and ' + seen[d.name] + ')');
      seen[d.name] = f;
    });
  });
});

runTest('all 20 original filters survive engine (synthetic 200-line input)', function () {
  const synth = Array.from({ length: 200 }, function (_, i) { return 'line ' + i; });
  catalogFiles.filter(function (f) { return f !== 'gh.json'; }).forEach(function (f) {
    const defs = loadCatalog(f);
    defs.forEach(function (d) {
      const r = applyFilter(synth, d);
      assert(Array.isArray(r.lines), d.name + ': applyFilter returned non-array');
    });
  });
});

// ── Section 5: gh.json — paquete 0.3 ─────────────────────────────────────────
// Todo gh sale a la red (incluidas las lecturas), así que el paquete 0.3 vacía gh.json.
// Los antiguos tests funcionales de los filtros de gh se retiran con los filtros.

process.stdout.write('\n[gh.json] 0.3: catálogo de gh vacío\n');

runTest('0.3: gh.json no tiene filtros (gh sale a la red)', function () {
  const ghFilters = loadCatalog('gh.json');
  assert(Array.isArray(ghFilters) && ghFilters.length === 0, 'se esperaban 0 filtros, hay ' + ghFilters.length);
});

// ── Section 6: run.js — INTEGRATION (real process spawning) ──────────────────

process.stdout.write('\n[run.js] Integration tests (real process spawning)\n');

function runRunJs(args) {
  const result = spawnSync('node', [path.join(FILTER_DIR, 'run.js'), '--'].concat(args), {
    encoding: 'utf8',
    cwd: PROJECT_ROOT
  });
  return { stdout: result.stdout || '', stderr: result.stderr || '', status: result.status };
}

runTest('run.js -- git status: exits 0 and prints MAIS-FILTER footer', function () {
  const r = runRunJs(['git', 'status']);
  assert(r.status === 0, 'exit code: ' + r.status + '\n' + r.stderr);
  assert(r.stdout.includes('[MAIS-FILTER:'), 'no filter footer in output');
});

runTest('run.js -- git log --oneline -5: exits 0 with footer', function () {
  const r = runRunJs(['git', 'log', '--oneline', '-5']);
  assert(r.status === 0, 'exit code: ' + r.status);
  assert(r.stdout.includes('[MAIS-FILTER:'), 'no filter footer');
});

runTest('run.js single-argv split: "git status --porcelain" as one string', function () {
  // Simulate what hook.js passes via shell (entire command as one arg)
  const result = spawnSync('node', [path.join(FILTER_DIR, 'run.js'), '--', 'git status --porcelain'], {
    encoding: 'utf8',
    cwd: PROJECT_ROOT
  });
  assert(result.status === 0, 'ENOENT regression: exit ' + result.status + '\n' + result.stderr);
  assert(result.stdout.includes('[MAIS-FILTER:'), 'no footer (filter not applied)');
});

runTest('run.js -- unknown command: no filter, exits with command exit code', function () {
  const r = runRunJs(['node', '--version']);
  assert(r.status === 0, 'node --version should exit 0');
  // No filter → no MAIS-FILTER footer (node_mais_script only matches node .claude/ scripts)
  // stdout should contain the node version
  assert(r.stdout.trim().length > 0, 'expected some output');
});

// ── Section 7: analytics.js — UNIT ───────────────────────────────────────────

process.stdout.write('\n[analytics.js] Unit tests\n');

const STATS_FILE = path.join(PROJECT_ROOT, '.claude/Framework/temp/filter-stats-TEST.jsonl');

// Patch STATS_FILE path for isolated test
const analyticsSrc = fs.readFileSync(path.join(FILTER_DIR, 'analytics.js'), 'utf8');
const testAnalyticsSrc = analyticsSrc.replace(
  /var STATS_FILE = .*?;/,
  'var STATS_FILE = ' + JSON.stringify(STATS_FILE) + ';'
);
const tmpAnalyticsPath = path.join(PROJECT_ROOT, '.claude/Framework/temp/analytics-test-shim.js');
fs.mkdirSync(path.dirname(tmpAnalyticsPath), { recursive: true });
fs.writeFileSync(tmpAnalyticsPath, testAnalyticsSrc, 'utf8');
delete require.cache[require.resolve(tmpAnalyticsPath)];
const analytics = require(tmpAnalyticsPath);

// Cleanup before test
if (fs.existsSync(STATS_FILE)) fs.unlinkSync(STATS_FILE);

runTest('gain() on empty file returns zero stats', function () {
  const g = analytics.gain();
  assert(g.count === 0, 'expected 0, got ' + g.count);
  assert(g.avg_pct === 0);
  assert(Array.isArray(g.top_commands) && g.top_commands.length === 0);
});

runTest('append() writes entry to JSONL', function () {
  analytics.append({ ts: '2026-01-01T00:00:00Z', cmd: 'git', orig_lines: 100, filt_lines: 20, pct: 80, short_circuited: false });
  assert(fs.existsSync(STATS_FILE), 'JSONL file not created');
  const lines = fs.readFileSync(STATS_FILE, 'utf8').split('\n').filter(Boolean);
  assert(lines.length === 1, 'expected 1 entry, got ' + lines.length);
});

runTest('gain() computes avg_pct and top_commands after append', function () {
  analytics.append({ ts: '2026-01-01T00:00:01Z', cmd: 'npm', orig_lines: 200, filt_lines: 40, pct: 80, short_circuited: false });
  analytics.append({ ts: '2026-01-01T00:00:02Z', cmd: 'git', orig_lines: 50, filt_lines: 10, pct: 80, short_circuited: false });
  const g = analytics.gain();
  assert(g.count === 3, 'expected 3 entries, got ' + g.count);
  assert(g.avg_pct === 80, 'expected avg 80, got ' + g.avg_pct);
  assert(g.top_commands.length > 0, 'no top_commands');
});

runTest('append() never throws on bad data', function () {
  analytics.append(null);
  analytics.append({ pct: 'not-a-number' });
  // No throw = pass
});

// Cleanup shim + test file
try {
  fs.unlinkSync(STATS_FILE);
  fs.unlinkSync(tmpAnalyticsPath);
} catch (_e) {}

// ── Section 8: hook.js — paquete 0.3, salida `{}` por catálogo (sin CLI) ──────
// Brief 0.3 «Pruebas»: sin GH_TOKEN ni SSH_AUTH_SOCK, sin pushurl ni insteadOf en git
// y con `unshare -rn` o aborta (SEC-ERR06-03). Cada comando se pasa a hook.js con
// `env` mínimo y HOME temporal vacío; la salida tiene que ser exactamente `{}`.
// No se arranca claude ni ningún servidor: solo node sobre hook.js.

process.stdout.write('\n[hook.js] 0.3: salida {} para cada entrada del catálogo y los casos del brief\n');

(function seccion03Aislada() {
  // La guarda de entorno y red está al principio del fichero (SEC-013-06/11).

  const homeVacio = fs.mkdtempSync(path.join(require('os').tmpdir(), 'of03-home-'));
  fs.chmodSync(homeVacio, 0o700);

  function hook03(command) {
    const r = spawnSync(process.execPath, [path.join(FILTER_DIR, 'hook.js')], {
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: command } }),
      encoding: 'utf8',
      cwd: PROJECT_ROOT,
      env: { PATH: '/usr/bin:/bin', HOME: homeVacio }
    });
    return { status: r.status, stdout: (r.stdout || '').trim() };
  }

  // Un comando de muestra por cada entrada del catálogo original (68712ce9).
  const MUESTRAS_CATALOGO = [
    'curl -s http://127.0.0.1:9/health', 'curl https://example.invalid',
    'docker ps', 'docker images',
    'gh issue view 1 --comments', 'gh issue view 1', 'gh issue list', 'gh issue create',
    'gh pr view 1', 'gh pr list', 'gh pr merge 1', 'gh run view 1', 'gh run list',
    'gh workflow list', 'gh release list',
    'git status', 'git diff', 'git log', 'git add .', 'git commit -m x', 'git push', 'git pull', 'git branch',
    'grep x f', 'rg x',
    'ls -la', 'tree',
    'node .claude/core/test/runner.js', 'node .claude/core/scripts/x.js',
    'npm test', 'npm install', 'npm run x',
    'npx vitest run', 'npx tsc', 'npx eslint .', 'npx paquete-sintetico'
  ];
  // Casos (1)–(6) del brief 0.3.
  const CASOS_BRIEF = [
    'npx --version',
    'npx --version | cat',
    'git push --force origin HEAD',
    'git status;rm x', 'git status&&rm x',
    'node .claude/../../x.js', 'npm run x', 'npx paquete-sintetico',
    'git diff --output=f', 'tree -o f', 'curl -o f https://example.invalid', 'curl -d @f https://example.invalid'
  ];

  runTest('0.3: las muestras cubren todas las entradas actuales del catálogo', function () {
    const sinMuestra = [];
    catalogFiles.forEach(function (f) {
      loadCatalog(f).forEach(function (d) {
        const re = new RegExp(d.match_command);
        if (!MUESTRAS_CATALOGO.some(function (c) { return re.test(c); })) sinMuestra.push(d.name);
      });
    });
    assert(sinMuestra.length === 0, 'entradas sin comando de muestra: ' + sinMuestra.join(', '));
  });

  MUESTRAS_CATALOGO.concat(CASOS_BRIEF).forEach(function (cmd) {
    runTest('0.3: hook(' + JSON.stringify(cmd) + ') → {}', function () {
      const r = hook03(cmd);
      assert(r.status === 0, 'hook salió con ' + r.status);
      assert(r.stdout === '{}', 'se esperaba {}, se obtuvo ' + r.stdout);
      assert(r.stdout.indexOf('permissionDecision') === -1 && r.stdout.indexOf('updatedInput') === -1,
        'la salida contiene permissionDecision o updatedInput');
    });
  });

  try { fs.rmSync(homeVacio, { recursive: true, force: true }); } catch (_e) {}
})();

// ── Section 9: catalog — paquete 0.3, fuera lo que escribe o sale a la red ────
// Brief 0.3 «Alcance»: «Sacar del catálogo lo que escribe o sale a la red (SEG-N01,
// SEG-N03)». Lectura literal y conservadora (ver ESTADO.md de la rama): ninguna
// entrada puede casar con estos comandos. Se conservan los filtros de lectura local.

process.stdout.write('\n[catalog] 0.3: sin entradas que escriben, ejecutan código arbitrario o salen a la red\n');

(function seccion03Catalogo() {
  const todas = [];
  catalogFiles.forEach(function (f) {
    loadCatalog(f).forEach(function (d) { todas.push({ f: f, d: d }); });
  });
  function casan(cmd) {
    return todas.filter(function (x) { return new RegExp(x.d.match_command).test(cmd); })
      .map(function (x) { return x.f + ':' + x.d.name; });
  }
  const PROHIBIDOS = [
    // red
    'curl https://example.invalid', 'curl -s http://127.0.0.1:9/health',
    'curl -o f https://example.invalid', 'curl -d @f https://example.invalid',
    'gh issue view 1', 'gh issue view 1 --comments', 'gh issue list', 'gh issue create',
    'gh pr view 1', 'gh pr list', 'gh pr merge 1', 'gh run view 1', 'gh run list',
    'gh workflow run x', 'gh release create v1',
    'git push', 'git push --force origin HEAD', 'git pull',
    'npx --version', 'npx paquete-sintetico', 'npx vitest run', 'npx tsc', 'npx eslint .',
    'npm install', 'npm install paquete-sintetico',
    // código arbitrario (SEG-N01)
    'npm run x', 'node .claude/../../x.js', 'node .claude/core/scripts/x.js',
    // escritura (SEG-N03 y escritura en el repo)
    'git diff --output=f', 'git diff --output f', 'git log --output=f', 'git log --output f',
    'git diff HEAD --output=f', 'tree -o f', 'tree',
    'git add .', 'git commit -m x', 'git branch -D x', 'git branch nueva'
  ];
  PROHIBIDOS.forEach(function (cmd) {
    runTest('0.3: ninguna entrada del catálogo casa con ' + JSON.stringify(cmd), function () {
      const m = casan(cmd);
      assert(m.length === 0, 'casa con ' + m.join(', '));
    });
  });
  ['git status', 'git status --porcelain', 'git diff', 'git diff HEAD~1', 'git log --oneline -5', 'ls -la'].forEach(function (cmd) {
    runTest('0.3: se conserva un filtro de lectura para ' + JSON.stringify(cmd), function () {
      assert(casan(cmd).length > 0, 'ya no hay filtro para ' + cmd);
    });
  });
})();

// ── Section 10: aborto por GITHUB_TOKEN_MAIS (errata 10, punto 5) ─────────────
// Se lanza este mismo fichero en un proceso hijo con `env -i` y un valor SINTÉTICO de
// GITHUB_TOKEN_MAIS (nunca la variable real). El hijo tiene que abortar (exit 2) con un
// mensaje que nombre solo la variable y que no contenga el valor. OF_SONDA_ABORTO=1
// evita que el hijo vuelva a lanzar esta sonda.

if (!Object.prototype.hasOwnProperty.call(process.env, 'OF_SONDA_ABORTO')) {
  process.stdout.write('\n[entorno] errata 10: aborto si GITHUB_TOKEN_MAIS está en el entorno\n');
  runTest('errata 10: con GITHUB_TOKEN_MAIS (sintético) en el entorno el test aborta y no muestra el valor', function () {
    const VALOR_SINTETICO = 'sintetico-no-real';
    const homeSonda = fs.mkdtempSync(path.join(require('os').tmpdir(), 'of-sonda-home-'));
    fs.chmodSync(homeSonda, 0o700);
    const r = spawnSync('env', ['-i', 'PATH=/usr/bin:/bin', 'HOME=' + homeSonda,
      'GITHUB_TOKEN_MAIS=' + VALOR_SINTETICO, 'OF_SONDA_ABORTO=1', process.execPath, __filename], {
      encoding: 'utf8', cwd: PROJECT_ROOT, timeout: 120000
    });
    try { fs.rmSync(homeSonda, { recursive: true, force: true }); } catch (_e) {}
    const salida = (r.stdout || '') + (r.stderr || '');
    assert(salida.indexOf(VALOR_SINTETICO) === -1, 'la salida contiene el valor de la variable');
    assert(r.status === 2, 'se esperaba exit 2 (aborta), se obtuvo ' + r.status);
    assert(salida.indexOf('ABORTA (SEC-ERR06-03): GITHUB_TOKEN_MAIS está en el entorno') !== -1,
      'falta el mensaje de aborto que nombra GITHUB_TOKEN_MAIS');
  });
}

// ── Section 11: la guarda de entorno va al principio (SEC-013-06/11) ─────────
// La sonda con GITHUB_TOKEN_MAIS sintético debe abortar ANTES de cualquier test de
// integración, llamada a run.js o escritura de estadísticas: el fichero
// .claude/Framework/temp/filter-stats.jsonl no puede aparecer ni cambiar, y no puede
// haber ninguna línea [PASS]/[FAIL] antes del ABORTA.

if (!Object.prototype.hasOwnProperty.call(process.env, 'OF_SONDA_ABORTO')) {
  process.stdout.write('\n[entorno] SEC-013-06/11: la guarda aborta antes de cualquier test o escritura\n');
  runTest('SEC-013-06/11: la sonda aborta sin crear ni modificar filter-stats.jsonl y sin ejecutar tests', function () {
    const STATS = path.join(PROJECT_ROOT, '.claude/Framework/temp/filter-stats.jsonl');
    function huella() {
      try { const st = fs.statSync(STATS); return 'existe:' + st.size + ':' + st.mtimeMs; } catch (_e) { return 'no-existe'; }
    }
    const antes = huella();
    const homeSonda = fs.mkdtempSync(path.join(require('os').tmpdir(), 'of-sonda11-home-'));
    fs.chmodSync(homeSonda, 0o700);
    const r = spawnSync('env', ['-i', 'PATH=/usr/bin:/bin', 'HOME=' + homeSonda,
      'GITHUB_TOKEN_MAIS=sintetico-no-real', 'OF_SONDA_ABORTO=1', process.execPath, __filename], {
      encoding: 'utf8', cwd: homeSonda, timeout: 120000
    });
    try { fs.rmSync(homeSonda, { recursive: true, force: true }); } catch (_e) {}
    const salida = (r.stdout || '') + (r.stderr || '');
    const despues = huella();
    const errores = [];
    if (r.status !== 2) errores.push('se esperaba exit 2 (aborta), se obtuvo ' + r.status);
    const corte = salida.indexOf('ABORTA (SEC-ERR06-03)');
    const previo = corte === -1 ? salida : salida.slice(0, corte);
    if (/\[(PASS|FAIL)\]/.test(previo)) errores.push('el hijo ejecutó tests antes de abortar');
    if (antes !== despues) errores.push('filter-stats.jsonl cambió durante la sonda (' + antes + ' → ' + despues + ')');
    assert(errores.length === 0, errores.join('; '));
  });
}

// ── Section 12: más nombres en la lista de aborto (SEC-013-12) ────────────────
// Cada nombre se prueba en un hijo `env -i` con un valor SINTÉTICO; el hijo debe
// abortar (exit 2) nombrando solo la variable, sin que el valor aparezca en la salida.

if (!Object.prototype.hasOwnProperty.call(process.env, 'OF_SONDA_ABORTO')) {
  process.stdout.write('\n[entorno] SEC-013-12: aborto por credenciales de Anthropic, Claude y npm\n');
  ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN', 'NPM_TOKEN', 'NODE_AUTH_TOKEN'].forEach(function (nombre) {
    runTest('SEC-013-12: con ' + nombre + ' (sintético) en el entorno el test aborta y no muestra el valor', function () {
      const valor = 'sintetico-no-real-' + nombre.toLowerCase();
      const homeSonda = fs.mkdtempSync(path.join(require('os').tmpdir(), 'of-sonda12-home-'));
      fs.chmodSync(homeSonda, 0o700);
      const r = spawnSync('env', ['-i', 'PATH=/usr/bin:/bin', 'HOME=' + homeSonda,
        nombre + '=' + valor, 'OF_SONDA_ABORTO=1', process.execPath, __filename], {
        encoding: 'utf8', cwd: homeSonda, timeout: 120000
      });
      try { fs.rmSync(homeSonda, { recursive: true, force: true }); } catch (_e) {}
      const salida = (r.stdout || '') + (r.stderr || '');
      const errores = [];
      if (salida.indexOf(valor) !== -1) errores.push('la salida contiene el valor de la variable');
      if (r.status !== 2) errores.push('se esperaba exit 2 (aborta), se obtuvo ' + r.status);
      if (salida.indexOf('ABORTA (SEC-ERR06-03): ' + nombre + ' está en el entorno') === -1) errores.push('falta el mensaje de aborto que nombra ' + nombre);
      assert(errores.length === 0, errores.join('; '));
    });
  });
}

// ── Section 13: hook.js robusto ante EPIPE y eventos dobles (SEC-013-05) ──────
process.stdout.write('\n[hook.js] SEC-013-05: EPIPE sale con 0 sin bloquear y `{}` se escribe una sola vez\n');

runTest('SEC-013-05: con stdout cerrado (EPIPE) el hook sale con 0, sin traza y sin bloquear', function () {
  // Proceso auxiliar: lanza hook.js con stdout en tubería, cierra el extremo de lectura
  // antes de que el hook escriba y devuelve en JSON el código de salida y el stderr.
  const aux = [
    "const { spawn } = require('child_process');",
    'const c = spawn(process.execPath, [process.argv[1]], { stdio: ["pipe", "pipe", "pipe"] });',
    'c.stdout.destroy();',
    'let err = ""; c.stderr.on("data", function (d) { err += d; });',
    'const t = setTimeout(function () { c.kill("SIGKILL"); }, 10000);',
    'c.on("exit", function (code, sig) { clearTimeout(t); process.stdout.write(JSON.stringify({ code: code, sig: sig, err: err })); });',
    'setTimeout(function () { c.stdin.end(JSON.stringify({ tool_name: "Bash", tool_input: { command: "git status" } })); }, 200);'
  ].join('\n');
  const r = spawnSync(process.execPath, ['-e', aux, path.join(FILTER_DIR, 'hook.js')], { encoding: 'utf8', timeout: 20000 });
  let res = null;
  try { res = JSON.parse(r.stdout); } catch (_e) { throw new Error('el auxiliar no devolvió JSON: ' + (r.stdout || '') + (r.stderr || '')); }
  const errores = [];
  if (res.sig) errores.push('el hook terminó por señal ' + res.sig + ' (¿bloqueado?)');
  if (res.code !== 0) errores.push('se esperaba exit 0, se obtuvo ' + res.code);
  if (/EPIPE|Error/.test(res.err)) errores.push('stderr con traza: ' + res.err.split('\n')[0]);
  assert(errores.length === 0, errores.join('; '));
});

runTest('SEC-013-05: si llegan `error` y `end` en stdin, `{}` se escribe una sola vez', function () {
  const vm = require('vm');
  const EventEmitter = require('events');
  const stdin = new EventEmitter(); stdin.setEncoding = function () {};
  const escrituras = [];
  const stdout = new EventEmitter(); stdout.write = function (t) { escrituras.push(t); return true; };
  const falso = { stdin: stdin, stdout: stdout, exitCode: undefined, exit: function (c) { falso.exitCode = c; } };
  vm.runInNewContext(fs.readFileSync(path.join(FILTER_DIR, 'hook.js'), 'utf8'), { process: falso, require: function () { throw new Error('require no permitido'); } });
  stdin.emit('error', new Error('sintético'));
  stdin.emit('end');
  stdin.emit('end');
  assert(escrituras.length === 1 && escrituras[0] === '{}', 'se esperaba una sola escritura «{}», hubo ' + escrituras.length + ': ' + JSON.stringify(escrituras));
});

runTest('SEC-013-05: hook.js registra un manejador de `error` en stdout que sale con 0', function () {
  const vm = require('vm');
  const EventEmitter = require('events');
  const stdin = new EventEmitter(); stdin.setEncoding = function () {};
  const stdout = new EventEmitter(); stdout.write = function () { return true; };
  const falso = { stdin: stdin, stdout: stdout, exitCode: undefined, exit: function (c) { falso.exitCode = c; } };
  vm.runInNewContext(fs.readFileSync(path.join(FILTER_DIR, 'hook.js'), 'utf8'), { process: falso, require: function () { throw new Error('require no permitido'); } });
  assert(stdout.listenerCount('error') > 0, 'stdout no tiene manejador de error');
  const e = new Error('write EPIPE'); e.code = 'EPIPE';
  stdout.emit('error', e);
  assert(falso.exitCode === 0, 'se esperaba process.exit(0), se obtuvo ' + falso.exitCode);
});

runTest('SEC-013-05: hook.js sigue sin require()', function () {
  assert(!/require\(/.test(fs.readFileSync(path.join(FILTER_DIR, 'hook.js'), 'utf8')), 'hook.js contiene require(');
});

// ── Summary ───────────────────────────────────────────────────────────────────

process.stdout.write('\n');
if (testsFailed > 0) {
  process.stdout.write('[FAIL] ' + testsFailed + ' failures:\n');
  failures.forEach(function (f) {
    process.stdout.write('  - ' + f.name + ': ' + f.error + '\n');
  });
}
process.stdout.write('Results: ' + testsPassed + '/' + testsRun + ' passed');
if (testsFailed > 0) process.stdout.write(', ' + testsFailed + ' FAILED');
process.stdout.write('\n');

process.exit(testsFailed > 0 ? 1 : 0);
