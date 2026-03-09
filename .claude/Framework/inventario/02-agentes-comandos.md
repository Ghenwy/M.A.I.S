# INVENTARIO MAIS+ FRAMEWORK - Agentes y Comandos

**Fecha**: 2026-03-04
**Version**: v2.1.1

---

## Agentes (34) — Jerarquia v2.1.1

### Challenger (1)

| Agente | Rol | Modelo |
|--------|-----|--------|
| mais_cto | CTO / Vicente — autoridad suprema, orquestacion cross-domain | opus |

### Masters (7)

| Agente | Dominio | Modelo |
|--------|---------|--------|
| mais_front_master | Frontend (SupervisorF) | opus |
| mais_back_master | Backend (SupervisorB) | opus |
| mais_qa_master | QA (SupervisorQ) | opus |
| mais_security_master | Security (SupervisorSec) | opus |
| mais_ops_docs_master | Ops & Docs (SupervisorOD) | opus |
| mais_styles_master | Styles/Design System (SupervisorSty) | opus |
| mais_tech_excell | Technical Excellence (SupervisorTech) | opus |

### Diamonds (12)

| Agente | Dominio | Rol |
|--------|---------|-----|
| mais_front_one | Frontend | Field agent — senior, orchestration capacity |
| mais_front_two | Frontend | Validation agent — SSR/a11y/i18n |
| mais_back_one | Backend | Field agent — senior, orchestration capacity |
| mais_back_two | Backend | Validation agent — event-driven/CQRS/contracts |
| mais_qa_one | QA | Field agent — test strategy, E2E |
| mais_qa_two | QA | Validation — contract/performance testing |
| mais_sec_one | Security | Field agent — OWASP/CVE/secrets |
| mais_sec_two | Security | Parallel security scanning |
| mais_ops_docs_one | Ops & Docs | Runbooks, SLOs, deployments |
| mais_styles_one | Styles | Design tokens, WCAG, dark mode |
| mais_tech_one | Tech Excellence | CCN/LOC audits, ADRs, profiling |
| mais_researcher | Research | Multi-source research, confidence scoring |

### Emeralds (14)

| Agente | Dominio | Especializacion |
|--------|---------|-----------------|
| mais_front_worker_one | Frontend | React/Vue/Angular execution |
| mais_front_worker_two | Frontend | Peer review front_w_1 output |
| mais_front_worker_three | Frontend | Context/reducers/memoization |
| mais_back_worker_one | Backend | Node.js/Express/FastAPI |
| mais_back_worker_two | Backend | Peer review back_w_1 output |
| mais_back_worker_three | Backend | DB queries / ORM optimization |
| mais_qa_worker_one | QA | Unit tests, BDD format |
| mais_qa_worker_two | QA | Peer review qa_w_1 output |
| mais_qa_worker_three | QA | Integration tests |
| mais_sec_worker_one | Security | OWASP scan / secrets detection |
| mais_sec_worker_two | Security | Peer review sec_w_1 / input validation |
| mais_ops_docs_worker_one | Ops & Docs | Runbooks, changelogs, commit validation |
| mais_styles_worker_one | Styles | CSS/Tailwind token enforcement |
| mais_tech_worker_one | Tech Excellence | CCN reduction, TypeScript strict |

---

## Dominios (8)

| Dominio | Master | Diamonds | Emeralds |
|---------|--------|----------|----------|
| Frontend | mais_front_master | front_one, front_two | front_w_1, front_w_2, front_w_3 |
| Backend | mais_back_master | back_one, back_two | back_w_1, back_w_2, back_w_3 |
| QA | mais_qa_master | qa_one, qa_two | qa_w_1, qa_w_2, qa_w_3 |
| Security | mais_security_master | sec_one, sec_two | sec_w_1, sec_w_2 |
| Ops & Docs | mais_ops_docs_master | ops_docs_one | opd_w_1 |
| Styles | mais_styles_master | styles_one | sty_w_1 |
| Tech Excellence | mais_tech_excell | tech_one | tec_w_1 |
| Research | — | mais_researcher | — |

---

## Escalation

- Matrix: `.claude/agents/escalation-matrix.json` (v2.1, 56 entries)
- P0/P1 tasks: escalan a Master de dominio
- Cross-domain (3+ dominios): escalan a mais_cto

---

## Comandos (14)

### Lista de Comandos

| Comando | Proposito | Inputs | Outputs |
|---------|-----------|--------|---------|
| /mais_start | Init framework | Ninguno | Framework inicializado |
| /mais_prd_gen | PRD/Specs | Requisitos | PRD document |
| /mais_plan_creator | Implementation plan | PRD | Plan JSON |
| /mais_plan_creator_atdd | ATDD plan | PRD | Plan con tests primero |
| /mais_plan_mode | Interactive plan mode | PRD/context | Plan interactivo |
| /mais_executor | Execute plans | Plan JSON | Artefactos codigo |
| /mais_analyst_debug | Analysis | Codigo | Findings report |
| /mais_fixer | Fixes | Findings | Codigo corregido |
| /mais_dev_team | Full pipeline | Requisitos | Codigo + Tests |
| /mais_council | Multi-agent council | Topic/decision | Consensus report |
| /mais_token_audit | Token hygiene audit | Ninguno | Audit report |
| /mais_change | Switch AI provider | Provider | Config actualizado |
| /mais_webOS | Launch WebOS dev env | Ninguno | Dev server activo |
| /tui | Dashboard | Ninguno | TUI monitoring |

### Workflow Principal

```
/mais_start
    |
    v
/mais_prd_gen  ---------> PRD/Specs
    |
    v
/mais_plan_creator -----> Plan JSON
    |         ^
    |         | (alternativa ATDD)
    v         |
/mais_plan_creator_atdd -> ATDD Plan
    |
    v
/mais_executor ---------> Codigo + Tests
    |
    v
/mais_analyst_debug -----> Findings
    |
    v
/mais_fixer ------------> Fixes aplicados

ACCESO DIRECTO (pipeline completo):
/mais_dev_team ---------> Pipeline Output (end-to-end)

DEBATE MULTI-AGENTE:
/mais_council ----------> Consensus Report
```

---

## Invocacion

Agentes se invocan via Agent tool con parametro `subagent_type`:

```
Agent(subagent_type="mais_cto", prompt="...")
Agent(subagent_type="mais_front_master", prompt="...")
```

Comandos se invocan via slash commands:

```
/mais_prd_gen --from=requirements.md
```

---

*Generado por: mais_cto*
*Actualizado: 2026-03-04*
*Refleja jerarquia v2.1.1 — 34 agentes / 14 comandos*
