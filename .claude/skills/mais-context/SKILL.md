---
name: mais-context
description: "Estado, busqueda y reindexado de la memoria MAIS+ (.claude/Memory/*.json, archivos *LD incluidos) con mws.js y tfidf-search.js. No actua sobre la ventana de contexto de la conversacion; para eso usa /compact."
---

# mais-context

Consulta la memoria del framework: estado de los ficheros, busqueda TF-IDF y reconstruccion del indice.
Solo lee. Para guardar una leccion, `/mais-learn`. La compactacion no es un paso manual: el escritor
archiva lo mas antiguo en `*LD.json` cuando un nivel se llena, y la busqueda lee tambien esos archivos.

## Contrato

| | |
|---|---|
| Entradas | `status`, `search <consulta> [--type=agent\|framework\|mais]` o `reindex` |
| Salida | texto (status, search, reindex) |
| Errores | `CTX-NO-INDEX` (indice ausente o corrupto: `reindex`), `CTX-SEARCH-EMPTY` (0 resultados donde deberia haberlos: `reindex` y repetir) |

## status

```bash
node .claude/core/scripts/preflight/mws.js --status
```

Lista cada fichero con su numero de entradas y el estado del indice. Sale con 0 (OK) o 1 (DEGRADED: falta
un fichero o un campo; no bloquea nada).

## search

```bash
node .claude/core/scripts/context/tfidf-search.js "<consulta>" [--type=agent|framework|mais]
```

Cada resultado lleva id, nivel y puntuacion; los que vienen del archivo dicen `archived`. Si la memoria
cambio despues de construir el indice, el script lo reconstruye solo. Desde un cliente MCP, la misma
busqueda es `mais_memory_search`.

## reindex

```bash
node .claude/core/scripts/context/tfidf-search.js --index
```

Reconstruye `.claude/Framework/cache/tfidf-index.json` desde los ficheros vivos y los archivos. El hook
`SessionEnd` ya lo hace al cerrar cada sesion; a mano solo hace falta tras `CTX-SEARCH-EMPTY`.

## Ejemplos

```
/mais-context status
/mais-context search "autenticacion JWT"
/mais-context search "logger" --type=framework
/mais-context reindex
```
