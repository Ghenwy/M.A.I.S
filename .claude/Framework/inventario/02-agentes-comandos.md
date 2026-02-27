# INVENTARIO MAIS+ FRAMEWORK - Agentes y Comandos

**Fecha**: 2026-02-27

---

## Agentes (20)

### Orchestrators (3)

| Agente | Dominio | Protocolo | Proposito |
|--------|---------|-----------|-----------|
| mais_master_orchestrator | Orchestration | F0-F8 | CTO-level, dispatch paralelo, orquestacion |
| mais_technical_excellence | Architecture + Code Quality | F0-F8 | Review, simplificacion, arquitectura |
| mais_quality_assurance | QA + SRE + Security | F0-F8 | Test strategy, cobertura, quality gates |

### Specialists (7)

| Agente | Dominio | Protocolo | Proposito |
|--------|---------|-----------|-----------|
| mais_back_api_platform | Backend | F0-F8 | API, migraciones, contratos |
| mais_frontend_ui_platform | Frontend | F0-F8 | UI platform, design system, a11y |
| mais_mobile_platform | Mobile | F0-F8 | React Native, Flutter, PWA |
| mais_deep_researcher | Research | F0-F8 | Deep research, sintesis |
| mais_security_specialist | Security | F0-F8 | Pentesting, compliance |
| mais_ops_guardian | SRE/Ops | F0-F8 | Observabilidad, docs |
| mais_ui_ux_visual | Design | F0-F8 | UI/UX, Design System, A11y |

### Legion Swarm (10 ejecutores)

| Agente | Modelo | Rol |
|--------|--------|-----|
| mais_z_legion1 | Haiku | Executor batch 1 |
| mais_z_legion2 | Haiku | Executor batch 2 |
| mais_z_legion3 | Haiku | Executor batch 3 |
| mais_z_legion4 | Haiku | Executor batch 4 |
| mais_z_legion5 | Haiku | Executor batch 5 |
| mais_z_legion6 | Haiku | Executor batch 6 |
| mais_z_legion7 | Haiku | Executor batch 7 |
| mais_z_legion8 | Haiku | Executor batch 8 |
| mais_z_legion9 | Haiku | Executor batch 9 |
| mais_z_legion10 | Haiku | Executor batch 10 |

### Protocolo F0-F8

| Fase | Nombre | Proposito |
|------|--------|-----------|
| F0 | Precondition | Validar inputs |
| F1 | Discovery | Recolectar contexto |
| F2 | Domain Phase 1 | Ejecutar trabajo - parte 1 |
| F3 | Domain Phase 2 | Ejecutar trabajo - parte 2 |
| F4 | Domain Phase 3 | Ejecutar trabajo - parte 3 |
| F5 | Domain Phase 4 | Ejecutar trabajo - parte 4 |
| F6 | Domain Phase 5 | Ejecutar trabajo - parte 5 |
| F7 | Decision Gate | Evaluar resultados |
| F8 | Fix Plan | Remediacion si necesario |

### Dependencias entre Agentes

```
mais_master_orchestrator
    |-- dispatch --> mais_z_legion[1-10] (paralelo)
    |-- invoke --> mais_technical_excellence (code review)
    |-- invoke --> mais_quality_assurance (QA gates)
    |-- invoke --> mais_security_specialist (security)

mais_frontend_ui_platform
    |-- invoke --> mais_ui_ux_visual (design)

mais_back_api_platform
    |-- invoke --> mais_security_specialist (auth)

mais_deep_researcher
    |-- invoke --> mais_z_legion[1-10] (parallel search)
```

---

## Comandos (11)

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
    |                      |
    v                      | (Telegram notifica progreso)
/mais_analyst_debug ------> Findings
    |
    v
/mais_fixer ------------> Fixes aplicados

ACCESO DIRECTO (pipeline completo):
/mais_dev_team ---------> Pipeline Output (end-to-end)

DEBATE MULTI-AGENTE:
/mais_council ----------> Consensus Report
```

### Comandos con detalle

#### /mais_start
- **Proposito**: Inicializar framework despues de clone
- **Acciones**: Verificar estructura, cargar memoria, setup MCP
- **Output**: Framework listo para uso

#### /mais_prd_gen
- **Proposito**: Generar PRD/Specs desde requisitos
- **Inputs**: Requisitos usuario (texto, archivo)
- **Outputs**: `.claude/Framework/commands/mais_prd_gen/{PREFIX}-{SUBPREFIX}-{NNNN}.json`
- **Error Codes**: PRD-NO-INPUT, PRD-INVALID-FORMAT

#### /mais_plan_creator
- **Proposito**: Crear plan implementacion desde PRD
- **Inputs**: PRD document
- **Outputs**: `implementation_plan*.json`
- **Error Codes**: PLAN-NO-PRD, PLAN-INVALID

#### /mais_plan_creator_atdd
- **Proposito**: Plan ATDD (tests primero)
- **Diferencia**: Genera tests antes que codigo
- **Outputs**: Plan con test cases

#### /mais_plan_mode
- **Proposito**: Plan interactivo con Claude Code
- **Inputs**: PRD/context
- **Outputs**: Plan interactivo con approval gates

#### /mais_executor
- **Proposito**: Ejecutar plan de implementacion
- **Inputs**: Plan JSON
- **Outputs**: Codigo fuente, tests, documentacion
- **Hooks**: Telegram notifica subagent-start/stop
- **Error Codes**: EXEC-NO-PLAN, EXEC-FAILED

#### /mais_analyst_debug
- **Proposito**: Analizar proyecto, detectar issues
- **Inputs**: Codigo fuente
- **Outputs**: Findings report (bugs, smells, gaps)
- **Error Codes**: ANALYST-NO-SCOPE, ANALYST-NO-EVIDENCE

#### /mais_fixer
- **Proposito**: Aplicar fixes desde findings
- **Inputs**: Findings report
- **Outputs**: Codigo corregido
- **Error Codes**: FIXER-NO-FINDINGS, FIXER-FAILED

#### /mais_dev_team
- **Proposito**: Pipeline end-to-end completo
- **Inputs**: Descripcion natural del proyecto
- **Outputs**: Pipeline output (PRD -> Plan -> Code -> Analysis -> Fixes)

#### /mais_council
- **Proposito**: Debate multi-agente con consenso
- **Inputs**: Topic/decision a debatir
- **Outputs**: Consensus report con implementacion

#### /tui
- **Proposito**: Dashboard monitoring real-time
- **Script**: `.claude/core/scripts/executor/tui-dashboard.js`
- **Features**: Agent activity, command history, metrics

---

## Invocacion

Agentes se invocan via Task tool con parametro `subagent_type`:

```python
Task(subagent_type="mais_master_orchestrator", prompt="...")
```

Comandos se invocan via slash commands:

```
/mais_prd_gen --from=requirements.md
```

---

*Generado por: mais_master_orchestrator*
*Actualizado: 2026-02-27*
