# MAIS+ Framework - Inventario Completo de Scripts

**Generado**: 2026-02-27
**Total de Scripts**: 243 (en core/scripts/) + 14 en core/context/
**Categorias**: 34 subdirectorios + 1 root
**Estado**: VERIFICADO - Solo informacion real

---

## HOOKS CLAUDE CODE ACTIVOS (Verificados en settings.template.json)

Estos scripts se ejecutan AUTOMATICAMENTE cuando ocurre el evento indicado.

### SessionStart (Inicio de sesion)
| Script | Comando | Proposito |
|--------|---------|-----------|
| cascade-hook.js | `node .claude/core/context/cascade-hook.js session_start` | Carga contexto inicial |
| toon-sync.js | `node .claude/core/scripts/toon/toon-sync.js` | Sincroniza TOON tokens |
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js session-start`** | **Telegram: notifica inicio sesion** |

### SubagentStart (Inicio de subagente)
| Script | Comando | Proposito |
|--------|---------|-----------|
| cascade-hook.js | `node .claude/core/context/cascade-hook.js tool_call:Task` | Carga contexto para Task |
| toon-sync.js | `node .claude/core/scripts/toon/toon-sync.js` | Sincroniza TOON tokens |
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js subagent-start`** | **Telegram: notifica inicio subagente** |

### UserPromptSubmit (Cuando usuario envia prompt)
| Script | Comando | Proposito |
|--------|---------|-----------|
| prompt-enhancer-hook.js | `node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js` | Auto-enhance con two-filter intent |

### PreCompact (Antes de compactar contexto)
| Script | Comando | Proposito |
|--------|---------|-----------|
| mais-learn-auto.js | `node .claude/core/scripts/operativa/mais-learn-auto.js` | Auto-extrae learnings (confidence >= 0.8) |
| pattern-extractor.js | `node .claude/core/scripts/learning/pattern-extractor.js --from-session` | Extrae patrones |
| memory-sync.js | `node .claude/core/scripts/learning/memory-sync.js --auto` | Sincroniza memoria |

### TaskCompleted (Tarea completada)
| Script | Comando | Proposito |
|--------|---------|-----------|
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js task-completed`** | **Telegram: notifica tarea completada** |

### Notification (idle_prompt)
| Script | Comando | Proposito |
|--------|---------|-----------|
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js idle`** | **Telegram: ping cuando Claude espera input** |

