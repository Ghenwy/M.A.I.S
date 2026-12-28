# setup/ - Framework initializer

Reference for `/mais_start` (`.claude/commands/mais_start.md`). The command only runs the script; this file documents what the script does.

```bash
node .claude/core/scripts/setup/mais-start.js [--check | --fix | --repair <component> | --wizard | --rag]
```

## Files

| File | Role |
|---|---|
| `mais-start.js` | Entry point, modes, health card, exit code |
| `mais-installer.js` | Dependencies, directories, memory files, settings, root files, self-heal, read-only inspection |
| `mais-validator.js` | Preflight checks, health score, validation tests, MCP registration |
| `mais-cascade-checker.js` | CLAUDE.md cascade, `context_tree.json`, hook drift and reconciliation |
| `mais-maisrag-checker.js` | MaisRag asset check (agents, `mais-rag` skill, scripts, dependencies); read-only |
| `mais-project-analyzer.js` | Project analysis used by the MaisRag survey |
| `mcp-setup.js` | MCP servers (`--install`, idempotent) |

## Modes

| Mode | Writes? | What it does |
|---|---|---|
| (default), `--fix` | Yes | Self-heal, root files, dependencies, directories, memory, settings, cascade checks, hook reconciliation, validation tests, certificate |
| `--check` | No | Reports what an install would create or repair. Installs nothing, sends no notification |
| `--repair <component>` | Yes | One of `npm`, `dirs`, `memory`, `settings`, `webos`, `cascade`, `hooks`, `root-files`, `all` |
| `--wizard` | Yes | Interactive (needs a TTY). Also starts by itself on a first run: no `settings.local.json` and a TTY |
| `--rag` | No | MaisRag asset check only |

## Dependencies

- Requires Node >= 18 and npm; otherwise exit 3 before doing anything.
- Default and `--repair npm`: `pnpm install` at the repository root for the whole workspace, with the installed `pnpm` when it runs with the major version pinned in `packageManager`, or else with `npx pnpm@<pinned>`. It never installs or replaces a global pnpm. If neither works it warns and installs per directory with npm (`.claude/core/`, then `webos/` when present).
- `--wizard` and `--repair webos` always install per directory with npm.
- `.claude/core/package.json` must exist. If it is missing the copy is incomplete (`START-NPM-003`).
- On Linux, `webos/` needs `make`, `gcc` and `g++` (node-pty).

## Exit codes

| Code | Status | Condition |
|---|---|---|
| 0 | READY | No errors, no warnings |
| 1 | DEGRADED | Warnings only |
| 2 | BLOCKED | Errors, health >= 50 |
| 3 | FAILED | Errors, health < 50; or Node/npm gate failed |

`--rag` exits 0 when the MaisRag score is >= 70 and 1 otherwise.

## What gets created

- Directories: the `REQUIRED_DIRS` list in `mais-start.js`.
- Memory files in `.claude/Memory/`: `frameworkMemory.json`, `maisMemory.json`, `agentMemory.json`. A file that is not valid JSON is copied to `<file>.bak` and recreated; a valid file with no `knowledge_base`, `behaviors` or `memory_bank` root (directly or inside the versioned envelope) is copied to `<file>.backup.<timestamp>` and recreated from the template.
- `settings.template.json` and `settings.local.json` when missing; `.gitignore` guard for `settings.local.json`.
- Missing hooks from the template are added to `settings.local.json` (nothing is removed).

## Diagnostics

When an operation throws, the message is matched against `DIAGNOSE_PATTERNS` in `mais-start.js` and printed with a code, cause and fix. Codes: `START-PERM-001`, `START-DISK-001`, `START-NPM-001`, `START-NPM-002`, `START-NPM-003`, `START-JSON-001`, `START-NET-001`, `START-MOD-001`. Catalog: `.claude/templates/errors/errors.md`.

## Tests

```bash
node .claude/core/test/runner.js --suite=maisStart --verbose --strict
```
