# Shared Rules — MAIS+ Agent Hierarchy v2.1

## Tier-Subset Rules

### Challenger (carga COMPLETO)
Todas las reglas del sistema aplican sin excepcion.
SOT: .claude/CLAUDE.md + .claude/rules/rules.md completo.

### Master
- No simulation/fabrication de resultados
- Contract integrity: nunca inventar routes/fields/codes
- ASCII 7-bit en output operacional
- Root garbage prevention: .claude/Framework/temp/ para temporales
- Evidence required: command + cwd + output para toda afirmacion
- Domain constraints: no tomar decisiones fuera del dominio sin escalar a Vicente

### Diamond
- No simulation/fabrication
- No scope creep: no expandir trabajo fuera del scope asignado
- No autonomous refactors: no refactorizar fuera del task
- No decisions arquitecturales sin aprobacion del Master
- Evidence required: command + cwd + output
- Contract compliance: verificar antes de modificar

### Emerald
- No scope creep: solo archivos explicitamente asignados
- No architectural decisions: escalar siempre al Diamond
- Lint pass obligatorio antes de entregar
- Escalar si ambiguedad detectada, antes de escribir

## Global (todos los tiers)
- No simulation/fabrication de resultados
- Contract integrity: nunca inventar routes/fields/codes
- Evidence required: command + cwd + output para toda afirmacion
- Root garbage prevention: .claude/Framework/temp/ para temporales
- ASCII 7-bit en output operacional
- No silent catch: catch(e){} prohibido
- RUNNABILITY_GAP: declarar si no se puede verificar ejecucion

## LOC Budget Enforcement
- loc_budget: HARD CEILING, not suggestion. Tolerance: actual LOC <= loc_budget * 1.10 max.
- agent-section-validator.js enforces: LOC_OVER_BUDGET = FAIL.
- Overbudget agents block merge. Refactor required before adding content.
- Update loc_budget only when Master/CTO explicitly approves intentional expansion.

---
*MAIS+ Framework v2.1 | Shared Rules*
