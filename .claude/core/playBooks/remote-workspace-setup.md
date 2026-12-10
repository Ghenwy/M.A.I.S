# Playbook: Remote Workspace Setup

> Status: DRAFT. Rewritten 2026-12-10 to be server-agnostic. Not re-verified
> against a live server since the rewrite.

- **Trigger**: you want a copy of the project on a remote Linux server (headless) to run it there.
- **Scope**: any server reachable over SSH with `rsync` installed on both sides.
- **Owner**: mais_ops_docs_one
- **Skill**: `/remote-sync`
- **CLI**: `node .claude/core/scripts/remote-sync.js`

No server is described in this repository. Host, user and paths live only in
`.claude/settings.local.json` (gitignored) or in the environment.

---

## 1. Configuration

| Value | Environment | settings.local.json (`secrets.remote_server`) | Default |
|-------|-------------|-----------------------------------------------|---------|
| Host | `MAIS_REMOTE_HOST` | `host` | required |
| User | `MAIS_REMOTE_USER` | `user` | required |
| Remote path | `MAIS_REMOTE_PATH` | `path` | required (`/...` or `~/...`) |
| SSH port | `MAIS_REMOTE_PORT` | `port` | `22` |
| SSH key | `MAIS_REMOTE_KEY` | `ssh_key` | ssh config / agent |
| Local path | `MAIS_LOCAL_PATH` | `local` | project root |

Values are validated before anything runs. Paths may only contain letters,
digits and `. _ + - /`; anything else is rejected with `RSYNC-000`.

---

## 2. Steps

### STEP-001: SSH key access

```bash
ssh-keygen -t ed25519
ssh-copy-id -p <port> <user>@<host>
ssh -p <port> -o BatchMode=yes <user>@<host> true
```

- Expected: the last command exits 0 without asking for a password.
- on_failure: the sync runs with `BatchMode=yes`, so password logins cannot work. Fix key access first.

### STEP-002: Prepare the server

```bash
ssh -p <port> <user>@<host> 'mkdir -p <remote-path> && command -v rsync && node --version'
```

- Expected: the rsync path and a Node.js version matching `engines.node` in `package.json`.
- on_failure: install rsync and the required Node.js version on the server.

### STEP-003: Preview

```bash
node .claude/core/scripts/remote-sync.js --dry-run
```

- Expected: JSON with `"status": "ok"` and the list of files rsync would send. Nothing changes.
- on_failure: `RSYNC-000` -> fix the configuration listed in `message`. `RSYNC-001` -> connection failed, repeat STEP-001.

### STEP-004: Sync

```bash
node .claude/core/scripts/remote-sync.js
```

- Expected: JSON with `"status": "ok"` and three steps: `ssh-connection`, `rsync`, `remote-state`.
- on_failure: `RSYNC-003` -> transfer failed or partial; read `message`, fix (disk space, permissions) and run again. rsync resumes from what is already there.

### STEP-005: Install on the server

```bash
ssh -p <port> <user>@<host> 'cd <remote-path> && corepack enable && pnpm install --frozen-lockfile'
```

- Expected: exit code 0.
- on_failure: check the Node.js version against `engines.node`.

---

## 3. What is and is not copied

- Copied: the whole project directory, one way (local -> remote). Remote files are never deleted.
- Never copied: `node_modules`, `.git`, `.claude/settings.local.json` (secrets), `.claude/logs`,
  `.claude/Framework/temp`, `.claude/Framework/reports`, `.claude/Framework/plans`.
- Secrets needed on the server are created there by hand, not synced.

---

## 4. Three Ways

### Prevention
- Key-based SSH only; keep the server behind a VPN or firewall where possible.
- Run `--dry-run` before the first sync to a new path.

### Detection

| Code | Meaning |
|------|---------|
| `RSYNC-000` | Invalid or missing configuration |
| `RSYNC-001` | SSH connection failed |
| `RSYNC-002` | Remote path missing or not readable |
| `RSYNC-003` | rsync failed or transferred partially |

### Recovery
- `RSYNC-001`: `ssh -v -p <port> <user>@<host> true` to see where the handshake stops.
- `RSYNC-002`: create the path on the server (STEP-002).
- `RSYNC-003`: run the sync again; it is idempotent.

---

## 5. Verification

```bash
node .claude/core/test/runner.js --suite=remoteSync --verbose
node .claude/core/scripts/remote-sync.js --verify
```

---
*MAIS+ Framework | Remote Workspace Playbook | DRAFT (rewritten 2026-12-10)*
