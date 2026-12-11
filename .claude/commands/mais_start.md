---
name: mais_start
description: "MAIS+ Framework Initializer. Zero-friction setup with self-healing, health scoring, diagnostics, and repair mode."
agent: general-purpose
---

# MAIS+ Framework Initializer

Zero-friction framework initialization. Run after cloning or updating MAIS+ Framework.

## Portability Contract

MAIS+ Framework is portable: copy `.claude/` + `webos/` (no node_modules, no root package.json)
and run `/mais_start` to get a 100% operational framework. Requirements:

- `.claude/core/package.json` MUST be present (committed source of truth for all framework deps).
- If `webos/` is absent, WebOS component scores 100% (N/A) -- not penalized.
- `node_modules/` directories are NOT required in the copy -- `/mais_start` installs them.

Error `START-NPM-003` fires if `package.json` is missing (incomplete copy scenario).

## Prerequisites (auto-checked at startup)

| Requirement | Minimum | Check | Auto-install? |
|-------------|---------|-------|---------------|
| Node.js | >= 18 | Fails fast with install link | No (user must install) |
| npm | (bundled with Node.js) | Fails fast with install link | No (comes with Node) |
| git | Any version | Warning only (recommended) | No |
| build-essential | Linux only | Warning if missing (WebOS only) | No (needs sudo) |

The script verifies Node.js and npm BEFORE any operation. If missing, it prints
a human-friendly error with download link and exits. All other dependencies
(npm packages, directories, memory files, settings) are auto-created.

## Usage

```
/mais_start
```

## Contract

### Inputs

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| (none) | - | full | Full initialization with self-healing |
| `--check` | flag | - | Status check only (no changes) |
| `--fix` | flag | - | Fix missing items + validation tests |
| `--repair <component>` | flag+arg | all | Repair: npm / dirs / memory / settings / webos / cascade / hooks / all |
| `--wizard` | flag | - | Interactive first-run wizard |
| `--rag` | flag | - | MaisRag check/install only (interactive survey if maisrag/ present) |

### Outputs

| Artifact | Location | Format |
|----------|----------|--------|
| Health Card | stdout | ANSI colored terminal output |
| Exit code | process | 0=READY / 1=DEGRADED / 2=BLOCKED / 3=FAILED |
| Certificate | `.claude/Framework/preflight/certificates/` | JSON |

### Error Codes

See `.claude/templates/errors/errors.md` section `START-*`:

| Code | Severity | Trigger |
|------|----------|---------|
| START-PERM-001 | CRITICAL | Filesystem permission denied |
| START-DISK-001 | CRITICAL | Disk space exhausted |
| START-NPM-001 | HIGH | Missing package.json in deps dir (legacy) |
| START-NPM-002 | HIGH | npm dependency resolution failure |
| START-NPM-003 | HIGH | package.json absent = incomplete copy (portability) |
| START-JSON-001 | HIGH | Corrupt JSON in .claude/ |
| START-NET-001 | MEDIUM | Network connectivity (npm registry) |
| START-MOD-001 | MEDIUM | Missing Node.js module |
| START-CASCADE-001 | HIGH | One or more Cascade CLAUDE.md files missing |
| START-HOOKS-001 | MEDIUM | Hook commands in local settings missing vs template |
| START-CLAUDE-001 | MEDIUM | CLAUDE.md file exceeds LOC limit |

## Steps

### PASO 0: npm Dependencies

Installs `@toon-format/toon`, `glob`, and `js-yaml` (core) plus optional deps in `.claude/core/`.
Uses committed `package.json` as source -- runs `npm install --no-audit --no-fund` (not per-package).
Progress spinner shown during install. GH-020 safe: never touches host package-lock.json.

### PASO 0b: WebOS Dependencies (conditional)

Runs only if `webos/` directory exists:
- Node.js >= 18 check (Vite 6 requirement)
- `build-essential` check on Linux (make/gcc/g++ for node-pty)
- Installs `webos/node_modules` via `npm install` if missing

### PASO 1: Directory Structure (15 directories)

