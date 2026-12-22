---
name: mais-learn
description: "Guarda en la memoria del framework las lecciones de la sesion (decisiones, soluciones, errores a evitar) como entradas K/P/N sin duplicados. Usar cuando pidan guardar lo aprendido o recordar algo, o al cerrar una sesion con correcciones."
---

# mais-learn

Convierte lo aprendido en una sesion en lecciones de memoria. Una leccion es un **disparador** (cuando
aplica) y una **regla** (que hacer). Las escribe un solo escritor, que rechaza lo flojo y no duplica.

## Contrato

| | |
|---|---|
| Entradas | la sesion actual (o un `.jsonl` concreto) y, si el usuario la dicta, la leccion exacta |
| Salida | ids escritos (`K-`, `P-`, `N-`), duplicados con el id que ya existia y rechazados con su motivo |
| Resultado | `OK` (al menos una escrita o todas ya estaban), `NOTHING` (ninguna leccion que guardar), `FAIL` (el escritor dio `error`) |
| No hace | escribir `agentMemory.json` (eso lo hace el hook `SubagentStop`) ni editar los JSON a mano |

## Donde va cada leccion

| Tipo | Fichero | Cuando |
|------|---------|--------|
| `K-` conocimiento | `frameworkMemory.json` | una decision de arquitectura, una solucion, un dato del entorno que habra que volver a saber |
| `P-` positivo | `maisMemory.json` | una forma de trabajar que el usuario aprobo |
| `N-` negativo | `maisMemory.json` | un error a no repetir o una correccion del usuario |

Secciones de `maisMemory` (`--section`): `identity`, `framework`, `technical`, `language`, `legacy`.
`identity` y `language` no se compactan nunca.

## Paso 1. Candidatos (opcional)

Si la leccion no la ha dictado el usuario, saca candidatos de la sesion:

```bash
node .claude/core/scripts/operativa/session-analyzer.js [sesion.jsonl] [fichero-o-carpeta-de-salida]
```

Sin ruta busca la sesion mas reciente en `~/.claude/projects/<slug>/`, donde `<slug>` es la ruta del
proyecto con cada caracter no alfanumerico cambiado por `-`. Imprime una linea JSON
(`{"status":"ok","output_path":...,"stats":...}`) y deja el analisis en `output_path`.

Los hallazgos son coincidencias de palabras (`matched_text`, `content_preview`, `confidence`), no
lecciones. Lee cada uno y quedate solo con los que dicen algo que cambie como trabajar la proxima vez.
Un "perfecto" suelto o un error ya resuelto sin causa clara no son lecciones.

## Paso 2. Redactar

Por cada leccion:
- **disparador**: la situacion, 3 caracteres o mas. Ej: `logging in core scripts`.
- **regla**: la accion, 15 caracteres o mas y distinta del disparador. Ej: `Never use console.log in core; use the pino logger`.
- **detalles** (opcional): de donde sale, se corta a 200 caracteres.

## Paso 3. Escribir

```bash
node .claude/core/scripts/operativa/memory-bank-writer.js --framework "" "<disparador>" "<regla>" "" "<detalles>"
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type positive [--section <s>] "" "<disparador>" "<regla>" "" "<detalles>"
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type negative [--section <s>] "" "<disparador>" "<regla>" "" "<detalles>"
```

Cada llamada imprime una linea JSON:

| `status` | Exit | Significa |
|----------|------|-----------|
| `written` | 0 | escrita; trae `entry_id` o `pattern_id` |
| `duplicate` | 0 | el mismo disparador y la misma regla ya estaban (vivos o archivados); trae el id existente |
| `rejected` | 1 | no pasa el minimo (disparador o regla cortos, iguales, o la regla es narracion como "Let me..." o "Summary:"); `reason` dice cual. Reescribela, no la fuerces |
| `error` | 1 | fallo de lectura o escritura; para e informa |

Con el MCP conectado, `mais_memory_write` hace lo mismo (`content` = regla, `trigger`, `context`).

## Limites que mantiene el escritor

- `frameworkMemory`: al pasar de 30 entradas, las mas antiguas se mueven enteras a `frameworkMemoryLD.json`.
- `maisMemory`: al pasar de 60 patrones, los mas antiguos de las secciones compactables van a `maisMemoryLD.json`.
- Lo archivado sigue saliendo en la busqueda (`mais_memory_search` o `node .claude/core/scripts/context/tfidf-search.js "<consulta>"`, con `archived: true`).

## Informe

```
Resultado: OK | NOTHING | FAIL
Escritas: K-000042, N-000008
Duplicadas: P-000003 (ya existia)
Rechazadas: 1 (Decision rule too short: say what to do)
```
