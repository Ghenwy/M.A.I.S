# INVENTARIO MAIS+ FRAMEWORK - Configuracion y Build

**Fecha**: 2026-02-27
**Version**: v10.3.2

---

## Archivos de Configuracion

### Root

| Archivo | Proposito |
|---------|-----------|
| package.json | Dependencias (7: grammy, claude-agent-sdk, pino, glob, toon-format, auto-retry, ratelimiter) |
| .gitignore | Exclusiones git |
| CLAUDE.md | Root instructions |

### package.json

```json
{
  "dependencies": {
    "@anthropic-ai/claude-agent-sdk": "^0.2.61",
    "@grammyjs/auto-retry": "2.0.2",
    "@grammyjs/ratelimiter": "^1.2.1",
    "@toon-format/toon": "^2.1.0",
    "glob": "^13.0.6",
    "grammy": "1.39.2",
    "pino": "10.3.1"
  },
  "overrides": {
    "minimatch": "^10.2.1"
  }
}
```

**Nota**: 7 dependencias runtime. 5 nuevas en v10.3.2 para Telegram notification system (grammy, claude-agent-sdk, pino, auto-retry, ratelimiter).

### Dependencias por Proposito

| Dependencia | Version | Proposito |
|-------------|---------|-----------|
| grammy | 1.39.2 | Telegram Bot API framework |
| @anthropic-ai/claude-agent-sdk | ^0.2.61 | SDK Bridge para bidirectional control |
| pino | 10.3.1 | Structured logging para bot daemon |
| @grammyjs/auto-retry | 2.0.2 | Auto-retry para Telegram API calls |
| @grammyjs/ratelimiter | ^1.2.1 | Rate limiting para bot commands |
| @toon-format/toon | ^2.1.0 | TOON format (Token-Optimized Object Notation) |
| glob | ^13.0.6 | File globbing para scripts |

### .gitignore

```
# Local settings with credentials
.claude/settings.local.json

# Memory files (user-specific data, not shared)
.claude/Memory/agentMemory.json
.claude/Memory/agentMemoryLD.json
.claude/Memory/frameworkMemory.json
.claude/Memory/maisMemory.json

# OS
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
*.swp
*.swo

# Node modules
node_modules/

# Temporary files
tmp_*
debug_*
*.tmp
*.log

# TOON files (token-optimized JSON, auto-generated)
*.toon
```

---

## Settings Configuration

### settings.template.json (Committed)

Contiene la configuracion por defecto del framework con placeholders para credenciales.

**Secciones principales**:

| Seccion | Proposito |
|---------|-----------|
| hooks | Configuracion de hooks Claude Code (8+ eventos) |
| notifications | Configuracion Telegram one-way (enabled, verbosity, batch_window) |
| telegram.bidirectional_control | Control bidireccional via Agent SDK |
| telegram.gateway | Gateway HTTP en localhost:3334 |
| secrets | Placeholders para credenciales (GitHub PAT, Telegram tokens) |

### Telegram Configuration (NUEVO v10.3.2)

#### notifications (one-way)

```json
"notifications": {
  "enabled": false,
  "verbosity": "normal",
  "batch_window_ms": 30000,
  "digest_interval_ms": 300000,
  "allowed_chat_ids": []
}
```

#### telegram.bidirectional_control

```json
"telegram": {
  "bidirectional_control": {
    "control_enabled": false,
    "authorized_users": [],
    "confirmation_token_ttl_seconds": 60,
    "rate_limit_requests": 3,
    "rate_limit_window_seconds": 2,
    "command_cooldown_seconds": 30,
    "heartbeat_interval_seconds": 10,
    "ipc_dir": ".claude/Framework/temp/bot-ipc/"
  },
  "gateway": {
    "gateway_enabled": false,
    "local_port": 3334,
    "max_queue_size": 5,
    "query_queue_timeout_ms": 120000
  }
}
```

### settings.local.json (Gitignored)

Para credenciales reales y configuracion personal. Incluye:
- `secrets.github_token` - GitHub PAT
- `secrets.telegram_bot_token` - Bot token de @BotFather
- `secrets.telegram_chat_id` - Chat ID para notificaciones
- `notifications.enabled` - true/false
- `telegram.bidirectional_control.control_enabled` - true/false

---

## Configuracion MCP

### MCPs Requeridos

| MCP | Proposito |
|-----|-----------|
| desktopCommander | Terminal + File ops + Process management |
| playwright | UI testing + Browser automation + Smoke tests |

### Setup

```bash
node .claude/core/scripts/setup/mcp-setup.js --install
```

### Referencia

- `.claude/Framework/docs/MCP-SETUP.md`

---

## Git Configuration

### Branch Actual

- **Branch**: feature/telegram_notification
- **Main**: master
- **Remote**: origin (github.com/Ghenwy/M.A.I.S.git)
- **Status**: clean

### Commits Recientes

```
804c66b docs(telegram-gateway): complete technical documentation via op-doc-20
424e849 feat(sdk-bridge): rich system prompt builder for cold-start prevention
3580113 feat(gateway): implement Gateway Puro - shared session across Telegram + HTTP
971af54 feat(skills): add mais-telegram skill for bot daemon management
824c8af docs(telegram-control): document SDK Bridge, fix model to opus + MARVIS identity
```

