# INVENTARIO COMPLETO: Comandos y Agentes MAIS+ Framework v10.2.2

Generado: 2026-02-27
Total: 11 Comandos | 20 Agentes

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
  - mais_ops_guardian (agente asignado)
  - mais_deep_researcher (learning engine)
**Skills invocadas**: mais-brainstorming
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
  - mais_technical_excellence (agente asignado)
  - Agentes segun dominio en subfases:
    - mais_frontend_ui_platform (frontend)
    - mais_back_api_platform (backend)
    - mais_mobile_platform (mobile)
    - mais_quality_assurance (qa)
    - mais_security_specialist (security)
    - mais_ops_guardian (sre/docs)
    - mais_master_orchestrator (multi-dominio 3+)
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
  - mais_technical_excellence (agente asignado)
  - mais_frontend_ui_platform (frontend)
  - mais_back_api_platform (backend)
  - mais_quality_assurance (qa)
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
  - mais_master_orchestrator (orchestration)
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
  - mais_master_orchestrator (agente asignado)
  - Dispatch a especialistas segun dominio de subfase
  - Legion swarm (mais_z_legion1-10) para tareas paralelas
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
  - mais_technical_excellence (agente asignado)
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
  - mais_technical_excellence (agente asignado)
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
  - mais_master_orchestrator (agente asignado)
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
  - mais_master_orchestrator (moderador)
  - Agentes participantes segun dominio del topic
