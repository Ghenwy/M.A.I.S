# INVENTARIO MAIS+ FRAMEWORK - Scripts Core

**Fecha**: 2026-02-27
**Ultima actualizacion**: 2026-02-27

---

## Scripts (243 archivos JS en .claude/core/scripts/)

**Resumen por categoria**:
- a11y: 1 | build: 2 | changelog: 10 | context: 2 | executor: 6
- github: 28 | hardening: 6 | learning: 3 | legion: 1 | memory: 1
- metrics: 2 | monitoring: 1 | **notifications: 14** | operativa: 9
- plan-mode: 4 | planning: 2 | preflight: 6 | prompt-enhancer: 12
- quality: 1 | research: 1 | scope: 1 | script_analyst: 4
- script_council: 1 | script_dev_team: 7 | script_executor: 4
- script_fixer: 4 | script_plan_creator: 4 | script_plan_creator_atdd: 1
- script_prd_gen: 3 | setup: 2 | shared: 35 | snippets: 1 | toon: 2 | validation: 1
- root: 1 (remote-sync.js)

**Total LOC (scripts/)**: ~46,482

---

## HOOKS CLAUDE CODE ACTIVOS

### SessionStart
| Script | Comando | Proposito |
|--------|---------|-----------|
| cascade-hook.js | `node .claude/core/context/cascade-hook.js session_start` | Carga contexto inicial |
| toon-sync.js | `node .claude/core/scripts/toon/toon-sync.js` | Sincroniza TOON tokens |
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js session-start`** | **Telegram: notifica inicio sesion** |

### SubagentStart
| Script | Comando | Proposito |
|--------|---------|-----------|
| cascade-hook.js | `node .claude/core/context/cascade-hook.js tool_call:Task` | Carga contexto para Task |
| toon-sync.js | `node .claude/core/scripts/toon/toon-sync.js` | Sincroniza TOON tokens |
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js subagent-start`** | **Telegram: notifica inicio subagente** |

### UserPromptSubmit
| Script | Comando | Proposito |
|--------|---------|-----------|
| prompt-enhancer-hook.js | `node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js` | Auto-enhance con two-filter intent |

### PreToolUse
| Script | Comando | Proposito |
|--------|---------|-----------|
| **hook.js** | **`node .claude/core/scripts/output-filter/hook.js`** | **Intercepta Bash, reescribe a run.js proxy -- comprime output -55-77% tokens** |

### PreCompact
| Script | Comando | Proposito |
|--------|---------|-----------|
| mais-learn-auto.js | `node .claude/core/scripts/operativa/mais-learn-auto.js` | Auto-extrae learnings (confidence >= 0.8) |
| pattern-extractor.js | `node .claude/core/scripts/learning/pattern-extractor.js --from-session` | Extrae patrones |
| memory-sync.js | `node .claude/core/scripts/learning/memory-sync.js --auto` | Sincroniza memoria |

### TaskCompleted
| Script | Comando | Proposito |
|--------|---------|-----------|
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js task-completed`** | **Telegram: notifica tarea completada** |

### Notification (idle_prompt)
| Script | Comando | Proposito |
|--------|---------|-----------|
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js idle`** | **Telegram: ping cuando Claude espera input** |

### SubagentStop
| Script | Comando | Proposito |
|--------|---------|-----------|
| auto-memory-save.js | `node .claude/core/scripts/operativa/auto-memory-save.js` | Guarda memoria automaticamente |
| memory-maintenance-hook.js | `node .claude/core/scripts/operativa/memory-maintenance-hook.js subagent-stop` | Auto-fix garbage |
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js subagent-stop`** | **Telegram: notifica fin subagente** |

### SessionEnd
| Script | Comando | Proposito |
|--------|---------|-----------|
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js session-end`** | **Telegram: notifica fin sesion** |
| memory-maintenance-hook.js | `node .claude/core/scripts/operativa/memory-maintenance-hook.js session-end` | Auto-fix garbage |
| incremental-updater.js | `node .claude/core/scripts/memory/incremental-updater.js compact` | Compacta deltas |
| tfidf-search.js | `node .claude/core/scripts/context/tfidf-search.js --index` | Rebuild TF-IDF |
| scheduled-metrics.js | `node .claude/core/scripts/metrics/scheduled-metrics.js` | Genera metricas |
| scheduled-metrics.js | `node .claude/core/scripts/metrics/scheduled-metrics.js --alert` | Check alertas |
| cascade-cache-cleanup-hook.js | `node .claude/core/context/cascade-cache-cleanup-hook.js --days=7 --silent` | Limpia cache stale |

