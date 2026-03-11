# GitHub Scripts - MAIS+ Framework

Modular hexagonal architecture. 28 files. 2 CLI routers. Domain modules isolated from infrastructure.

---

## Architecture

```
github-actions.js  -- CLI router Phase 1+2 (26 commands)
github-agents.js   -- CLI router Phase 4 autonomous agents (9 commands)
     |                      |
     +------+---------------+
            |
     Domain Modules (15)         Agent Modules (4)
     +-----------------+          +-------------------+
     | github-client   |          | issue-triager     |
     | github-workflows|          | pr-reviewer       |
     | github-issues   |          | ci-intelligence   |
     | github-prs      |          | board-sync        |
     | github-branches |          +-------------------+
     | github-milestones          Infrastructure (4)
     | health-score    |          +-------------------+
     | branch-awareness|          | safety-guard      |
     | issue-graph     |          | webhook-server    |
     | playbook-verifier          | webhook-router    |
     | memory-recovery |          | workflow-generator|
     | label-manager   |          +-------------------+
     | release-utils   |          Data + Docs (3)
     | test-reporter   |          ci-patterns.json
     | velocity-calc   |          ci-patterns.toon
     +-----------------+          README.md
```

---

## github-actions.js -- 26 commands (Phase 1 + Phase 2)

### Phase 1 Foundation

| Command | Usage |
|---------|-------|
| `runs` | `runs [n]` -- list last n workflow runs |
| `view` | `view <run-id>` -- run details |
| `logs` | `logs <run-id> [--full]` -- jobs + log content |
| `rerun` | `rerun <run-id>` -- trigger re-run |
| `cancel` | `cancel <run-id>` -- cancel active run |
| `workflows` | `workflows` -- list all workflows |
| `issues` | `issues [n] [state]` -- list issues |
| `issue create` | `issue create "Title" "Body" [labels]` |
| `issue close` | `issue close <number>` |
| `issue comment` | `issue comment <number> "Text"` |
| `prs` | `prs [n] [state]` -- list PRs |
| `pr create` | `pr create "Title" <head> [base] ["Body"]` |
| `pr merge` | `pr merge <number>` -- squash merge |
| `branches` | `branches` -- list branches |
| `milestones` | `milestones` -- list milestones |
| `token` | `token` -- verify token config |

### Phase 2 CLI Expansion

| Command | Usage |
|---------|-------|
| `health` | `health [--json]` -- repo vitality score |
| `vitality` | alias for health |
| `compare` | `compare <branch1> <branch2>` -- diff branches |
| `workflow-gen` | `workflow-gen [stack] [type] [--reusable]` -- CI YAML |
| `issue-graph` | `issue-graph [--json]` -- issue dependency map |
| `playbook` | `playbook [--verify]` -- verify playbook links |
| `memory` | `memory [--scan]` -- memory health scan |
| `labels` | `labels` -- manage labels |
| `release` | `release [--draft] [--notes]` -- create release |
| `commit-link` | `commit-link <sha>` -- link commit to issue |

---

## github-agents.js -- 9 commands (Phase 4 Autonomous)

Kill switch: `MAIS_GITHUB_AGENTS_DISABLED=1` disables all autonomous actions.

| Command | Usage |
|---------|-------|
| `ci-triage` | `ci-triage [--json]` -- analyze CI failure patterns |
| `ci-heal` | `ci-heal [--dry-run]` -- auto-fix CI issues |
| `review-pr` | `review-pr <pr-number> [--dry-run]` -- AI PR review |
| `issue-triage` | `issue-triage <issue-number> [--dry-run]` -- AI triage |
| `velocity` | `velocity [--json]` -- issue velocity (4 weeks) |
| `dora` | `dora [--json]` -- DORA metrics |
| `board` | `board [--dry-run]` -- sync issues to project board |
| `webhook-start` | `webhook-start [--port=N] [--dry-run]` -- webhook server |
| `commit-freq` | `commit-freq [--json]` -- commit frequency (4 weeks) |

---

## Setup

Token in `settings.local.json` (gitignored):

```json
{ "secrets": { "github_token": { "value": "ghp_...", "description": "PAT: repo+workflow" } } }
```

Auto-detected repo from `.git/config`. Defaults to `Ghenwy/M.A.I.S`.

---

## WebOS Endpoints

Vite plugin (`webos/src/server/vite-github-plugin.ts`) exposes all data as local REST:

```
GET /api/github/ci              -> last 10 workflow runs
GET /api/github/workflows       -> list workflows
GET /api/github/issues          -> last 20 open issues
GET /api/github/prs             -> last 20 open PRs
GET /api/github/branches        -> list branches
GET /api/github/milestones      -> list milestones
GET /api/github/health-score    -> vitality score
GET /api/github/dora            -> DORA metrics
GET /api/github/velocity        -> alias for dora
GET /api/github/issue-velocity  -> issue open/close velocity
GET /api/github/analytics       -> DORA + issue velocity combined
POST /api/github/issues         -> create issue
POST /api/github/ci/:id/rerun   -> rerun workflow
```

Cache: in-memory Map, 5-minute TTL. SEC-TOKEN-001: token never in responses.

---

*MAIS+ Framework v10.3.2 | GitHub Module | 28 files*
