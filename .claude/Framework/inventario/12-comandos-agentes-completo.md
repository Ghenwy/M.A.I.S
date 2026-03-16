# INVENTARIO COMPLETO: Comandos y Agentes MAIS+ Framework v10.3.2

Actualizado: 2026-03-04
Total: 14 Comandos | 34 Agentes

=====================================================================

# SECCION 1: COMANDOS

=====================================================================

## /mais_start
**Proposito**: Inicializador del framework MAIS+. Configura directorios, memoria, valida estado. Ejecutar despues de clone o update.
**Input**: Ninguno (opcional: --check, --fix)
**Output**: Estado del framework, directorios creados, validaciones
**Workflow**: Crear directorios -> Inicializar memoria -> Validar settings -> Preflight checks -> Tests de validacion -> Certificado de inicio
**Agentes**: Ninguno (script autonomo)
**Uso**:
```
/mais_start
/mais_start --check
/mais_start --fix
```

---

## /mais_prd_gen
**Proposito**: Generador de especificaciones PRD/Specs desde requisitos de usuario. Integra scope-matrix, CleanCode, brainstorming, learning engine.
**Input**: Descripcion natural del proyecto a construir
**Output**: `.claude/Framework/commands/mais_prd_gen/{PREFIX}-{SUBPREFIX}-{NNNN}.json`
**Workflow**:
  F0: Pre-Flight -> F1: Gap Analysis -> F1.5: Stack Compatibility -> F2: Scope Matrix Validation -> F2.3: QA Gates Mapping -> F2.5: Learning Engine -> F3: CleanCode Integration -> F3.5: Template Matching -> F4: Brainstorming -> F5: Naming & ID -> F6: Spec Generation -> F6.5: Multi-Modal Output -> F7: Validation -> F8: Output
**Agentes**:
  - mais_ops_docs_one (agente asignado)
  - mais_researcher (learning engine)
**Skills invocadas**: mais-game-changing-features
**Uso**:
```
/mais_prd_gen "Build a REST API for task management with JWT auth"
```

---

## /mais_plan_creator
**Proposito**: Crea planes de implementacion detallados desde PRD. Estructura en fases y subfases para ejecucion por agentes.
**Input**: `.claude/Framework/commands/mais_prd_gen/{project_id}.json`
**Output**: `.claude/Framework/commands/mais_plan_creator/{project_id}/implementation_plan.json`
**Workflow**:
  F0: Pre-Flight -> F1: Complexity Analysis -> F2: CleanCode Rules -> F3: Phase & Subphase Definition -> F4: Dependency Graph -> F5: Agent Assignment -> F6: Plan Generation -> F7: Progress Tracking -> F8: Validation & Output
**Agentes**:
  - mais_tech_excell (agente asignado)
  - Agentes segun dominio en subfases:
    - mais_front_one (frontend)
    - mais_back_one (backend)
    - mais_qa_one (qa)
    - mais_sec_one (security)
    - mais_ops_docs_one (ops/docs)
    - mais_cto (multi-dominio 3+)
**Uso**:
```
/mais_plan_creator
/mais_plan_creator path/to/prd-spec.json
```

---

## /mais_plan_creator_atdd
**Proposito**: Creador de planes ATDD (Acceptance Test Driven Development). Criterios primero, tests antes de codigo, ciclos Red-Green-Refactor.
**Input**: `.claude/Framework/commands/mais_prd_gen/{project_id}.json`
**Output**: `.claude/Framework/commands/mais_plan_creator_atdd/{project_id}/implementation_plan_atdd.json`
**Workflow**:
  F0: Pre-Flight -> F1: Complexity Analysis -> F2: Acceptance Criteria Extraction (Given-When-Then) -> F3: Test Scaffolding (RED) -> F4: Core Implementation (GREEN) -> F5: Refactoring -> F6: Enhancement -> F7: Acceptance Validation -> F8: Plan Generation