### SubagentStop (Fin de subagente)
| Script | Comando | Proposito |
|--------|---------|-----------|
| auto-memory-save.js | `node .claude/core/scripts/operativa/auto-memory-save.js` | Guarda memoria automaticamente |
| memory-maintenance-hook.js | `node .claude/core/scripts/operativa/memory-maintenance-hook.js subagent-stop` | Auto-fix garbage |
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js subagent-stop`** | **Telegram: notifica fin subagente** |

### SessionEnd (Fin de sesion)
| Script | Comando | Proposito |
|--------|---------|-----------|
| **notification-hook.js** | **`node .claude/core/scripts/notifications/notification-hook.js session-end`** | **Telegram: notifica fin sesion** |
| memory-maintenance-hook.js | `node .claude/core/scripts/operativa/memory-maintenance-hook.js session-end` | Auto-fix garbage |
| incremental-updater.js | `node .claude/core/scripts/memory/incremental-updater.js compact` | Compacta deltas |
| tfidf-search.js | `node .claude/core/scripts/context/tfidf-search.js --index` | Rebuild TF-IDF |
| scheduled-metrics.js | `node .claude/core/scripts/metrics/scheduled-metrics.js` | Genera metricas |
| scheduled-metrics.js | `node .claude/core/scripts/metrics/scheduled-metrics.js --alert` | Check alertas |
| cascade-cache-cleanup-hook.js | `node .claude/core/context/cascade-cache-cleanup-hook.js --days=7 --silent` | Limpia cache stale |

### Hooks VACIOS (No configurados)
- **PreToolUse**: `[]` - VACIO
- **PostToolUse**: `[]` - VACIO
- **PostToolUseFailure**: `[]` - VACIO
- **Stop**: `[]` - VACIO

---

## SCRIPTS POR CATEGORIA

### notifications/ (14 scripts - NUEVO v10.3.2) ~2,970 LOC

| Script | Tipo | Proposito |
|--------|------|-----------|
| index.js | Entry point | init(), notify(), shutdown() |
| notification-hook.js | Hook bridge | Lifecycle hook bridge (6 eventos) |
| notification-bus.js | Modulo | Event bus para enrutamiento |
| notification-config.js | Modulo | Configuracion centralizada (tokens, chat IDs) |
| notification-pipeline.js | Modulo | Pipeline: filter -> format -> send |
| telegram-adapter.js | Modulo | Adaptador grammy para Telegram Bot API |
| templates.js | Modulo | Templates con Markdown formatting |
| bot-daemon.js | CLI/Daemon | Bot daemon bidireccional con Agent SDK (~400 LOC) |
| bot-bridge-hook.js | Hook bridge | Integracion con Claude Code hooks |
| bot-ipc.js | Modulo | IPC entre daemon y hooks |
| bot-security.js | Modulo | Auth, rate limiting, token validation |
| bot-templates.js | Modulo | Templates del bot daemon |
| sdk-bridge.js | Modulo | SDK Bridge: session portability, cold-start prevention (~350 LOC) |
| gateway-http.js | CLI/Server | HTTP API gateway en localhost:3334 (~320 LOC) |

### shared/ (35 scripts - v10.3.2+) ~2,500 LOC

| Script | Tipo | Proposito |
|--------|------|-----------|
| file-utils.js | Modulo | JSON I/O operations (readJson, writeJson, fileExists) |
| sequence-manager.js | Modulo | ID generation (getNextSequence, generateHash) |
| resolver-base.js | Modulo | File resolution (resolveInput, autoDetectLatest) |
| preflight-protocol.js | Modulo | Standardized F0 phase (executePreflight) |
| spec-validator.js | Modulo | PRD/Plan validation (validateSpec) |
| compatibility-bridge.js | Modulo | Pipeline compatibility (validatePRDtoPlan) |
| toon-helper.js | Modulo | TOON compression (toonRead, toonWrite) |
| state-sync.js | Modulo | Cross-command state (registerState, getState) |
| batch-runner.js | Modulo | Parallel execution (batchRun) |
| progress-indicator.js | Modulo | Visual feedback (ProgressBar, Spinner) |
| project-root.js | Modulo | Project root resolution |
| state-bridge.js | Modulo | State bridge between commands |
| output-chunker.js | Modulo | Output chunking for large outputs |
| chunk-integration.js | Modulo | Chunk integration utilities |
| phase-checkpoint.js | Modulo | Phase checkpoint management |
| minimum-subphases.js | Modulo | Minimum subphases validation |
| constraint-validator.js | Modulo | Constraint validation |

### hardening/ (6 scripts - NUEVO)

| Script | Tipo | Proposito |
|--------|------|-----------|
| framework-health.js | CLI | Consolidated framework health check |
| release-gate.js | CLI | Production PASS/BLOCK decision |
| drift-detector.js | CLI | Deteccion de drift en configuracion |
| hardening-utils.js | Modulo | Utilidades compartidas hardening |
| hook-health.js | CLI | Health check de hooks |
| script-usage-audit.js | CLI | Auditoria uso scripts |

### changelog/ (10 scripts)

| Script | Tipo | Proposito |
|--------|------|-----------|
| generate.js | CLI | Generador principal changelog |
| common.js | Modulo | Modulo comun (git, parsing, validation) |
| commit-quality-gate.js | Git hook | Validador mensajes commit |
| install-hook.js | CLI | Instalador commit-msg hook |
| install-pre-push-hook.js | CLI | Instalador pre-push hook |
| release-notes.js | CLI | Generador release notes |
| test-hook.js | CLI | Testea git hooks |
| test-hook-interactive.js | CLI | Test interactivo |
| diagnose-hook.js | CLI | Diagnostica problemas hooks |
| pre-push-wrapper.js | Git hook | Wrapper pre-push |

### operativa/ (9 scripts)

| Script | Tipo | Proposito |
|--------|------|-----------|
| memory-bank-writer.js | CLI | Session logging a agentMemory.json |
| session-analyzer.js | CLI | Analisis sesiones JSONL |
| status-line.js | CLI | Status line para output |
| auto-memory-save.js | Hook | Auto-save memoria (SubagentStop) |
| contract-evolution-tracker.js | CLI | Tracking evolucion contratos |
| mais-learn-auto.js | Hook | Auto-extrae learnings (PreCompact) |
| compact-framework-memory.js | CLI | Compactacion framework memory |
| memory-maintenance.js | CLI | Mantenimiento de memoria |
| memory-maintenance-hook.js | Hook | Hook mantenimiento memoria |

### prompt-enhancer/ (12 scripts)

| Script | Tipo | Proposito |
|--------|------|-----------|
| cli.js | CLI | CLI para prompt enhancer |
| index.js | Modulo | Entry point |
| mais-prompt-enhancer.js | Modulo | Core enhancer |
| mode-detector.js | Modulo | Detecta Linear vs ToT |
| task-classifier.js | Modulo | Clasifica tipo tarea |
| component-templates.js | Modulo | Templates MAIS-PROMPTS |
| enhancement-matrix.js | Modulo | Matriz de decision |
| intent-filter.js | Modulo | Filtrado de intenciones |
| environment-detector.js | Modulo | Deteccion de entorno |
| prompt-enhancer-hook.js | Hook | Hook principal (UserPromptSubmit) |
| enhance-suggestion-hook.js | Hook | Hook para sugerencias |
| test.js | Test | Tests del modulo |

### preflight/ (6 scripts)

| Script | Tipo | Proposito |
|--------|------|-----------|
| ucp.js | CLI | Universal Context Provider |
| mws.js | CLI | Memory Warmup Service |
| memory-check.js | CLI | Health check memoria |
| preflight-cert.js | CLI | Generacion certificados |
| preflight-escalate.js | CLI | Escalacion preflight |
| temp-enforcer.js | CLI | Enforcer archivos temporales |

### plan-mode/ (4 scripts - NUEVO)

| Script | Tipo | Proposito |
|--------|------|-----------|
| exit-plan-mode.js | CLI | Exit survey handler |
| reentry-detector.js | CLI | Re-entry detection |
| hash-validator.js | CLI | Plan integrity validation |
| executor-bridge.js | CLI | Executor compatibility bridge |

### executor/ (2 scripts + dashboard/)

| Script | Tipo | Proposito |
|--------|------|-----------|
| tui-dashboard.js | CLI | Dashboard TUI real-time |
| launch-tui.sh / launch-tui.ps1 | CLI | Launcher dashboard |

### executor/dashboard/ (4 scripts)

| Script | Tipo | Proposito |
|--------|------|-----------|
| dashboard-server.js | CLI | Servidor web SSE puerto 3333 |
| dashboard-events.js | Modulo | Event bus dashboard |
| dashboard-state.js | Modulo | State manager |
| dashboard-metrics.js | Modulo | Collector metricas |

### script_dev_team/ (7 scripts)

| Script | Tipo | Proposito |
|--------|------|-----------|
| pipeline-init.js | Modulo | Inicializacion pipeline |
| pipeline-state.js | Modulo | Estado pipeline |
| pipeline-resume.js | Modulo | Resume pipeline pausado |
| pipeline-verify.js | Modulo | Verificacion pipeline |
| pipeline-finalize.js | Modulo | Finalizacion pipeline |
| pipeline-convergence.js | Modulo | Convergencia pipeline |
| pipeline-artifacts.js | Modulo | Artefactos pipeline |

### learning/ (3 scripts)

| Script | Tipo | Proposito |
|--------|------|-----------|
| pattern-extractor.js | Hook/CLI | Extrae patrones (PreCompact) |
| memory-sync.js | Hook/CLI | Sincroniza memoria (PreCompact) |
| evidence-collector.js | CLI | Colecta evidencia |

### metrics/ (2 scripts)

| Script | Tipo | Proposito |
|--------|------|-----------|
| scheduled-metrics.js | Hook/CLI | Metricas programadas (SessionEnd) |
| correction-metrics.js | CLI | Metricas de correccion |

### context/ (2 scripts)

| Script | Tipo | Proposito |
|--------|------|-----------|
| compressor.js | CLI | Comprime contexto |
| tfidf-search.js | Hook/CLI | Busqueda TF-IDF (SessionEnd) |

### Otros scripts (por categoria)

| Categoria | Script(s) | Cantidad | Proposito |
|-----------|-----------|----------|-----------|
| a11y | a11y-quick-checks.js | 1 | Accessibility checks |
| build | agent-indexer.js, skills-indexer.js | 2 | Indexacion agentes/skills |
| github | github-actions.js | 1 | GitHub API helper |
| legion | sync-legion-agents.js | 1 | Sync agentes legion |
| memory | incremental-updater.js | 1 | Updates incrementales (SessionEnd) |
| monitoring | remote-monitor.js | 1 | Monitoreo remoto |
| planning | complexity-analyzer.js, learning-prd-engine.js | 2 | Planificacion |
| quality | snippet-quality-scorer.js | 1 | Calidad snippets |
| research | parallel-aggregator.js | 1 | Research paralelo |
| scope | scope-calculator.js | 1 | Scope calculator |
| script_analyst | 4 scripts | 4 | Analysis tools |
| script_council | dod-verify.js | 1 | DoD verification |
| script_executor | 4 scripts | 4 | Executor tools |
| script_fixer | 4 scripts | 4 | Fixer tools |
| script_plan_creator | 4 scripts | 4 | Plan creation |
| script_plan_creator_atdd | atdd-cycle-tracker.js | 1 | ATDD cycles |
| script_prd_gen | 3 scripts | 3 | PRD generation |
| setup | mais-start.js, mcp-setup.js | 2 | Setup |
| snippets | snippet-quality-scorer.js | 1 | Snippet scoring |
| toon | toon-manager.js, toon-sync.js | 2 | TOON format |
| validation | gate-runner.js | 1 | Quality gates |
| root | remote-sync.js | 1 | Remote sync |

---

## RESUMEN

| Categoria | Cantidad |
|-----------|----------|
| Hooks Claude Code ACTIVOS | 24 comandos en 8 eventos |
| Hooks Claude Code VACIOS | 4 eventos |
| Scripts manuales (CLI) | ~50 |
| Modulos de libreria | ~55 |
| Hook scripts | ~15 |
| Test scripts | ~5 |
| **Total scripts core/** | **243** |

---

## Flujo de Ejecucion por Evento

```
SessionStart:
  cascade-hook.js session_start -> toon-sync.js -> notification-hook.js session-start

UserPromptSubmit:
  prompt-enhancer-hook.js (two-filter intent: casual/simple -> skip, complex -> enhance)

SubagentStart:
  cascade-hook.js tool_call:Task -> toon-sync.js -> notification-hook.js subagent-start

PreCompact:
  mais-learn-auto.js (confidence >= 0.8) -> pattern-extractor.js --from-session -> memory-sync.js --auto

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

*Documento verificado contra settings.template.json - 2026-02-27*
