# MAIS+ Notification & Control System

Telegram module for the MAIS+ Framework: one-way notifications (hooks) + bidirectional control (Agent SDK).
Two independent channels coexist without interference.

---

## Setup

### 1. Create a Telegram Bot

1. Message @BotFather on Telegram: `/newbot`
2. Copy the token (format: `1234567890:ABCDEFGHijklmnop...`)
3. Get your chat ID: message @userinfobot on Telegram

### 2. Configure settings.local.json

Copy `settings.template.json` to `settings.local.json` (gitignored) and fill in:

```json
{
  "secrets": {
    "telegram_bot_token": {
      "value": "1234567890:YOUR_ACTUAL_TOKEN",
      "description": "Telegram Bot Token from @BotFather"
    },
    "telegram_chat_id": {
      "value": "987654321",
      "description": "Your Telegram Chat ID"
    }
  },
  "notifications": {
    "enabled": true,
    "verbosity": "normal",
    "batch_window_ms": 30000,
    "digest_interval_ms": 300000,
    "allowed_chat_ids": []
  }
}
```

### 3. Validate configuration

```bash
node -e "const c=require('./.claude/core/scripts/notifications/notification-config.js'); console.log('configured:', c.isConfigured())"
node -e "require('./.claude/core/scripts/notifications/index.js'); console.log('syntax OK')"
```

---

## Architecture (3 Layers)

```
+------------------------------+
|    MAIS+ Framework           |
|  (executor, agents, hooks)   |
+----------+-------------------+
           | notify(event, payload)
           v
+----------+-------------------+
|    NOTIFICATION BUS          |
|  notification-bus.js         |
|  - COLON_TO_DOT_MAP (13)     |
|  - Subscriber isolation      |
+----------+-------------------+
           | process(event)
           v
+----------+-------------------+
|  NOTIFICATION PIPELINE       |
|  notification-pipeline.js    |
|  ROUTE -> GROUP -> DEDUP     |
|       -> DELIVER             |
+----------+-------------------+
           | send(message)
           v
+----------+-------------------+
|  TRANSPORT ADAPTERS          |
|  telegram-adapter.js         |
|  - TelegramAdapter (grammy)  |
|  - ConsoleAdapter (dev)      |
|  - FileAdapter (CI/test)     |
+------------------------------+
```

## Module Overview

### Channel 1: Notifications (one-way, hooks-based)

| Module | LOC | Purpose |
|--------|-----|---------|
| `notification-config.js` | ~155 | Config loader, token detection, gateway config |
| `templates.js` | ~110 | 21 HTML message templates (XSS-safe) |
| `telegram-adapter.js` | ~156 | Transport: Telegram, Console, File |
| `notification-pipeline.js` | ~141 | 4-stage pipeline with DEDUP |
| `notification-bus.js` | ~114 | EventBus wrapper + COLON_TO_DOT_MAP |
| `index.js` | ~63 | Public API: init, notify, shutdown |
| `notification-hook.js` | ~310 | Lifecycle hook bridge (6 events) |

### Channel 2: Gateway (Bidirectional Control + Session Portability)

| Module | LOC | Purpose |
|--------|-----|---------|
| `sdk-bridge.js` | ~310 | Agent SDK + QueryMutex: global session, FIFO serialization |
| `bot-daemon.js` | ~610 | Gateway daemon: Telegram + HTTP, SDK primary mode |
| `gateway-http.js` | ~160 | HTTP REST API: /api/query, /api/session, /health, SSE |
| `bot-templates.js` | ~143 | Message formatters including gateway status |
| `bot-bridge-hook.js` | ~38 | UserPromptSubmit context injector (IPC fallback) |
| `bot-security.js` | ~120 | Auth, rate limiting, audit logging |

---

## Lifecycle Hooks (v1.1.0)

Standalone hook script bridging Claude Code lifecycle events to Telegram.
Direct adapter send (no pipeline overhead for single-event invocations).

