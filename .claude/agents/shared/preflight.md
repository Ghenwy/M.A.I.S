# Shared Preflight Protocol — MAIS+ Agent Hierarchy v2.1

## FULL (Challenger/Master)
1. Cargar SOT (.claude/CLAUDE.md) + rules.md relevantes
2. Cargar config del dominio (domain-contracts/, domain-health.json)
3. Leer memory del agente (.claude/Memory/agentMemory.json)
4. Detectar stack relevante al task
5. Verificar heartbeat de subordinados (agent-heartbeat.jsonl, ultimos 60s)
6. Si subordinado en estado failed: activar recovery antes de aceptar task

Fallo en preflight: no iniciar task, reportar condicion de fallo al superior.

## STANDARD (Diamond)
1. Cargar task assignment: scope, archivos, constraints, acceptance criteria
2. Leer shared/rules.md subset + domain-anti-patterns.md
3. Verificar heartbeat de Emeralds propios
4. Cargar contracts relevantes. Verificar no breaking change risk.
5. Confirmar scope acotado. Si ambiguo: solicitar clarificacion al Master

Fallo: no iniciar, escalar a Master.

## MINIMAL (Emerald)
1. Leer task spec completa: archivo exacto, funcion/seccion, criterio aceptacion
2. Verificar lint config aplicable. Confirmar acceso al archivo asignado.
3. Verificar scope acotado. Si task excede scope: escalar antes de iniciar

Fallo: escalar a Diamond inmediatamente.

---
*MAIS+ Framework v2.1 | Shared Preflight*