| # | Directory | Note |
|---|-----------|------|
| 1 | `.claude/Memory/` | |
| 2 | `.claude/Framework/temp/agents/` | |
| 3 | `.claude/Framework/temp/scripts/` | |
| 4 | `.claude/Framework/temp/logs/` | |
| 5 | `.claude/Framework/temp/cache/` | |
| 6 | `.claude/Framework/preflight/certificates/` | |
| 7 | `.claude/Framework/preflight/escalations/` | |
| 8 | `.claude/Framework/agents/` | |
| 9 | `.claude/Framework/commands/` | |
| 10 | `.claude/Framework/docs/` | |
| 11 | `.claude/Framework/research/` | |
| 12 | `webos/user-data/` | gitignored -- portability |
| 13 | `.claude/agent-memory/` | gitignored -- portability |
| 14 | `.claude/Framework/cache/` | gitignored -- portability |
| 15 | `.claude/Framework/plans/` | gitignored -- portability |

### PASO 2: Memory Files

Initializes if missing (backs up corrupt files before recreating):
- `frameworkMemory.json` -- Framework knowledge (K-XXXXXX)
- `maisMemory.json` -- Behavioral patterns (P/N-XXXXXX)
- `agentMemory.json` -- Agent execution logs (MB-XXXXXX)

### PASO 3: Settings Validation

- Creates `settings.template.json` if missing
- Creates `settings.local.json` from template if missing
- Warns if API credentials are still placeholders
- Guards `.gitignore` to include `settings.local.json`

### PASO 3.5: Cascade CLAUDE.md Verification (NEW)

Checks all 8 sub-CLAUDE.md files in the Claude Cascade:
- SOT (`.claude/CLAUDE.md`, limit 200 LOC) + agents/commands/core/Framework/Memory/skills/templates (150 LOC each)
- Root `CLAUDE.md` and `webos/CLAUDE.md` if applicable
- Missing file = error (START-CASCADE-001). Exceeds LOC = warning (START-CLAUDE-001).
- Also scans `webos/src/apps/` for dirs with >5 source files but no CLAUDE.md (informational).

### PASO 3.6: Cascade Integrity Validation (NEW)

- Validates `CASCADE_CONFIG` via `cascade-validate.js` `validateConfig()` -- returns errors/warnings.
- Verifies `context_tree.json` exists and is valid JSON.
- Validate errors propagate to `this.errors`; config warnings to `this.warnings`.

### PASO 3.7: Settings Hooks Drift Detection (NEW)

- Loads `settings.template.json` and `settings.local.json`; compares hook event types and individual commands.
- Missing event type in local = warning (START-HOOKS-001). Hook script not found on disk = error.
- In `full`/`fix` mode: auto-reconciles missing hooks from template (atomic write with backup).
- In `full`/`fix` mode: regenerates `context_tree.json` and invalidates `cascade-cache.json`.

### PASO 3.8: MaisRag Detection and Installation

Conditional -- runs when `maisrag/` subproject exists in the project root:

- **Absent** (`maisrag/` not found): score 100% (N/A). No action.
- **Installed** (agents + skills in `.claude/`): validates all 5 agents, 3 skill dirs, SKILL.md files, yaml-io.js path, and `mais_rag` section in settings.local.json.
- **Not installed** (maisrag/ present but agents/skills missing):
  - In TTY mode: launches interactive survey with 4 options (Install / Skip / File List / Custom Config).
  - In non-TTY mode: logs warning, sets score 30.
  - On install: copies 5 agents + 3 skills (11 scripts + SKILL.md each), fixes yaml-io.js schema path, creates ESM package.json per scripts dir, creates node_modules symlink to maisrag/node_modules, and updates settings.

**Flag `--rag`**: runs ONLY this PASO with `forceInteractive=true`, prints MaisRag health, exits.

**Health contribution**: 5 points in the health score (new component, replaces -1 from npm/memory/preflight/webos/cascade).

### PASO 4: Preflight Checks

- Memory health check (via `memory-check.js`)
- Node.js version / Git installation
- SOT CLAUDE.md existence
- Version mismatch detection (SOT vs script VERSION constant)
- Preflight scripts availability (ucp/mws/memory-check/preflight-cert)

### PASO 5: Validation Tests (full/fix modes only)

- UCP (Universal Context Provider) test
- MWS (Memory Warmup Service) test
- Memory health test

### PASO 6: Startup Certificate

Generates audit trail certificate via `preflight-cert.js`.

## Modes

| Mode | Flag | Behavior |
|------|------|----------|
| Full | (default) | Self-heal + all steps + validation + certificate |
| Check | `--check` | Read-only: reports what is missing or broken; installs, creates and repairs nothing, sends no notification |
| Fix | `--fix` | Same as full (all steps + validation + certificate) |
| Repair | `--repair <component>` | Target specific component for repair |
| Wizard | `--wizard` | Interactive step-by-step with prompts |