### Hooks VACIOS
- **PreToolUse**: `[]`
- **PostToolUse**: `[]`
- **PostToolUseFailure**: `[]`
- **Stop**: `[]`

---

## NOTIFICATIONS/ (14 scripts - NUEVO v10.3.2) ~2,970 LOC

| Script | Proposito | LOC est. |
|--------|-----------|----------|
| index.js | Entry point: init(), notify(), shutdown() | ~150 |
| notification-hook.js | Lifecycle hook bridge (6 eventos) | ~200 |
| notification-bus.js | Event bus para enrutamiento de notificaciones | ~180 |
| notification-config.js | Configuracion centralizada (tokens, chat IDs) | ~120 |
| notification-pipeline.js | Pipeline de procesamiento: filter -> format -> send | ~250 |
| telegram-adapter.js | Adaptador grammy para Telegram Bot API | ~200 |
| templates.js | Templates de mensajes con Markdown formatting | ~150 |
| bot-daemon.js | Bot daemon bidireccional con Agent SDK | ~400 |
| bot-bridge-hook.js | Hook bridge para integracion con Claude Code | ~180 |
| bot-ipc.js | IPC (Inter-Process Communication) entre daemon y hooks | ~150 |
| bot-security.js | Seguridad: auth, rate limiting, token validation | ~200 |
| bot-templates.js | Templates especificos del bot daemon | ~120 |
| sdk-bridge.js | SDK Bridge: session portability, cold-start prevention | ~350 |
| gateway-http.js | HTTP API gateway en localhost:3334 | ~320 |

### Arquitectura Telegram

```
Claude Code Hooks (6 lifecycle events)
    |
    v
notification-hook.js --> notification-pipeline.js --> telegram-adapter.js --> Telegram
    |                         |
    |                         +-> notification-bus.js (event routing)
    |
bot-daemon.js (bidirectional)
    |
    +-> sdk-bridge.js (Agent SDK session)
    |       |
    |       +-> gateway-http.js (REST API :3334)
    |
    +-> bot-ipc.js (IPC with hooks)
    +-> bot-security.js (auth + rate limiting)
    +-> bot-templates.js (message formatting)
```

---

## SCRIPTS POR CATEGORIA

### changelog/ (10 scripts)

| Script | Proposito |
|--------|-----------|
| generate.js | Generador principal changelog |
| common.js | Modulo comun (git, parsing, validation) |
| commit-quality-gate.js | Validador mensajes commit |
| install-hook.js | Instalador git hooks |
| install-pre-push-hook.js | Instalador pre-push hook |
| release-notes.js | Generador release notes |
| test-hook.js | Testea git hooks |
| test-hook-interactive.js | Test interactivo |
| diagnose-hook.js | Diagnostica problemas hooks |
| pre-push-wrapper.js | Wrapper pre-push |

### operativa/ (9 scripts)

| Script | Proposito |
|--------|-----------|
| memory-bank-writer.js | Session logging a agentMemory.json |
| session-analyzer.js | Analisis sesiones |
| status-line.js | Status line para output |
| auto-memory-save.js | Auto-save memoria |
| contract-evolution-tracker.js | Tracking evolucion contratos |
| mais-learn-auto.js | Auto-extrae learnings en PreCompact |
| compact-framework-memory.js | Compactacion framework memory |
| memory-maintenance.js | Mantenimiento de memoria |
| memory-maintenance-hook.js | Hook de mantenimiento memoria |

### preflight/ (6 scripts)

| Script | Proposito |
|--------|-----------|
| ucp.js | Universal Context Provider |
| mws.js | Memory Warmup Service |
| memory-check.js | Health check memoria |
| preflight-cert.js | Generacion certificados |
| preflight-escalate.js | Escalacion preflight |
| temp-enforcer.js | Enforcer archivos temporales |

### hardening/ (6 scripts - NUEVO)

| Script | Proposito |
|--------|-----------|
| framework-health.js | Consolidated framework health check |
| release-gate.js | Production PASS/BLOCK decision |
| drift-detector.js | Deteccion de drift en configuracion |
| hardening-utils.js | Utilidades compartidas hardening |
| hook-health.js | Health check de hooks |
| script-usage-audit.js | Auditoria uso scripts |