### Conventional Commits

El framework usa Conventional Commits:
- `feat`: New features
- `fix`: Bug fixes
- `docs`: Documentation
- `refactor`: Code refactoring
- `chore`: Maintenance

### Git Hooks

| Hook | Proposito |
|------|-----------|
| commit-msg | Quality gate para mensajes (opcional) |
| pre-push | Validacion antes de push (opcional) |

**Instalacion**:
```bash
node .claude/core/scripts/changelog/install-hook.js
```

---

## Hooks Claude Code (settings.template.json)

### Hooks con Telegram (6 eventos)

| Evento | Scripts | Incluye Telegram |
|--------|---------|-----------------|
| SessionStart | cascade-hook.js, toon-sync.js, notification-hook.js | SI |
| SubagentStart | cascade-hook.js, toon-sync.js, notification-hook.js | SI |
| UserPromptSubmit | prompt-enhancer-hook.js | NO |
| PreCompact | mais-learn-auto.js, pattern-extractor.js, memory-sync.js | NO |
| TaskCompleted | notification-hook.js | SI |
| Notification (idle_prompt) | notification-hook.js | SI |
| SubagentStop | auto-memory-save.js, memory-maintenance-hook.js, notification-hook.js | SI |
| SessionEnd | notification-hook.js, memory-maintenance-hook.js, incremental-updater.js, tfidf-search.js, scheduled-metrics.js (x2), cascade-cache-cleanup-hook.js | SI |

### PreToolUse
| Script | Comando | Proposito |
|--------|---------|-----------|
| hook.js | `node .claude/core/scripts/output-filter/hook.js` | Intercepta Bash, reescribe comando a run.js proxy para comprimir output |

- **PostToolUse**: `[]`
- **PostToolUseFailure**: `[]`
- **Stop**: `[]`

---

## Build Configuration

### Scripts (package.json)

No hay scripts de build definidos. El framework es interpretable directamente.

### Ejecucion Directa

```bash
# Todos los scripts son ejecutables directamente
node .claude/core/scripts/changelog/generate.js
node .claude/core/scripts/executor/tui-dashboard.js
node .claude/core/scripts/operativa/memory-bank-writer.js

# Telegram bot daemon
CLAUDECODE= nohup node .claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &

# Notification hook manual
node .claude/core/scripts/notifications/notification-hook.js session-start
```

---

## Estructura Templates

```
.claude/templates/
|-- memory/
|   |-- agentMemory/
|   |   +-- agentMemoryTemplate.json
|   |-- frameworkMemory/
|   |   +-- frameworkMemoryTemplate.json
|   +-- maisMemory/
|       +-- maisMemoryTemplate.json
|-- schemas/
|   |-- plans/
|   |-- progress/
|   +-- specs/
|-- prompts/
|-- html/
|-- errors/
|   +-- errors.md
|-- pipeline/
+-- plan-mode/
```

### Error Codes

| Prefijo | Dominio |
|---------|---------|
| ANALYST-* | Analysis errors |
| FIXER-* | Fixer errors |
| PLAN-* | Planning errors |
| EXEC-* | Executor errors |
| PRD-* | PRD generation errors |
| ARCH-* | Architecture errors |
| OPS-* | Operations errors |
| DISPATCH-* | Parallel dispatch errors |
| DR-* | Deep research errors |
| BACK-* | Backend errors |

---

## CleanCode Configuration

### Perfiles Disponibles (26)

| Stack | Archivo |
|-------|---------|
| General | general.yaml |
| TypeScript | typescript.yaml |
| JavaScript | javascript.yaml |
| Python | python.yaml |
| Java | java.yaml |
| Go | go.yaml |
| Rust | rust.yaml |
| React | react.yaml |
| Vue | vue.yaml |
| Angular | angular.yaml |
| Astro | astro.yaml |
| Node.js | nodejs.yaml |
| Express | express.yaml |
| FastAPI | fastapi.yaml |
| Flask | flask.yaml |
| Django | django.yaml |
| Spring Boot | springboot.yaml |
| .NET | dotnet.yaml |
| PHP | php.yaml |
| Dart | dart.yaml |
| Flutter | flutter.yaml |
| HTML5 | html5.yaml |
| MCP | mcp.yaml |
| Testing | testing.yaml |
| Styles | styles.yaml |

### Metricas Limite

| Metrica | Limite | Severidad |
|---------|--------|-----------|
| CCN por funcion | 15 | HIGH |
| LOC por funcion | 125 | HIGH |
| LOC por modulo | 650 | MEDIUM |
| Nesting depth | 5 | HIGH |
| Params por funcion | 5 | MEDIUM |
| Exports por modulo | 15 | MEDIUM |

---

## Scope Matrix Configuration

| Scope | Time (IA) | QA Requirements |
|-------|-----------|-----------------|
| PoC | <2.5h | LINT + BUILD + SMOKE + UNIT/FUNC |
| MVP | <5h | + UNIT (critical modules) |
| MVP+ | <8.3h | + E2E; VISUAL if UI |
| Production | <20h | + MANUAL + LOG + A11Y |
| Enterprise | <50h | Same as Production |

---

*Generado por: mais_master_orchestrator*
*Actualizado: 2026-02-27*
