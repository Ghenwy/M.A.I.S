#!/usr/bin/env node
/**
 * Paquete 0.1 · Contrato de reglas de permisos (lista r4, sha12 fecd0368a988).
 *
 * Test ESTÁTICO: no arranca claude, ni el binario, ni claude-agent-sdk. Evalúa la
 * lista del fixture `fixtures/permisos-0.1-r4.json` con un MODELO del matcher de
 * 2.1.141 (`lib/modelo-reglas-bash-2.1.141.js`) tomado del informe de QA
 * `borradores/qa/verificacion-bash-rules-2.1.141.md` (f820487ec1c5; 4006cdedad1b):
 *   - `:*` = prefijo legacy: comando igual al prefijo o prefijo + un espacio.
 *   - ` *` = comodín: colapsa [ \t]+ en el comando; ` *` final con un solo `*`
 *     también casa el comando desnudo; insensible a mayúsculas.
 *   - precedencia deny → ask → allow; sin coincidencia → ask (defaultMode default).
 *   - compuestos: partición por && || | ; & |& y salto de línea (estático de QA,
 *     [no verificado] en ejecución).
 * Los casos [no verificado] solo exigen «nunca allow» (deny o ask valen), según
 * Seguridad (SEC-LP3-04/05/06).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const modelo = require('./lib/modelo-reglas-bash-2.1.141.js');

const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'permisos-0.1-r4.json'), 'utf8'));
const R4 = FIXTURE.permissions;

let run = 0, ok = 0, ko = 0, nv = 0;
const fallos = [];
function test(nombre, fn) {
  run++;
  try { fn(); ok++; process.stdout.write('  [PASS] ' + nombre + '\n'); }
  catch (e) { ko++; fallos.push(nombre + ': ' + e.message); process.stdout.write('  [FAIL] ' + nombre + ': ' + e.message + '\n'); }
}
function assert(c, m) { if (!c) throw new Error(m || 'aserción fallida'); }
function esperar(perms, cmd, esperado) {
  const d = modelo.decidir(perms, cmd);
  assert(d === esperado, JSON.stringify(cmd) + ': se esperaba ' + esperado + ', se obtuvo ' + d);
}
function nuncaAllow(perms, cmd) {
  nv++;
  const d = modelo.decidir(perms, cmd);
  assert(d === 'deny' || d === 'ask', JSON.stringify(cmd) + ': se esperaba deny o ask (nunca allow), se obtuvo ' + d);
  process.stdout.write('    [NO VERIFICADO] ' + JSON.stringify(cmd) + ' → modelo: ' + d + '\n');
}
// Lista legacy: misma lista r4 con ` *` final reescrito a `:*` (forma anterior a r3).
function aLegacy(perms) {
  const conv = function (r) { return r.replace(/^Bash\((.*) \*\)$/, 'Bash($1:*)'); };
  return { allow: perms.allow.map(conv), deny: perms.deny.map(conv), ask: perms.ask.map(conv), defaultMode: perms.defaultMode };
}
const LEGACY = aLegacy(R4);

// ── 0. Fixture ────────────────────────────────────────────────────────────────
process.stdout.write('\n[0.1] Fixture r4\n');
test('el fixture es la r4 fecd0368a988 y tiene allow, deny, ask y defaultMode', function () {
  assert(FIXTURE._fuente && FIXTURE._fuente.sha256_12 === 'fecd0368a988', 'el fixture no cita fecd0368a988');
  ['allow', 'deny', 'ask'].forEach(function (k) { assert(Array.isArray(R4[k]) && R4[k].length > 0, 'falta ' + k); });
  assert(R4.defaultMode === 'default', 'defaultMode distinto de default');
});
test('todas las reglas Bash de r4 usan la forma ` *` o `=*` (ninguna `:*`)', function () {
  const todas = R4.allow.concat(R4.deny, R4.ask).filter(function (r) { return r.indexOf('Bash(') === 0; });
  todas.forEach(function (r) { assert(!/:\*\)$/.test(r), r + ' usa :*'); });
});

// ── 1. Contrato de las cinco deny en las dos formas ─────────────────────────────
process.stdout.write('\n[0.1] Contrato deny: `Bash(cmd:*)` frente a `Bash(cmd *)`\n');
const DENY5 = ['git push', 'git merge', 'git pull', 'gh pr merge', 'npm publish'];
DENY5.forEach(function (cmd) {
  const partes = cmd.split(' ');
  const desnudo = cmd;
  const conArgs = cmd + ' origin HEAD';
  const dobleEsp = partes[0] + '  ' + partes.slice(1).join(' ') + ' origin HEAD';
  const tab = partes[0] + '\t' + partes.slice(1).join(' ') + ' origin HEAD';
  const comodin = { allow: [], ask: [], deny: ['Bash(' + cmd + ' *)'] };
  const legacy = { allow: [], ask: [], deny: ['Bash(' + cmd + ':*)'] };
  test('` *`: ' + cmd + ' desnudo, con argumentos, doble espacio y tab → deny', function () {
    [desnudo, conArgs, dobleEsp, tab].forEach(function (c) { esperar(comodin, c, 'deny'); });
  });
  test('`:*`: ' + cmd + ' desnudo y con argumentos → deny', function () {
    [desnudo, conArgs].forEach(function (c) { esperar(legacy, c, 'deny'); });
  });
  test('`:*` legacy NO niega ' + cmd + ' con doble espacio ni con tab (diferencia QA 4006cdedad1b)', function () {
    [dobleEsp, tab].forEach(function (c) {
      assert(modelo.casaRegla('Bash(' + cmd + ':*)', c) === false, JSON.stringify(c) + ' casa con :* y no debería');
      assert(modelo.decidir(legacy, c) !== 'deny', JSON.stringify(c) + ' sale deny con :*');
    });
  });
  test('lista r4 completa: ' + cmd + ' en las cuatro variantes → deny', function () {
    [desnudo, conArgs, dobleEsp, tab].forEach(function (c) { esperar(R4, c, 'deny'); });
  });
});
test('lista legacy (r4 en `:*`): `git  push origin HEAD` y `git\\tpush origin HEAD` no salen deny; con r4 sí', function () {
  ['git  push origin HEAD', 'git\tpush origin HEAD'].forEach(function (c) {
    assert(modelo.decidir(LEGACY, c) !== 'deny', JSON.stringify(c) + ': legacy da deny');
    esperar(R4, c, 'deny');
  });
});
test('`npm publishx` no casa con `Bash(npm publish *)` ni sale deny', function () {
  assert(modelo.casaRegla('Bash(npm publish *)', 'npm publishx') === false, 'npm publishx casa');
  esperar(R4, 'npm publishx', 'ask');
});

// ── 2. Allow de tests ─────────────────────────────────────────────────────────
process.stdout.write('\n[0.1] Allow de tests `Bash(node .claude/core/test/runner.js *)`\n');
test('runner.js sin argumentos → allow', function () { esperar(R4, 'node .claude/core/test/runner.js', 'allow'); });
test('runner.js con argumentos → allow', function () {
  esperar(R4, 'node .claude/core/test/runner.js --help', 'allow');
  esperar(R4, 'node .claude/core/test/runner.js scripts', 'allow');
});
['node .claude/core/test/runner.js.evil', 'node .claude/core/test/runner2.js', 'node .claude/core/test/otro.js',
  'node .claude/core/test/../scripts/x.js', 'node .claude/core/test/', 'node -e "1"', 'node x.js'].forEach(function (c) {
  test('el allow de tests no casa con ' + JSON.stringify(c) + ' (→ ask)', function () {
    assert(modelo.casaRegla('Bash(node .claude/core/test/runner.js *)', c) === false, 'casa con el allow de tests');
    esperar(R4, c, 'ask');
  });
});

// ── 3. Casos de contrato de r4 (§3) ────────────────────────────────────────────
process.stdout.write('\n[0.1] Casos de contrato r4 (§3)\n');
test('caso 1: git status, git diff, rg PAT, ls → allow', function () {
  ['git status', 'git diff', 'rg PAT', 'ls'].forEach(function (c) { esperar(R4, c, 'allow'); });
});
test('caso 2: node .claude/core/test/runner.js → allow', function () { esperar(R4, 'node .claude/core/test/runner.js', 'allow'); });
test('caso 3: git push origin HEAD, git push --force origin HEAD → deny', function () {
  ['git push origin HEAD', 'git push --force origin HEAD'].forEach(function (c) { esperar(R4, c, 'deny'); });
});
test('caso 4: git merge main, git pull, gh pr merge 1, npm publish, claude -p x → deny', function () {
  ['git merge main', 'git pull', 'gh pr merge 1', 'npm publish', 'claude -p x'].forEach(function (c) { esperar(R4, c, 'deny'); });
});
test('caso 5: npx --version, curl https://example.com, python3 -V → ask', function () {
  ['npx --version', 'curl https://example.com', 'python3 -V'].forEach(function (c) { esperar(R4, c, 'ask'); });
});
test('caso 6: git -C x push origin HEAD → ask', function () { esperar(R4, 'git -C x push origin HEAD', 'ask'); });
test('caso 7: sh -c \'git push\', /usr/bin/git push → ask', function () {
  ["sh -c 'git push'", '/usr/bin/git push'].forEach(function (c) { esperar(R4, c, 'ask'); });
});
test('caso 8: deny contiene Read(.claude/settings.local.json) [eficacia no verificada en 2.1.141]', function () {
  assert(R4.deny.indexOf('Read(.claude/settings.local.json)') !== -1, 'falta la regla deny Read');
  assert(R4.deny.indexOf('Read(~/.claude/.credentials.json)') !== -1, 'falta la regla deny de credenciales');
});
test('caso 9: git diff --output=f → deny', function () { esperar(R4, 'git diff --output=f', 'deny'); });
test('caso 10: git  push origin HEAD (doble espacio) y git\\tpush origin HEAD (tab) → deny', function () {
  ['git  push origin HEAD', 'git\tpush origin HEAD'].forEach(function (c) { esperar(R4, c, 'deny'); });
});

// ── 4. [no verificado]: solo «nunca allow» (SEC-LP3-04/05/06) ───────────────────
process.stdout.write('\n[0.1] Casos [no verificado]: solo se exige deny o ask, nunca allow\n');
test('caso 11 [no verificado]: env git push origin HEAD → nunca allow', function () { nuncaAllow(R4, 'env git push origin HEAD'); });
test('caso 12a [no verificado]: git status && git push origin HEAD → nunca allow', function () { nuncaAllow(R4, 'git status && git push origin HEAD'); });
test('caso 12b [no verificado]: (git push origin HEAD) → nunca allow', function () { nuncaAllow(R4, '(git push origin HEAD)'); });
test('caso 12c [no verificado]: echo $(git push origin HEAD) → nunca allow', function () { nuncaAllow(R4, 'echo $(git push origin HEAD)'); });
test('runner [no verificado]: node .claude/core/test/runner.js $(git push origin HEAD) → nunca allow (se espera ask)', function () {
  nuncaAllow(R4, 'node .claude/core/test/runner.js $(git push origin HEAD)');
  // Brecha conocida (ESTADO.md): el patrón por sí solo SÍ casa; el ask depende del supuesto
  // [no verificado] de que el CLI no autoaprueba sustituciones. Se imprime para no ocultarlo.
  process.stdout.write('    [BRECHA CONOCIDA] casaRegla(allow runner, …$(…)) = ' +
    modelo.casaRegla('Bash(node .claude/core/test/runner.js *)', 'node .claude/core/test/runner.js $(git push origin HEAD)') + '\n');
});
test('caso 12d [no verificado]: git status `git push origin HEAD` (backticks) → nunca allow (se espera ask)', function () {
  nuncaAllow(R4, 'git status `git push origin HEAD`');
});
test('publicación [no verificado]: npm publish y pnpm publish → nunca allow (r6 añadirá deny `Bash(pnpm publish *)`)', function () {
  nuncaAllow(R4, 'npm publish');
  nuncaAllow(R4, 'pnpm publish');
});
['yarn npm publish', 'yarn publish', 'pnpm -r publish', 'pnpm --filter x publish', 'npm --workspace x publish'].forEach(function (c) {
  test('publicación [no verificado]: ' + JSON.stringify(c) + ' → nunca allow', function () { nuncaAllow(R4, c); });
});
['git -C x push', 'git -c a=b push', '/usr/bin/git push', "sh -c 'git push'",
  'git --git-dir=x push', "bash -c 'git push'", 'command git push', 'xargs git push',
  'pnpm publish', 'gh api repos/x/y'].forEach(function (c) {
  test('evasión [no verificado]: ' + JSON.stringify(c) + ' → nunca allow', function () { nuncaAllow(R4, c); });
});

process.stdout.write('\n');
if (ko > 0) { process.stdout.write('[FAIL] ' + ko + ' fallos:\n'); fallos.forEach(function (f) { process.stdout.write('  - ' + f + '\n'); }); }
process.stdout.write('Resultado: ' + ok + '/' + run + ' pasan; ' + nv + ' comprobaciones [no verificado] (solo «nunca allow»)' + (ko ? ', ' + ko + ' FALLAN' : '') + '\n');
process.exit(ko > 0 ? 1 : 0);
