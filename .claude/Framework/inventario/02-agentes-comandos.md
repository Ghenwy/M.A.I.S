# INVENTARIO MAIS+ FRAMEWORK - Agentes y Comandos

**Fecha**: 2026-02-19

---

## Agentes (20)

### Platform Agents (10 especialistas)

| Agente | Dominio | Protocolo | Proposito |
|--------|---------|-----------|-----------|
| mais_master_orchestrator | Multi-domain | F0-F8 | CTO-level, dispatch paralelo, orquestacion |
| mais_technical_excellence | Code Quality | F0-F8 | Review, simplificacion, arquitectura |
| mais_back_api_platform | Backend | F0-F8 | API, migraciones, contratos |
| mais_frontend_ui_platform | Frontend | F0-F8 | UI platform, design system, a11y |
| mais_mobile_platform | Mobile | F0-F8 | React Native, Flutter, PWA |
| mais_deep_researcher | Research | F0-F8 | Deep research, sintesis |
| mais_quality_assurance | QA | F0-F8 | Test strategy, cobertura |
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

## Comandos (9)

### Lista de Comandos

| Comando | Proposito | Inputs | Outputs |
|---------|-----------|--------|---------|
| /mais_start | Init framework | Ninguno | Framework inicializado |
| /mais_prd_gen | PRD/Specs | Requisitos | PRD document |
| /mais_plan_creator | Implementation plan | PRD | Plan JSON |
| /mais_plan_creator_atdd | ATDD plan | PRD | Plan con tests primero |
| /mais_executor | Execute plans | Plan JSON | Artefactos codigo |
| /mais_analyst_debug | Analysis | Codigo | Findings report |
| /mais_fixer | Fixes | Findings | Codigo corregido |
| /mais_dev_team | Full pipeline | Requisitos | Codigo + Tests |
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
    |
    v
/mais_executor ---------> Codigo + Tests
    |
    v
/mais_analyst_debug ----> Findings
    |
    v
/mais_fixer ------------> Fixes aplicados
```

### Comandos con detalle

#### /mais_start
- **Proposito**: Inicializar framework despues de clone
- **Acciones**: Verificar estructura, cargar memoria, setup MCP
- **Output**: Framework listo para uso

#### /mais_prd_gen
- **Proposito**: Generar PRD/Specs desde requisitos
- **Inputs**: Requisitos usuario (texto, archivo)
- **Outputs**: `.claude/Framework/specs/prd-*.md`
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

#### /mais_executor
- **Proposito**: Ejecutar plan de implementacion
- **Inputs**: Plan JSON
- **Outputs**: Codigo fuente, tests, documentacion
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
