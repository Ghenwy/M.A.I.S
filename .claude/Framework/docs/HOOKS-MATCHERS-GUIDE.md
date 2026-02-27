# Claude Code - Hooks y Matchers Guide

Guia completa de configuracion de hooks en Claude Code con todos los matchers disponibles.

**Ubicacion de configuracion**: `.claude/settings.local.json` o `.claude/settings.json`

---

## Estructura de Configuracion

```json
{
  "hooks": {
    "EventName": [
      {
        "matcher": "patron_regex",
        "hooks": [
          {
            "type": "command",
            "command": "node script.js"
          },
          {
            "type": "prompt",
            "prompt": "Texto inyectado en el contexto"
          }
        ]
      }
    ]
  }
}
```

---

## Tipos de Hook

| Tipo | Descripcion |
|------|-------------|
| `command` | Ejecuta un comando shell |
| `prompt` | Inyecta texto en el contexto de Claude |

---

## Soporte de Matchers por Evento

| Evento | Soporta Matcher | Campo que Filtra |
|--------|:---------------:|------------------|
| `PreToolUse` | SI | Nombre de herramienta |
| `PostToolUse` | SI | Nombre de herramienta |
| `PostToolUseFailure` | SI | Nombre de herramienta |
| `PermissionRequest` | SI | Nombre de herramienta |
| `SessionStart` | SI | Como inicio la sesion |
| `SessionEnd` | SI | Razon de cierre |
| `Notification` | SI | Tipo de notificacion |
| `SubagentStart` | SI | Tipo de agente |
| `SubagentStop` | SI | Tipo de agente |
| `PreCompact` | SI | Trigger de compactacion |
| `UserPromptSubmit` | **NO** | N/A - Siempre ejecuta |
| `Stop` | **NO** | N/A - Siempre ejecuta |
| `TaskCompleted` | **NO** | N/A - Siempre ejecuta |
| `TeammateIdle` | **NO** | N/A - Siempre ejecuta |

---

## Sintaxis de Matcher

- **Tipo**: Expresion regular (regex)
- **Default**: `""`, `"*"` u omitido = ejecuta siempre
- **Case-sensitive**: Si
- **OR (alternacion)**: Usar `|` para multiples valores

### Ejemplos de Sintaxis

```json
// Match exacto
"matcher": "Bash"

// OR (alternacion) - Edit O Write
"matcher": "Edit|Write"

// Wildcard - cualquier MCP de playwright
"matcher": "mcp__playwright__.*"

// Todo lo que empiece con mcp__
"matcher": "mcp__.*"

// Match todo (equivalentes)
"matcher": ""
"matcher": "*"
// (omitir el campo)
```

---

## Valores de Matcher por Evento

### 1. Herramientas (PreToolUse, PostToolUse, PostToolUseFailure, PermissionRequest)

**Match**: Nombre de herramienta

| Matcher | Descripcion |
|---------|-------------|
| `Bash` | Comandos de shell |
| `Write` | Crear/sobrescribir archivo |
| `Edit` | Editar archivo existente |
| `Read` | Leer archivo |
| `Glob` | Buscar archivos por patron |
| `Grep` | Buscar contenido con regex |
| `WebFetch` | Obtener contenido web |
| `WebSearch` | Buscar en la web |
| `Task` | Spawn de subagent |
| `NotebookEdit` | Editar Jupyter notebooks |
| `AskUserQuestion` | Preguntar al usuario |
| `TodoWrite` | Escribir lista de tareas |
| `EnterPlanMode` | Entrar en modo plan |
| `ExitPlanMode` | Salir de modo plan |
| `ToolSearch` | Buscar herramientas MCP |
| `ListMcpResourcesTool` | Listar recursos MCP |
| `ReadMcpResourceTool` | Leer recurso MCP |
| `TaskOutput` | Obtener output de tarea |
| `TaskStop` | Parar tarea |
| `Skill` | Invocar skill |

**Patrones MCP comunes**:

| Patron | Descripcion |
|--------|-------------|
| `mcp__memory__.*` | Todas las herramientas de Memory MCP |
| `mcp__filesystem__.*` | Todas las de Filesystem MCP |
| `mcp__playwright__.*` | Todas las de Playwright MCP |
| `mcp__desktopCommander__.*` | Todas las de DesktopCommander MCP |
| `mcp__github__.*` | Todas las de GitHub MCP |
| `mcp__slack__.*` | Todas las de Slack MCP |
| `mcp__.*` | Cualquier herramienta MCP |

---

### 2. SessionStart

**Match**: Como inicio la sesion

| Matcher | Cuando dispara |
|---------|----------------|
| `startup` | Nueva sesion |
| `resume` | `--resume`, `--continue`, `/resume` |
| `clear` | Despues de `/clear` |
| `compact` | Despues de compactacion |

---

### 3. SessionEnd

**Match**: Razon de cierre

| Matcher | Descripcion |
|---------|-------------|
| `clear` | Usuario ejecuto `/clear` |
| `logout` | Usuario cerro sesion |
| `prompt_input_exit` | Salio mientras el prompt estaba visible |
| `bypass_permissions_disabled` | Modo bypass desactivado |
| `other` | Otras razones |

---

### 4. Notification

**Match**: Tipo de notificacion

| Matcher | Descripcion |
|---------|-------------|
| `permission_prompt` | Dialogo de permisos |
| `idle_prompt` | Prompt de inactividad |
| `auth_success` | Autenticacion exitosa |
| `elicitation_dialog` | Dialogo de elicitation |

---

### 5. SubagentStart / SubagentStop

**Match**: Tipo de agente

