#!/usr/bin/env node
/**
 * Paquete 0.1 · Test de contrato de la plantilla (brief 0.1.md:10-11).
 *
 * Lee `.claude/settings.template.json` y exige que `.permissions` (lo que da
 * `jq '.permissions'`) coincida exactamente con la lista aprobada, guardada en
 * `fixtures/permisos-0.1-r7.json` (0.1-lista-permisos.md r7, documento 55f4f9719a10, bloque §2 781010a73df2),
 * y que existan las claves `deny` y `ask`.
 *
 * Estado: queda EN ROJO hasta que Cris autorice aplicar la lista a la plantilla
 * (parche listo en la evidencia de la rama). No toca `secrets` (paquete 0.2).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '../../../../');
const PLANTILLA = path.join(RAIZ, '.claude/settings.template.json');
const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'permisos-0.1-r7.json'), 'utf8'));

let run = 0, ok = 0, ko = 0;
function test(nombre, fn) {
  run++;
  try { fn(); ok++; process.stdout.write('  [PASS] ' + nombre + '\n'); }
  catch (e) { ko++; process.stdout.write('  [FAIL] ' + nombre + ': ' + e.message + '\n'); }
}
function assert(c, m) { if (!c) throw new Error(m || 'aserción fallida'); }

process.stdout.write('\n[0.1] Contrato de .claude/settings.template.json frente a la lista r7 (bloque §2 781010a73df2)\n');
const plantilla = JSON.parse(fs.readFileSync(PLANTILLA, 'utf8'));
const p = plantilla.permissions || {};

test('la plantilla tiene las claves deny y ask', function () {
  assert(Array.isArray(p.deny), 'falta permissions.deny');
  assert(Array.isArray(p.ask), 'falta permissions.ask');
});
['allow', 'deny', 'ask'].forEach(function (k) {
  test('permissions.' + k + ' coincide con la lista aprobada (mismo orden)', function () {
    const a = JSON.stringify(p[k]);
    const b = JSON.stringify(FIXTURE.permissions[k]);
    assert(a === b, 'difiere:\n      plantilla: ' + a + '\n      aprobada:  ' + b);
  });
});
test('permissions coincide exactamente con el bloque aprobado (jq \'.permissions\')', function () {
  assert(JSON.stringify(p) === JSON.stringify(FIXTURE.permissions), 'el objeto permissions no es idéntico al aprobado');
});
test('permissions no incluye secrets (0.2 queda fuera de 0.1)', function () {
  // 0.1 no cambia `secrets` (eso es 0.2): solo se comprueba que permissions no lo contiene.
  assert(!Object.prototype.hasOwnProperty.call(p, 'secrets'), 'permissions contiene secrets');
});

process.stdout.write('\nResultado: ' + ok + '/' + run + ' pasan' + (ko ? ', ' + ko + ' FALLAN' : '') + '\n');
process.exit(ko > 0 ? 1 : 0);
