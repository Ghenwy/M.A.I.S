# INVENTARIO MAIS+ FRAMEWORK - Estructura de Directorios

**Fecha**: 2026-02-16

---

## Arbol de Directorios Principal

```
C:\Proyectos\Mais+Framework\
|
+-- .claude/                          # Framework core
|   +-- CLAUDE.md                     # Source of Truth (SOT)
|   +-- CHANGELOG.md                  # Historial cambios
|   |
|   +-- agents/                       # 20 agentes especialistas
|   |   +-- CLAUDE.md                 # Indice agentes
|   |   +-- mais_master_orchestrator.md
|   |   +-- mais_technical_excellence.md
|   |   +-- mais_back_api_platform.md
|   |   +-- mais_frontend_ui_platform.md
|   |   +-- mais_mobile_platform.md
|   |   +-- mais_deep_researcher.md
|   |   +-- mais_quality_assurance.md
|   |   +-- mais_security_specialist.md
|   |   +-- mais_ops_guardian.md
|   |   +-- mais_ui_ux_visual.md
|   |   +-- mais_z_legion[1-10].md    # 10 agentes swarm
|   |
|   +-- commands/                     # 8 comandos workflow
|   |   +-- CLAUDE.md                 # Indice comandos
|   |   +-- mais_start.md
|   |   +-- mais_prd_gen.md
|   |   +-- mais_plan_creator.md
|   |   +-- mais_plan_creator_atdd.md
|   |   +-- mais_executor.md
|   |   +-- mais_analyst_debug.md
|   |   +-- mais_fixer.md
|   |   +-- tui.md
|   |
|   +-- core/                         # Infraestructura core
|   |   +-- CLAUDE.md                 # Indice core
|   |   |
|   |   +-- brandBook/                # Design tokens MAIS+
|   |   |   +-- MAIS-brandbook.md
|   |   |
|   |   +-- cleanCode/                # 26 perfiles lenguaje
|   |   |   +-- general.yaml
|   |   |   +-- typescript.yaml
|   |   |   +-- python.yaml
|   |   |   +-- [... 23 mas]
|   |   |
|   |   +-- scopeMatrix/              # Definiciones alcance
|   |   |   +-- scope-matrix.md
|   |   |
|   |   +-- scripts/                  # 34 scripts ejecutables
|   |   |   +-- build/
|   |   |   +-- changelog/
|   |   |   +-- executor/
|   |   |   +-- legion/
|   |   |   +-- operativa/
|   |   |   +-- planning/
|   |   |   +-- preflight/
|   |   |   +-- research/
|   |   |   +-- setup/
|   |   |   +-- toon/
|   |   |   +-- a11y/
|   |   |
|   |   +-- templates/                # Plantillas
|   |   |   +-- agentMemory/
|   |   |   +-- frameworkMemory/
|   |   |   +-- maisMemory/
|   |   |   +-- plans/
|   |   |   +-- progress/
|   |   |   +-- specs/
|   |   |   +-- errors/
|   |   |
|   |   +-- assetsGraficos/           # Activos visuales
|   |       +-- imagenes/
|   |           +-- svg/
|   |           +-- logos/
|   |           +-- imgMarca/
|   |           +-- Fondos/
|   |       +-- videos/
|   |
|   +-- Framework/                    # Outputs runtime
|   |   +-- CLAUDE.md
|   |   +-- agents/                   # Reportes agentes
|   |   +-- commands/                 # Estados comandos
|   |   +-- docs/                     # Documentacion generada
|   |   |   +-- research/             # Artefactos research
|   |   |   +-- ai/                   # Analisis IA
|   |   +-- temp/                     # Archivos temporales
|   |   +-- cache/                    # Cache cascade
|   |   +-- DocContratos/             # Contratos
|   |   +-- preflight/                # Certificados
|   |   +-- projects/                 # Proyectos generados
|   |
|   +-- Memory/                       # Sistema memoria 3-tier
|   |   +-- CLAUDE.md
|   |   +-- agentMemory.json          # Logs ejecucion
|   |   +-- frameworkMemory.json      # Base conocimiento
|   |   +-- maisMemory.json           # Patrones comportamiento
|   |
|   +-- skills/                       # 28 skills
|   |   +-- CLAUDE.md                 # Indice skills
|   |   +-- mais-frontend-design-patterns/
|   |   +-- mais-shadcn-compact/
|   |   +-- mais-tailwind-complete/
|   |   +-- mais-frontend-slides/
|   |   +-- mais-backend-mastery/
|   |   +-- senior-backend/
|   |   +-- mais-typescript/
|   |   +-- mais-python/
|   |   +-- mais-java/
|   |   +-- mais-js/
|   |   +-- senior-architect/
|   |   +-- mais-design-system-intelligence/
|   |   +-- mais-ui-a11y-tools/
|   |   +-- mais-ops-reliability/
|   |   +-- mais-ops-tools/
|   |   +-- mais-playwright/
|   |   +-- mais-deepresearch/
|   |   +-- mais-deepresearchmicro/
|   |   +-- mais-game-changing-features/
|   |   +-- mais-brainstorming/
|   |   +-- mais-planning-tools/
|   |   +-- mais-dispatching-parallel-agents/
|   |   +-- changelog/
|   |   +-- mais-code-analysis/
|   |   +-- mais-quality-tools/
|   |   +-- mais-security-tools/
|   |   +-- mais-astro/
|   |
|   +-- rules/                        # Reglas base
|       +-- rules.md
|
+-- patio/                            # Propuestas/backlog
|   +-- 2m0rr0w.md                    # Research backlog
|   +-- cascade-v2-proposal.md
|   +-- scope-matrix-implementation-guide.md
|   +-- bootstrap-learning-data.json
|
+-- package.json                      # Dependencias (2)
+-- .gitignore                        # Exclusiones
+-- CLAUDE.md                         # Root instructions
```

---

## Conteo por Directorio

| Directorio | Archivos MD | Archivos JS | Archivos YAML | Archivos JSON |
|------------|-------------|-------------|---------------|---------------|
| .claude/agents/ | 21 | 0 | 0 | 0 |
| .claude/commands/ | 9 | 0 | 0 | 0 |
| .claude/skills/ | 65 | 0 | 0 | 0 |
| .claude/core/scripts/ | 0 | 34 | 0 | 0 |
| .claude/core/cleanCode/ | 0 | 0 | 26 | 0 |
| .claude/Memory/ | 1 | 0 | 0 | 3 |
| .claude/Framework/ | 12 | 0 | 5 | 28 |
| patio/ | 3 | 0 | 0 | 1 |

---

## Metricas de Tamano

| Tipo | Cantidad | Lineas |
|------|----------|--------|
| Markdown (.md) | 130 | 33,358 |
| JavaScript (.js) | 39 | 11,980 |
| YAML (.yaml) | 37 | ~3,500 |
| JSON (.json) | 43 | ~1,500 |
| SVG (.svg) | 69 | N/A |
| TOON (.toon) | 17 | N/A |

---

*Generado por: mais_master_orchestrator*
