# Shared Rules — MAIS+ Agent Hierarchy v2.1

## Tier-Subset Rules

### Challenger (carga COMPLETO)
Todas las reglas del sistema aplican sin excepcion.
SOT: .claude/CLAUDE.md + .claude/rules/rules.md completo.

### Master
- Inherits Global critical rules below.
- Domain constraints: no tomar decisiones fuera del dominio sin escalar a Vicente

### Diamond
- Inherits Global critical rules below.
- No scope creep: no expandir trabajo fuera del scope asignado
- No autonomous refactors: no refactorizar fuera del task
- No decisions arquitecturales sin aprobacion del Master
- Contract compliance: verificar antes de modificar

### Emerald
- Inherits Global critical rules below.
- No scope creep: solo archivos explicitamente asignados
- No architectural decisions: escalar siempre al Diamond
- Lint pass obligatorio antes de entregar
- Escalar si ambiguedad detectada, antes de escribir

## Global (todos los tiers)
- Never simulate results. If you cannot execute/verify, declare `RUNNABILITY_GAP` and DO NOT mark OK/READY.
- Never claim "production/enterprise ready" without executable evidence (commands + output + verifiable paths).
- **In specs** (agents/commands/skills): keep output/snippets in ASCII 7-bit (PowerShell/Windows compatibility).
- **In rules** (`.claude/rules/*.md`): ASCII 7-bit (no accents/Unicode).
- Contract integrity: nunca inventar routes/fields/codes.
- Root garbage prevention: `.claude/Framework/temp/` para temporales.
- No silent catch: `catch(e){}` prohibido.

## LOC Budget Enforcement
- loc_budget: HARD CEILING, not suggestion. Tolerance: actual LOC <= loc_budget * 1.10 max.
- agent-section-validator.js enforces: LOC_OVER_BUDGET = FAIL.
- Overbudget agents block merge. Refactor required before adding content.
- Update loc_budget only when Master/CTO explicitly approves intentional expansion.

---
*MAIS+ Framework v2.1 | Shared Rules*
