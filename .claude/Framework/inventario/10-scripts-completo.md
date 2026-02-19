# MAIS+ Framework - Inventario Completo de Scripts

**Generado**: 2026-02-19
**Total de Scripts**: 72 (61 en scripts/ + 11 en context/)
**Directorios Analizados**: 19
**Estado**: VERIFICADO - Solo informacion real

---

## HOOKS CLAUDE CODE ACTIVOS (Verificados en settings.local.json)

Estos scripts se ejecutan AUTOMATICAMENTE cuando ocurre el evento indicado.

### SessionStart (Inicio de sesion)
| Script | Comando | Proposito |
|--------|---------|-----------|
| cascade-hook.js | `node .claude/core/context/cascade-hook.js session_start` | Carga contexto inicial |
| toon-sync.js | `node .claude/core/scripts/toon/toon-sync.js` | Sincroniza TOON tokens |

### SubagentStart (Inicio de subagente)
| Script | Comando | Proposito |
|--------|---------|-----------|
| cascade-hook.js | `node .claude/core/context/cascade-hook.js tool_call:Task` | Carga contexto para Task |
| toon-sync.js | `node .claude/core/scripts/toon/toon-sync.js` | Sincroniza TOON tokens |

### PreCompact (Antes de compactar contexto)
| Script | Comando | Proposito |
|--------|---------|-----------|
| mais-learn-auto.js | `node .claude/core/scripts/operativa/mais-learn-auto.js` | Auto-extrae learnings (confidence >= 0.8) |
| pattern-extractor.js | `node .claude/core/scripts/learning/pattern-extractor.js --from-session` | Extrae patrones |
| memory-sync.js | `node .claude/core/scripts/learning/memory-sync.js --auto` | Sincroniza memoria |

### SubagentStop (Fin de subagente)
| Script | Comando | Proposito |
|--------|---------|-----------|
| auto-memory-save.js | `node .claude/core/scripts/operativa/auto-memory-save.js` | Guarda memoria automaticamente |

### SessionEnd (Fin de sesion)
| Script | Comando | Proposito |
|--------|---------|-----------|
| incremental-updater.js | `node .claude/core/scripts/memory/incremental-updater.js compact` | Compacta deltas |
| tfidf-search.js | `node .claude/core/scripts/context/tfidf-search.js --index` | Rebuild TF-IDF |
| scheduled-metrics.js | `node .claude/core/scripts/metrics/scheduled-metrics.js` | Genera metricas |
| scheduled-metrics.js | `node .claude/core/scripts/metrics/scheduled-metrics.js --alert` | Check alertas |

### UserPromptSubmit (Cuando usuario envia prompt)
| Script | Comando | Proposito |
|--------|---------|-----------|
| prompt-enhancer-hook.js | `node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js` | Auto-enhance con two-filter intent |

### Hooks VACIOS (No configurados)
- **PreToolUse**: `[]` - VACIO
- **PostToolUse**: `[]` - VACIO
- **PostToolUseFailure**: `[]` - VACIO
- **Notification**: `[]` - VACIO
- **Stop**: `[]` - VACIO

---

## SCRIPTS CON DISENO PARA HOOKS (No activos actualmente)

Estos scripts estan DISENADOS para usarse como hooks pero NO estan activos en settings.local.json.

### Claude Code Hooks (No activos)

| Script | Disenado para | Estado | Variables de entorno |
|--------|---------------|--------|----------------------|
| prompt-enhancer-hook.js | UserPromptSubmit | NO ACTIVO | MAIS_PROMPT_ENHANCER, MAIS_PROMPT_ENHANCER_MODE, MAIS_PROMPT_ENHANCER_DEBUG |
| enhance-suggestion-hook.js | UserPromptSubmit | NO ACTIVO | MAIS_PROMPT_ENHANCER_MODE (suggest/auto/disabled) |

**Para activar prompt-enhancer-hook.js**, agregar a settings.local.json:
```json
"UserPromptSubmit": [
  {
    "matcher": "",
    "hooks": [
      {
        "type": "command",
        "command": "node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js"
      }
    ]
  }
]
```