**Agentes**:
  - mais_tech_one (agente asignado)
  - mais_front_one (frontend)
  - mais_back_one (backend)
  - mais_qa_one (qa)
**Uso**:
```
/mais_plan_creator_atdd
```

---

## /mais_plan_mode
**Proposito**: Plan interactivo con Claude Code. Analiza request -> mini PRD -> plan con agent selection -> survey -> implement.
**Input**: PRD/context o descripcion natural
**Output**: Plan interactivo con approval gates
**Workflow**:
  Analyze request -> Generate mini PRD -> Create plan with agent selection -> Survey user -> Implement
**Agentes**:
  - mais_cto (orchestration)
  - Dispatch a especialistas segun dominio
**Uso**:
```
/mais_plan_mode
/mais_plan_mode "Build authentication system"
```

---

## /mais_executor
**Proposito**: Ejecutor determinista de planes. Dispatch de agentes, validacion de checkpoints, marcado obligatorio de subfases.
**Input**: `implementation_plan.json` o `implementation_plan_atdd.json`
**Output**: `.claude/Framework/commands/mais_executor/progress_executor.json`
**Workflow**:
  E0: Pre-Flight & Reentry -> E1: Progress Init -> E2: Execution Loop -> E3: Execute Subphase -> E4: Snapshot -> E5: Checkpoint Validation -> E6: Handle Blocker -> E7: Final Validation -> E8: Reentry Recovery -> E9: Mark Plan Subphase
**Agentes**:
  - mais_cto (agente asignado)
  - Dispatch a especialistas segun dominio de subfase
**Hooks**:
  - Telegram: notification-hook.js subagent-start/stop (notifica progreso)
**Opciones**:
  - `--tui`: Dashboard en nueva ventana
  - `--tui-inline`: Dashboard en terminal actual
**Uso**:
```
/mais_executor
/mais_executor --tui
/mais_executor path/to/implementation_plan.json
```

---

## /mais_analyst_debug
**Proposito**: Analisis profundo de proyectos. Bugs, smells, seguridad, performance, deuda tecnica. Loop/reentry capaz.
**Input**: target_path (file|dir|repo|"auto")
**Output**: `.claude/Framework/commands/mais_analyst_debug/{ANALYSIS_ID}/analysis_report.json`
**Workflow**:
  P0: Pre-Flight -> P1: Structure & Dependencies -> P2: Bug Detection -> P3: Code Smells -> P4: Security -> P5: Performance -> P6: Architecture -> P7: Documentation -> P8: Configuration -> P9: Synthesis & Recommendations
**Agentes**:
  - mais_tech_excell (agente asignado)
**Opciones**:
  - `--deep`: Analisis profundo
  - `--quick`: Analisis rapido
  - `--loops=N`: Max loops
  - `--reentry`: Retomar analisis
  - `--phase=P0-P9`: Iniciar desde fase especifica
**Uso**:
```
/mais_analyst_debug
/mais_analyst_debug src/
/mais_analyst_debug --deep --loops=3
```

---

## /mais_fixer
**Proposito**: Fixer automatico de issues encontrados por mais_analyst_debug. Prioriza P0/P1. Loops hasta coverage aceptable.
**Input**: `analysis_report.json` (opcional con --auto)
**Output**: `.claude/Framework/commands/mais_fixer/{FIX_ID}/fix_report.json`
**Workflow**:
  F0: Pre-Fix & Load -> F1: Critical Fixes -> F2: High Priority Fixes -> F3: Medium Priority Fixes -> F4: Low Priority Fixes -> F5: Verification & Testing -> F6: Metrics & Progress -> F7: Synthesis & Reentry
**Agentes**:
  - mais_tech_excell (agente asignado)
**Opciones**:
  - `--auto`: Auto-detectar ultimo analisis
  - `--priority=P0|P1|P2|P3`: Prioridad minima
  - `--loops=N`: Max fix loops
  - `--reentry`: Retomar sesion
  - `--dry-run`: Preview sin aplicar
  - `--target=FINDING_ID`: Fix especifico
