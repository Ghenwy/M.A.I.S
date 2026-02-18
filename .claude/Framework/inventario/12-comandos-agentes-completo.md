# INVENTARIO COMPLETO: Comandos y Agentes MAIS+ Framework v10.0.0

Generado: 2026-02-18
Total: 9 Comandos | 20 Agentes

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
  F0: Pre-Flight -> F1: Complexity Analysis (complexity-analyzer.js) -> F2: CleanCode Rules -> F3: Phase & Subphase Definition -> F4: Dependency Graph -> F5: Agent Assignment -> F6: Plan Generation -> F7: Progress Tracking -> F8: Validation & Output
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
  - Mais informacion de agentes en cada fase:
    - mais_frontend_ui_platform (frontend)
    - mais_back_api_platform (backend)
    - mais_quality_assurance (qa)
**Uso**:
```
/mais_plan_creator_atdd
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
  - Post-execution: `node .claude/hooks/post-execution.js`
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
**Invocacion**: Multi-domain initiatives (3+ dominios), decisiones arquitectonicas, optimizacion performance, oversight CTO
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
**Invocacion**: Code quality audits, complexity reduction, pipeline design, performance optimization, architectural decisions, incident response
**Invocacion**:
```
Task(mais_technical_excellence, """
CONTEXT: <goal/state/constraints>
SCOPE: <target/exclusions>
DELIVERABLE: <output/evidence>
""")
```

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
**Invocacion**: Implementacion backend, releases de APIs, cambios esquematicos, migraciones DB, feature flags
**Capacidades 10x**:
  - STACK DETECT+: Auto-detect stacks secundarios
  - CONTRACT EVOLVE: Tracking de cambios de schema
  - CONTRACT TEST: Test de contratos automatico
  - AUTO DOC: Generacion OpenAPI
**Invocacion**:
```
Task(mais_back_api_platform, """<task description>""")
```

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
**Invocacion**: UI implementations, visual refactors, design system migrations, a11y audits, performance optimization
**Capacidades 10x**:
  - A11Y SCORE: Per-component WCAG score
  - AUTO-FIX: Fix suggestions con confidence
  - FOCUS RING/ALT TEXT/CONTRAST checks
  - DEAD CSS detection
**Invocacion**:
```
Task(mais_frontend_ui_platform, """<task description>""")
```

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
**Invocacion**: React Native, Flutter, PWA, responsive web, hybrid mobile
**Registry especializado**:
  - Device Matrix (iPhone, Android, iPad)
  - Network Profiles (3G, 4G, WiFi, Offline)
  - Touch UX Standards (44-48px targets)
  - Performance Budgets (TTI < 5s on 3G)
**Invocacion**:
```
Task(mais_mobile_platform, """<task description>""")
```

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
**Invocacion**: Technology decisions, methodology updates, best practices research, competitive analysis, codebase knowledge extraction
**Source Validation**:
  - Tier 1: Official docs, RFCs, Academic papers
  - Tier 2: Industry leaders, Official blogs
  - Tier 3: Stack Overflow, GitHub
  - Tier 4: Personal blogs (requires multiple)
**Minimum Samples**: Feature comparison (5+), Best practices (5+), Tech decision (7+)
**Invocacion**:
```
Task(mais_deep_researcher, """<research question>""")
```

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
**Invocacion**: Comprehensive quality gates, security assessments, observability validation, test strategy, coverage analysis
**Test Pyramid Target**: Unit 70%, Integration 20%, E2E 10%
**QA Metrics**:
  - Mutation score: >80%
  - Flaky detection: 5x runs
  - Test code complexity: <15 CCN
**Invocacion**:
```
Task(mais_quality_assurance, """
CONTEXT: <goal/state/constraints>
SCOPE: <target/exclusions>
DELIVERABLE: <output/evidence>
""")
```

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
**Invocacion**: Security audits, vulnerability assessment, penetration testing, hardening, compliance (OWASP, SOC2, ISO27001, GDPR)
**Attack Vectors**: SQLi, XSS, CSRF, SSRF, IDOR, Deserialization, File Upload
**DevSecOps**: SAST (CodeQL, Semgrep), DAST (OWASP ZAP), SCA (Dependabot, Snyk)
**Invocacion**:
```
Task(mais_security_specialist, """<task description>""")
```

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
**Invocacion**: Analisis holistico de calidad operativa, releases criticos, auditorias de servicios, migraciones API, handoffs
**QA Dimensions**:
  - SLO/SLI targets
  - Docs Quality (commands executable, examples current)
  - Contract Classification (additive, breaking, behavior-change)
**Invocacion**:
```
Task(mais_ops_guardian, """<task description>""")
```

---

## mais_ui_ux_visual
**Dominio**: UI/UX + Design System + A11y + i18n/L10n
**Modelo**: opus
**Protocolo**: F0-F8 + Precondition + Discovery + Visual & Motion
**Skills**:
  - mais-ui-a11y-tools (PRIORITARIO)
  - ui-design-system
  - mais-design-system-intelligence
  - mais-design-system-enforcer
  - webapp-testing
  - playwright-skill
  - mais-tailwind-complete
  - mais-frontend-slides
**Output**: 4 YAML reports (UI, Design System, A11y, i18n) + evidence.json
**Invocacion**: UI/UX design, Design System validation, WCAG 2.1 AA audits, i18n/L10n preparation
**A11y Standards**:
  - Structural: Headings, landmarks, ARIA
  - Interaction: Keyboard, focus, touch targets 44x44px
  - Visual: Contrast 4.5:1 (text), 3:1 (UI)
  - Motion: prefers-reduced-motion
**Invocacion**:
```
Task(mais_ui_ux_visual, """<task description>""")
```

---

## mais_z_legion[1-10]
**Dominio**: Execution (Multi-skill executor swarm)
**Modelo**: haiku
**Protocolo**: RECEIVE -> ROUTE -> EXECUTE -> REPORT
**Skills**: ACCESO COMPLETO a TODAS las 28 skills MAIS+
  - mais-backend-mastery
  - senior-backend
  - senior-frontend
  - senior-architect
  - mais-frontend-design-patterns
  - mais-typescript
  - mais-python
  - mais-js
  - mais-java
  - mais-astro
  - mais-tailwind-complete
  - mais-shadcn-compact
  - mais-design-system-intelligence
  - mais-ops-reliability
  - mais-deepresearch
  - mais-deepresearchmicro
  - mais-playwright
  - mais-brainstorming
  - mais-dispatching-parallel-agents
  - changelog
  - mais-frontend-slides
  - mais-game-changing-features
**Output**: legion-report.yaml, evidence.json
**Invocacion**: Parallel execution, task delegation, swarm operations
**Skill Router Matrix**:
  - backend -> mais-backend-mastery, senior-backend
  - frontend -> mais-frontend-design-patterns, senior-frontend
  - styling -> mais-tailwind-complete, mais-design-system-intelligence
  - architecture -> senior-architect
  - testing -> mais-playwright
  - research -> mais-deepresearch
  - ops -> mais-ops-reliability
**Invocacion**:
```
Task(mais_z_legion1, """
TASK: <what>
SCOPE: <files>
CONSTRAINTS: <not touch>
PRIORITY: P0|P1|P2|P3
DELIVERABLE: legion-report.yaml, evidence.json
""")
```

=====================================================================

# SECCION 3: MAPEO COMANDO-AGENTE

=====================================================================

| Comando | Agente Asignado | Agentes Invocados |
|---------|-----------------|-------------------|
| /mais_start | N/A (script) | - |
| /mais_prd_gen | mais_ops_guardian | mais_deep_researcher (learning) |
| /mais_plan_creator | mais_technical_excellence | mais_frontend_ui_platform, mais_back_api_platform, mais_mobile_platform, mais_quality_assurance, mais_security_specialist, mais_ops_guardian, mais_master_orchestrator |
| /mais_plan_creator_atdd | mais_technical_excellence | mais_frontend_ui_platform, mais_back_api_platform, mais_quality_assurance |
| /mais_executor | mais_master_orchestrator | TODOS los especialistas + Legion swarm |
| /mais_analyst_debug | mais_technical_excellence | - |
| /mais_fixer | mais_technical_excellence | - |
| /mais_dev_team | mais_master_orchestrator | TODOS los agentes del pipeline |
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
     |
     v
/mais_executor --------> Code + Snapshots
     |                    |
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
```

