---
name: remote-sync
description: "Sincroniza el proyecto MAIS+ local con un servidor remoto por SSH (rsync). Servidor configurable. Triggers: \"/remote-sync\", \"actualiza remoto\", \"sincroniza con el servidor remoto\""
---

# remote-sync - Remote Server Synchronization

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Optional: --dry-run, --verify, --help |
| **Outputs** | One JSON document on stdout: status, mode, target, steps |
| **Quality Gates** | `"status": "ok"` and exit code 0 |
| **Error Codes** | RSYNC-000 (invalid config), RSYNC-001 (connection failed), RSYNC-002 (remote path not readable), RSYNC-003 (transfer failed or partial) |

Copies the local project to a remote server, one way (local -> remote), with rsync over SSH.
It never deletes remote files.

## Triggers
- `/remote-sync`
- "actualiza remoto"

## Configuration

Environment variables or the `secrets.remote_server` block of `.claude/settings.local.json`
(gitignored). The environment wins.

```json
{
  "secrets": {
    "remote_server": {
      "host": "<host>",
      "user": "<user>",
      "path": "~/projects/mais",
      "port": "22",
      "ssh_key": "~/.ssh/id_ed25519"
    }
  }
}
```

| Environment | Block key | Default |
|-------------|-----------|---------|
| `MAIS_REMOTE_HOST` | `host` | required |
| `MAIS_REMOTE_USER` | `user` | required |
| `MAIS_REMOTE_PATH` | `path` | required |
| `MAIS_REMOTE_PORT` | `port` | 22 |
| `MAIS_REMOTE_KEY` | `ssh_key` | ssh config / agent |
| `MAIS_LOCAL_PATH` | `local` | project root |

Requires key-based SSH access (the script uses `BatchMode=yes`) and `rsync` on both sides.

## Execution

```bash
node .claude/core/scripts/remote-sync.js --dry-run   # preview, changes nothing
node .claude/core/scripts/remote-sync.js             # sync
node .claude/core/scripts/remote-sync.js --verify    # connection + remote size
```

## Flow

1. Validates the configuration (rejects anything that is not a plain host, user, port or path)
2. Checks the SSH connection
3. rsync local -> remote
4. Reports the remote directory size

## Excluded from the copy

`node_modules`, `.git`, `.claude/settings.local.json` (secrets), `.claude/logs`,
`.claude/Framework/temp`, `.claude/Framework/reports`, `.claude/Framework/plans`.

## MUST NOT DO

- NEVER put the server host, user or key in committed files
- NEVER sync `settings.local.json`; create secrets on the server by hand

Playbook: `.claude/core/playBooks/remote-workspace-setup.md`

---

*MAIS+ Framework | remote-sync v2.0*