| Hook | Matcher | Event | Fires when |
|------|---------|-------|------------|
| `SessionStart` | `startup\|resume\|clear` | `framework.started` | Session opens |
| `SubagentStart` | `""` (all agents) | `agent.dispatched` | Any Task tool subagent launches |
| `SubagentStop` | `""` (all agents) | `agent.completed` | Any Task tool subagent finishes |
| `TaskCompleted` | (none) | `task.completed` | Executor task completes |
| `Notification` | `idle_prompt` | `input.required` | Claude waits for user input |
| `SessionEnd` | `clear\|logout` | `framework.shutdown` | Session closes |

**Test manually**:
```bash
node .claude/core/scripts/notifications/notification-hook.js subagent-stop
node .claude/core/scripts/notifications/notification-hook.js idle
```

---

## Gateway Architecture (v3.0.0)

Single Node.js process owns ONE Agent SDK session shared across Telegram (mobile) and localhost HTTP (PC). Session portability: send a message from phone, return to PC, continue the same conversation.

### Architecture

```
[Phone/Telegram] --grammY--> |                    |
                              | bot-daemon.js v3.0 | --QueryMutex--> [Agent SDK] --> JSONL
[PC/Browser]   --HTTP:3334--> |   (single process)  |                  (one session)
                              |                    |
                              | Notifications (21) | ---> Telegram (unchanged)
```

**Key behavior**: The SDK creates a **parallel Claude session** (not the active VSCode session). This session:
- Shares the same project directory and files
- Has ONE conversation history shared across ALL channels (persisted via `resume=sessionId`)
- Uses `permissionMode: bypassPermissions` for unattended operation
- File changes made from any channel are visible everywhere
- QueryMutex serializes access: only one query runs at a time (FIFO)

### Bot Commands

| Command | Function |
|---------|----------|
| `/status` | Framework + bot + gateway session state |
| `/help` | Command reference |
| `/stop` | Graceful daemon shutdown |
| `/log` | Last 15 audit log entries |
| `/session` | Gateway session info (ID, queries, last channel, mutex status) |
| `/newsession` | Clear global session and start fresh conversation |
| Free text | Processed via Agent SDK `query()` through QueryMutex |

### Gateway HTTP API (localhost:3334)

| Method | Route | Body/Response |
|--------|-------|---------------|
| POST | `/api/query` | `{"text":"..."}` -> `{"result","sessionId","cost","turns"}` |
| GET | `/api/session` | Session info + mutex queue status |
| POST | `/api/newsession` | `{"ok":true}` - clears global session |
| GET | `/health` | `{"status":"ok","gateway":true,"session_active":bool}` |
| GET | `/events` | SSE stream: query_start, query_complete, query_error |

Enable in `settings.local.json`:
```json
"telegram": {
  "gateway": {
    "gateway_enabled": true,
    "local_port": 3334
  }
}
```

### Session Management

ONE global session persisted in `.claude/Framework/temp/bot-ipc/gateway-session.json`:
```json
{
  "session_id": "abc123...",
  "created": "2026-02-27T10:00:00.000Z",
  "last_used": "2026-02-27T12:30:00.000Z",
  "query_count": 42,
  "channel_last": "telegram"
}
```

All channels (Telegram + HTTP) share this single session. Use `/newsession` or `POST /api/newsession` to reset.

### QueryMutex (Concurrency Control)

FIFO queue ensuring only one SDK query runs at a time. Prevents JSONL interleaving when Telegram and HTTP send concurrently.

- **Max queue size**: 5 (configurable via `max_queue_size`)
- **Queue timeout**: 120s (configurable via `query_queue_timeout_ms`)
- **Errors**: `QUEUE_FULL` if queue exceeds max, `QUEUE_TIMEOUT` if wait exceeds timeout

### Starting the Bot Daemon

```bash
# From project root (CLAUDECODE env must be unset to prevent nesting)
CLAUDECODE= nohup node .claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &

# Verify bot
ps aux | grep bot-daemon | grep -v grep

# Verify Gateway HTTP (if enabled)
curl -s http://localhost:3334/health
```

### Security

