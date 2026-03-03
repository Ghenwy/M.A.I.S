# Shared Memory Save Protocol — MAIS+ Agent Hierarchy v2.1

## Trigger
PRE-OUTPUT obligatorio en todos los tiers.
Tool: node .claude/core/scripts/operativa/memory-bank-writer.js

## Campos Comunes (TODOS los tiers)
agent_id, session_id, scope, status (ok|warn|fail), refs[], notes[], timestamp

## Campos Adicionales por Tier

### Challenger
+ session_metrics: {tasks_dispatched, agents_used[], recovery_events[], cost_estimate, blockers[]}

### Master
+ domain_health_delta: {domain, tasks_completed, tasks_failed, avg_exec_time_ms, failure_modes[]}

### Diamond
+ gate_decisions[]: [{gate, result, reason}]
+ performance_delta: {metric, before, after}

### Emerald
WRITE solo si hallazgo relevante: bug pattern nuevo / anti-pattern en codigo / performance anomaly.

## Format
JSONL append-only via memory-bank-writer.js.
DO NOT write: notas triviales, confirmaciones de tareas simples.

---
*MAIS+ Framework v2.1 | Shared Memory Save*
