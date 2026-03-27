# MaisMcp -- MAIS+ Framework MCP Server

MCP server nativo Claude Code para MAIS+ v10.3.2. 9 tools, arquitectura hexagonal, ATDD.

## Quick Start

Instalar:

```
node scripts/register.js
```

Reiniciar Claude Code. Las tools estaran disponibles como mcp__mais__*.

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
| mais_agent_lookup | Consulta agentes y escalation paths |
| mais_rag_query | Fast YAML lookup en RAG indexes registrados |

## Benchmark

```
node benchmark/report.js
```

Resultado: 62% reduccion de tool calls vs file I/O directo. Grade S.

## Eval Loop

```
node eval/eval-runner.js --mode=quick
```

## Tests

```
node --test test/unit/*.test.js
node --test test/integration/*.test.js
node test/smoke/smoke.test.js
```

## Rate Limiting (MCP-SEQ-001)

Max 25 tool calls per session. Counter resets on each `initialize` message.
Exceeded calls return MCP_ERR_011 RateLimitError.

## Payload Limits (MCP-LIMIT-001)

Requests > 256 KB rejected (MCP_ERR_008).
Responses > 2048 KB truncated with `_truncated: true` field.

## Graceful Shutdown

SIGTERM or SIGINT sets `isShuttingDown = true`.
New tool calls during shutdown return an error immediately.
Process exits within 3 seconds.
