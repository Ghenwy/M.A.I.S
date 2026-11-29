'use strict';
// Modelo del matcher de reglas Bash de Claude Code 2.1.141 (paquete 0.1, solo para tests).
//
// Fuente: informe de QA borradores/qa/verificacion-bash-rules-2.1.141.md
// (sha12 f820487ec1c5; análisis 4006cdedad1b), que cubre SOLO el binario npm
// `832be26e8f15` (claude-agent-sdk-linux-x64@0.2.141). No cubre el binario del
// wheel de Python `6c8818fa2218`. Este modelo NO ejecuta claude ni el binario.
//
// Lo que reproduce (según el informe):
//   be$:  `X:*` → prefijo (legacy); `*` sin escapar → comodín; si no, exacto.
//   Ch6 prefijo: comando === prefijo o empieza por «prefijo + espacio»,
//                insensible a mayúsculas, sin colapsar espacios.
//   Ak comodín: el comando se compara tras colapsar [ \t]+ en un espacio;
//               `*` → `.*`; si hay un solo `*` y el patrón acaba en ` *`, el
//               « .*» final es opcional (casa el comando desnudo); flags «si».
//   Precedencia deny → ask → allow; sin coincidencia → ask (defaultMode default).
//   Compuestos: partición por && || | ; & |& y salto de línea (QQK); deny/ask si
//               cualquier subcomando casa; allow solo si todos son allow.
// Supuestos conservadores [no verificado] en el CLI:
//   - la sustitución de comandos (`…`, $( … )) y los subshells ( … ) nunca se
//     autoaprueban: si no hay deny, la decisión es ask;
//   - SEC-013 (12g, SEC-013-02, SEC-013-04): tampoco se autoaprueba un subcomando
//     con sustitución de procesos <( ) o >( ), con cualquier redirección de salida
//     (un `>` en el texto: >, >>, >|, &>, 1>…), con un retorno de carro \r o con
//     comillas ANSI-C $'…'. Si no hay deny, la decisión es ask (deny se mantiene:
//     `git push > f` sigue en deny);
//   - QA-D14-01: un `>` entre comillas simples o dobles es texto, y se descarta un
//     `>` o `>>` (con 1 o 2 delante opcional) seguido de exactamente /dev/null y de
//     espacio o fin: ninguno de los dos fuerza ask. La regex no está anclada al inicio
//     de palabra, así que también descarta la cola de `3>/dev/null`, `9>/dev/null`,
//     `<>/dev/null` o `\>/dev/null` (dan allow; abren /dev/null o son texto literal,
//     no escriben; QA-SEG2-03). Una comilla sin cerrar se trata como redirección;
//   - QA-SEG2-01 (regla de Seguridad): con una expansión ${…}, $(…) o `…`, comillas
//     ANSI-C $'…' o comillas anidadas (' y " en el mismo subcomando), el seguimiento de
//     comillas del modelo puede desfasarse de bash; entonces cualquier `>` del texto
//     original fuerza ask, aunque el modelo lo crea entre comillas (deny va antes);
//   - QA-SEG2-05: `partir` corta sin mirar las comillas, así que un separador entre
//     comillas a los dos lados de un `>` real (`git log "a;ls ">f ";ls "`) dejaba
//     cada trozo en allow. Dos barreras a la vez, después de deny y ask: (a) la
//     comprobación de redirección de salida se aplica también al comando ENTERO antes
//     de partirlo (una `/dev/null` seguida de ; | & o salto de línea se sigue
//     descartando); (b) un trozo con una comilla sin cerrar nunca se autoaprueba,
//     tenga o no `>`;
//   - no se recortan wrappers (env, command, xargs…): el CLI real podría
//     recortarlos y dar deny; los tests solo exigen «nunca allow» en esos casos.

function contenidoBash(regla) {
  const m = /^Bash\(([\s\S]*)\)$/.exec(regla);
  return m ? m[1] : null;
}

function clasificar(patron) {
  const pre = /^(.+):\*$/.exec(patron);
  if (pre) return { tipo: 'prefijo', prefijo: pre[1] };
  if (/(^|[^\\])\*/.test(patron)) return { tipo: 'comodin', patron: patron };
  return { tipo: 'exacto', comando: patron };
}

function escaparRegex(t) {
  return t.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
}

function casaComodin(patron, comando) {
  let w = escaparRegex(patron).replace(/\*/g, '.*');
  const estrellas = (patron.match(/\*/g) || []).length;
  if (estrellas === 1 && w.endsWith(' .*')) w = w.slice(0, -3) + '( .*)?';
  const normal = comando.replace(/[ \t]+/g, ' ');
  return new RegExp('^' + w + '$', 'si').test(normal);
}

