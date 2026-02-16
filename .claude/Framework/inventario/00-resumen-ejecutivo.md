# INVENTARIO MAIS+ FRAMEWORK - Resumen Ejecutivo

**Fecha**: 2026-02-16
**Version Framework**: v9.9.1
**Agente**: mais_master_orchestrator

---

## Metricas Clave

| Metrica | Valor |
|---------|-------|
| **Total archivos** | 416 |
| **Archivos .claude** | ~350 |
| **Lineas documentacion (MD)** | 33,358 |
| **Lineas codigo (JS)** | 11,980 |
| **Lineas configuracion (YAML/JSON)** | ~5,000 |
| **Activos graficos (SVG/MP4/JPEG)** | 69 |

---

## Componentes Principales

### Agents (20)
- 10 platform agents (especialistas)
- 10 legion swarm (mais_z_legion1-10)
- Protocolo F0-F8 implementado
- DoD con evidencia obligatoria

### Skills (28)
- 4 Frontend (design-patterns, shadcn, tailwind, slides)
- 2 Backend (mastery, senior-backend)
- 4 Languages (typescript, python, java, js)
- 2 Architecture (senior-architect, design-system)
- 3 Ops (reliability, tools, playwright)
- 5 Research/Planning (deepresearch, brainstorming, planning-tools, game-changing, micro)
- 8 Automation/Tooling (parallel-dispatch, changelog, code-analysis, quality, security, ui-a11y, astro)

### Commands (8)
- /mais_start - Init framework
- /mais_prd_gen - PRD/Specs
- /mais_plan_creator - Implementation plan
- /mais_plan_creator_atdd - ATDD plan
- /mais_executor - Execute plans
- /mais_analyst_debug - Analysis
- /mais_fixer - Fixes
- /tui - Dashboard monitoring

### Core Scripts (34)
- 5 changelog (generate, common, hooks, release-notes)
- 5 operativa (memory-bank-writer, session-analyzer, status-line, auto-memory-save)
- 4 preflight (ucp, mws, memory-check, temp-enforcer)
- 3 executor (tui-dashboard, launch-tui)
- 2 setup (mais-start, mcp-setup)
- 2 planning (complexity-analyzer, learning-prd-engine)
- 2 toon (toon-manager, toon-sync)
- Otros (legion-sync, a11y-checks, research-aggregator)

### CleanCode Profiles (26)
angular, astro, dart, django, dotnet, express, fastapi, flask, flutter, general, go, html5, java, javascript, mcp, nodejs, php, python, react, rust, springboot, styles, testing, typescript, vue

---

## Sistema de Memoria (Three-Tier)

| Archivo | Proposito | Entradas |
|---------|-----------|----------|
| agentMemory.json | Logs de ejecucion | 24 |
| frameworkMemory.json | Base de conocimiento | 4 |
| maisMemory.json | Patrones de comportamiento | 7 |

---

## Patio/Backlog

| Propuesta | Estado |
|-----------|--------|
| 2m0rr0w.md | Research backlog ordenado por dificultad |
| cascade-v2-proposal.md | Propuesta evolucion cascade |
| scope-matrix-implementation-guide.md | Guia implementacion |
| bootstrap-learning-data.json | Datos aprendizaje inicial |

---

## Research Artifacts (Framework/docs/research)

| Codigo | Tema | Fuentes | Confianza |
|--------|------|---------|-----------|
| RESEARCH-01 | JSON vs TOML | 15 | 85% |
| RESEARCH-02 | Dashboard Architecture | 20 | 85% |
| RESEARCH-03 | Prompt Enhancer | 35 | 85% |
| RESEARCH-04 | Context Knowledge System | 45 | 85% |
| RESEARCH-05 | Pipeline Command Router | - | - |
| RESEARCH-06 | Self-Correction System | - | - |
| RESEARCH-07 | RAG Graph Implementation | 39 | 85% |
| RESEARCH-08 | Mini IDE Implementation | 25 | 82% |
| RESEARCH-09 | Desktop App Wrapper | 25 | 88% |

---

## Deuda Tecnica Identificada

| Tipo | Cantidad | Severidad |
|------|----------|-----------|
| Placeholders MB-XXXXXX | 41 | LOW (templates) |
| Documentacion incompleta | 3 skills | MEDIUM |
| Scripts sin tests | ~34 | LOW |

---

## Calidad General

| Aspecto | Estado | Nota |
|---------|--------|------|
| Documentacion | EXCELENTE | 33K+ lineas, cobertura completa |
| Estructura | EXCELENTE | Modular, jerarquica |
| Scripts | BUENO | Zero dependencies, Windows compatible |
| Memoria | OPERATIVO | Three-tier funcional |
| CleanCode | COMPLETO | 26 perfiles lenguaje |

---

## Stack Tecnologico

- **Runtime**: Node.js
- **Dependencias**: glob, @toon-format/toon (2 minimas)
- **Formatos**: Markdown, YAML, JSON, TOON
- **Graficos**: SVG, MP4, JPEG

---

*Generado por: mais_master_orchestrator*
*Metodo: Paralel dispatch + analisis directo*
*Ubicacion: .claude/Framework/inventario/*
