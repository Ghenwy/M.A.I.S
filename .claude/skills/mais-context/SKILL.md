---
name: mais-context
description: "MAIS+ Context Manager — ALWAYS use for ALL context and memory management. Claude cannot execute context operations without this skill's scripts (mws.js, compressor.js, tfidf-search.js, incremental-updater.js). NEVER skip and use Read/Glob/Bash directly — the skill orchestrates compression, TF-IDF search, delta compaction, and index rebuild through validated pipelines. MUST invoke for: context health/status, compress when saturated, TF-IDF memory search (agentMemory/frameworkMemory/maisMemory), compact JSONL deltas, rebuild index. Commands: status, compress, search, compact, reindex via mws.js. Trigger ES: gestion de contexto, comprimir contexto, contexto lleno, contexto saturado, memoria saturada, salud del contexto, buscar en memoria, compactar deltas, reconstruir indice. Trigger EN: context management, compress context, memory compression, context health, context bloat, memory search, compact memory, TF-IDF index, rebuild index, context cleanup."
---

# mais-context — Gestión de Contexto MAIS+

Administra el ciclo de vida del contexto MAIS+: compresión, búsqueda TF-IDF, compactado de deltas y reconstrucción de índice. Fachada unificada vía `mws.js`.

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | Comando (status/compress/search/compact/reindex) + query opcional |
| **Outputs** | JSON estructurado (compress/compact/reindex) o texto formateado (status/search) |
| **Quality Gates** | Scripts presentes, index fresco (<24h), exit code 0 |
| **Error Codes** | CTX-NO-INDEX, CTX-COMPRESS-FAIL, CTX-SEARCH-EMPTY, CTX-COMPACT-FAIL |

## Comandos

### `/mais-context status`
Estado general: validez de archivos, stats de compresión, índice TF-IDF.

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
Compression Stats:
  agentMemory.json: N/M compressed (X%)
Search Index (TF-IDF):
  Status: Indexed (N docs, M terms) | Not built
```

Exit 0 = OK, Exit 1 = DEGRADED. DEGRADED no bloquea operaciones — indica que un archivo tiene un campo faltante.

---

### `/mais-context compress [--dry-run] [--stats]`
Compresión por ventana deslizante. Usar cuando el contexto se siente saturado o `status` muestra 0% compresión en archivos con muchas entradas.

```bash
# Via fachada (recomendado):
node .claude/core/scripts/preflight/mws.js --compress

# Direct (con opciones):
node .claude/core/scripts/context/compressor.js --all [--dry-run] [--stats]
```

Output JSON (`--dry-run`):
```json
{
  "dry_run": true,
  "files_processed": [
    { "file": "agentMemory.json", "before": 19, "after": 19,
      "stats": { "total": 0, "compressed": 0, "kept_full": 0 } }
  ]
}
```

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
| CTX-COMPRESS-FAIL | compressor.js exit != 0 | Verificar permisos en `.claude/Memory/` |
| CTX-SEARCH-EMPTY | 0 resultados cuando deberían existir | Ejecutar `reindex` primero |
| CTX-COMPACT-FAIL | incremental-updater.js exit != 0 | Verificar integridad de archivos JSONL |

## Integracion de Scripts

| Script | Flags | Proposito |
|--------|-------|-----------|
| `preflight/mws.js` | `--status / --compress / --compact / --index / --search=` | Fachada unificada (recomendado) |
| `context/compressor.js` | `--all [--dry-run] [--stats]` | C1 - Compresion ventana deslizante |
| `context/tfidf-search.js` | `<query> / --index / --status` | C3 - Busqueda TF-IDF + reindex |
| `memory/incremental-updater.js` | `compact --force / status / pending` | C2 - Gestion deltas JSONL |

## Automatizacion (SessionEnd)

El hook SessionEnd ejecuta secuencialmente:

```bash
node .claude/core/scripts/memory/incremental-updater.js compact --force
node .claude/core/scripts/context/tfidf-search.js --index
```

Invocacion manual recomendada: `compress` cuando el contexto se siente saturado / `search` para recuperar conocimiento especifico.

## Ejemplos

```
/mais-context status
/mais-context compress --dry-run
/mais-context compress
/mais-context search "autenticacion JWT"
/mais-context search "framework" --type=agent
/mais-context compact
/mais-context reindex
```

---
*mais-context skill v1.1 | mws.js facade + compressor.js / tfidf-search.js / incremental-updater.js*