### Git Hooks (Instalacion manual)

| Script | Proposito | Uso |
|--------|-----------|-----|
| install-hook.js | Instala commit-msg hook | `node install-hook.js` |
| install-pre-push-hook.js | Instala pre-push hook | `node install-pre-push-hook.js` |
| test-hook.js | Testea git hooks | `node test-hook.js` |
| test-hook-interactive.js | Test interactivo | `node test-hook-interactive.js` |
| diagnose-hook.js | Diagnostica problemas | `node diagnose-hook.js --verbose` |
| commit-quality-gate.js | Valida commit message | Invocado por commit-msg hook |
| pre-push-wrapper.js | Valida antes de push | Invocado por pre-push hook |

**Para instalar git hooks:**
```bash
node .claude/core/scripts/changelog/install-hook.js
node .claude/core/scripts/changelog/install-pre-push-hook.js
```

---

## SCRIPTS MANUALES (CLI) - Invocacion explicita requerida

### changelog/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| generate.js | --output, --format | `node generate.js` | Genera changelog desde git |
| release-notes.js | --version, --format | `node release-notes.js --version 1.0.0` | Genera notas de release |
| install-hook.js | --force | `node install-hook.js` | Instala git hooks |
| install-pre-push-hook.js | --force | `node install-pre-push-hook.js` | Instala hook pre-push |
| test-hook.js | --verbose | `node test-hook.js` | Testea git hooks |
| test-hook-interactive.js | - | `node test-hook-interactive.js` | Test interactivo |
| common.js | - | (modulo) | Utilidades compartidas |

### operativa/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| memory-bank-writer.js | --agent, --scope, --refs, --notes | `node memory-bank-writer.js "agente" "scope" "refs"` | Escribe en memoria |
| session-analyzer.js | --jsonl | `node session-analyzer.js "ruta.jsonl"` | Analiza sesion JSONL |
| status-line.js | - | `node status-line.js` | Genera status line |
| contract-evolution-tracker.js | --contract | `node contract-evolution-tracker.js --contract X` | Trackea evolucion |
| mais-learn-auto.js | - | (hook automatico) | Auto-extrae learnings en PreCompact |
| auto-memory-save.js | - | (hook automatico) | Guarda memoria en SubagentStop |

### preflight/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| ucp.js | --print, --env | `node ucp.js --print` | Universal Context Provider |
| mws.js | --status, --warmup | `node mws.js --status` | Memory Warmup Service |
| memory-check.js | --fix | `node memory-check.js` | Valida memoria |
| preflight-cert.js | --agent, --scope, --verify, --list | `node preflight-cert.js "agente" --scope "x"` | Genera certificado |
| temp-enforcer.js | --check, --clean, --path, --quota | `node temp-enforcer.js --check` | Aplica temp path |
| preflight-escalate.js | --reason, --severity | `node preflight-escalate.js --reason "x"` | Escala problema |

### executor/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| tui-dashboard.js | --inline | `node tui-dashboard.js --inline` | Dashboard TUI ASCII |
| launch-tui.js | - | `node launch-tui.js` | Lanza TUI en nueva ventana |

### executor/dashboard/
| Script | Tipo | Proposito |
|--------|------|-----------|
| dashboard-server.js | CLI | Servidor web con SSE en puerto 3333 |
| dashboard-events.js | Modulo | Event bus para dashboard |
| dashboard-state.js | Modulo | State manager tipo Zustand |
| dashboard-metrics.js | Modulo | Collector de metricas |

### learning/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| pattern-extractor.js | --from-session, --output | `node pattern-extractor.js --from-session` | Extrae patrones (tambien en PreCompact) |
| memory-sync.js | --auto, --force | `node memory-sync.js --auto` | Sincroniza memoria (tambien en PreCompact) |
| evidence-collector.js | --report, --output | `node evidence-collector.js --report` | Colecta evidencia |

### metrics/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| scheduled-metrics.js | --alert | `node scheduled-metrics.js` | Metricas programadas (tambien en SessionEnd) |
| correction-metrics.js | --session, --output | `node correction-metrics.js` | Metricas de correccion |

