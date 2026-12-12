---
name: mais-context
description: "Mantenimiento de los ficheros de memoria MAIS+ (.claude/Memory/*.json): estado, compactado de deltas, reindexado y busqueda TF-IDF con mws.js. No actua sobre la ventana de contexto de la conversacion; para eso usa /compact."
---

# mais-context — Gestión de Contexto MAIS+

Administra el ciclo de vida del contexto MAIS+: búsqueda TF-IDF, compactado de deltas y reconstrucción de índice. Fachada unificada vía `mws.js`.

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | Comando (status/search/compact/reindex) + query opcional |
| **Outputs** | JSON estructurado (compact/reindex) o texto formateado (status/search) |
| **Quality Gates** | Scripts presentes, index fresco (<24h), exit code 0 |
| **Error Codes** | CTX-NO-INDEX, CTX-SEARCH-EMPTY, CTX-COMPACT-FAIL |

## Comandos

### `/mais-context status`
Estado general: validez de archivos, número de entradas, índice TF-IDF.

```bash
node .claude/core/scripts/preflight/mws.js --status
```

Output (texto):
```
Status: OK | DEGRADED
Files:
  [OK|FAIL] frameworkMemory.json
  [OK|FAIL] maisMemory.json
  [OK|FAIL] agentMemory.json (N entries)
Search Index (TF-IDF):
  Status: Indexed (N docs, M terms) | Not built
```

Exit 0 = OK, Exit 1 = DEGRADED. DEGRADED no bloquea operaciones — indica que un archivo tiene un campo faltante.

---

### `/mais-context search <query> [--type=agent|framework|mais]`
Búsqueda semántica TF-IDF sobre entradas de memoria. Si retorna 0 resultados inesperadamente, ejecutar `reindex` primero.

```bash
# Via fachada:
node .claude/core/scripts/preflight/mws.js --search="<query>" [--type=agent|framework|mais]

# Direct:
node .claude/core/scripts/context/tfidf-search.js "<query>" [--type=agent|framework|mais]
```

Output (texto):
```
=== TF-IDF SEARCH RESULTS ===
Query: "auth"
Found: 3 results
[1] entry-id (agent) - score: 0.87
    Excerpt: ...
```

---

### `/mais-context compact`
Compacta deltas JSONL pendientes en los archivos de memoria canonicos.

```bash
# Via fachada:
node .claude/core/scripts/preflight/mws.js --compact

# Direct:
node .claude/core/scripts/memory/incremental-updater.js compact --force
```

Output JSON:
```json
{ "success": true, "compacted": 1, "by_type": { "agent": { "count": 1, "status": "ok" } } }
```

---

### `/mais-context reindex`
Reconstruye el índice TF-IDF desde los archivos de memoria actuales. Ejecutar tras `compact` o cuando `search` retorne 0 resultados inesperadamente.

```bash
# Via fachada:
node .claude/core/scripts/preflight/mws.js --index

# Direct:
node .claude/core/scripts/context/tfidf-search.js --index
```

Output (texto):
```
=== TF-IDF INDEX BUILD ===
Loaded 22 entries
Computed 29 terms
Index saved to .claude/Framework/cache/tfidf-index.json
```

---

## Codigos de Error

| Codigo | Causa | Accion |
|--------|-------|--------|
| CTX-NO-INDEX | tfidf-index.json ausente o corrupto | Ejecutar `reindex` |
| CTX-SEARCH-EMPTY | 0 resultados cuando deberían existir | Ejecutar `reindex` primero |
| CTX-COMPACT-FAIL | incremental-updater.js exit != 0 | Verificar integridad de archivos JSONL |

## Integracion de Scripts

| Script | Flags | Proposito |
|--------|-------|-----------|
| `preflight/mws.js` | `--status / --compact / --index / --search=` | Fachada unificada (recomendado) |
| `context/tfidf-search.js` | `<query> / --index / --status` | C3 - Busqueda TF-IDF + reindex |
| `memory/incremental-updater.js` | `compact --force / status / pending` | C2 - Gestion deltas JSONL |

## Automatizacion (SessionEnd)

El hook SessionEnd ejecuta secuencialmente:

```bash
node .claude/core/scripts/memory/incremental-updater.js compact --force
node .claude/core/scripts/context/tfidf-search.js --index
```

Invocacion manual recomendada: `search` para recuperar conocimiento especifico. El tamano de la memoria lo acotan solos los escritores (compactacion FIFO a los ficheros LD).

## Ejemplos

```
/mais-context status
/mais-context search "autenticacion JWT"
/mais-context search "framework" --type=agent
/mais-context compact
/mais-context reindex
```

---
*mais-context skill v1.2 | mws.js facade + tfidf-search.js / incremental-updater.js*
