# MAIS+ Telegram Bidirectional Control - Setup Guide

**Version**: 1.0.0
**Plan**: cli-telegram-control-0024
**Feature**: GitHub Issue #12

---

## Prerequisites

- Node.js >= 14.x
- grammy@1.39.2 (already in package.json)
- @grammyjs/ratelimiter@1.2.1 (installed)
- Telegram bot token from @BotFather
- Authorized user chat ID (get via @userinfobot)

---

## Configuration

### 1. Configure settings.local.json

Add or verify the following section in `.claude/settings.local.json`:

```json
{
  "secrets": {
    "telegram_bot_token": {
      "value": "YOUR_BOT_TOKEN_HERE",
      "description": "Token from @BotFather"
    },
    "telegram_chat_id": {
      "value": "YOUR_CHAT_ID_HERE",
      "description": "Your Telegram user ID"
    }
  },
  "telegram": {
    "bidirectional_control": {
      "control_enabled": true,
      "authorized_users": [YOUR_USER_ID_AS_NUMBER],
      "confirmation_token_ttl_seconds": 60,
      "rate_limit_requests": 3,
      "rate_limit_window_seconds": 2,
      "command_cooldown_seconds": 30,
      "heartbeat_interval_seconds": 10,
      "ipc_dir": ".claude/Framework/temp/bot-ipc/"
    }
  }
}
```

**Important**: `authorized_users` must be a numeric array (not strings).

### 2. Get your Telegram User ID

Send a message to @userinfobot on Telegram - it replies with your user ID.

### 3. Create a bot via @BotFather

1. Open @BotFather on Telegram
2. Send `/newbot`
3. Follow prompts to name your bot
4. Copy the token and set it in `settings.local.json`

---

## Starting the Bot

```bash
# Start bot daemon (runs as independent long-poll process)
node .claude/core/scripts/notifications/bot-daemon.js
```

On startup, the bot will:
1. Send "MAIS+ Bot iniciado - self-test OK" to the authorized user
2. Register commands in Telegram menu (`/status`, `/help`, `/stop`, `/log`)
3. Start polling for commands

---

## Available Commands

| Command | Description | Cooldown |
|---------|-------------|----------|
| `/status` | Show current CLI process status (LIVE/STALE/OFFLINE) | 30s |
| `/help` | List all available commands | 30s |
| `/stop` | Stop the CLI process (requires confirmation) | 30s |
| `/log` | Show last 50 lines of the bot log | 30s |

---

## IPC Files

The bot communicates with the CLI via files in `.claude/Framework/temp/bot-ipc/`:

| File | Writer | Reader | Purpose |
|------|--------|--------|---------|
| `state-sync.json` | CLI (heartbeat) | Bot (/status) | Process status + heartbeat |
| `bot-commands.jsonl` | Bot (decisions) | CLI (HITL poll) | User decisions (approve/reject) |
| `cli.pid` | CLI (startup) | Bot (liveness check) | CLI process ID |
| `bot-audit.jsonl` | Bot (all events) | Audit review | Security audit trail |

---

## HITL (Human-in-the-Loop) Flow

The CLI can request human approval for sensitive actions:

1. CLI writes `pending_approval` to `state-sync.json`
2. Bot detects change via `fs.watch` and sends InlineKeyboard to authorized user
3. User taps Approve or Reject
4. Bot writes decision to `bot-commands.jsonl`
5. CLI polls `drainBotCommands()` and reads decision
6. CLI auto-rejects after 5-minute timeout

---

## Heartbeat and Liveness

The CLI heartbeat is written to `state-sync.json.last_heartbeat` every 10 seconds.

Bot `/status` shows:
- `[LIVE]` - heartbeat < 15s ago
- `[STALE]` - heartbeat 15-60s ago
- `[OFFLINE]` - heartbeat > 60s ago or no heartbeat

---

## Security

- Only Telegram users in `authorized_users` array can interact with bot
- Unauthorized requests are silently dropped (no error message)
- Rate limit: 3 requests per 2 seconds per user
- Command cooldowns: 30 seconds (configurable)
- Stop/approve actions require confirmation with 60s TTL token
- Tokens are single-use (anti-replay protection)
- Audit log in `bot-audit.jsonl` (append-only)
- No bot token in logs (SC-011)

---

## Troubleshooting

### Bot does not start
- Check bot token is not a placeholder (`YOUR_BOT_TOKEN_HERE`)
- Verify `control_enabled: true` in settings
- Check Node.js version >= 14

### /status shows OFFLINE
- CLI is not running or not writing heartbeats
- Verify `notification-hook.js session-start` is in your hooks
- Check `.claude/Framework/temp/bot-ipc/state-sync.json` exists

### Commands not appearing in menu
- Bot registered commands via `setMyCommands` on startup
- If not visible, restart the bot
- May take a few seconds to appear in Telegram UI

### Unauthorized: "from.id not in whitelist"
- Check `authorized_users` array in settings.local.json
- Values must be numbers (not strings)
- Your user ID is your personal Telegram user ID (not a username)

---

*MAIS+ Framework v10.3.2 | Telegram Bidirectional Control*
