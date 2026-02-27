---
name: mais-telegram
description: Start/stop the MAIS+ Telegram bot daemon for bidirectional control via Agent SDK. Checks if already running, starts if not, verifies process health.
user-invokable: true
---

# Skill: mais-telegram

## Description

Manages the MAIS+ Telegram bot daemon (bidirectional control via Claude Agent SDK).
Starts the Grammy bot with SDK bridge, verifies health, and reports status.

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

### Arguments

| Argument | Action |
|----------|--------|
| (none) | Start daemon if not running, report status if running |
| `stop` | Kill running daemon gracefully |
| `status` | Show daemon process info + session state |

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

# Session file
cat .claude/Framework/temp/bot-ipc/sdk-sessions.json 2>/dev/null || echo "No sessions"

# Last audit entries
tail -5 .claude/Framework/temp/bot-ipc/audit.jsonl 2>/dev/null || echo "No audit log"
```

## Error Handling

| Error | Solution |
|-------|----------|
| `CLAUDECODE` env set | Strip with `CLAUDECODE=` prefix |
| Port/polling conflict | Kill existing process first, then restart |
| `grammy` not installed | Run `npm install` from project root |
| `claude-agent-sdk` not found | Run `npm install` from project root |
| Process dies immediately | Check `tail -20 .claude/Framework/temp/bot-ipc/audit.jsonl` |

## File Locations

```
.claude/core/scripts/notifications/
+-- bot-daemon.js          # Grammy bot (v2.0.0, ~580 LOC)
+-- sdk-bridge.js          # Agent SDK wrapper (~230 LOC)
+-- bot-security.js        # Auth + rate limit (~120 LOC)
+-- bot-bridge-hook.js     # IPC fallback hook (~38 LOC)

.claude/Framework/temp/bot-ipc/
+-- sdk-sessions.json      # Session persistence
+-- audit.jsonl            # Interaction audit log
+-- state-sync.json        # Framework state
+-- bot-commands.jsonl      # IPC command queue (fallback)
```

## Dependencies

- `grammy@1.39.2` (Telegram Bot Framework)
- `@anthropic-ai/claude-agent-sdk@0.2.61` (Claude Agent SDK)
- Node.js >= 16

## See Also

- `/mais_dashboard` - Framework dashboard
- `.claude/core/scripts/notifications/README.md` - Full notification system docs
- GitHub Issue #12 - Bidirectional Telegram control
