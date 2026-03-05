# Shared Runtime Checks — MAIS+ Agent Hierarchy v2.1

## Context Pressure Checks (por tier)
- Challenger: cada ~20K tokens consumidos
- Master: cada ~15K tokens
- Diamond: cada ~10K tokens
- Emerald: N/A (tarea corta)

## Pressure Response
- >80% del budget: trigger memory-save, comprimir contexto no esencial, purgar outputs intermedios
- >95% del budget: pausar ejecucion, escribir handoff state, escalar nivel superior
- Handoff format: {last_task, pending_tasks[], agents_state[], critical_decisions[], open_blockers[]}

## Scope Drift Detection
- Si el trabajo se expande fuera del scope original: ALERT inmediata
- Emerald: escalar a Diamond si detecta necesidad de modificar archivos no asignados
- Diamond: escalar a Master si scope creep detectado

## Cost Estimate Update
- Recalcular estimado al 50% y 80% de completitud
- Si estimado excede 300% del original: trigger ESCALATE a nivel superior

## Loop Detection
- Si el agente repite el mismo paso 2+ veces sin progreso: escalar
- Emerald: escalar a Diamond. Diamond: escalar a Master. Master: escalar a Vicente.

---
*MAIS+ Framework v2.1 | Shared Runtime Checks*
