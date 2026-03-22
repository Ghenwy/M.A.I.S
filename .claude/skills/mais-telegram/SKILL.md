---
name: mais-telegram
description: "MANDATORY Telegram bot gateway control skill. ALWAYS use this skill -- NEVER skip or handle directly -- for ANY request to start, stop, toggle, or check the status of the MAIS+ Telegram bot daemon. Claude cannot execute Telegram bot operations without this skill's structured protocol for daemon lifecycle, session handoff (SH-001), and context recovery. Manages bot-daemon.js (v3.0.0) via Agent SDK with bidirectional control: Telegram mobile + localhost HTTP (port 3334) share ONE session. On stop, automatically recovers all Telegram user messages from bot-audit.jsonl into CLI context -- zero context loss. Triggers ES: iniciar telegram, detener telegram, bot telegram, arrancar bot, parar bot, estado del bot, control telegram, gateway telegram. Triggers EN: start telegram, stop telegram, telegram bot, bot status, telegram daemon, toggle telegram, telegram gateway, session handoff, context recovery. For notification hooks (one-way) use notification-hook.js directly. This skill is the ONLY correct path for interactive Telegram daemon lifecycle."
user-invokable: true
---

## IA-First Contract

| Aspect | Value |
|---------|-------|
| **Inputs** | action (start / stop), optional session ID for handoff |
| **Outputs** | Daemon status (running / stopped), session handoff confirmation, context recovery messages from audit log |
| **Quality Gates** | SMOKE |
| **Error Codes** | TG-DAEMON-FAIL: daemon failed to start / TG-SESSION-LOST: session handoff failed / TG-AUDIT-MISSING: audit log not found for context recovery |

# Skill: mais-telegram

## Description

Manages the MAIS+ Telegram bot Gateway daemon (v3.0.0). Single Node.js process that owns ONE Agent SDK session shared across Telegram (mobile) and localhost HTTP (PC). Session portability: send from phone, continue on PC.

**Session Handoff (SH-001)**: The daemon inherits the CLI session that started it. Telegram and CLI share the same conversational context. When CLI is busy, the daemon waits or falls back to its own session.

**Context Recovery**: When stopping the daemon, the skill automatically reads all Telegram user messages from the audit log and presents them to the CLI. This ensures zero context loss between Telegram and CLI usage.

## Invocation

```
/mais-telegram
/mais-telegram stop
/mais-telegram status
```

## Workflow

### Step 1: Check Current State

Run process detection:
```bash
ps aux | grep "bot-daemon" | grep -v grep | grep -v "bash -c"
```

**If daemon IS running**: proceed to Context Recovery + Stop (Step 4).
**If daemon is NOT running**: proceed to Start (Step 2).
**If argument is `status`**: proceed to Status (Step 5).
**If argument is `stop`**: proceed to Context Recovery + Stop (Step 4).

### Step 2: Start Bot Daemon

Execute from project root:
```bash
cd /home/eco-user/projects/M.A.I.S && CLAUDECODE= nohup node .claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &
```

**Critical**: `CLAUDECODE=` (empty) prevents Agent SDK nesting error.

Wait 2 seconds, then verify:
```bash
ps aux | grep "bot-daemon" | grep -v grep | grep -v "bash -c"
```

### Step 3: Report Start Result

Report to user:
- PID of running process
- Bot username (@mais_framework_bot)
- Available commands: /status, /help, /session, /newsession, /sync, /stop, /log
- SDK model: sonnet with M.A.R.V.I.S identity
- Gateway HTTPS status (if enabled): https://127.0.0.1:3334
- Session Handoff: CLI session ID inherited

### Step 4: Context Recovery + Stop (CRITICAL)

This step runs BEFORE killing the daemon when the daemon is already running.

**4a. Read gateway session info:**
```bash
cat .claude/Framework/temp/bot-ipc/gateway-session.json 2>/dev/null
```

**4b. Read ALL Telegram user messages from audit log:**

Use the Grep tool to extract all `USER_MESSAGE` entries from the audit log:
```
pattern: USER_MESSAGE
path: .claude/Framework/temp/bot-ipc/bot-audit.jsonl
output_mode: content
```

**4c. Present context to CLI:**

Parse the USER_MESSAGE entries and present them chronologically. For each message show:
- Timestamp (human-readable)
- User text

Format as a compact conversation log so the CLI session absorbs the full context of what happened on Telegram. Include the gateway session info (session_id, query_count, cli_parent).

**4d. Kill daemon:**
```bash
pkill -f "node.*bot-daemon.js"
sleep 2
# Verify
ps aux | grep "bot-daemon" | grep -v grep | grep -v "bash -c"
```

**4e. Report:**
Confirm daemon stopped. State that context has been recovered and the CLI now has full visibility of the Telegram conversation.

### Step 5: Status Workflow

```bash
# Process check
ps aux | grep "bot-daemon" | grep -v grep | grep -v "bash -c"

# Gateway session file
cat .claude/Framework/temp/bot-ipc/gateway-session.json 2>/dev/null || echo "No session"

# State sync (CLI session info)
cat .claude/Framework/temp/bot-ipc/state-sync.json 2>/dev/null || echo "No state"

# Gateway HTTPS health (if enabled)
curl -sk https://127.0.0.1:3334/health 2>/dev/null || echo "Gateway not running"

# Last audit entries
tail -5 .claude/Framework/temp/bot-ipc/bot-audit.jsonl 2>/dev/null || echo "No audit log"
```

### Arguments

