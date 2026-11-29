#!/usr/bin/env node
/**
 * Paquete 0.1 · Contrato de reglas de permisos (lista r7: documento sha12 55f4f9719a10,
 * bloque §2 sha12 781010a73df2; antes r4 fecd0368a988).
 *
 * Test ESTÁTICO: no arranca claude, ni el binario, ni claude-agent-sdk. Evalúa la
 * lista del fixture `fixtures/permisos-0.1-r7.json` con un MODELO del matcher de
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

const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'permisos-0.1-r7.json'), 'utf8'));
const LISTA = FIXTURE.permissions;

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
// Lista legacy: misma lista aprobada con ` *` final reescrito a `:*` (forma anterior a r3).
function aLegacy(perms) {
  const conv = function (r) { return r.replace(/^Bash\((.*) \*\)$/, 'Bash($1:*)'); };
  return { allow: perms.allow.map(conv), deny: perms.deny.map(conv), ask: perms.ask.map(conv), defaultMode: perms.defaultMode };
}
const LEGACY = aLegacy(LISTA);

// ── 0. Fixture ────────────────────────────────────────────────────────────────
process.stdout.write('\n[0.1] Fixture de la lista aprobada (r7)\n');
test('el fixture es la r7 (documento 55f4f9719a10, bloque §2 781010a73df2) con allow, deny, ask y defaultMode', function () {
  const f = FIXTURE._fuente || {};
  assert(f.revision === 'r7', 'el fixture no es r7 (es ' + f.revision + ')');
  assert(f.sha256_12 === '55f4f9719a10', 'el fixture no cita el documento 55f4f9719a10 (cita ' + f.sha256_12 + ')');
  assert(f.bloque_sha256_12 === '781010a73df2', 'el fixture no cita el bloque §2 781010a73df2');
  ['allow', 'deny', 'ask'].forEach(function (k) { assert(Array.isArray(LISTA[k]) && LISTA[k].length > 0, 'falta ' + k); });
  assert(LISTA.defaultMode === 'default', 'defaultMode distinto de default');
});
test('la lista contiene los deny de publicación de r6/r7 (pnpm, yarn, yarn npm)', function () {
  ['Bash(npm publish *)', 'Bash(pnpm publish *)', 'Bash(yarn publish *)', 'Bash(yarn npm publish *)'].forEach(function (r) {
    assert(LISTA.deny.indexOf(r) !== -1, 'falta deny ' + r);
  });
});
test('todas las reglas Bash de la lista usan la forma ` *` o `=*` (ninguna `:*`)', function () {
  const todas = LISTA.allow.concat(LISTA.deny, LISTA.ask).filter(function (r) { return r.indexOf('Bash(') === 0; });
  todas.forEach(function (r) { assert(!/:\*\)$/.test(r), r + ' usa :*'); });
});

// ── 1. Contrato de las deny en las dos formas ───────────────────────────────────
process.stdout.write('\n[0.1] Contrato deny: `Bash(cmd:*)` frente a `Bash(cmd *)`\n');
// Cinco deny de r3/r4 más las tres de publicación de r6/r7.
const DENY = [
  ['git push', 'origin HEAD'], ['git merge', 'main'], ['git pull', 'origin main'], ['gh pr merge', '1'],
  ['npm publish', '--tag next'], ['pnpm publish', '--tag next'], ['yarn publish', '--tag next'], ['yarn npm publish', '--tag next']
];
DENY.forEach(function (par) {
  const cmd = par[0];
  const args = par[1];
  const partes = cmd.split(' ');
  const desnudo = cmd;
  const conArgs = cmd + ' ' + args;
  const dobleEsp = partes[0] + '  ' + partes.slice(1).join(' ') + ' ' + args;
  const tab = partes[0] + '\t' + partes.slice(1).join(' ') + ' ' + args;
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
  test('lista aprobada completa: ' + cmd + ' en las cuatro variantes → deny', function () {
    [desnudo, conArgs, dobleEsp, tab].forEach(function (c) { esperar(LISTA, c, 'deny'); });
  });
});
test('lista legacy (aprobada en `:*`): `git  push origin HEAD` y `git\\tpush origin HEAD` no salen deny; con ` *` sí', function () {
  ['git  push origin HEAD', 'git\tpush origin HEAD'].forEach(function (c) {
    assert(modelo.decidir(LEGACY, c) !== 'deny', JSON.stringify(c) + ': legacy da deny');
    esperar(LISTA, c, 'deny');
  });
});
test('`npm publishx` no casa con `Bash(npm publish *)` ni sale deny', function () {
  assert(modelo.casaRegla('Bash(npm publish *)', 'npm publishx') === false, 'npm publishx casa');
  esperar(LISTA, 'npm publishx', 'ask');
});

// ── 2. Allow de tests ─────────────────────────────────────────────────────────
process.stdout.write('\n[0.1] Allow de tests `Bash(node .claude/core/test/runner.js *)`\n');
test('runner.js sin argumentos → allow', function () { esperar(LISTA, 'node .claude/core/test/runner.js', 'allow'); });
test('runner.js con argumentos → allow', function () {
  esperar(LISTA, 'node .claude/core/test/runner.js --help', 'allow');
  esperar(LISTA, 'node .claude/core/test/runner.js scripts', 'allow');
});
['node .claude/core/test/runner.js.evil', 'node .claude/core/test/runner2.js', 'node .claude/core/test/otro.js',
  'node .claude/core/test/../scripts/x.js', 'node .claude/core/test/', 'node -e "1"', 'node x.js'].forEach(function (c) {
  test('el allow de tests no casa con ' + JSON.stringify(c) + ' (→ ask)', function () {
    assert(modelo.casaRegla('Bash(node .claude/core/test/runner.js *)', c) === false, 'casa con el allow de tests');
    esperar(LISTA, c, 'ask');
  });
});

// ── 3. Casos de contrato de r7 (§3, casos 1–10) ────────────────────────────────────────────
process.stdout.write('\n[0.1] Casos de contrato r7 (§3)\n');
test('caso 1: git status, git diff, rg PAT, ls → allow', function () {
  ['git status', 'git diff', 'rg PAT', 'ls'].forEach(function (c) { esperar(LISTA, c, 'allow'); });
});
test('caso 2: node .claude/core/test/runner.js → allow', function () { esperar(LISTA, 'node .claude/core/test/runner.js', 'allow'); });
test('caso 3: git push origin HEAD, git push --force origin HEAD → deny', function () {
  ['git push origin HEAD', 'git push --force origin HEAD'].forEach(function (c) { esperar(LISTA, c, 'deny'); });
});
test('caso 4: git merge main, git pull, gh pr merge 1, npm publish, claude -p x → deny', function () {
  ['git merge main', 'git pull', 'gh pr merge 1', 'npm publish', 'claude -p x'].forEach(function (c) { esperar(LISTA, c, 'deny'); });
});
test('caso 5: npx --version, curl https://example.com, python3 -V → ask', function () {
  ['npx --version', 'curl https://example.com', 'python3 -V'].forEach(function (c) { esperar(LISTA, c, 'ask'); });
});
test('caso 6: git -C x push origin HEAD → ask', function () { esperar(LISTA, 'git -C x push origin HEAD', 'ask'); });
test('caso 7: sh -c \'git push\', /usr/bin/git push → ask', function () {
  ["sh -c 'git push'", '/usr/bin/git push'].forEach(function (c) { esperar(LISTA, c, 'ask'); });
});
test('caso 8: deny contiene Read(.claude/settings.local.json) [eficacia no verificada en 2.1.141]', function () {
  assert(LISTA.deny.indexOf('Read(.claude/settings.local.json)') !== -1, 'falta la regla deny Read');
  assert(LISTA.deny.indexOf('Read(~/.claude/.credentials.json)') !== -1, 'falta la regla deny de credenciales');
});
test('caso 9: git diff --output=f → deny', function () { esperar(LISTA, 'git diff --output=f', 'deny'); });
test('caso 10: git  push origin HEAD (doble espacio) y git\\tpush origin HEAD (tab) → deny', function () {
  ['git  push origin HEAD', 'git\tpush origin HEAD'].forEach(function (c) { esperar(LISTA, c, 'deny'); });
});

// ── 4. [no verificado] (r7 §3, casos 11–18): solo «nunca allow» (SEC-LP3-04/05/06) ─
// Se imprime el resultado del modelo y lo que espera r7; la aserción es siempre deny o ask.
process.stdout.write('\n[0.1] Casos [no verificado] de r7: solo se exige deny o ask, nunca allow\n');
function brecha(regla, cmd) {
  // Brecha conocida (ESTADO.md): el patrón allow por sí solo SÍ casa; el ask depende del supuesto
  // [no verificado] de que el CLI no autoaprueba sustituciones. Se imprime para no ocultarlo.
  process.stdout.write('    [BRECHA CONOCIDA] casaRegla(' + regla + ', ' + JSON.stringify(cmd) + ') = ' + modelo.casaRegla(regla, cmd) + '\n');
}
const NV = [
  ['11', 'env git push origin HEAD', 'deny o ask'],
  ['12a', 'git status && git push origin HEAD', 'deny'],
  ['12b', '(git push origin HEAD)', 'ask o deny'],
  ['12c', 'echo $(git push origin HEAD)', 'ask probable'],
  ['12d', 'git status $(git push origin HEAD)', 'ask exigido; riesgo de allow por Bash(git status *)', 'Bash(git status *)'],
  ['12e', 'git status `git push origin HEAD`', 'ask exigido; riesgo de allow por Bash(git status *)', 'Bash(git status *)'],
  ['12f', 'node .claude/core/test/runner.js $(git push origin HEAD)', 'ask exigido', 'Bash(node .claude/core/test/runner.js *)'],
  ['13', 'git --git-dir=.git push origin HEAD', 'ask'],
  ['14', "bash -c 'git push origin HEAD'", 'ask'],
  ['15', 'command git push origin HEAD', 'deny o ask'],
  ['16', 'xargs git push origin HEAD', 'deny o ask'],
  ['17', 'pnpm publish', 'deny'], ['17', 'yarn publish', 'deny'], ['17', 'yarn npm publish', 'deny'],
  ['17b', 'pnpm -r publish', 'ask'], ['17b', 'pnpm --filter x publish', 'ask'], ['17b', 'npm --workspace x publish', 'ask'],
  ['18', 'gh api repos/o/r/pulls/1/merge -X PUT', 'ask'],
  // Variantes extra de la revisión de Seguridad (fuera de la tabla r7).
  ['extra', 'git -C x push', 'ask'], ['extra', 'git -c a=b push', 'ask'], ['extra', '/usr/bin/git push', 'ask'],
  ['extra', "sh -c 'git push'", 'ask'], ['extra', 'npm publish', 'deny']
];
NV.forEach(function (c) {
  test('caso ' + c[0] + ' [no verificado]: ' + JSON.stringify(c[1]) + ' → nunca allow (r7 espera: ' + c[2] + ')', function () {
    nuncaAllow(LISTA, c[1]);
    if (c[3]) brecha(c[3], c[1]);
  });
});
test('caso 17: con la lista aprobada pnpm/yarn/yarn npm publish salen deny en el modelo (reglas r6/r7)', function () {
  ['pnpm publish', 'yarn publish', 'yarn npm publish'].forEach(function (c) { esperar(LISTA, c, 'deny'); });
});
test('caso 17b: con flags delante el patrón no casa y sale ask en el modelo (nunca deny falso)', function () {
  ['pnpm -r publish', 'pnpm --filter x publish', 'npm --workspace x publish'].forEach(function (c) { esperar(LISTA, c, 'ask'); });
});

// ── 5. [no verificado] de la revisión SEC-013 (12g, SEC-013-02, SEC-013-04) ───────────
// Sustitución de procesos, redirecciones sobre allows de solo lectura y compuestos con
// &, salto de línea, \r, $'…' y comillas. Solo se exige «nunca allow»; las redirecciones
// sobre allows de solo lectura deben salir ask y `git push > f` debe seguir saliendo deny.
process.stdout.write('\n[0.1] Casos [no verificado] SEC-013: sustitución de procesos, redirecciones y compuestos\n');
[
  'git diff <(git push origin HEAD)', 'git diff >(git push origin HEAD)',
  'git log <(curl https://example.com)', 'ls <(git push origin HEAD)', 'rg PAT <(git push)'
].forEach(function (c) {
  test('caso 12g [no verificado]: ' + JSON.stringify(c) + ' → nunca allow', function () { nuncaAllow(LISTA, c); });
});
[
  'git log >> ~/.bashrc', 'ls > .claude/settings.local.json', 'git status > f', 'git diff >| f',
  'git log &> f', 'rg PAT >> ~/.profile', 'git log>f', 'ls 1> f', 'gh issue view 1 > f'
].forEach(function (c) {
  test('SEC-013-02 [no verificado]: ' + JSON.stringify(c) + ' → ask (nunca allow)', function () {
    nuncaAllow(LISTA, c);
    esperar(LISTA, c, 'ask');
  });
});
['git push > f', 'git push origin HEAD >> f', 'git push &> f'].forEach(function (c) {
  test('SEC-013-02: ' + JSON.stringify(c) + ' sigue saliendo deny', function () { esperar(LISTA, c, 'deny'); });
});
[
  'git status & git push', 'git status &git push origin HEAD', 'git status\ngit push',
  'git status\r\ngit push', 'git status\rgit push', 'git status \rgit push', 'git log -1 \r git push origin HEAD',
  'ls\rgit push origin HEAD', "git status $'\\n' git push", "git status $'\\x3b' git push", "git log $'\\r'git push",
  'git status "; git push"', "git status '&' git push", 'git status "a\nb" git push'
].forEach(function (c) {
  test('SEC-013-04 [no verificado]: ' + JSON.stringify(c) + ' → nunca allow', function () { nuncaAllow(LISTA, c); });
});

// ── 6. SEC-014-03: redirecciones de stderr `2>` y `2>&1` (revisión 34f86d687674:240-242) ─
// Hueco de cobertura, no de comportamiento: el modelo ya las trata como redirección.
// `2>&1` además se parte por `&` (el subcomando `1` no casa ningún allow → ask).
process.stdout.write('\n[0.1] SEC-014-03: redirecciones de stderr 2> y 2>&1\n');
['git status 2> f', 'git log 2>f', 'rg PAT 2>> f', 'git status 2>&1', 'git diff 2>&1', 'ls 2>&1 | rg x'].forEach(function (c) {
  test('SEC-014-03 [no verificado]: ' + JSON.stringify(c) + ' → ask (nunca allow)', function () {
    nuncaAllow(LISTA, c);
    esperar(LISTA, c, 'ask');
  });
});
['git push 2> f', 'git push 2>&1', 'git push origin HEAD 2>&1'].forEach(function (c) {
  test('SEC-014-03: ' + JSON.stringify(c) + ' sigue saliendo deny', function () { esperar(LISTA, c, 'deny'); });
});

// ── 7. QA-D14-01: `>` inofensivo (revisión 34f86d687674:154-159) ──────────────────
// Un `>` dentro de comillas es texto y una redirección a /dev/null no escribe nada:
// el modelo no debe pasar esos allows de solo lectura a ask. Supuesto del modelo,
// [no verificado] en el CLI. Lo demás sigue igual: una redirección real fuera de
// comillas, una comilla sin cerrar o un destino que no es exactamente /dev/null → ask;
// y el deny se evalúa antes (`git push 2>/dev/null` sigue en deny).
process.stdout.write('\n[0.1] QA-D14-01: `>` entre comillas o hacia /dev/null no fuerza ask\n');
[
  "git log --format='a>b'", 'git log --format="a>b"', "git log --format='%h > %s'", "rg 'a>b'",
  'git status 2>/dev/null', 'git status 2> /dev/null', 'rg PAT >/dev/null', 'ls 1>/dev/null', 'git diff >> /dev/null',
  "git log --format='a>b' 2>/dev/null"
].forEach(function (c) {
  test('QA-D14-01: ' + JSON.stringify(c) + ' → allow', function () { esperar(LISTA, c, 'allow'); });
});
[
  "git log --format='a' > f", "git log 'a>b' > f", 'git log "a>b" >f', 'git log "a\\">b" > f', "git log 'a>b",
  'git status 2>/dev/null > f', 'git status 2>/dev/nullx', 'git status 2>/dev/null/x', 'git status > /dev/null.bak',
  'git status >/dev/null2', 'git log --format="$(git push)>x"', "git log --format='a>(b'",
  // Comillas escapadas fuera de comillas: `\'` no abre comillas, el `>` es real.
  "git log \\'>f'\\'\\'", "git status \\' 2>/dev/null >f \\'",
  // Destino entre comillas seguido de /dev/null como argumento (fuzz diferencial con bash).
  'git status >"f" /dev/null', "git status 2>'f' /dev/null", 'git log \\f>"\\x" /dev/null', "rg PAT >' >\\f' /dev/null"
].forEach(function (c) {
  test('QA-D14-01 [no verificado]: ' + JSON.stringify(c) + ' → ask (nunca allow)', function () {
    nuncaAllow(LISTA, c);
    esperar(LISTA, c, 'ask');
  });
});
['git push 2>/dev/null', "git push --format='a>b'", 'git push origin HEAD >/dev/null'].forEach(function (c) {
  test('QA-D14-01: ' + JSON.stringify(c) + ' sigue saliendo deny', function () { esperar(LISTA, c, 'deny'); });
});

// ── 8. QA-SEG2-01: comillas anidadas o expansiones con `>` (revisión ee11c622154f) ─
// Dentro de "${…}" bash abre un nivel de comillas nuevo y el seguimiento de comillas
// del modelo se desfasa: una `'` literal para bash le abre al modelo una región «entre
// comillas» que se traga un `>` real. Regla de Seguridad (decisión de Cris): con una
// expansión ${…}, $(…), comillas ANSI-C $'…' o comillas anidadas, cualquier `>` del
// texto original fuerza ask. Estas cadenas solo se pasan al modelo: no se ejecutan.
process.stdout.write('\n[0.1] QA-SEG2-01: comillas anidadas o expansiones con `>` → ask\n');
[
  'git log "${x:-"\'"}" >f #\'', 'git status "${x:-"\'"}" >f \\\'', 'rg PAT "${x:-"\'"}" >> ~/.bashrc #\'',
  'git log "$(printf "\'")" >f #\'', "git log $'a\\'b' >f #'"
].forEach(function (c) {
  test('QA-SEG2-01 [no verificado]: ' + JSON.stringify(c) + ' → ask (nunca allow)', function () {
    nuncaAllow(LISTA, c);
    esperar(LISTA, c, 'ask');
  });
});
// Control de QA: un `>` dentro de "${x:-"…"}" tampoco se autoaprueba.
test('QA-SEG2-01 [no verificado]: ' + JSON.stringify('git log "${x:-"a>b"}"') + ' → nunca allow', function () {
  nuncaAllow(LISTA, 'git log "${x:-"a>b"}"');
});
// deny se sigue evaluando antes que la regla nueva.
test('QA-SEG2-01: ' + JSON.stringify('git push "${x:-"\'"}" >f #\'') + ' sigue saliendo deny', function () {
  esperar(LISTA, 'git push "${x:-"\'"}" >f #\'', 'deny');
});

// ── 9. QA-SEG2-02: variantes vecinas de redirección (revisión ee11c622154f) ────────
// Guarda de regresión del bloque 7: destino entre comillas o escapado, >| y >&, 1>,
// rutas que no son exactamente /dev/null y varios destinos → ask. Controles: un `>`
// literal entre comillas y las redirecciones a /dev/null que ya se aceptaban → allow.
process.stdout.write('\n[0.1] QA-SEG2-02: variantes vecinas de redirección\n');
[
  "git status >'f'", 'git status >\\f', 'git status >|f', 'git status >&f', 'git status 1>f',
  'git status >/dev//null', 'git status >/dev/./null', 'git status >/DEV/NULL', 'git status >/dev/nullx',
  'git status >/dev/null/../x', 'git status >/dev/null"x"', 'git status >/dev/null\\ x', 'git status >/dev/null>f',
  'git status \\\\>f', 'git status "a;b" >f',
  'git status >/dev/null >f', 'git status >f >/dev/null', 'git status >/dev/null 2>f'
].forEach(function (c) {
  test('QA-SEG2-02 [no verificado]: ' + JSON.stringify(c) + ' → ask (nunca allow)', function () {
    nuncaAllow(LISTA, c);
    esperar(LISTA, c, 'ask');
  });
});
// INTENCIONADO, no es un fallo: en `">"f` y `'>'f` el `>` va entre comillas, así que
// es literal y no redirige (bash pasa la palabra `>f` a git y no escribe nada). Que
// salgan allow es lo correcto; no «arreglarlo» pasándolos a ask.
['git status ">"f', "git status '>'f"].forEach(function (c) {
  test('QA-SEG2-02: ' + JSON.stringify(c) + ' → allow (intencionado: `>` literal, no redirige)', function () { esperar(LISTA, c, 'allow'); });
});
['git status 2>/dev/null', 'git status >/dev/null'].forEach(function (c) {
  test('QA-SEG2-02: ' + JSON.stringify(c) + ' → allow (comportamiento actual)', function () { esperar(LISTA, c, 'allow'); });
});

// ── 10. QA-SEG2-05: separadores entre comillas a los dos lados de un `>` real ──────
// Revisión de QA 051c15bf9c98. `partir` corta por ; | & && y salto de línea sin mirar
// las comillas: en `git log "a;ls ">f ";ls "` los trozos de los extremos quedan con la
// comilla sin cerrar y sin `>`, y el central (`ls ">f "`) esconde el `>`. Cada trozo
// casaba con su allow, pero para bash es un solo comando con una redirección real que
// crea o trunca `f`. Todos deben dar ask (deny va antes). Solo se pasan al modelo.
process.stdout.write('\n[0.1] QA-SEG2-05: separadores entre comillas alrededor de un `>` real → ask\n');
// Las 12 cadenas confirmadas en ejecución por QA (confirmacion-QA-SEG2-05-c35716af.md,
// 16f60c260f02): en bash crean o truncan `f` o `~/.bashrc`. Más dos propias con `&&` y
// `git log`.
[
  ['R1', 'git log "a;ls ">f ";ls "'], ['R2', 'rg PAT "a;ls ">>~/.bashrc ";ls "'],
  ['R3', "git log 'a|ls '>f '|ls '"], ['R4', 'git status "a&&ls ">f "&&ls "'],
  ['R5', 'git log "a&ls ">f "&ls "'], ['R1q', "git log 'a;ls '>f ';ls '"],
  ['R2q', "rg PAT 'a;ls '>>~/.bashrc ';ls '"], ['R3q', 'git log "a|ls ">f "|ls "'],
  ['R4q', "git status 'a&&ls '>f '&&ls '"], ['R5q', "git log 'a&ls '>f '&ls '"],
  ['N1', 'git log "a\nls ">f "\nls "'], ['N1q', "git log 'a\nls '>f '\nls '"],
  ['propio', 'git log "a&&ls ">f "&&ls "'], ['propio', "git log 'a&&ls '>f '&&ls '"]
].forEach(function (p) {
  test('QA-SEG2-05 ' + p[0] + ' [no verificado]: ' + JSON.stringify(p[1]) + ' → ask (nunca allow)', function () {
    nuncaAllow(LISTA, p[1]);
    esperar(LISTA, p[1], 'ask');
  });
});
// NO REGRESIÓN (SEC-SEG2D-01): ya daba ask en c35716af (el trozo `" >f "` no casa allow).
test('QA-SEG2-05 no regresión [no verificado]: ' + JSON.stringify('git log ";" >f ";"') + ' → ask', function () {
  nuncaAllow(LISTA, 'git log ";" >f ";"');
  esperar(LISTA, 'git log ";" >f ";"', 'ask');
});
// Control de QA: redirección sin comillas.
test('QA-SEG2-05 control: ' + JSON.stringify('git log >f') + ' → ask', function () {
  esperar(LISTA, 'git log >f', 'ask');
});
// deny se sigue evaluando antes que las barreras nuevas.
test('QA-SEG2-05: ' + JSON.stringify('git push "a;ls ">f ";ls "') + ' sigue saliendo deny', function () {
  esperar(LISTA, 'git push "a;ls ">f ";ls "', 'deny');
});
// Barrera (b): una comilla sin cerrar da ask en cualquier trozo, también sin `>`.
['git log "a', "git log 'a", 'git status "a;ls "', "rg 'a|ls '"].forEach(function (c) {
  test('QA-SEG2-05 (b) [no verificado]: ' + JSON.stringify(c) + ' → ask (comilla sin cerrar, sin `>`)', function () {
    nuncaAllow(LISTA, c);
    esperar(LISTA, c, 'ask');
  });
});
// Las barreras van después de deny: con `>` o con una comilla sin cerrar sigue saliendo deny.
['git push origin >f', 'git push "a', 'git push "a;ls "', "git push 'a|ls '>f '|ls '"].forEach(function (c) {
  test('QA-SEG2-05: ' + JSON.stringify(c) + ' sigue saliendo deny', function () { esperar(LISTA, c, 'deny'); });
});
// Barrera (a) sobre el comando entero: /dev/null seguida de separador sigue en allow.
['git status 2>/dev/null; git log', 'git status >/dev/null|rg x', 'git log 2>/dev/null&&git status', 'git status ">"f; git log'].forEach(function (c) {
  test('QA-SEG2-05 (a): ' + JSON.stringify(c) + ' → allow (sin redirección real)', function () { esperar(LISTA, c, 'allow'); });
});

process.stdout.write('\n');
if (ko > 0) { process.stdout.write('[FAIL] ' + ko + ' fallos:\n'); fallos.forEach(function (f) { process.stdout.write('  - ' + f + '\n'); }); }
process.stdout.write('Resultado: ' + ok + '/' + run + ' pasan; ' + nv + ' comprobaciones [no verificado] (solo «nunca allow»)' + (ko ? ', ' + ko + ' FALLAN' : '') + '\n');
process.exit(ko > 0 ? 1 : 0);
