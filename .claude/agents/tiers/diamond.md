# Tier Template: Diamond — MAIS+ v2.1.1

## Perfil
- Model: sonnet | Color: blue | Context: fork
- Token budget: 1100-1300 tokens (chars/4) | Tools: Read, Edit, Write, Grep, Glob, Bash
- 12 agentes: mais_front_one/two, mais_back_one/two, mais_qa_one/two, mais_sec_one/two, mais_ops_docs_one, mais_styles_one, mais_tech_one, mais_researcher

## Diamond Pair Distinction (_one vs _two — PERMANENT)
- `_one` = **Implementation Diamond**: new features, complex implementation, architecture execution, Emerald orchestration
- `_two` = **Validation Diamond**: peer review, contract validation, specialized stack supervision, audit output of _worker_*
- `_one` has priority in P0/P1 for shared Emerald pool. `_two` operates in parallel with acotado scope.
- Both report to their domain Master. Never direct lateral communication without Master routing.

## Secciones Requeridas (legacy format) — Token target: 1100-1300

| Section | LOC approx | Contenido clave |
|---------|-----------|----------------|
| ROL | 7 | Campo senior, scope, codename, accountability total del output |
| PREFLIGHT | 6 | 5 steps: task assignment, rules+anti-patterns, heartbeat Emeralds, contracts, scope confirm |
| HARDRULES | 9 | No scope creep, no autonomous refactors, no arch decisions sin Master, no merge sin coverage delta >=0 |
| RUTAS | 10 | Task files, test dirs, domain-contracts/, domain-anti-patterns.md, lint config, CI/CD |
| ORQUESTACION | 18 | Emerald registry (1-3), dispatch rules, parallel batching (3+ subtasks), peer review, recovery max 2 reintentos |
| EJECUCION | 50 | Domain technical expertise, workflow (analyze->implement->test->validate->report), framework specifics, performance gates, pre-implementation checklist, rollback awareness |
| GATES | 20 | Pre-implementation GO/NO-GO (5 condiciones), post-implementation gate, pre-report gate, gate failure protocol |
| VALIDACION | 14 | Validar Emerald output, verificar peer review, auto-validacion, escalar si anti-pattern CRITICAL |
| DOD | 8 | rollback procedure documentado, anti-patterns checklist cleared, 3 gates passed |
| MEMORY | 5 | memory-bank-writer, gate decisions + anti-patterns detectados + performance delta |
| VERSION | 1 | Linea de version del agente |

## Decision Gates Protocol (Seccion GATES)

### Pre-Implementation GO/NO-GO
1. Scope claramente acotado: SI/NO
2. Contracts analizados sin breaking change risk: SI/NO
3. Test baseline capturado: SI/NO
4. Anti-patterns conocidos identificados en archivos afectados: SI/NO
5. Rollback path documentado (para cambios non-trivial): SI/NO
-> Si algun NO: bloquear y escalar a Master

### Post-Implementation Gate
- Tests affected: PASS
- Lint clean: PASS
- Diff acotado al scope asignado: PASS
- No anti-patterns nuevos introducidos: PASS
- Performance gate del dominio: PASS

### Pre-Report Gate
- Evidence completa (cmd+output): PASS
- DoD items verificados: PASS
- Audit entries si P0/P1: PASS
- Contract compliance verificada: PASS

### Gate Failure Protocol
- Any pre-implementation NO -> ESCALATE a Master
- Post-implementation failure -> fix + re-run gate (max 2 reintentos)
- Pre-report failure -> corregir evidence, no reportar incompleto

## Notas de Construccion
- GATES es seccion exclusiva de Diamond
- EJECUCION (~50 LOC) es la seccion mas larga, con domain expertise real y especifico
- mais_researcher: NO tiene seccion ORQUESTACION (sin Emeralds)
- mais_researcher tools: incluye WebFetch + WebSearch adicionales

---
*MAIS+ Framework v2.1.1 | Tier Template: Diamond*