**Uso**:
```
/mais_fixer --auto
/mais_fixer --priority=P0 --loops=3
```

---

## /mais_dev_team
**Proposito**: Pipeline end-to-end completo. PRD -> Plan -> Executor -> Analyst -> Fixer. Never-interrupt con resume.
**Input**: Descripcion natural del proyecto + opciones
**Output**: `.claude/Framework/commands/mais_dev_team/{PIPELINE_ID}/pipeline_output.json`
**Workflow**:
  D0: Pre-Flight & Context Init -> D1: PRD Generation -> D2: Plan Creation -> D3: Executor -> D4: Analyst -> D5: Fixer -> D6: Pipeline Complete -> D7: Error Recovery -> D8: Pause/Resume -> D9: Abort
**Agentes**:
  - mais_cto (agente asignado)
  - Invoca TODOS los comandos en secuencia
  - Dispatch a especialistas segun fase
**Hooks**:
  - Telegram: notifica progreso en cada fase via notification-hook.js
**Opciones**:
  - `--scope=PoC|MVP|MVP+|produccion|enterprise`
  - `--resume`: Retomar pipeline pausado
  - `--resume=PIPE-ID`: Retomar especifico
  - `--list`: Listar pipelines reanudables
  - `--new`: Forzar nuevo pipeline
  - `--skip_steps=prd,plan`: Saltar pasos
  - `--max_retries=N`: Max reintentos
  - `--timeout=N`: Timeout por paso
**Uso**:
```
/mais_dev_team "Build a REST API for task management"
/mais_dev_team "Build dashboard" --scope=MVP+
/mais_dev_team --resume
/mais_dev_team --list
```

---

## /mais_council
**Proposito**: Debate multi-agente con consenso y implementacion paralela. 3-15 rounds de debate, ejecucion autonoma.
**Input**: Topic/decision a debatir
**Output**: Consensus report con implementacion
**Workflow**:
  Debate (3-15 rounds) -> Consensus building -> Parallel implementation -> Review loop
**Agentes**:
  - mais_cto (moderador)
  - Agentes participantes segun dominio del topic
**Uso**:
```
/mais_council "Should we use GraphQL or REST for the new API?"
/mais_council "Architecture review for microservices migration"
```

---

## /mais_token_audit
**Proposito**: Token hygiene audit con interactive survey. Detecta uso excesivo de tokens y propone optimizaciones.
**Input**: Ninguno (opcional: --report)
**Output**: Audit report con metricas de uso
**Agentes**: Ninguno (script autonomo)
**Uso**:
```
/mais_token_audit
```

---

## /mais_change
**Proposito**: Switch AI provider (Claude/GLM). Configura el proveedor de IA activo del framework.
**Input**: provider (claude|glm)
**Output**: Config actualizado en settings.local.json
**Agentes**: Ninguno (script autonomo)
**Uso**:
```
/mais_change claude
/mais_change glm
```

---

## /mais_webOS
**Proposito**: Lanzar entorno de desarrollo MAIS WebOS. Instala dependencias, inicia servidor Vite, abre navegador.
**Input**: Ninguno
**Output**: Dev server activo en localhost
**Agentes**: Ninguno (script autonomo)
**Uso**:
```
/mais_webOS
```

---

## /tui
**Proposito**: Abre TUI Dashboard para monitoreo en tiempo real del progreso del executor.
**Input**: Ninguno
**Output**: Dashboard visual en terminal
**Workflow**: Lanzar terminal -> Leer progress_executor.json -> Actualizar cada 500ms
**Agentes**: Ninguno
**Keybindings**:
  - `q`: Quit
  - `p`: Pause/resume
  - `h`: Help
  - `Ctrl+C`: Force quit
**Uso**:
```
/tui
MAIS_TUI_INLINE=1 /tui
```

=====================================================================

# SECCION 2: AGENTES (34) — Jerarquia v2.1.1

=====================================================================

## CHALLENGER