| Matcher | Tipo de agente |
|---------|----------------|
| `Bash` | Agente de comandos |
| `Explore` | Agente de exploracion |
| `Plan` | Agente de planificacion |
| `general-purpose` | Agente proposito general |
| `statusline-setup` | Setup de status line |
| `bug-analyzer` | Analizador de bugs |
| `code-reviewer` | Reviewer de codigo |
| `ui-sketcher` | Sketcher de UI |

**Agentes MAIS+ personalizados**:

| Matcher | Tipo |
|---------|------|
| `mais_master_orchestrator` | Orquestador CTO-level |
| `mais_technical_excellence` | Excelencia tecnica |
| `mais_back_api_platform` | Backend/API |
| `mais_frontend_ui_platform` | Frontend/UI |
| `mais_mobile_platform` | Mobile |
| `mais_deep_researcher` | Investigacion |
| `mais_quality_assurance` | QA |
| `mais_security_specialist` | Seguridad |
| `mais_ops_guardian` | SRE/Ops |
| `mais_ui_ux_visual` | UI/UX/A11y |
| `mais_z_legion1` a `mais_z_legion10` | Legion swarm |

---

### 6. PreCompact

**Match**: Trigger de compactacion

| Matcher | Cuando dispara |
|---------|----------------|
| `manual` | Usuario ejecuto `/compact` |
| `auto` | Auto-compact por contexto lleno |

---

## Ejemplo Completo: Configuracion MAIS+

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "command": "node .claude/core/context/cascade-hook.js session_start"
          },
          {
            "type": "prompt",
            "prompt": "MAIS+ v10.2.1 Session Init:\n1. Read: .claude/rules/rules.md\n2. Read: .claude/CLAUDE.md\n3. Read: .claude/Memory/\n4. Ready."
          }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "comment": "MAIS-PROMPTS: Auto-enhance prompts with intent filter (v1.1)",
            "command": "node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js"
          }
        ]
      }
    ],
    "SubagentStart": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "command": "node .claude/core/context/cascade-hook.js tool_call:Task"
          },
          {
            "type": "prompt",
            "prompt": "MAIS+ Subagent Init:\n1. Read: .claude/rules/rules.md\n2. Read: .claude/CLAUDE.md\n3. Proceed."
          }
        ]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "echo '[DEBUG] Bash tool about to execute'"
          }
        ]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "node .claude/core/scripts/operativa/file-change-tracker.js"
          }
        ]
      }
    ],
    "PreCompact": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "comment": "RESEARCH-06: Extract patterns before context compaction",
            "command": "node .claude/core/scripts/learning/pattern-extractor.js --from-session"
          }
        ]
      }
    ],
    "SessionEnd": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "comment": "Metrics dashboard at session end",
            "command": "node .claude/core/scripts/metrics/scheduled-metrics.js"
          }
        ]
      }
    ]
  }
}
```

---

## Casos de Uso Comunes

### 1. Log de comandos Bash
```json
{
  "PreToolUse": [
    {
      "matcher": "Bash",
      "hooks": [
        {
          "type": "command",
          "command": "echo \"[$(date)] Bash executed\" >> .claude/logs/bash-audit.log"
        }
      ]
    }
  ]
}
```

### 2. Tracking de cambios de archivos
```json
{
  "PostToolUse": [
    {
      "matcher": "Edit|Write",
      "hooks": [
        {
          "type": "command",
          "command": "node .claude/core/scripts/tracking/file-change-logger.js"
        }
      ]
    }
  ]
}
```

### 3. Solo en sesiones nuevas (no resume)
```json
{
  "SessionStart": [
    {
      "matcher": "startup",
      "hooks": [
        {
          "type": "prompt",
          "prompt": "Nueva sesion iniciada."
        }
      ]
    }
  ]
}
```

### 4. Antes de compactacion automatica
```json
{
  "PreCompact": [
    {
      "matcher": "auto",
      "hooks": [
        {
          "type": "command",
          "command": "node .claude/core/scripts/learning/pattern-extractor.js"
        }
      ]
    }
  ]
}
```

### 5. Tracking de subagentes MAIS+
```json
{
  "SubagentStart": [
    {
      "matcher": "mais_.*",
      "hooks": [
        {
          "type": "command",
          "command": "node .claude/core/scripts/metrics/agent-tracker.js start"
        }
      ]
    }
  ],
  "SubagentStop": [
    {
      "matcher": "mais_.*",
      "hooks": [
        {
          "type": "command",
          "command": "node .claude/core/scripts/metrics/agent-tracker.js stop"
        }
      ]
    }
  ]
}
```

---

## Notas Importantes

1. **Hooks sin matcher**: `UserPromptSubmit`, `Stop`, `TaskCompleted`, `TeammateIdle` ignoran el campo `matcher`. Siempre ejecutan.

2. **Orden de ejecucion**: Los hooks se ejecutan en el orden del array.

3. **Comentarios**: Se puede agregar `"comment"` para documentar el proposito del hook.

4. **Timeout**: Los comandos tienen timeout por defecto. Comandos largos pueden requerir configuracion adicional.

5. **Salida de comandos**:
   - `stdout` se inyecta en el contexto de Claude
   - `stderr` se muestra como warning
   - Codigo de salida != 0 se considera fallo

6. **Debug**: Para debuggear hooks, ejecutar Claude Code con `--verbose` o revisar logs en `~/.claude/logs/`.

---

## Referencias

- Documentacion oficial: https://code.claude.com/docs/en/hooks.md
- Guia de automatizacion: https://code.claude.com/docs/en/hooks-guide.md
- MCP Setup: `.claude/Framework/docs/MCP-SETUP.md`

---

*Documento creado: 2026-02-18 | MAIS+ Framework v10.2.1*
