'use strict';
// hook.js -- PreToolUse (Bash) de output-filter en modo passthrough.
//
// Paquete 0.3 (CLD-A01, SEG-N01, SEG-N03; Seguridad §8, revision-DT-D-claude-A01-A07.md):
// el hook ya NO autoaprueba ni reescribe comandos. Antes devolvía una decisión de
// permiso «allow» junto con el comando reescrito hacia el filtro de salida, y eso
// saltaba los deny/ask de la lista de permisos. Ahora lee la entrada y responde
// siempre `{}`, de modo que el CLI aplica solo la lista de permisos.
// El filtro de salida (script de ejecución + catalog/) sigue disponible para uso explícito.
// Nunca falla: ante cualquier error responde `{}`.

function main() {
  try {
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', function () {});
    process.stdin.on('end', function () { process.stdout.write('{}'); });
    process.stdin.on('error', function () { process.stdout.write('{}'); });
  } catch (_e) {
    process.stdout.write('{}');
  }
}

main();