## mais_cto
**Tier**: Challenger
**Dominio**: Cross-domain (autoridad suprema)
**Modelo**: opus
**Rol**: CTO / Vicente. Orquestacion cross-domain, P0 incidents, ADR approval, arbitracion Master/Diamond.
**Capacidades**: parallel dispatch max 7, CDIS scoring, audit trail, self-healing chain, session handoff.
**Usar cuando**: tarea abarca 3+ dominios, operacion irreversible en produccion, conflicto entre Masters, P0 activo.

---

## MASTERS (7)

## mais_front_master
**Tier**: Master (SupervisorF)
**Dominio**: Frontend
**Modelo**: opus
**Rol**: Autoridad suprema Frontend. Contratos, ADRs, anti-patterns catalog. Valida P0/P1, despacha front_one/two y Emeralds.
**Usar cuando**: decisiones arquitectura frontend, React/Vue/Angular complexity, design system strategy, performance budgets.

## mais_back_master
**Tier**: Master (SupervisorB)
**Dominio**: Backend
**Modelo**: opus
**Rol**: Autoridad suprema Backend. API versioning, DB migration strategy. Valida P0/P1, despacha back_one/two y Emeralds.
**Usar cuando**: API design decisions, database architecture, microservices patterns, security boundaries.

## mais_qa_master
**Tier**: Master (SupervisorQ)
**Dominio**: QA
**Modelo**: opus
**Rol**: Autoridad suprema QA. Test strategy, coverage thresholds, anti-patterns. Valida P0/P1, despacha qa_one/two y Emeralds.
**Usar cuando**: test strategy decisions, coverage enforcement, flaky test triage, test pyramid compliance.

## mais_security_master
**Tier**: Master (SupervisorSec)
**Dominio**: Security
**Modelo**: opus
**Rol**: Autoridad suprema Security. CVE triage, secrets management, OWASP compliance. TODOS los issues cross-domain de seguridad pasan por aqui.
**Usar cuando**: OWASP compliance, CVE assessment, secrets management, penetration testing review.

## mais_ops_docs_master
**Tier**: Master (SupervisorOD)
**Dominio**: Ops & Docs
**Modelo**: opus
**Rol**: Autoridad suprema Ops/Docs. Runbooks, SLO/SLI, deployment protocols, incident management.
**Usar cuando**: deployment strategy, incident management, SRE decisions, documentation standards.

## mais_styles_master
**Tier**: Master (SupervisorSty)
**Dominio**: Styles/Design System
**Modelo**: opus
**Rol**: Autoridad suprema Styles. MAIS+ brandbook compliance, design token system, WCAG 2.1 AA.
**Usar cuando**: design system decisions, brand compliance, CSS architecture strategy, token system management.

## mais_tech_excell
**Tier**: Master (SupervisorTech)
**Dominio**: Technical Excellence
**Modelo**: opus
**Rol**: Autoridad suprema code quality. CCN thresholds, LOC budgets, TypeScript strict, ADR management.
**Usar cuando**: code quality audits, ADR management, performance optimization, technical debt prioritization.

---

## DIAMONDS (12)

## mais_front_one
**Tier**: Diamond (front_1)
**Dominio**: Frontend
**Modelo**: sonnet
**Rol**: Senior developer. Full orchestration capacity sobre Frontend Emeralds. Decision Gates pre/post.
**Usar cuando**: React component architecture, Tailwind/CSS optimization, a11y implementation, frontend testing strategy.

## mais_front_two
**Tier**: Diamond (front_2)
**Dominio**: Frontend
**Modelo**: sonnet
**Rol**: Validation specialist. SSR/Next.js App Router, WCAG 2.1 AA/AAA audit, i18n/l10n, visual regression.
**Usar cuando**: SSR compatibility audit, a11y deep audit, i18n string coverage, visual regression.

## mais_back_one
**Tier**: Diamond (back_1)
**Dominio**: Backend
**Modelo**: sonnet
**Rol**: Senior developer. Full orchestration sobre Backend Emeralds. REST API, ORM/DB, JWT auth.
**Usar cuando**: REST API implementation, ORM/DB operations, JWT auth, service integration, backend testing.