### shared/ (35 scripts - v10.3.2+)

| Script | Proposito |
|--------|-----------|
| file-utils.js | JSON I/O operations |
| sequence-manager.js | ID generation |
| resolver-base.js | File resolution |
| preflight-protocol.js | Standardized F0 phase |
| spec-validator.js | PRD/Plan validation |
| compatibility-bridge.js | Pipeline compatibility |
| toon-helper.js | TOON compression |
| state-sync.js | Cross-command state |
| batch-runner.js | Parallel execution |
| progress-indicator.js | Visual feedback |
| project-root.js | Project root resolution |
| state-bridge.js | State bridge between commands |
| output-chunker.js | Output chunking for large outputs |
| chunk-integration.js | Chunk integration utilities |
| phase-checkpoint.js | Phase checkpoint management |
| minimum-subphases.js | Minimum subphases validation |
| constraint-validator.js | Constraint validation |

### executor/ (6 scripts incl dashboard/)

| Script | Proposito |
|--------|-----------|
| tui-dashboard.js | Dashboard TUI real-time |
| launch-tui.sh / launch-tui.ps1 | Launcher dashboard |
| dashboard/dashboard-server.js | Servidor web SSE puerto 3333 |
| dashboard/dashboard-events.js | Event bus dashboard |
| dashboard/dashboard-state.js | State manager |
| dashboard/dashboard-metrics.js | Collector metricas |

### plan-mode/ (4 scripts - NUEVO)

| Script | Proposito |
|--------|-----------|
| exit-plan-mode.js | Exit survey handler |
| reentry-detector.js | Re-entry detection |
| hash-validator.js | Plan integrity validation |
| executor-bridge.js | Executor compatibility bridge |

### script_dev_team/ (7 scripts)

| Script | Proposito |
|--------|-----------|
| pipeline-init.js | Inicializacion pipeline |
| pipeline-state.js | Estado pipeline |
| pipeline-resume.js | Resume pipeline pausado |
| pipeline-verify.js | Verificacion pipeline |
| pipeline-finalize.js | Finalizacion pipeline |
| pipeline-convergence.js | Convergencia pipeline |
| pipeline-artifacts.js | Artefactos pipeline |

### prompt-enhancer/ (12 scripts)

| Script | Proposito |
|--------|-----------|
| cli.js | CLI para prompt-enhancer |
| index.js | Entry point |
| mais-prompt-enhancer.js | Core del prompt enhancer |
| mode-detector.js | Deteccion modo (Linear/ToT) |
| task-classifier.js | Clasificacion tareas |
| component-templates.js | Templates de componentes |
| enhancement-matrix.js | Matriz de mejora |
| intent-filter.js | Filtrado de intenciones |
| environment-detector.js | Deteccion de entorno |
| prompt-enhancer-hook.js | Hook principal |
| enhance-suggestion-hook.js | Hook para sugerencias |
| test.js | Tests del prompt enhancer |

### Otros scripts

