---
name: mais-telegram
description: Start/stop the MAIS+ Telegram bot Gateway daemon for bidirectional control via Agent SDK. Shared session across Telegram + HTTP. Checks if already running, starts if not, verifies process health.
user-invokable: true
---

# Skill: mais-telegram

## Description

Manages the MAIS+ Telegram bot Gateway daemon (v3.0.0). Single Node.js process that owns ONE Agent SDK session shared across Telegram (mobile) and localhost HTTP (PC). Session portability: send from phone, continue on PC.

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

If a process is found, report it and ask whether to restart or just show status.
If no process found, proceed to start.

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

### Step 3: Report Result

Report to user:
- PID of running process
- Bot username (@mais_framework_bot)
- Available commands: /status, /help, /session, /newsession, /stop, /log
- SDK model: opus with M.A.R.V.I.S identity
- Gateway HTTP status (if enabled): http://localhost:3334

### Arguments

| Argument | Action |
|----------|--------|
| (none) | Start daemon if not running, report status if running |
| `stop` | Kill running daemon gracefully |
| `status` | Show daemon process info + session state + gateway |

### Stop Workflow

```bash
# Find and kill bot-daemon process
pkill -f "node.*bot-daemon.js"
```

Verify process terminated after 2 seconds.

### Status Workflow

```bash
# Process check
ps aux | grep "bot-daemon" | grep -v grep | grep -v "bash -c"

# Gateway session file
cat .claude/Framework/temp/bot-ipc/gateway-session.json 2>/dev/null || echo "No session"

# Gateway HTTP health (if enabled)
curl -s http://localhost:3334/health 2>/dev/null || echo "Gateway not running"

# Last audit entries
tail -5 .claude/Framework/temp/bot-ipc/audit.jsonl 2>/dev/null || echo "No audit log"
```

## Gateway Mode (v3.0.0)

Single process, ONE session, TWO input channels:

```
[Phone/Telegram] --grammY--> |                    |
                              | bot-daemon.js v3.0 | --QueryMutex--> [Agent SDK] --> JSONL
[PC/Browser]   --HTTP:3334--> |   (single process)  |                  (one session)
```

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
+-- bot-daemon.js          # Gateway daemon (v3.0.0, ~610 LOC)
+-- sdk-bridge.js          # Agent SDK + QueryMutex (v2.0.0, ~310 LOC)
+-- gateway-http.js        # HTTP REST API (v1.0.0, ~160 LOC)
+-- bot-templates.js       # Message formatters (~143 LOC)
+-- bot-security.js        # Auth + rate limit (~120 LOC)
+-- bot-bridge-hook.js     # IPC fallback hook (~38 LOC)

.claude/Framework/temp/bot-ipc/
+-- gateway-session.json   # Global session (shared across channels)
+-- audit.jsonl            # Interaction audit log
+-- state-sync.json        # Framework state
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
