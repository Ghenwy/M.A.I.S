# MaisMcp -- MAIS+ Framework MCP Server

MCP server nativo Claude Code para MAIS+. 9 tools, arquitectura hexagonal, ATDD.

---

## Instalacion (primera vez o tras clonar)

```bash
node .claude/core/scripts/setup/mcp-setup.js --install
```

Reiniciar Claude Code. Las tools estaran disponibles como `mcp__mais__*` en todas las sesiones.

### Que hace el instalador

1. Genera `~/.mais/mcp/server.js` — wrapper global de auto-discovery.
2. Registra la entry `mais` en `~/.claude.json` apuntando a ese wrapper.
3. El wrapper se carga en CADA sesion de Claude Code, independientemente del `cwd`.

---

## Onboarding para nuevos miembros del equipo

```bash
# 1. Clonar el repo (bajo ~/projects/ si se va a usar tambien desde otros proyectos)
git clone <repo-url> ~/projects/M.A.I.S

# 2. Instalar el wrapper global (una sola vez)
cd ~/projects/M.A.I.S
node .claude/core/scripts/setup/mcp-setup.js --install

# 3. Reiniciar Claude Code
# -> mcp__mais__* disponibles en cualquier proyecto
```

---

## Donde clonar el repo

El wrapper descubre M.A.I.S automaticamente en este orden:

| Prioridad | Mecanismo | Ejemplo |
|-----------|-----------|---------|
| 1 | Carpeta donde arranca Claude Code, o cualquiera de sus padres | Abrir Claude Code dentro del clon |
| 2 | `MAIS_PROJECT_ROOT` env var | `export MAIS_PROJECT_ROOT=/ruta/custom` |
| 3 | Ruta estandar `~/projects/M.A.I.S` | Clone directo aqui |
| 4 | Scan de `~/projects/*/` | Cualquier nombre bajo `~/projects/` |

Dentro de un clon de M.A.I.S el servidor es siempre el de ese clon, aunque haya `MAIS_PROJECT_ROOT`:
cada clon sirve su propia memoria e indices.

**Desde otros proyectos** con el repo fuera de `~/projects/` (e.g. `~/trabajo/`, `/opt/code/`): establecer la env var:

```bash
export MAIS_PROJECT_ROOT=/ruta/donde/clonaste
node .claude/core/scripts/setup/mcp-setup.js --install
```

---

## Tools

| Tool | Descripcion |
|------|-------------|
| mais_memory_search | Busca en memoria tri-tier por TF-IDF |
| mais_memory_write | Escribe entrada en memoria del framework |
| mais_health_check | Framework health check (score 0-100) |
| mais_release_gate | Release gate PASS/BLOCK |
| mais_context_search | Busca modulos de contexto cascade |
| mais_state_sync | Lee/escribe estado de ejecucion |
| mais_settings | Configuracion del framework (secrets redactados) |
| mais_agent_lookup | Consulta el indice de agentes (nombre, dominio, tier) |
| mais_rag_query | Fast YAML lookup en RAG indexes registrados |

---

## Benchmark

```bash
node benchmark/report.js
```

Resultado: 62% reduccion de tool calls vs file I/O directo. Grade S.

---

## Eval Loop

```bash
node eval/eval-runner.js --mode=quick
```

---

## Tests

```bash
node --test test/unit/*.test.js
node --test test/integration/*.test.js
node test/smoke/smoke.test.js
```

---

## Rate Limiting (MCP-SEQ-001)

Max 25 tool calls per session. Counter resets on cada `initialize`.
Exceeded calls return MCP_ERR_011 RateLimitError.

## Payload Limits (MCP-LIMIT-001)

Requests > 256 KB rejected (MCP_ERR_008).
Responses > 2048 KB truncated con `_truncated: true`.

## Graceful Shutdown

SIGTERM o SIGINT sets `isShuttingDown = true`.
New tool calls during shutdown return error inmediatamente.
Process exits en 3 segundos.

## Troubleshooting

| Error | Causa | Solucion |
|-------|-------|----------|
| `MAIS_NOT_FOUND` al iniciar Claude Code | Claude Code arranco fuera de un clon y el repo no esta bajo `~/projects/` | Abrir Claude Code dentro del clon o establecer `MAIS_PROJECT_ROOT` |
| `mcp__mais__*` no aparece en deferred tools | Wrapper no instalado o Claude Code no reiniciado | Ejecutar install + reiniciar |
| Tool calls retornan `RAG_NOT_CONFIGURED` | Ningun RAG registrado en `settings.local.json` | Ejecutar `/mais-rag gen` para generar el indice |
