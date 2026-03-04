# INVENTARIO MAIS+ FRAMEWORK - Estructura de Directorios

**Fecha**: 2026-03-04

---

## Arbol de Directorios Principal

```
.claude/                                 # Framework core
|-- CLAUDE.md                            # Source of Truth (SOT) v10.2.2
|-- CHANGELOG.md                         # Historial cambios
|
|-- agents/                              # 34 agentes v2.1.1
|   |-- CLAUDE.md                        # Indice agentes
|   |-- escalation-matrix.json           # 56 entries v2.1
|   |-- mais_cto.md                      # Challenger
|   |-- mais_front_master.md             # Masters (7)
|   |-- mais_back_master.md
|   |-- mais_qa_master.md
|   |-- mais_security_master.md
|   |-- mais_ops_docs_master.md
|   |-- mais_styles_master.md
|   |-- mais_tech_excell.md
|   |-- mais_front_one.md                # Diamonds (12)
|   |-- mais_front_two.md
|   |-- mais_back_one.md
|   |-- mais_back_two.md
|   |-- mais_qa_one.md
|   |-- mais_qa_two.md
|   |-- mais_sec_one.md
|   |-- mais_sec_two.md
|   |-- mais_ops_docs_one.md
|   |-- mais_styles_one.md
|   |-- mais_tech_one.md
|   |-- mais_researcher.md
|   |-- mais_front_worker_one.md         # Emeralds (14)
|   |-- mais_front_worker_two.md
|   |-- mais_front_worker_three.md
|   |-- mais_back_worker_one.md
|   |-- mais_back_worker_two.md
|   |-- mais_back_worker_three.md
|   |-- mais_qa_worker_one.md
|   |-- mais_qa_worker_two.md
|   |-- mais_qa_worker_three.md
|   |-- mais_sec_worker_one.md
|   |-- mais_sec_worker_two.md
|   |-- mais_ops_docs_worker_one.md
|   |-- mais_styles_worker_one.md
|   |-- mais_tech_worker_one.md
|   +-- README.md
|
|-- commands/                            # 12 comandos workflow
|   |-- CLAUDE.md                        # Indice comandos
|   |-- mais_start.md
|   |-- mais_prd_gen.md
|   |-- mais_plan_creator.md
|   |-- mais_plan_creator_atdd.md
|   |-- mais_plan_mode.md
|   |-- mais_executor.md
|   |-- mais_analyst_debug.md
|   |-- mais_fixer.md
|   |-- mais_dev_team.md
|   |-- mais_council.md
|   |-- mais_webOS.md
|   +-- tui.md
|
|-- core/                                # Infraestructura core
|   |-- CLAUDE.md                        # Indice core
|   |
|   |-- assetsGraficos/                  # Activos visuales
|   |   |-- imagenes/
|   |   |   |-- svg/ (iconos/color, iconos/mono, graficos, sprites)
|   |   |   |-- logos/
|   |   |   |-- imgMarca/
|   |   |   +-- Fondos/
|   |   +-- videos/
|   |
|   |-- brandBook/                       # Design tokens MAIS+
|   |   +-- MAIS-brandbook.md
|   |
|   |-- cleanCode/                       # 26 perfiles lenguaje (YAML)
|   |
|   |-- context/                         # Cascade v2.0 (14 JS scripts)
|   |
|   |-- contracts/                       # Contract definitions
|   |
|   |-- data/                            # Data files
|   |
|   |-- hooks/                           # Hook definitions
|   |
|   |-- index/                           # Machine-readable indexes
|   |   |-- agents.json
|   |   +-- skills.json
|   |
|   |-- playBooks/                       # Operational guides
|   |   |-- agentsPreflight.md
|   |   +-- github.md
|   |
|   |-- scopeMatrix/                     # Definiciones alcance
|   |   +-- scope-matrix.md
|   |
|   |-- scripts/                         # 138 scripts ejecutables
|   |   |-- a11y/                        # 1 script
|   |   |-- build/                       # 2 scripts (agent-indexer, skills-indexer)
|   |   |-- changelog/                   # 10 scripts
|   |   |-- context/                     # 2 scripts
|   |   |-- executor/                    # 6 scripts (incl dashboard/)
|   |   |-- github/                      # 1 script
|   |   |-- hardening/                   # 6 scripts (NUEVO)
|   |   |-- learning/                    # 3 scripts
|   |   |-- legion/                      # 1 script
|   |   |-- memory/                      # 1 script
|   |   |-- metrics/                     # 2 scripts
|   |   |-- monitoring/                  # 1 script (NUEVO)
|   |   |-- notifications/              # 14 scripts (NUEVO - Telegram)
|   |   |-- operativa/                   # 9 scripts
|   |   |-- plan-mode/                   # 4 scripts (NUEVO)
|   |   |-- planning/                    # 2 scripts
|   |   |-- preflight/                   # 6 scripts
|   |   |-- prompt-enhancer/             # 12 scripts
|   |   |-- quality/                     # 1 script
|   |   |-- research/                    # 1 script
|   |   |-- scope/                       # 1 script
|   |   |-- script_analyst/              # 4 scripts
|   |   |-- script_council/              # 1 script
|   |   |-- script_dev_team/             # 7 scripts
|   |   |-- script_executor/             # 4 scripts
|   |   |-- script_fixer/               # 4 scripts
|   |   |-- script_plan_creator/         # 4 scripts
|   |   |-- script_plan_creator_atdd/    # 1 script
|   |   |-- script_prd_gen/              # 3 scripts
|   |   |-- setup/                       # 2 scripts
|   |   |-- shared/                      # 17 scripts (NUEVO v10.2.2)
|   |   |-- snippets/                    # 1 script
|   |   |-- toon/                        # 2 scripts
|   |   +-- validation/                  # 1 script
|   |
|   |-- software/                        # Software definitions
|   |
|   +-- test/                            # Test framework (42 test scripts)
|       |-- runner.js
|       |-- analyst/ | build/ | cascade/ | changelog/ | context/
|       |-- critical/ | dashboard/ | dev_team/ | executor/
|       |-- fixer/ | hardening/ | integration/ | memory/
|       |-- notifications/ | pipeline/ | plan_creator/
|       |-- plan_creator_atdd/ | prd_gen/ | preflight/
|       |-- scope/ | scripts/ | selfcorrection/ | structure/
|       |-- suites/ | toon/
|
|-- docs/                                # Documentacion
|   +-- ai/
|       +-- telegram-control/            # Docs Telegram (NUEVO)
|           |-- 10x/session-1.md
|           |-- bot-setup-guide.md
|           +-- implementation-spec.md
|
|-- Framework/                           # Outputs runtime
|   |-- CLAUDE.md
|   |-- agents/                          # Reportes agentes
|   |-- commands/                        # Estados comandos
|   |-- docs/                            # Documentacion generada
|   |   |-- COMMAND-CONTRACTS-MATRIX.md
|   |   |-- HOOKS-MATCHERS-GUIDE.md
|   |   |-- MCP-SETUP.md
|   |   +-- MEMORY-MAINTENANCE-AUTOPILOT.md
|   |-- DocContratos/                    # Contratos
|   |-- inventario/                      # Este inventario (15 archivos)
|   |-- preflight/                       # Certificados
|   |-- projects/                        # Proyectos generados
|   |-- temp/                            # Temporales (CANONICAL)
|   +-- cache/                           # Cache cascade
|
|-- Memory/                              # Sistema memoria 3-tier
|   |-- CLAUDE.md
|   |-- agentMemory.json                 # Logs ejecucion (36 entradas)
|   |-- frameworkMemory.json             # Base conocimiento (4 entradas)
|   +-- maisMemory.json                  # Patrones comportamiento (2 entradas)
|
|-- output-styles/                       # Estilos de salida
|   +-- mais-montse.md
|
|-- rules/                               # Reglas base
|   |-- rules.md                         # Reglas criticas
|   |-- github-rules.md                  # Reglas GitHub
|   |-- slash-rules.md                   # Reglas slash commands
|   |-- auto-commit-rules.md             # Reglas auto-commit
|   +-- README.md
|
|-- skills/                              # 38 skills
|   |-- CLAUDE.md                        # Indice skills
|   |-- changelog/
|   |-- mais-astro/
|   |-- mais-backend-mastery/
|   |-- mais-brainstorming/
|   |-- mais-code-analysis/
|   |-- mais-context/
|   |-- mais-dashboard/
|   |-- mais-deepresearch/
|   |-- mais-deepresearchmicro/
|   |-- mais-design-system-intelligence/
|   |-- mais-dispatching-parallel-agents/
|   |-- mais-enhance/
|   |-- mais-frontend-design-patterns/
|   |-- mais-frontend-slides/
|   |-- mais-game-changing-features/
|   |-- mais-git-sync/
|   |-- mais-github-actions/
|   |-- mais-gitlab-actions/             # NUEVO
|   |-- mais-java/
|   |-- mais-js/
|   |-- mais-learn/
|   |-- mais-ops-reliability/
|   |-- mais-ops-tools/
|   |-- mais-planning-tools/
|   |-- mais-playwright/
|   |-- mais-python/
|   |-- mais-quality-tools/
|   |-- mais-security-tools/
|   |-- mais-shadcn-compact/
|   |-- mais-tailwind-complete/
|   |-- mais-telegram/                   # NUEVO - Telegram bot daemon management
|   |-- mais-typescript/
|   |-- mais-ui-a11y-tools/
|   |-- remote-monitor/                  # NUEVO
|   |-- remote-sync/                     # NUEVO
|   |-- senior-architect/
|   |-- senior-backend/
|   +-- senior-frontend/
|
|-- templates/                           # Templates y prompts
|   |-- CLAUDE.md
|   |-- errors/
|   |-- html/ (layouts, snippets-utilizables, starters, webapp)
|   |-- memory/ (agent, framework, mais)
|   |-- pipeline/
|   |-- plan-mode/
|   |-- prompts/ (generation, operational)
|   |-- schemas/ (plans, progress, specs)
|   |-- scope/
|   +-- shared/
|
+-- settings.template.json              # Config template (committed)
```