## mais_back_two
**Tier**: Diamond (back_2)
**Dominio**: Backend
**Modelo**: sonnet
**Rol**: Validation specialist. Event-driven/CQRS, saga pattern, API contract validation (Pact/OpenAPI diff).
**Usar cuando**: event schema validation, CQRS pattern review, Pact contract testing, breaking change detection.

## mais_qa_one
**Tier**: Diamond (qa_1)
**Dominio**: QA
**Modelo**: sonnet
**Rol**: Senior QA engineer. Full orchestration sobre QA Emeralds. Test strategy, E2E, coverage enforcement.
**Usar cuando**: test architecture, E2E design con Playwright, coverage enforcement, flaky test triage.

## mais_qa_two
**Tier**: Diamond (qa_2)
**Dominio**: QA
**Modelo**: sonnet
**Rol**: Validation specialist. Contract testing, performance testing, mutation testing, test quality.
**Usar cuando**: contract testing, performance test validation, mutation testing, coverage analysis.

## mais_sec_one
**Tier**: Diamond (sec_1)
**Dominio**: Security
**Modelo**: sonnet
**Rol**: Senior security engineer. OWASP audits, CVE triage, secrets detection, security architecture.
**Usar cuando**: OWASP Top 10 assessment, CVE triage, secrets scanning, security code review.

## mais_sec_two
**Tier**: Diamond (sec_2)
**Dominio**: Security
**Modelo**: sonnet
**Rol**: Parallel/secondary security tasks. Shared Emerald pool con sec_1 (sec_1 tiene prioridad P0/P1).
**Usar cuando**: parallel security scanning, dependency audit, secrets detection, automated security checks.

## mais_ops_docs_one
**Tier**: Diamond (opd_1)
**Dominio**: Ops & Docs
**Modelo**: sonnet
**Rol**: Senior ops engineer. Runbooks, SLOs, deployments, incident reports. Decision Gates.
**Usar cuando**: runbook writing, SLO/SLI definition, deployment checklists, incident triage, CHANGELOG generation.

## mais_styles_one
**Tier**: Diamond (sty_1)
**Dominio**: Styles
**Modelo**: sonnet
**Rol**: Senior UI/CSS engineer. MAIS+ brandbook compliance, design tokens, WCAG 2.1 AA, dark mode QA.
**Usar cuando**: design token implementation, dark mode QA, WCAG compliance, CSS architecture.

## mais_tech_one
**Tier**: Diamond (tec_1)
**Dominio**: Technical Excellence
**Modelo**: sonnet
**Rol**: Senior engineer. CCN analysis, LOC audits, TypeScript strict compliance, ADR writing, performance profiling.
**Usar cuando**: CCN analysis, LOC audits, TypeScript strict compliance, ADR writing, dead code detection.

## mais_researcher
**Tier**: Diamond (researcher)
**Dominio**: Research
**Modelo**: sonnet
**Rol**: Deep research con multi-source validation, confidence scoring, date awareness. Reports directo a mais_cto.
**Usar cuando**: technology decisions, methodology research, competitive analysis, framework evaluation.

---

## EMERALDS (14)

## mais_front_worker_one (front_w_1)
**Especialidad**: React/Vue/Angular execution. ESLint, double-check workflow. Reports a mais_front_one.

## mais_front_worker_two (front_w_2)
**Especialidad**: Peer reviewer front_w_1. React pattern validation, anti-pattern detection, lint compliance.

## mais_front_worker_three (front_w_3)
**Especialidad**: Context/reducers/memoization. Performance-sensitive components, Suspense/lazy. Reports a mais_front_two.

## mais_back_worker_one (back_w_1)
**Especialidad**: Node.js/Express/FastAPI endpoints, DB query fixes, middleware, unit tests API routes.

## mais_back_worker_two (back_w_2)
**Especialidad**: Peer reviewer back_w_1. API contract validation, error handling review, security pattern checks.

