---
description: MCP rules for when to use mais and playwright MCP tools instead of classic tools, error fallback, memory boundary, and the RAG-first protocol
---
# MCP Rules -- MAIS+ v10.3.2

## Scope
Applies when `mcp__mais__*` tools are available (visible in deferred tools list).
If unavailable: fall back to classic Bash/Read equivalents without error.

---

## Triggering Matrix

| WHEN you need to... | USE (MCP) | NOT (classic) |
|---|---|---|
| Buscar en memoria (agentMemory/frameworkMemory/maisMemory) | `mcp__mais__mais_memory_search` | `Bash(node tfidf-search.js ...)` |
| Escribir entrada en memoria | `mcp__mais__mais_memory_write` | `Bash(node memory-bank-writer.js ...)` |
| Verificar salud del framework | `mcp__mais__mais_health_check` | `Bash(node framework-health.js ...)` |
| Release gate pre-deploy | `mcp__mais__mais_release_gate` | `Bash(node release-gate.js ...)` |
| Buscar modulos/archivos por contexto | `mcp__mais__mais_context_search` | `Glob + Grep` en cascada |
| Leer/escribir estado de comandos | `mcp__mais__mais_state_sync` | `Read/Write(state-sync.js output)` |
| Leer settings (con secrets redactados) | `mcp__mais__mais_settings` | `Read(settings.local.json)` |
| Buscar agentes o escalation paths | `mcp__mais__mais_agent_lookup` | `Read(agents.json) + Read(escalation-matrix.json)` |
| Consultar RAG registrado via YAML traversal | `mcp__mais__mais_rag_query` | `/mais-rag-use skill (agentic F0-F4 when MCP findings empty)` — condicion: `mais_rag.registrations.length > 0` |

---

## Priority Rule
```
IF mcp__mais__* tool covers the operation:
  ALWAYS use MCP tool (1 call vs 2-3 classic calls)
  NEVER duplicate with equivalent Bash/Read afterward
  MCP response is authoritative -- no secondary verification needed
```

**Session Start**: auto-connect via `~/.claude.json`. Sin setup. Verificar: `mcp__mais__*` visible en deferred list.

## Error Handling
- MCP_ERR_006 (timeout): retry once, then fall back to classic tool.
- MCP_ERR_003 (adapter): report error, fall back to classic tool, do NOT retry loop.
- Rate limit (MCP-SEQ-001): 25 calls/session max per tool.

---

## Playwright MCP Tool Usage

| WHEN you need to... | USE (MCP) | NOT (classic) |
|---|---|---|
| Navegar a una URL / smoke test | `mcp__playwright__browser_navigate` | `Bash(curl ...)` |
| Capturar screenshot como evidencia | `mcp__playwright__browser_take_screenshot` | describirlo sin evidencia |
| Snapshot accesibilidad (ARIA tree) | `mcp__playwright__browser_snapshot` | axe-core manual |
| Clicks, fill, interaccion UI | `browser_click`, `browser_fill_form`, `browser_type` | instrucciones manuales |
| Verificar mensajes consola / errores JS | `mcp__playwright__browser_console_messages` | `Bash(grep logs ...)` |
| E2E path completo | secuencia navigate + interact + screenshot | Bash scripts |

```
Playwright MCP: usar SIEMPRE para MVP+ scope y superior cuando se requiere
evidencia visual, a11y audit, o smoke test pre-deploy. No requiere setup
adicional -- browser_install si es primera vez en el entorno.
```

---

## MCP vs Classic — Boundary explicito

| Sistema | Herramienta | Regla |
|---|---|---|
| MAIS+ three-tier (agent/framework/mais Memory) | `mais_memory_write` / `mais_memory_search` | MCP obligatorio |
| Auto-memory Claude (`~/.claude/projects/.../memory/*.md`) | Write / Edit | Clasico — NO via MCP |
| Agentes con `memory: project` (Challenger/Masters/Diamonds) | Write / Edit | frontmatter inyecta contexto automatico — MCP NO interviene, Write/Edit para guardado |
| Lectura directa de archivo concreto | Read | Clasico — search MCP es semantico, no lookup |

## Implicit RAG Trigger (RAG-FIRST Protocol)

```
IF mais_rag.registrations.length > 0
AND user query requires project-specific knowledge
   (source code | config | component behaviour | file location | architecture)
THEN:
  STEP 1: mcp__mais__mais_rag_query(query)  -- BEFORE Glob/Grep or memory
  STEP 2: findings > 0  -> use findings to answer
  STEP 3: findings = 0  -> invoke /mais-rag-use (agentic fallback)
NEVER answer from memory alone when RAG is registered and query is project-specific.
```

## RAG Query -- Dual Path

| Path | Tool | Latency | Token Cost | Precision |
|---|---|---|---|---|
| Fast lookup | `mcp__mais__mais_rag_query` | ~200-500ms | 0 (no agents) | Medium (YAML summaries) |
| Agentic deep | `/mais-rag-use` skill | ~30-60s | High (3-5 agents) | High (source-validated) |

Fallback rule: `findings.length === 0` from MCP -> agent invokes `/mais-rag-use`.
MCP returns `staleDomains` in meta -> agent may invoke `/mais-rag-health` if needed.

## Benchmark Evidence
Verified 2026-03-25: 13 classic tool calls -> 5 MCP calls for 5 standard scenarios.
62% reduction. Grade S. Report: `.claude/core/software/MaisMcp/benchmark/reports/`

---
*MAIS+ Framework v10.3.2 | MCP Rules | Verified: 2026-03-27*