- **Auth (Telegram)**: `from.id` verification against `authorized_users` in settings.local.json (SC-001)
- **Auth (HTTP)**: API Key via `X-API-Key` header, configured in `telegram.gateway.gateway_api_key` (SEC-001)
- **TLS/HTTPS**: Auto-generated self-signed certs for localhost (SEC-006). Falls back to HTTP if unavailable
- **Input sanitization**: CVE-2025-59536 + SEC-005 (null bytes, CRLF, Unicode NFC, template injection, XML tags, code fences)
- **Rate limiting**: Per-user cooldown via bot-security.js (SC-005/SC-006)
- **Audit log**: All interactions logged to `.claude/Framework/temp/bot-ipc/bot-audit.jsonl` (SC-004)
- **CLAUDECODE env**: Stripped before SDK calls to prevent process nesting
- **HTTP binding**: Gateway bound to 127.0.0.1 only (not exposed to network)
- **File permissions**: `settings.local.json` and IPC files set to `chmod 600` (SEC-003)

### SDK Configuration

In `sdk-bridge.js`:
- **Model**: `sonnet` (Claude Sonnet 4.6)
- **Identity**: M.A.R.V.I.S systemPrompt (Spanish, British cadence)
- **Max turns**: 25 per query
- **Timeout**: 5 minutes per query
- **Allowed tools**: Read, Write, Edit, Bash, Glob, Grep

### IPC Fallback

If the SDK is unavailable, messages are queued in `.claude/Framework/temp/bot-ipc/bot-commands.jsonl` and injected via the `UserPromptSubmit` hook (`bot-bridge-hook.js`) when the active CLI session receives input.

---

## Runbook

### Escenario 1: Bot no envia mensajes

**Sintomas**: `notify()` se llama pero no llegan mensajes.

**Diagnostico**:
```bash
# Verificar configuracion
node -e "const c=require('./.claude/core/scripts/notifications/notification-config.js'); const cfg=c.loadConfig(); console.log('enabled:', cfg.enabled, 'token placeholder:', cfg.bot_token.includes('YOUR_'))"

# Si enabled es false o token es placeholder -> settings.local.json mal configurado
# Verificar que settings.local.json existe
ls .claude/settings.local.json
```

**Resolucion**: Configurar `settings.local.json` con token real (ver Setup).
**Codigo de error**: NOTIF-001

---

### Escenario 2: Rate limit 429 (demasiados mensajes)

**Sintomas**: grammY lanza errores 429, mensajes se retrasan.

**Diagnostico**:
```bash
# Verificar logs de pino (buscar 429 o rate limit)
cat .claude/Framework/temp/notifications-mock.log | grep -i 'rate\|429'

# Aumentar batch window para agrupar mas mensajes
# En settings.local.json: "batch_window_ms": 60000
```

**Resolucion**: grammY @grammyjs/auto-retry maneja 429 automaticamente con backoff. Si persiste, aumentar `batch_window_ms` en settings.
**Codigo de error**: NOTIF-002

---

### Escenario 3: Framework crash por notificaciones

**Sintomas**: El framework falla o lanza excepciones relacionadas con el modulo de notificaciones.

**Diagnostico**:
```bash
# Verificar que init() y notify() no arrojan
node -e "const n=require('./.claude/core/scripts/notifications/index.js'); n.init().then(()=>{ n.notify('test',{}); console.log('noop OK'); n.shutdown(); })"
```

**Resolucion**: El sistema usa noop mode automaticamente cuando el token es placeholder. Todas las funciones (init/notify/shutdown) NUNCA arrojan excepciones. Si hay crash, verificar que el modulo esta correctamente instalado y que `node_modules/grammy` existe.
**Codigo de error**: NOTIF-003

---

### Escenario 4: Mensajes duplicados

**Sintomas**: Recibes el mismo mensaje dos o mas veces en Telegram.

**Diagnostico**:
```bash
# El sistema DEDUP usa state-sync.js con ventana de 60 segundos
# Si ves duplicados, verificar que state-sync.js funciona
node -e "const {getState}=require('./.claude/core/scripts/shared/state-sync.js'); console.log(JSON.stringify(getState('notification_dedup')))"
```