---

## Conteo por Directorio

| Directorio | Archivos MD | Archivos JS | Archivos YAML | Archivos JSON |
|------------|-------------|-------------|---------------|---------------|
| .claude/agents/ | 37 | 0 | 0 | 0 |
| .claude/commands/ | 14 | 0 | 0 | 0 |
| .claude/skills/ | 41+ | 0 | 0 | 0 |
| .claude/core/scripts/ | 0 | 138 | 0 | 0 |
| .claude/core/context/ | 0 | 14 | 0 | 0 |
| .claude/core/cleanCode/ | 0 | 0 | 26 | 0 |
| .claude/core/test/ | 0 | 42 | 0 | 0 |
| .claude/Memory/ | 1 | 0 | 0 | 3 |
| .claude/Framework/ | 20+ | 0 | 2 | 30+ |
| .claude/templates/ | 40+ | 0 | 0 | 10+ |

---

## Metricas de Tamano

| Tipo | Cantidad | Lineas |
|------|----------|--------|
| Markdown (.md) | 352 | 66,133 |
| JavaScript (.js) | 202 | 66,688 |
| YAML (.yaml) | 68 | ~5,000 |
| JSON (.json) | 194 | ~10,000 |
| SVG (.svg) | 69 | N/A |
| TOON (.toon) | 162 | N/A |
| JPEG (.jpeg) | 9 | N/A |
| MP4 (.mp4) | 6 | N/A |

---

*Generado por: mais_master_orchestrator*
*Actualizado: 2026-03-04*
