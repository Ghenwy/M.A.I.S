# INVENTARIO MAIS+ FRAMEWORK - Resumen Ejecutivo

**Fecha**: 2026-02-19
**Version Framework**: v10.0.0
**Agente**: mais_master_orchestrator

---

## Metricas Clave

| Metrica | Valor |
|---------|-------|
| **Total archivos** | 520+ |
| **Archivos .claude** | ~450 |
| **Archivos Markdown (MD)** | 208 |
| **Archivos JSON** | 106 |
| **Lineas codigo (JS)** | 15,000+ |
| **Activos graficos (SVG/MP4/JPEG)** | 69 |

---

## Componentes Principales

### Agents (20)
- 10 platform agents (especialistas)
- 10 legion swarm (mais_z_legion1-10)
- Protocolo F0-F8 implementado
- DoD con evidencia obligatoria

### Skills (34)
- 5 Frontend (design-patterns, shadcn, tailwind, slides, senior-frontend)
- 2 Backend (mastery, senior-backend)
- 4 Languages (typescript, python, java, js)
- 2 Architecture (senior-architect, design-system)
- 4 Ops (reliability, tools, playwright, dashboard)
- 5 Research/Planning (deepresearch, brainstorming, planning-tools, game-changing, micro)
- 11 Automation/Tooling (parallel-dispatch, changelog, code-analysis, quality, security, ui-a11y, git-sync, enhance, context, dashboard, **mais-learn**)

### Commands (11)
- /mais_start - Init framework
- /mais_prd_gen - PRD/Specs
- /mais_plan_creator - Implementation plan
- /mais_plan_creator_atdd - ATDD plan
- /mais_plan_mode - Interactive plan mode (Claude Code pattern)
- /mais_executor - Execute plans
- /mais_analyst_debug - Analysis
- /mais_fixer - Fixes
- /mais_dev_team - Full pipeline
- /mais_council - Multi-agent council (debate + consensus)
- /tui - Dashboard monitoring

### Core Scripts (60+)
- 5 changelog (generate, common, hooks, release-notes, install-hooks)
- 6 operativa (memory-bank-writer, session-analyzer, status-line, auto-memory-save, contract-evolution, **mais-learn-auto**)
- 6 preflight (ucp, mws, memory-check, temp-enforcer, preflight-cert, preflight-escalate)
- 3 executor (tui-dashboard, launch-tui, dashboard-server)
- 2 setup (mais-start, mcp-setup)
- 2 planning (complexity-analyzer, learning-prd-engine)
- 2 toon (toon-manager, toon-sync)
- 2 scope (scope-calculator, gate-runner)
- Otros (legion-sync, a11y-checks, research-aggregator, evidence-collector)

### CleanCode Profiles (26)
angular, astro, dart, django, dotnet, express, fastapi, flask, flutter, general, go, html5, java, javascript, mcp, nodejs, php, python, react, rust, springboot, styles, testing, typescript, vue

---

## Sistema de Memoria (Three-Tier)

| Archivo | Proposito | Entradas |
|---------|-----------|----------|
| agentMemory.json | Logs de ejecucion | **164** |
| frameworkMemory.json | Base de conocimiento | **31** |
| maisMemory.json | Patrones de comportamiento | **31** |
| **Total** | **Memory System** | **226** |

---

## Novedades v10.0.0 (2026-02-18)

| Feature | Descripcion |
|---------|-------------|
| **mais-learn** | Skill para extraer learnings de sesiones y guardar en memoria (auto en PreCompact) |
| **mais-learn-auto.js** | Script automatico para PreCompact hook con confidence >= 0.8 |
| **mais-git-sync** | Skill para commits seguros con validacion JSON |
| **mais-enhance v1.1** | Skill para enhancement de prompts MAIS-PROMPTS con two-filter intent |
| **prompt-enhancer-hook** | UserPromptSubmit hook activo con two-filter intent detection |
| **CI/CD Fixes** | Memory template initialization, hooks tests skip in CI |
| **TOON Sync** | Optimizacion de tokens con conversion automatica |
| **Dashboard Dual** | Web (SSE) + TUI (ASCII) para monitoring |
| **Cascade v2** | Context retrieval con scenario detection |

---

## Patio/Backlog

**Nota**: El directorio patio/ fue removido. Las propuestas fueron procesadas o archivadas.

---

## Research Artifacts (Framework/docs/research)

| Codigo | Tema | Fuentes | Confianza |
|--------|------|---------|-----------|
| RESEARCH-04 | Context Knowledge System | 45 | 85% |
| RESEARCH-07 | RAG Graph Implementation | 39 | 85% |
| RESEARCH-08 | Mini IDE Implementation | 25 | 82% |
| RESEARCH-09 | Desktop App Wrapper | 25 | 88% |

**Nota**: RESEARCH-02, RESEARCH-03, RESEARCH-05, RESEARCH-06 fueron completados y archivados.

---

## Deuda Tecnica Identificada

| Tipo | Cantidad | Severidad |
|------|----------|-----------|
| Placeholders MB-XXXXXX | 41 | LOW (templates) |
| Documentacion incompleta | 0 skills | RESUELTO |
| Scripts sin tests | ~50 | LOW |

---

## Calidad General

| Aspecto | Estado | Nota |
|---------|--------|------|
| Documentacion | EXCELENTE | 228 archivos MD, cobertura completa |
| Estructura | EXCELENTE | Modular, jerarquica, Cascade v2 |
| Scripts | EXCELENTE | Zero dependencies, Windows compatible |
| Memoria | OPERATIVO | Three-tier activo con 226 entradas |
| CleanCode | COMPLETO | 26 perfiles lenguaje |
| Validacion | NUEVO | JSON/BOM check en git-sync |
| Auto-learning | NUEVO | mais-learn-auto en PreCompact hook |

---

## Stack Tecnologico

- **Runtime**: Node.js v22+
- **Dependencias**: glob, @toon-format/toon (2 minimas)
- **Formatos**: Markdown, YAML, JSON, TOON
- **Graficos**: SVG, MP4, JPEG

---

*Generado por: mais_master_orchestrator*
*Metodo: Paralel dispatch + analisis directo*
*Ubicacion: .claude/Framework/inventario/*
*Actualizado: 2026-02-19*