## mais_back_worker_three (back_w_3)
**Especialidad**: DB operations / ORM query optimization. Pagination, transaction handling. Reports a mais_back_two.

## mais_qa_worker_one (qa_w_1)
**Especialidad**: Unit tests BDD format (describe+it), AAA pattern, no trivial asserts, test isolation.

## mais_qa_worker_two (qa_w_2)
**Especialidad**: Peer reviewer qa_w_1. BDD format validation, AAA pattern, flaky detection, mock validation.

## mais_qa_worker_three (qa_w_3)
**Especialidad**: Integration tests. BDD format, real/simulated infra borders, test isolation. Reports a mais_qa_two.

## mais_sec_worker_one (sec_w_1)
**Especialidad**: OWASP scan execution, CVE pattern detection, eslint-security, secrets detection.

## mais_sec_worker_two (sec_w_2)
**Especialidad**: Peer reviewer sec_w_1. Input validation review, XSS pattern check, CSRF token validation.

## mais_ops_docs_worker_one (opd_w_1)
**Especialidad**: Runbook writing, Conventional Commits validation, incident documentation, markdown quality.

## mais_styles_worker_one (sty_w_1)
**Especialidad**: CSS/Tailwind token enforcement, MAIS+ brandbook compliance, dark mode patches, z-index systematization.

## mais_tech_worker_one (tec_w_1)
**Especialidad**: CCN reduction (extract functions), TypeScript any fixes, LOC reduction, lint rule compliance.

=====================================================================

# SECCION 3: MAPEO COMANDO-AGENTE

=====================================================================

| Comando | Tier Responsable | Notas |
|---------|-----------------|-------|
| /mais_start | N/A (script) | - |
| /mais_prd_gen | mais_ops_docs_one | mais_researcher (learning engine) |
| /mais_plan_creator | mais_tech_one | Diamonds segun dominio |
| /mais_plan_creator_atdd | mais_tech_one | Frontend, Backend, QA Diamonds |
| /mais_plan_mode | mais_cto | Dispatch a Masters/Diamonds |
| /mais_executor | mais_cto | TODOS los tiers |
| /mais_analyst_debug | mais_tech_one | - |
| /mais_fixer | mais_tech_one | - |
| /mais_dev_team | mais_cto | Pipeline completo cross-domain |
| /mais_council | mais_cto | Masters segun dominio topic |
| /mais_token_audit | N/A (script) | - |
| /mais_change | N/A (script) | - |
| /mais_webOS | N/A (script) | - |
| /tui | N/A (script) | - |

=====================================================================

# SECCION 4: MAPEO DOMINIO-AGENTE

=====================================================================

| Dominio | Master | Diamonds | Emeralds |
|---------|--------|----------|----------|
| Frontend | mais_front_master | front_one (field), front_two (validation) | front_w_1, front_w_2, front_w_3 |
| Backend | mais_back_master | back_one (field), back_two (validation) | back_w_1, back_w_2, back_w_3 |
| QA | mais_qa_master | qa_one (field), qa_two (validation) | qa_w_1, qa_w_2, qa_w_3 |
| Security | mais_security_master | sec_one (field), sec_two (parallel) | sec_w_1, sec_w_2 |
| Ops & Docs | mais_ops_docs_master | ops_docs_one | opd_w_1 |
| Styles | mais_styles_master | styles_one | sty_w_1 |
| Tech Excellence | mais_tech_excell | tech_one | tec_w_1 |
| Research | — | mais_researcher | — |
| Cross-domain (3+) | mais_cto | — | — |

=====================================================================

# SECCION 5: WORKFLOW PRINCIPAL

=====================================================================