=====================================================================

# SECCION 6: SKILLS DISPONIBLES POR AGENTE

=====================================================================

| Agente | Skills Prioritarias | Skills Secundarias |
|--------|---------------------|-------------------|
| mais_master_orchestrator | mais-planning-tools | mais-dispatching-parallel-agents, senior-architect, mais-backend-mastery, mais-frontend-design-patterns, mais-deepresearch, mais-ops-reliability, changelog |
| mais_technical_excellence | mais-code-analysis | mais-quality-tools, mais-planning-tools, senior-architect, senior-backend, senior-frontend, mais-backend-mastery, mais-ops-reliability, mais-dispatching-parallel-agents |
| mais_back_api_platform | mais-backend-mastery | mais-quality-tools, senior-backend, mais-typescript, mais-python, mais-js, mais-java |
| mais_frontend_ui_platform | mais-ui-a11y-tools | mais-quality-tools, senior-frontend, mais-frontend-design-patterns, mais-tailwind-complete, mais-shadcn-compact, mais-design-system-intelligence, mais-typescript, mais-astro, mais-playwright |
| mais_quality_assurance | mais-quality-tools | mais-planning-tools, mais-ops-reliability, senior-backend, senior-frontend, senior-architect, mais-backend-mastery, mais-playwright, mais-dispatching-parallel-agents |
| mais_security_specialist | mais-security-tools | mais-ops-reliability, senior-backend, senior-architect |
| mais_deep_researcher | mais-deepresearch | mais-deepresearchmicro, senior-architect, changelog |
| mais_ops_guardian | mais-ops-reliability | senior-backend, changelog |
| mais_ui_ux_visual | mais-ui-a11y-tools | ui-design-system, mais-design-system-intelligence, mais-tailwind-complete, playwright-skill |
| mais_z_legion[1-10] | TODAS (28 skills) | Auto-route basado en task |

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

=====================================================================

*MAIS+ Framework v10.0.0 | Inventario Completo*
*Generado por mais_deep_researcher*