**Uso**:
```
/mais_council "Should we use GraphQL or REST for the new API?"
/mais_council "Architecture review for microservices migration"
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

# SECCION 2: AGENTES

=====================================================================

## mais_master_orchestrator
**Dominio**: Orchestration (CTO-level)
**Modelo**: opus
**Protocolo**: F0-F8 + Orchestration Engine
**Skills**:
  - mais-planning-tools (PRIORITARIO)
  - mais-dispatching-parallel-agents
  - senior-architect
  - mais-backend-mastery
  - mais-frontend-design-patterns
  - mais-deepresearch
  - mais-ops-reliability
  - changelog
**Output**: master-orchestrator-report.yaml, evidence.json
**Invocacion**: Multi-domain initiatives (3+ dominios), decisiones arquitectonicas, oversight CTO
**Invocacion**:
```
Task(mais_master_orchestrator, """
CONTEXT: <goal/state/constraints>
SCOPE: <target/exclusions>
DELIVERABLE: <output/evidence>
""")
```

---

## mais_technical_excellence
**Dominio**: Architecture + Code Quality + Performance + Orchestration
**Modelo**: opus
**Protocolo**: F0-F8 + Orchestration Sub-Protocol
**Skills**:
  - mais-code-analysis (PRIORITARIO - 3 herramientas)
  - mais-quality-tools
  - mais-planning-tools
  - senior-architect
  - senior-backend
  - senior-frontend
  - mais-backend-mastery
  - mais-ops-reliability
  - mais-dispatching-parallel-agents
**Output**: technical-excellence-report.yaml, evidence.json
**Invocacion**: Code quality audits, complexity reduction, pipeline design, performance optimization

---

## mais_quality_assurance
**Dominio**: QA + SRE/Observability + Security + DevSecOps + Code Review
**Modelo**: opus
**Protocolo**: F0-F8 + Test Protocols + Legion Orchestration
**Skills**:
  - mais-quality-tools (PRIORITARIO - 9 herramientas)
  - mais-planning-tools
  - mais-ops-reliability
  - senior-backend
  - senior-frontend
  - senior-architect
  - mais-backend-mastery
  - mais-playwright
  - mais-dispatching-parallel-agents
  - changelog
**Output**: quality-assurance-report.yaml, evidence.json
**Invocacion**: Quality gates, security assessments, test strategy, coverage analysis
**QA Metrics**:
  - Test Pyramid: Unit 70%, Integration 20%, E2E 10%
  - Mutation score: >80%
  - Flaky detection: 5x runs

---

## mais_back_api_platform
**Dominio**: Backend + API + DB Migrations + Feature Flags
**Modelo**: opus
**Protocolo**: F0-F8 + Enhanced Capabilities
**Skills**:
  - mais-backend-mastery
  - mais-quality-tools
  - senior-backend
  - mais-typescript
  - mais-python
  - mais-js
  - mais-java
**Output**: api-platform-report.yaml, evidence.json
**Capacidades 10x**: STACK DETECT+, CONTRACT EVOLVE, CONTRACT TEST, AUTO DOC

---

## mais_frontend_ui_platform
**Dominio**: Frontend + Design System + Tokens + A11y + Performance
**Modelo**: opus
**Protocolo**: F0-F8 + Enhanced Capabilities
**Skills**:
  - mais-ui-a11y-tools
  - mais-quality-tools
  - senior-frontend
  - mais-frontend-design-patterns
  - mais-tailwind-complete
  - mais-shadcn-compact
  - mais-design-system-intelligence
  - mais-typescript
  - mais-astro
  - mais-frontend-slides
  - mais-playwright
**Output**: UI Platform report, evidence.json
**Capacidades 10x**: A11Y SCORE, AUTO-FIX, DEAD CSS detection

---

## mais_mobile_platform
**Dominio**: Mobile (70% mobile-first) + UI (30%)
**Modelo**: opus
**Protocolo**: F0-F8 + Device & Network Registry
**Skills**:
  - senior-frontend
  - mais-frontend-design-patterns
  - mais-design-system-intelligence
  - mais-tailwind-complete
  - mais-playwright
  - mais-ops-reliability
**Output**: mobile-platform-report.yaml, evidence.json
**Registry**: Device Matrix, Network Profiles (3G/4G/WiFi/Offline), Touch UX (44-48px), Performance Budgets (TTI < 5s)

---

## mais_deep_researcher
**Dominio**: Research (80% research focused)
**Modelo**: opus
**Protocolo**: F0-F8 + Enhanced Capabilities
**Skills**:
  - mais-deepresearch
  - mais-deepresearchmicro
  - senior-architect
  - changelog
**Tools**: WebSearch habilitado
**Output**: deep-research-report.yaml, evidence.json, sources-bibliography.yaml
**Source Validation**: Tier 1 (official docs) -> Tier 2 (industry) -> Tier 3 (SO/GitHub) -> Tier 4 (blogs)

---

## mais_security_specialist
**Dominio**: Security (Offensive + Defensive + Compliance)
**Modelo**: opus
**Protocolo**: F0-F8 + Pentest Protocol + Legion Orchestration
**Skills**:
  - mais-security-tools (PRIORITARIO - 7 herramientas)
  - mais-ops-reliability
  - senior-backend
  - senior-architect
**Output**: security-report.yaml, evidence.json
**Attack Vectors**: SQLi, XSS, CSRF, SSRF, IDOR, Deserialization, File Upload
**DevSecOps**: SAST (CodeQL, Semgrep), DAST (OWASP ZAP), SCA (Dependabot, Snyk)

---

## mais_ops_guardian
**Dominio**: SRE + Docs + API Contracts
**Modelo**: opus
**Protocolo**: F0-F8
**Skills**:
  - mais-ops-reliability
  - senior-backend
  - changelog
**Output**: qops-report.yaml, evidence.json
**QA Dimensions**: SLO/SLI targets, Docs Quality, Contract Classification

---

## mais_ui_ux_visual
**Dominio**: UI/UX + Design System + A11y + i18n/L10n
**Modelo**: opus
**Protocolo**: F0-F8 + Precondition + Discovery + Visual & Motion
**Skills**:
  - mais-ui-a11y-tools (PRIORITARIO)
  - mais-design-system-intelligence
  - mais-tailwind-complete
  - mais-frontend-slides
  - mais-playwright
**Output**: 4 YAML reports (UI, Design System, A11y, i18n) + evidence.json
**A11y Standards**: WCAG 2.1 AA, Contrast 4.5:1 (text) / 3:1 (UI), Touch 44x44px

---

## mais_z_legion[1-10]
**Dominio**: Execution (Multi-skill executor swarm)
**Modelo**: haiku
**Protocolo**: RECEIVE -> ROUTE -> EXECUTE -> REPORT
**Skills**: ACCESO COMPLETO a TODAS las skills MAIS+
**Output**: legion-report.yaml, evidence.json
**Skill Router**:
  - backend -> mais-backend-mastery, senior-backend
  - frontend -> mais-frontend-design-patterns, senior-frontend
  - styling -> mais-tailwind-complete, mais-design-system-intelligence
  - architecture -> senior-architect
  - testing -> mais-playwright
  - research -> mais-deepresearch
  - ops -> mais-ops-reliability

=====================================================================

# SECCION 3: MAPEO COMANDO-AGENTE

=====================================================================

| Comando | Agente Asignado | Agentes Invocados |
|---------|-----------------|-------------------|
| /mais_start | N/A (script) | - |
| /mais_prd_gen | mais_ops_guardian | mais_deep_researcher (learning) |
| /mais_plan_creator | mais_technical_excellence | Frontend, Backend, Mobile, QA, Security, Ops, Master |
| /mais_plan_creator_atdd | mais_technical_excellence | Frontend, Backend, QA |
| /mais_plan_mode | mais_master_orchestrator | Dispatch a especialistas |
| /mais_executor | mais_master_orchestrator | TODOS + Legion swarm |
| /mais_analyst_debug | mais_technical_excellence | - |
| /mais_fixer | mais_technical_excellence | - |
| /mais_dev_team | mais_master_orchestrator | TODOS los agentes del pipeline |
| /mais_council | mais_master_orchestrator | Agentes segun dominio topic |
| /tui | N/A (script) | - |

=====================================================================

# SECCION 4: MAPEO DOMINIO-AGENTE

=====================================================================

| Dominio | Agente Primario | Agente Secundario |
|---------|-----------------|-------------------|
| Orchestration | mais_master_orchestrator | mais_technical_excellence |
| Architecture | mais_technical_excellence | senior-architect (skill) |
| Frontend | mais_frontend_ui_platform | mais_ui_ux_visual |
| Backend | mais_back_api_platform | mais_ops_guardian |
| Mobile | mais_mobile_platform | mais_frontend_ui_platform |
| QA/Testing | mais_quality_assurance | mais_technical_excellence |
| Security | mais_security_specialist | mais_quality_assurance |
| SRE/Ops | mais_ops_guardian | - |
| Research | mais_deep_researcher | - |
| UI/UX/A11y | mais_ui_ux_visual | mais_frontend_ui_platform |
| Execution (parallel) | mais_z_legion[1-10] | - |
| Multi-domain (3+) | mais_master_orchestrator | - |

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

| Agente | Skills Prioritarias | Skills Secundarias |
|--------|---------------------|-------------------|
| mais_master_orchestrator | mais-planning-tools | mais-dispatching-parallel-agents, senior-architect, mais-backend-mastery, mais-frontend-design-patterns, mais-deepresearch, mais-ops-reliability, changelog |
| mais_technical_excellence | mais-code-analysis | mais-quality-tools, mais-planning-tools, senior-architect, senior-backend, senior-frontend, mais-backend-mastery, mais-ops-reliability, mais-dispatching-parallel-agents |
| mais_quality_assurance | mais-quality-tools | mais-planning-tools, mais-ops-reliability, senior-backend, senior-frontend, senior-architect, mais-backend-mastery, mais-playwright, mais-dispatching-parallel-agents, changelog |
| mais_back_api_platform | mais-backend-mastery | mais-quality-tools, senior-backend, mais-typescript, mais-python, mais-js, mais-java |
| mais_frontend_ui_platform | mais-ui-a11y-tools | mais-quality-tools, senior-frontend, mais-frontend-design-patterns, mais-tailwind-complete, mais-shadcn-compact, mais-design-system-intelligence, mais-typescript, mais-astro, mais-playwright |
| mais_mobile_platform | senior-frontend | mais-frontend-design-patterns, mais-design-system-intelligence, mais-tailwind-complete, mais-playwright, mais-ops-reliability |
| mais_deep_researcher | mais-deepresearch | mais-deepresearchmicro, senior-architect, changelog |
| mais_security_specialist | mais-security-tools | mais-ops-reliability, senior-backend, senior-architect |
| mais_ops_guardian | mais-ops-reliability | senior-backend, changelog |
| mais_ui_ux_visual | mais-ui-a11y-tools | mais-design-system-intelligence, mais-tailwind-complete, mais-playwright, mais-frontend-slides |
| mais_z_legion[1-10] | TODAS (37 skills) | Auto-route basado en task |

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

*MAIS+ Framework v10.2.2 | Inventario Completo*
*Generado por mais_master_orchestrator*
*Actualizado: 2026-02-27*