function casaRegla(regla, comando) {
  const patron = contenidoBash(regla);
  if (patron === null) return false;
  const c = clasificar(patron);
  if (c.tipo === 'prefijo') {
    const cmd = comando.toLowerCase();
    const p = c.prefijo.toLowerCase();
    return cmd === p || cmd.startsWith(p + ' ');
  }
  if (c.tipo === 'comodin') return casaComodin(c.patron, comando);
  return comando === c.comando;
}

function partir(comando) {
  return comando.split(/\|&|&&|\|\||\||;|&|\n/).map(function (s) { return s.trim(); }).filter(Boolean);
}

function tieneSustitucion(sub) {
  return sub.indexOf('`') !== -1 || sub.indexOf('$(') !== -1 || /^\(/.test(sub);
}

// QA-D14-01: quita el texto entre comillas ('…' literal; "…" con \ de escape) y las
// redirecciones a /dev/null; fuera de comillas, \x es literal y no abre comillas.
// Con una comilla sin cerrar devuelve null (conservador).
function sinComillasNiDevNull(sub) {
  let fuera = '';
  let i = 0;
  while (i < sub.length) {
    const ch = sub[i];
    if (ch === "'") {
      const fin = sub.indexOf("'", i + 1);
      if (fin === -1) return null;
      fuera += 'Q';   // marcador sin espacio: `>"f" /dev/null` no se une a /dev/null
      i = fin + 1;
    } else if (ch === '"') {
      let j = i + 1;
      while (j < sub.length && sub[j] !== '"') j += (sub[j] === '\\') ? 2 : 1;
      if (j >= sub.length) return null;
      fuera += 'Q';   // marcador sin espacio: `>"f" /dev/null` no se une a /dev/null
      i = j + 1;
    } else if (ch === '\\') {
      fuera += sub.substr(i, 2);   // `\'`, `\"` o `\>` fuera de comillas: literal, no abre comillas
      i += 2;
    } else {
      fuera += ch;
      i++;
    }
  }
  // QA-SEG2-05: en el comando entero, tras /dev/null puede venir un separador.
  return fuera.replace(/[12]?>>?[ \t]*\/dev\/null(?=[ \t;|&\n]|$)/g, ' ');
}

// QA-SEG2-01: construcciones con las que el seguimiento de comillas de
// sinComillasNiDevNull no es fiable frente a bash (comillas que se abren dentro de
// ${…}, $(…) o `…`, $'…' con \' dentro, o ' y " mezcladas).
function comillasNoFiables(sub) {
  return sub.indexOf('${') !== -1 || sub.indexOf('$(') !== -1 || sub.indexOf('`') !== -1 ||
    sub.indexOf("$'") !== -1 || (sub.indexOf("'") !== -1 && sub.indexOf('"') !== -1);
}

// QA-SEG2-05 (b): comilla sin cerrar para el modelo (trozo cortado dentro de comillas).
function comillaSinCerrar(sub) {
  return (sub.indexOf("'") !== -1 || sub.indexOf('"') !== -1) && sinComillasNiDevNull(sub) === null;
}

function redireccionSalida(sub) {
  if (sub.indexOf('>') === -1) return false;
  const resto = sinComillasNiDevNull(sub);
  return resto === null || resto.indexOf('>') !== -1;
}

// SEC-013: construcciones que el modelo nunca autoaprueba ([no verificado] en el CLI).
function noAutoaprobable(sub) {
  return tieneSustitucion(sub) ||
    /[<>]\(/.test(sub) ||          // 12g: sustitución de procesos <( ) y >( )
    (sub.indexOf('>') !== -1 && comillasNoFiables(sub)) ||   // QA-SEG2-01: `>` en texto original
    redireccionSalida(sub) ||       // SEC-013-02 / QA-D14-01: redirección de salida real
    comillaSinCerrar(sub) ||        // QA-SEG2-05 (b): comilla sin cerrar, con o sin `>`
    sub.indexOf('\r') !== -1 ||     // SEC-013-04: retorno de carro
    sub.indexOf("$'") !== -1;       // SEC-013-04: comillas ANSI-C $'…'
}

function decidirSub(permissions, sub) {
  const casa = function (lista) { return (lista || []).some(function (r) { return casaRegla(r, sub); }); };
  if (casa(permissions.deny)) return 'deny';
  if (casa(permissions.ask)) return 'ask';
  if (noAutoaprobable(sub)) return 'ask';
  if (casa(permissions.allow)) return 'allow';
  return 'ask';
}

function decidir(permissions, comando) {
  const subs = partir(comando);
  if (subs.length === 0) return 'ask';
  const ds = subs.map(function (s) { return decidirSub(permissions, s); });
  if (ds.indexOf('deny') !== -1) return 'deny';
  if (ds.indexOf('ask') !== -1) return 'ask';
  if (redireccionSalida(comando)) return 'ask';   // QA-SEG2-05 (a): comando entero, tras deny
  return 'allow';
}

module.exports = { casaRegla: casaRegla, decidir: decidir, partir: partir };