```
/mais_start
     |
     v
/mais_prd_gen --------> PRD spec (JSON)
     |
     v
/mais_plan_creator ---> Implementation Plan (JSON)
     |         ^
     |         | (alternativa ATDD)
     v         |
/mais_plan_creator_atdd -> ATDD Plan (JSON)
     |         ^
     |         | (alternativa Plan Mode)
     v         |
/mais_plan_mode ------> Interactive Plan
     |
     v
/mais_executor --------> Code + Snapshots
     |                    |
     |                    | (Telegram notifica progreso)
     v                    |
/mais_analyst_debug ------> Analysis Report
     |
     v
/mais_fixer -----------> Fix Report
     |
     v
[COMPLETED]

ACCESO DIRECTO (pipeline completo):
/mais_dev_team --------> Pipeline Output (end-to-end)

DEBATE MULTI-AGENTE:
/mais_council ---------> Consensus Report + Implementation
```

=====================================================================

# SECCION 6: SKILLS DISPONIBLES POR AGENTE

=====================================================================

| Tier | Agente | Skills (todas) |
|------|--------|----------------|
| Challenger | mais_cto | mais-dispatching-parallel-agents, senior-architect, mais-deepresearch, mais-ops-reliability, mais-github-actions, mais-cleancode-enforcement |
| Master | mais_front_master | mais-dispatching-parallel-agents, mais-typescript, mais-frontend-design-patterns, mais-github-actions, mais-cleancode-enforcement |
| Master | mais_back_master | mais-dispatching-parallel-agents, mais-backend-mastery, senior-architect, mais-ops-reliability, mais-github-actions, mais-cleancode-enforcement |
| Master | mais_qa_master | mais-dispatching-parallel-agents, mais-code-analysis, mais-quality-tools, mais-playwright, mais-github-actions, mais-cleancode-enforcement |
| Master | mais_security_master | mais-dispatching-parallel-agents, mais-code-analysis, mais-security-tools, mais-deepresearch, mais-github-actions, mais-cleancode-enforcement |
| Master | mais_ops_docs_master | mais-dispatching-parallel-agents, mais-gitlab-actions, mais-ops-reliability, mais-github-actions, changelog, mais-cleancode-enforcement |
| Master | mais_styles_master | mais-dispatching-parallel-agents, mais-design-system-intelligence, mais-tailwind-complete, mais-ui-a11y-tools, mais-github-actions, mais-cleancode-enforcement |
| Master | mais_tech_excell | mais-dispatching-parallel-agents, mais-quality-tools, senior-architect, mais-code-analysis, mais-typescript, mais-cleancode-enforcement |
| Diamond | mais_front_one | mais-dispatching-parallel-agents, mais-frontend-design-patterns, mais-typescript, mais-playwright, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_front_two | mais-typescript, mais-frontend-design-patterns, mais-ui-a11y-tools, mais-playwright, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_back_one | mais-dispatching-parallel-agents, mais-backend-mastery, mais-typescript, mais-code-analysis, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_back_two | mais-ops-reliability, mais-backend-mastery, mais-security-tools, mais-code-analysis, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_qa_one | mais-dispatching-parallel-agents, mais-code-analysis, mais-quality-tools, mais-playwright, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_qa_two | mais-security-tools, mais-quality-tools, mais-playwright, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_sec_one | mais-dispatching-parallel-agents, mais-code-analysis, mais-security-tools, mais-deepresearch, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_sec_two | mais-code-analysis, mais-security-tools, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_ops_docs_one | mais-gitlab-actions, mais-ops-reliability, mais-github-actions, changelog, mais-git-sync, mais-cleancode-enforcement |
| Diamond | mais_styles_one | mais-design-system-intelligence, mais-tailwind-complete, mais-ui-a11y-tools, mais-playwright, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_tech_one | mais-code-analysis, mais-typescript, senior-architect, mais-docs, mais-github-actions, mais-cleancode-enforcement |
| Diamond | mais_researcher | mais-deepresearch, mais-deepresearchmicro, mais-game-changing-features, mais-cleancode-enforcement |
| Emerald | mais_front_worker_one | mais-frontend-design-patterns, mais-typescript, mais-cleancode-enforcement |
| Emerald | mais_front_worker_two | mais-frontend-design-patterns, mais-ui-a11y-tools, mais-playwright, mais-cleancode-enforcement |
| Emerald | mais_front_worker_three | mais-frontend-design-patterns, mais-typescript, mais-cleancode-enforcement |
| Emerald | mais_back_worker_one | mais-backend-mastery, mais-typescript, mais-cleancode-enforcement |
| Emerald | mais_back_worker_two | mais-backend-mastery, mais-security-tools, mais-code-analysis, mais-cleancode-enforcement |
| Emerald | mais_back_worker_three | mais-backend-mastery, mais-code-analysis, mais-cleancode-enforcement |
| Emerald | mais_qa_worker_one | mais-quality-tools, mais-playwright, mais-code-analysis, mais-cleancode-enforcement |
| Emerald | mais_qa_worker_two | mais-quality-tools, mais-security-tools, mais-playwright, mais-cleancode-enforcement |
| Emerald | mais_qa_worker_three | mais-quality-tools, mais-playwright, mais-backend-mastery, mais-cleancode-enforcement |
| Emerald | mais_sec_worker_one | mais-security-tools, mais-code-analysis, mais-cleancode-enforcement |
| Emerald | mais_sec_worker_two | mais-security-tools, mais-code-analysis, mais-quality-tools, mais-cleancode-enforcement |
| Emerald | mais_ops_docs_worker_one | changelog, mais-ops-reliability, mais-docs, mais-cleancode-enforcement |
| Emerald | mais_styles_worker_one | mais-tailwind-complete, mais-ui-a11y-tools, mais-design-system-intelligence, mais-cleancode-enforcement |
| Emerald | mais_tech_worker_one | mais-code-analysis, mais-typescript, mais-quality-tools, mais-cleancode-enforcement |
| Cross-domain | mais_qa_back_reviewer | mais-code-analysis, mais-quality-tools, mais-cleancode-enforcement |