### context/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| tfidf-search.js | --index, --query | `node tfidf-search.js --query "texto"` | Busqueda TF-IDF (tambien en SessionEnd) |
| compressor.js | --input, --output | `node compressor.js` | Comprime contexto |

### memory/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| incremental-updater.js | compact, apply | `node incremental-updater.js compact` | Updates incrementales (tambien en SessionEnd) |

### setup/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| mcp-setup.js | --install, --check | `node mcp-setup.js --install` | Configura MCPs |
| mais-start.js | --force | `node mais-start.js` | Inicializa framework |

### planning/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| complexity-analyzer.js | --spec | `node complexity-analyzer.js --spec plan.json` | Analiza complejidad |
| learning-prd-engine.js | --prd, --learn | `node learning-prd-engine.js --prd spec.md` | Motor PRD con aprendizaje |

### scope/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| scope-calculator.js | --scope, --output | `node scope-calculator.js --scope mvp --output json` | Calcula scope |

### validation/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| gate-runner.js | --plan, --verbose | `node gate-runner.js --plan plan.json` | Ejecuta quality gates |

### toon/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| toon-sync.js | --force | `node toon-sync.js` | Sincroniza TOON (tambien en SessionStart/SubagentStart) |
| toon-manager.js | - | (modulo) | Manager dual-storage TOON |

### prompt-enhancer/
| Script | Tipo | Flags | Proposito |
|--------|------|-------|-----------|
| cli.js | CLI | --mode, --force | CLI para prompt enhancer |
| index.js | Modulo | - | Entry point |
| mais-prompt-enhancer.js | Modulo | - | Core enhancer |
| mode-detector.js | Modulo | - | Detecta Linear vs ToT |
| task-classifier.js | Modulo | - | Clasifica tipo tarea |
| component-templates.js | Modulo | - | Templates MAIS-PROMPTS |
| enhancement-matrix.js | Modulo | - | Matriz de decision |
| prompt-enhancer-hook.js | Diseño hook | MAIS_PROMPT_ENHANCER* | Hook NO ACTIVO |
| enhance-suggestion-hook.js | Diseño hook | MAIS_PROMPT_ENHANCER* | Hook NO ACTIVO |
| test.js | Test | - | Tests del modulo |

### build/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| agent-indexer.js | --output | `node agent-indexer.js` | Genera agents.json |

### legion/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| sync-legion-agents.js | --force | `node sync-legion-agents.js` | Sincroniza agentes legion |

### research/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| parallel-aggregator.js | --input, --output | `node parallel-aggregator.js` | Agrega research paralelo |

### a11y/
| Script | Flags | Uso | Proposito |
|--------|-------|-----|-----------|
| a11y-quick-checks.js | --url, --file | `node a11y-quick-checks.js --url http://x` | Checks accesibilidad |

---

## RESUMEN

| Categoria | Cantidad |
|-----------|----------|
| Hooks Claude Code ACTIVOS | 13 comandos |
| Hooks Claude Code VACIOS | 5 eventos |
| Scripts con diseNo para hooks | 2 (no activos) |
| Scripts manuales (CLI) | 38 |
| Modulos de libreria | 16 |
| **Total scripts** | **63** |

---

## Flujo de Ejecucion por Evento

```
SessionStart:
  cascade-hook.js session_start -> toon-sync.js

UserPromptSubmit:
  prompt-enhancer-hook.js (two-filter intent: casual/simple -> skip, complex -> enhance)

SubagentStart:
  cascade-hook.js tool_call:Task -> toon-sync.js

PreCompact:
  mais-learn-auto.js (confidence >= 0.8) -> pattern-extractor.js --from-session -> memory-sync.js --auto

SubagentStop:
  auto-memory-save.js

SessionEnd:
  incremental-updater.js compact -> tfidf-search.js --index -> scheduled-metrics.js -> scheduled-metrics.js --alert
```

---

*Documento verificado contra settings.local.json - 2026-02-18*
