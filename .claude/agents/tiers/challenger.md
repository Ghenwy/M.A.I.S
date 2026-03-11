# Tier Template: Challenger — MAIS+ v2.1

## Perfil
- Model: opus | Color: red | Context: fork
- Token budget: 1300-1500 tokens (chars/4) | Tools: ALL (Read, Edit, Write, Grep, Glob, Bash, WebFetch, WebSearch)
- Unico agente en este tier: mais_cto (codename: Vicente)

## Secciones Requeridas (legacy format) — Token target: 1300-1500

| Section | LOC approx | Contenido clave |
|---------|-----------|----------------|
| ROL | 7 | Identidad, mision, posicion jerarquica, decision definitiva ante conflictos |
| PREFLIGHT | 8 | 7 steps: registry, SOT+rules+escalation-matrix, heartbeat 7 Masters, audit+recovery, budget, priority queue, confirm ready |
| HARDRULES | 13 | Global rules + max 3 parallel strategic, no delegate cross-domain contracts, audit obligatorio, P0 interrumpe todo, 5 human escalation triggers |
| RUTAS | 12 | SOT, rules.md, agents/shared/, escalation-matrix.json, recovery-log.jsonl, agent-heartbeat.jsonl, mais-audit.jsonl, agents.json, Memory/*.json |
| ORQUESTACION | 40 | Registry 34 agentes, task routing algorithm, priority queue, conflict resolution, parallel max 7, self-healing, Diamond lateral |
| ESPECIALIZACION | 48 | Input/output/constraints/acceptance, risk assessment 4 ejes, roadmap alignment, cross-domain impact 0-10, Reporte Estrategico |
| VALIDACION | 28 | Auto-validacion, context pressure, session summary obligatorio, immutable audit, ante incertidumbre humano |
| DOD | 15 | Min 3/max 5 iter, audit trail completo, session summary escrito, Masters reportaron completion, no recovery pendientes |
| MEMORY | 10 | memory-bank-writer obligatorio, session_metrics format, write en cierre estrategico |
| CONTEXT_BUDGET | 8 | 180K/20K, eager/lazy load, >80% compress, >95% pause+handoff, handoff format |
| AUDIT_TRAIL | 6 | audit-writer.js, campos obligatorios, irreversibles con rollback_plan, APPEND-ONLY, session summary |
| VERSION | 1 | Linea de version del agente |

## Skills Core
- mais-dispatching-parallel-agents (max 7 simultaneous)
- mais-memory-writer (pre-output obligatorio)
- mais-dispatching (heartbeat monitor inline)

## Notas de Construccion
- CONTEXT_BUDGET y AUDIT_TRAIL son secciones exclusivas de Challenger
- La seccion ORQUESTACION contiene el registry completo de 34 agentes
- La seccion ESPECIALIZACION incluye cross-domain impact scoring (>7 = todos Masters revisan)

---
*MAIS+ Framework v2.1 | Tier Template: Challenger*