**Resolucion**: La ventana DEDUP es de 60 segundos por `(event_type + entity_id + time_window)`. Si los duplicados tienen payloads muy diferentes (distintos entity_id), son considerados eventos separados. Verificar que el payload incluye identificadores consistentes.
**Codigo de error**: NOTIF-004

---

### Escenario 5: Latencia alta en notificaciones

**Sintomas**: Mensajes IMMEDIATE tardan mas de 2000ms en llegar.

**Diagnostico**:
```bash
# Verificar latency_ms en logs de pino
cat .claude/Framework/temp/notifications-mock.log | python3 -c "import sys,json; [print(json.loads(l).get('latency_ms','N/A')) for l in sys.stdin if 'latency_ms' in l]"

# SLI-002 target: <= 2000ms para IMMEDIATE
```

**Resolucion**: La latencia depende de la red y del servidor de Telegram. Los eventos BATCHED usan ventana de 30s intencional. Para IMMEDIATE, revisar conectividad. Si latencia_ms aparece en pino logs, el sistema funciona correctamente.
**Codigo de error**: NOTIF-005

---

## SLO (Service Level Objectives)

| SLI | Descripcion | Target | Metrica |
|-----|-------------|--------|---------|
| SLI-001 | Disponibilidad (noop nunca falla) | 100% | init() exit_code=0 siempre |
| SLI-002 | Latencia IMMEDIATE | <= 2000ms | latency_ms en DELIVER logs |
| SLI-003 | Delivery rate (porcentaje delivered) | >= 95% | delivery_status en logs |
| SLI-004 | DEDUP effectiveness | >= 99% | delivery_status=deduped en duplicados |

---

## Error Codes

| Codigo | Descripcion | Accion |
|--------|-------------|--------|
| NOTIF-001 | Token placeholder - noop mode | Configurar settings.local.json con token real |
| NOTIF-002 | Rate limit 429 de Telegram | grammY auto-retry activo; aumentar batch_window_ms si persiste |
| NOTIF-003 | Modulo no disponible | Verificar node_modules/grammy y dependencias |
| NOTIF-004 | Mensajes duplicados en Telegram | Revisar DEDUP en state-sync.js; entity_id en payload |
| NOTIF-005 | Latencia alta en IMMEDIATE | Revisar conectividad de red; verificar latency_ms en logs |

---

## Priority Levels

| Nivel | Delivery | Agrupacion |
|-------|----------|------------|
| IMMEDIATE | < 2000ms | Sin batch |
| BATCHED | Ventana 30s | Agrupar por tipo+entidad |
| DIGEST | Cada 5 minutos | Resumen compacto |

## Event Types (21)

```
task.completed   task.failed    task.started      task.waiting_input
agent.dispatched agent.completed agent.error       agent.idle
build.started    build.passed   build.failed
test.suite_passed test.suite_failed
error.critical   error.recoverable
input.required   decision.pending
framework.started framework.shutdown
git.commit_complete git.pr_created
```

---

### Escenario 6: SDK Bridge no responde

**Sintomas**: Mensajes de texto en Telegram no reciben respuesta del SDK.

**Diagnostico**:
```bash
# Verificar que bot-daemon esta corriendo
ps aux | grep bot-daemon | grep -v grep

# Verificar que CLAUDECODE no esta seteado
ps aux | grep bot-daemon | grep CLAUDECODE

# Verificar audit log
tail -5 .claude/Framework/temp/bot-ipc/audit.jsonl
```

**Resolucion**: Si el daemon no corre, reiniciar con `CLAUDECODE= nohup node ...`. Si CLAUDECODE esta seteado, matar el proceso y reiniciar sin la variable. Verificar que `@anthropic-ai/claude-agent-sdk` esta instalado en node_modules.
**Codigo de error**: NOTIF-006

---

*MAIS+ Notification & Control System v3.0.0 | Gateway Mode | grammy@1.39.2 | claude-agent-sdk@0.2.61 | Node.js >= 16*