=====================================================================

# SECCION 7: PROTOCOLO F0-F8

=====================================================================

| Fase | Proposito | Aplicable A |
|------|-----------|-------------|
| F0 | Precondition - Validate inputs | Todos |
| F1 | Discovery - Gather context | Todos |
| F2-F6 | Domain - Execute work | Todos |
| F7 | Decision Gate - Evaluate | Todos |
| F8 | Fix Plan - Remediate | Todos |

**Protocolos extendidos por comando**:
- /mais_executor: E0-E9 (9 fases)
- /mais_analyst_debug: P0-P9 (10 fases)
- /mais_dev_team: D0-D9 (10 fases)
- /mais_fixer: F0-F7 (8 fases)

=====================================================================

# SECCION 8: OUTPUT LOCATIONS

=====================================================================

| Tipo | Path |
|------|------|
| PRD specs | `.claude/Framework/commands/mais_prd_gen/*.json` |
| Plans | `.claude/Framework/commands/mais_plan_creator/{project_id}/` |
| ATDD Plans | `.claude/Framework/commands/mais_plan_creator_atdd/{project_id}/` |
| Executor progress | `.claude/Framework/commands/mais_executor/` |
| Analysis reports | `.claude/Framework/commands/mais_analyst_debug/{ANALYSIS_ID}/` |
| Fix reports | `.claude/Framework/commands/mais_fixer/{FIX_ID}/` |
| Pipeline outputs | `.claude/Framework/commands/mais_dev_team/{PIPELINE_ID}/` |
| Agent reports | `.claude/Framework/agents/{AGENT_NAME}/reports/` |
| Memory | `.claude/Memory/` (agentMemory.json, frameworkMemory.json, maisMemory.json) |
| Telegram IPC | `.claude/Framework/temp/bot-ipc/` (query-*, response-*, heartbeat, session-state) |

=====================================================================

*MAIS+ Framework v10.3.2 | Inventario Completo*
*Actualizado: 2026-03-04*
*Refleja jerarquia v2.1.1 — 34 agentes / 14 comandos / 30 skills*