## Health Score (0-100)

Weighted formula across 11 components:

| Component | Weight | 100% Condition |
|-----------|--------|----------------|
| Framework (NPM) | 12% | `.claude/core/node_modules` exists |
| Directories | 8% | All 13 dirs exist |
| Memory | 15% | 3 files exist + valid JSON |
| Settings | 10% | `settings.local.json` exists + has secrets key |
| Preflight | 10% | 0 errors (70 if warnings only) |
| WebOS | 8% | `webos/node_modules` exists OR `webos/` absent (100% if N/A) |
| Claude CLI | 5% | `claude --version` succeeds |
| MCP Servers | 7% | `desktopCommander` + `playwright` + `mais` in `~/.claude.json` (auto-installed if missing) |
| Cascade Integrity | 10% | `validateConfig()` 0 errors/warnings + `context_tree.json` valid |
| CLAUDE.md Files | 8% | All Cascade CLAUDE.md files exist + within LOC limits |
| Hooks | 7% | All template hook event types present in `settings.local.json` |

### Exit Codes

| Code | Status | Condition |
|------|--------|-----------|
| 0 | READY | 0 errors, 0 warnings |
| 1 | DEGRADED | 0 errors, 1+ warnings |
| 2 | BLOCKED | 1+ errors, health >= 50 |
| 3 | FAILED | 1+ errors, health < 50 |

### Health Card (terminal output)

```
==================================================
 MAIS+ Framework Health Card
==================================================
 Score: 85/100 (B)
--------------------------------------------------
 NPM Deps    [##########] 100%
 Directories  [##########] 100%
 Memory       [##########] 100%
 Settings     [######....] 60%
 Preflight    [#######...] 70%
 WebOS        [##########] 100%
==================================================
 Status: DEGRADED (exit 1)
```

## Self-Healing (Autonomous)

Runs automatically before standard checks. Three tiers:

| Tier | Action | Risk |
|------|--------|------|
| SAFE-AUTO | Create missing dirs, restore memory files | None |
| REQUIRES-BACKUP | Heal corrupt JSON (creates .bak first) | Low |
| REQUIRES-HUMAN | Log warning only (manual intervention) | Medium |

## DIAGNOSE Engine

Pattern-matching diagnostic for 7 error types. Deterministic (no LLM).
On any caught error, matches against `DIAGNOSE_PATTERNS` and outputs:
- Error code (START-*) / Root cause / Fix command

## Telegram Notification

Fires on init complete if credentials configured (non-blocking, silent fail).
Requires: `notification-config.js` `isConfigured()` returns true.
Message: health score, grade, status, warning/error counts.

## Wizard Mode

Auto-detects first run (no `settings.local.json` + TTY) or `--wizard` flag:
1. Create directory structure
2. Initialize memory files
3. Create settings.local.json
4. Install framework npm deps
5. Prompt: install WebOS deps? (y/N)
6. Report health score

## Troubleshooting

### npm ERR! ERESOLVE
```bash
rm -rf .claude/core/node_modules .claude/core/package-lock.json
node .claude/core/scripts/setup/mais-start.js
```

### EACCES permission denied
```bash
chmod -R u+rw .claude/
```

### SyntaxError: Unexpected token in JSON
```bash
node -e "JSON.parse(require('fs').readFileSync('<path>','utf8'))"
```

### settings.local.json missing
Wizard auto-creates it. Or: `node mais-start.js --repair settings`

### WebOS deps timeout
```bash
node mais-start.js --repair webos
```

### START-NPM-003: package.json missing (incomplete copy)
```bash
# Ensure .claude/core/package.json is included in copy
# It is a committed file -- not gitignored
ls .claude/core/package.json
# If truly missing, restore from git:
git checkout HEAD -- .claude/core/package.json
```

## Quality Gates

```bash
# Syntax check
node -c .claude/core/scripts/setup/mais-start.js

# Test suite (registered as maisStart in runner.js)
node .claude/core/test/runner.js --suite=maisStart --verbose

# Full init run
node .claude/core/scripts/setup/mais-start.js

# Repair mode
node .claude/core/scripts/setup/mais-start.js --repair all
```

## Execution

```bash
node .claude/core/scripts/setup/mais-start.js
```

> The script handles all dependency installation automatically.
> No manual `npm install` required.

---
*MAIS+ Framework v10.3.2*
