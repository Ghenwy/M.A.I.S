---
name: mais-rag
description: "Indice YAML del codigo (MaisRag): lo genera a partir de carpetas del repo, lo consulta para localizar ficheros por su resumen y comprueba si se ha quedado viejo. Usar cuando pidan crear, consultar o revisar un indice RAG del proyecto. /mais-rag gen|use|health."
argument-hint: "gen <nombre> <carpeta>... [--output <dir>] | use \"<pregunta>\" [--rag <nombre>] | health [<nombre>]"
---

# mais-rag

Un indice MaisRag son ficheros `_index.yaml`: uno raiz con los dominios y uno por dominio con sus
ficheros (ruta, lineas, importancia, resumen). Los resumenes los escribe un agente que lee el codigo;
todo lo demas (existencia de ficheros, lineas, esquema, escritura, registro) lo hacen scripts.

## Contrato

| | |
|---|---|
| Entrada | Modo `gen`, `use` o `health` y sus argumentos |
| Salida `gen` | `<output>/_index.yaml`, `<output>/<dominio>/_index.yaml`, `<output>/_changelog.yaml` y registro en `.claude/settings.local.json` (`mais_rag.registrations`) |
| Salida `use` | Respuesta con fichero y lineas citados, leidos de verdad |
| Salida `health` | Lista de entradas ORPHAN, STALE o LINE_DRIFT y, si se pide, el indice regenerado |
| Resultado | OK, PARTIAL (hubo ficheros rechazados o dominios sin analizar), FAIL, NOT_RUN |

Todos los comandos se lanzan desde la raiz del repo. `S=.claude/skills/mais-rag/scripts`.
Los scripts devuelven JSON por stdout. Si falta `zod` o `js-yaml`: `pnpm install --frozen-lockfile`.

## gen: generar o ampliar un indice

1. Elegir carpetas. Cada carpeta de primer nivel con codigo es un dominio. Para ver candidatos:
   `node $S/fs-scanner.js <carpeta> 2` (lista de ficheros hasta 2 niveles).
   Salida por defecto: `.claude/Framework/rag/<nombre>` (ignorada por git). Nunca en la raiz del repo.
2. Analizar. Un agente `mais_rag_analyst` por dominio, como maximo 7 a la vez, con la lista de
   ficheros del dominio. Cada uno devuelve solo JSON:

   ```json
   { "name": "changelog-scripts", "source_path": ".claude/core/scripts/changelog",
     "summary": "Que hace el dominio, en una frase.",
     "files": [ { "path": ".claude/core/scripts/changelog/generate.js",
                  "summary": "Que hace el fichero, 8 palabras o mas.",
                  "importance": "critical|high|medium|low",
                  "lines": { "start": 1, "end": 492 },
                  "sections": [ { "name": "main", "lines": { "start": 400, "end": 492 }, "summary": "..." } ],
                  "see_also": [] } ] }
   ```

   `lines`, `sections` y `see_also` son opcionales. Las rutas son relativas a la raiz del repo.
   Un fichero que el agente no pudo leer llega en `skipped: [{ path, reason }]` (build.js ignora ese
   campo): si hay alguno, el resultado es PARTIAL y se dice cuales.
3. Juntar las respuestas en `{ "domains": [ ... ] }` y guardarlo en
   `.claude/Framework/temp/rag-analysis-<nombre>.json`.
4. Escribir el indice:

   ```bash
   node $S/build.js --name <nombre> --output .claude/Framework/rag/<nombre> \
     --analysis .claude/Framework/temp/rag-analysis-<nombre>.json
   ```

   Sale 0 si escribio, 1 si no escribio nada, 2 si el JSON no es valido. `rejected[]` trae lo que no
   entro y por que: `FILE_NOT_FOUND`, `OUTSIDE_PROJECT`, `EMPTY_FILE`, `WEAK_SUMMARY` (menos de 8
   palabras o igual al nombre del fichero). Con rechazados el resultado es PARTIAL: decirlo.
   Repetir el comando con otros dominios amplia el indice: sustituye los dominios con el mismo
   nombre y conserva el resto. `--no-register` escribe sin tocar settings.
5. Comprobar: `node $S/query.cjs "<algo que el indice deba saber>" --rag <nombre>` debe traer
   `findings` y `node $S/health-scanner.js .claude/Framework/rag/<nombre>` debe dar `{"issues":[]}`.

## use: consultar

1. Si la herramienta MCP `mais_rag_query` esta disponible, usarla. Si no:
   `node $S/query.cjs "<pregunta>" [--rag <nombre>]`. Las dos dan lo mismo.
   Sale 1 con `RAG_NOT_CONFIGURED` (no hay indice: ofrecer `gen`) o `RAG_NOT_FOUND`.
   Indices registrados: `node $S/registry.js list`.
2. Leer con Read los ficheros de `findings` en las lineas indicadas. El resumen del indice orienta,
   no es la respuesta: responder solo con lo leido, citando `fichero:linea`.
3. Si `findings` viene vacio: leer `<indice>/_index.yaml`, abrir el `_index.yaml` del dominio que
   encaje y elegir ficheros por su resumen. Si tampoco hay nada, buscar con Grep y decir que el
   indice no lo cubria.
4. Si un fichero citado no existe o `meta.staleDomains` no esta vacio, avisar y proponer `health`.

## health: comprobar que el indice sigue siendo cierto

1. `node $S/health-scanner.js <carpeta del indice>` (la carpeta sale de `registry.js list`).
   Tipos: `ORPHAN` (el fichero ya no existe), `STALE` (cambio despues de `last_verified`),
   `LINE_DRIFT` (el fichero tiene menos lineas que las anotadas).
2. Sin `issues`: OK, terminar.
3. Con `issues`: listar por dominio. Para repararlo, volver a analizar esos dominios (paso 2 de
   `gen`, solo ellos) y lanzar `build.js` con ese analisis: sustituye los dominios afectados.
   Si a un dominio no le queda ningun fichero, quitarlo con `{ "remove": ["<dominio>"] }` en el
   analisis (solo o junto a `domains`): borra su indice y su entrada en el raiz.
4. Volver a pasar el paso 1 y dar el resultado con el numero de incidencias antes y despues.

## Limites

- La busqueda es por palabras (resumen, nombre del fichero y secciones), no semantica: un resumen pobre no se encuentra. Si casa una seccion, el hallazgo trae `section` y sus lineas.
- El indice no se actualiza solo. Tras cambios grandes en una carpeta, `health`.
- `.claude/Framework/` no se versiona: cada copia del repo genera su propio indice.