| Categoria | Scripts | Proposito |
|-----------|---------|-----------|
| build/ | agent-indexer.js, skills-indexer.js | Indexacion |
| context/ | compressor.js, tfidf-search.js | Context management |
| github/ | board-sync.js | Board sync via GraphQL |
| github/ | branch-awareness.js | Branch context detection |
| github/ | ci-intelligence.js | CI failure pattern analysis |
| github/ | ci-patterns.json | CI pattern data |
| github/ | ci-patterns.toon | CI pattern data (TOON) |
| github/ | github-actions.js | CLI router Phase 1+2 (26 cmds) |
| github/ | github-agents.js | CLI router Phase 4 (9 cmds) |
| github/ | github-branches.js | Branch domain module |
| github/ | github-client.js | HTTP client + token mgmt |
| github/ | github-issues.js | Issues domain module |
| github/ | github-milestones.js | Milestones domain module |
| github/ | github-prs.js | PRs domain module |
| github/ | github-workflows.js | Workflows domain module |
| github/ | health-score.js | Vitality score computation |
| github/ | issue-graph.js | Issue dependency graph |
| github/ | issue-triager.js | AI issue triage |
| github/ | label-manager.js | Label CRUD |
| github/ | memory-recovery.js | Memory recovery from GitHub |
| github/ | playbook-verifier.js | Playbook link verification |
| github/ | pr-reviewer.js | AI PR review |
| github/ | README.md | GitHub module documentation |
| github/ | release-utils.js | Release creation helpers |
| github/ | safety-guard.js | Autonomous action kill switch |
| github/ | test-reporter.js | Test result reporting |
| github/ | velocity-calculator.js | DORA + issue + commit velocity |
| github/ | webhook-router.js | Webhook event routing |
| github/ | webhook-server.js | Webhook HTTP server (HMAC) |
| github/ | workflow-generator.js | CI YAML template generator |
| learning/ | evidence-collector.js, memory-sync.js, pattern-extractor.js | Aprendizaje |
| legion/ | sync-legion-agents.js | Sync agentes legion |
| memory/ | incremental-updater.js | Updates incrementales |
| metrics/ | correction-metrics.js, scheduled-metrics.js | Metricas |
| monitoring/ | remote-monitor.js | Monitoreo remoto |
| planning/ | complexity-analyzer.js, learning-prd-engine.js | Planificacion |
| quality/ | snippet-quality-scorer.js | Calidad snippets |
| research/ | parallel-aggregator.js | Research paralelo |
| scope/ | scope-calculator.js | Scope calculator |
| script_analyst/ | 4 scripts | Analysis tools |
| script_council/ | dod-verify.js | DoD verification |
| script_executor/ | 4 scripts | Executor tools |
| script_fixer/ | 4 scripts | Fixer tools |
| script_plan_creator/ | 4 scripts | Plan creation |
| script_plan_creator_atdd/ | atdd-cycle-tracker.js | ATDD cycles |
| script_prd_gen/ | 3 scripts | PRD generation |
| setup/ | mais-start.js, mcp-setup.js | Setup |
| snippets/ | snippet-quality-scorer.js | Snippet scoring |
| toon/ | toon-manager.js, toon-sync.js | TOON format |
| validation/ | gate-runner.js | Quality gates |
| a11y/ | a11y-quick-checks.js | Accessibility |

---

## CleanCode Profiles (26 YAML)

| Perfil | Dominio |
|--------|---------|
| general.yaml | Reglas generales |
| typescript.yaml | TypeScript ES2022+ |
| javascript.yaml | JavaScript ES2022+ |
| python.yaml | Python 3.10+ |
| java.yaml | Java 17+ |
| go.yaml | Go 1.21+ |
| rust.yaml | Rust 1.70+ |
| react.yaml | React 18+ |
| vue.yaml | Vue 3+ |
| angular.yaml | Angular 17+ |
| astro.yaml | Astro 4+ |
| nodejs.yaml | Node.js 20+ |
| express.yaml | Express 4+ |
| fastapi.yaml | FastAPI 0.100+ |
| flask.yaml | Flask 3+ |
| django.yaml | Django 5+ |
| springboot.yaml | Spring Boot 3+ |
| dotnet.yaml | .NET 8+ |
| php.yaml | PHP 8.2+ |
| dart.yaml | Dart 3+ |
| flutter.yaml | Flutter 3+ |
| html5.yaml | HTML5/CSS3 |
| mcp.yaml | MCP servers |
| testing.yaml | Test frameworks |
| styles.yaml | CSS/SCSS/Tailwind |

### Metricas Limite (General)

| Metrica | Limite |
|---------|--------|
| CCN por funcion | 15 |
| LOC por funcion | 125 |
| LOC por modulo | 650 |
| Profundidad nesting | 5 |
| Parametros por funcion | 5 |
| Exports por modulo | 15 |

---

## Flujo de Ejecucion por Evento

```
SessionStart:
  cascade-hook.js session_start -> toon-sync.js -> notification-hook.js session-start

UserPromptSubmit:
  prompt-enhancer-hook.js (two-filter intent)

SubagentStart:
  cascade-hook.js tool_call:Task -> toon-sync.js -> notification-hook.js subagent-start

PreCompact:
  mais-learn-auto.js -> pattern-extractor.js -> memory-sync.js

TaskCompleted:
  notification-hook.js task-completed

Notification(idle_prompt):
  notification-hook.js idle

SubagentStop:
  auto-memory-save.js -> memory-maintenance-hook.js -> notification-hook.js subagent-stop

SessionEnd:
  notification-hook.js session-end -> memory-maintenance-hook.js ->
  incremental-updater.js -> tfidf-search.js -> scheduled-metrics.js ->
  scheduled-metrics.js --alert -> cascade-cache-cleanup-hook.js
```

---

*Generado por: mais_cto*
*Verificado contra settings.template.json - 2026-02-27*