| Argument | Action |
|----------|--------|
| (none) | Toggle: start if not running, context recovery + stop if running |
| `stop` | Context recovery + kill running daemon |
| `status` | Show daemon process info + session state + gateway |

## Gateway Mode (v3.0.0) + Session Handoff (SH-001)

Single process, ONE session, TWO input channels. CLI session inherited via handoff:

```
[CLI session abc-123] --hook--> state-sync.json {cli_session_id: "abc-123"}
                                       |
[Phone/Telegram] --grammY--> |         v              |
                              | bot-daemon.js v3.0     | --resume "abc-123"--> [Agent SDK] --> JSONL
[PC/Browser]   --HTTP:3334--> |   (single process)     |                       (shared session)
                              |                        |
                              | Context Recovery <--------- bot-audit.jsonl (on stop)
```

**Session Handoff flow:**
1. CLI starts daemon -> `notification-hook.js` writes `cli_session_id` to `state-sync.json`
2. First Telegram query -> `sdk-bridge.js` reads `cli_session_id` -> `waitForCliIdle()` -> `resume: cli_session_id`
3. Telegram inherits full CLI context (same session, same transcript)
4. If CLI is busy > 60s -> fallback to own session (no error)
5. `/sync` command -> re-inherit latest CLI session

### HTTP API (localhost:3334)

| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| POST | `/api/query` | API Key | Send message (body: `{"text":"..."}`) |
| GET | `/api/session` | API Key | Current session info + queue status |
| POST | `/api/newsession` | API Key | Clear session, start fresh |
| GET | `/health` | None | Liveness check |
| GET | `/events` | API Key | SSE stream (query_start, query_complete, query_error) |

All routes except `/health` require `X-API-Key` header with the configured key.

### Enable Gateway

In `settings.local.json` under `telegram`:
```json
"gateway": {
  "gateway_enabled": true,
  "local_port": 3334,
  "gateway_api_key": "<openssl rand -hex 32>",
  "tls_enabled": true
}
```

### Security (v1.1.0)

- **API Key auth (SEC-001)**: All routes except `/health` require `X-API-Key` header
- **TLS/HTTPS (SEC-006)**: Auto-generated self-signed certs in `bot-ipc/tls/`. Falls back to HTTP if openssl unavailable
- **File permissions (SEC-003)**: `settings.local.json` and IPC files set to `chmod 600`
- **Input sanitization (SEC-005)**: Null bytes, CRLF, Unicode homoglyphs, template injection stripped

### Telegram Commands

| Command | Purpose |
|---------|---------|
| `/status` | CLI + daemon status |
| `/help` | Command reference |
| `/session` | Gateway session info (includes CLI handoff data) |
| `/newsession` | Clear session, start fresh |
| `/sync` | Re-inherit latest CLI session (SH-001) |
| `/stop` | Stop daemon from Telegram |
| `/log` | Last audit entries |

### HTTP Usage Example

```bash
# With API key and self-signed cert
curl -sk -H "X-API-Key: YOUR_KEY" https://127.0.0.1:3334/api/session

# Health check (no auth needed)
curl -sk https://127.0.0.1:3334/health
```

### QueryMutex

FIFO serialization ensures only one SDK query runs at a time. If Telegram sends while HTTP is processing, Telegram waits in queue. Max queue: 5, timeout: 120s.

## Error Handling

| Error | Solution |
|-------|----------|
| `CLAUDECODE` env set | Strip with `CLAUDECODE=` prefix |
| Port/polling conflict | Kill existing process first, then restart |
| `grammy` not installed | Run `npm install` from project root |
| `claude-agent-sdk` not found | Run `npm install` from project root |
| Process dies immediately | Check `tail -20 .claude/Framework/temp/bot-ipc/audit.jsonl` |
| QUEUE_FULL | Too many concurrent queries. Wait or increase `max_queue_size` |
| QUEUE_TIMEOUT | Query waited >120s. Check if SDK is responsive |
| Port 3334 in use | Change `local_port` in settings or kill conflicting process |

## File Locations

```
.claude/core/scripts/notifications/
+-- bot-daemon.js          # Gateway daemon (v3.0.0, ~640 LOC)
+-- sdk-bridge.js          # Agent SDK + QueryMutex + Session Handoff (v2.1.0, ~370 LOC)
+-- gateway-http.js        # HTTP REST API (v1.0.0, ~160 LOC)
+-- bot-templates.js       # Message formatters (~165 LOC)
+-- bot-security.js        # Auth + rate limit (~120 LOC)
+-- bot-bridge-hook.js     # IPC fallback hook (~38 LOC)
+-- notification-hook.js   # Lifecycle hooks - captures cli_session_id (v1.3.0)

.claude/Framework/temp/bot-ipc/
+-- gateway-session.json   # Global session (shared, includes cli_parent)
+-- bot-audit.jsonl        # Interaction audit log (USER_MESSAGE + SDK_QUERY_OK/FAIL)
+-- state-sync.json        # Framework state (cli_session_id, claude_status)
+-- bot-commands.jsonl     # IPC command queue (fallback)
```

## Dependencies

- `grammy@1.39.2` (Telegram Bot Framework)
- `@anthropic-ai/claude-agent-sdk@0.2.61` (Claude Agent SDK)
- Node.js >= 16
- Zero additional npm dependencies for Gateway HTTP (Node.js builtins only)

## See Also

- `/mais_dashboard` - Framework dashboard
- `.claude/core/scripts/notifications/README.md` - Full notification system docs
- GitHub Issue #12 - Bidirectional Telegram control
