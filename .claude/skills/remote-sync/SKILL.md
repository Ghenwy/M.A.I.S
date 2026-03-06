---
name: remote-sync
description: Sincroniza el framework MAIS+ local con el servidor develop2. Triggers: "/remote-sync" o "actualiza remoto"
---

# remote-sync - Remote Server Synchronization

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Optional: --dry-run, --verify, --help |
| **Outputs** | Sync status, file count, remote path confirmation |
| **Quality Gates** | SSH connection verified, rsync exit code 0 |
| **Error Codes** | RSYNC-001 (connection failed), RSYNC-002 (permission denied), RSYNC-003 (partial transfer) |

Synchronizes the local MAIS+ framework with the develop2 server.

## Triggers
- `/remote-sync`
- "actualiza remoto"

## What it does

Copies all local framework files to the remote develop2 server, excluding:
- node_modules
- .git
- Temporary directories from .claude/Framework

## Configuration

The script automatically reads configuration from `.claude/settings.local.json`:
- Host: develop_2_server
- Remote path: ~/projects/MAIS+

## Execution

```bash
node .claude/core/scripts/remote-sync.js
```

## Options

- `--dry-run`: Preview without copying
- `--verify`: Verify current remote state
- `--help`: Show help

## Flow

1. Verifies SSH connection
2. Copies files excluding temporary ones
3. Confirms size and number of files
4. Validates Node.js on server

---

*MAIS+ Framework v10.3.2*
