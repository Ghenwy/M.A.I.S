---
name: mais-github-actions
description: "MAIS+ GitHub Actions Helper — ALWAYS use for GitHub API operations: CI/CD workflow monitoring, issue management, PR creation/merge via API, run logs, rerun failed workflows, issue triage, DORA metrics, repo health. Claude cannot execute GitHub API operations without this skill's github-actions.js and stored PAT. NEVER skip. Do NOT trigger for: git commit, git push, or branch sync (use mais-git-sync). This skill is GitHub API ops — not local git commands. Trigger ES: estado del CI, workflows de GitHub, issues de GitHub, crear PR via API, triage de issues, metricas DORA, salud del repo, ver logs de workflow, rerun workflow, comentar issue, cerrar issue. Trigger EN: CI/CD status, GitHub workflows, workflow runs, GitHub issues, create PR via API, issue triage, DORA metrics, repo health, view workflow logs, rerun workflow, cancel workflow, PR status, issue comment."
---

# MAIS+ GitHub Actions Helper v2.2

> Unified GitHub API interface for workflows, issues, and PRs.
> **Authentication via `settings.local.json` (gitignored).**

---

## IA-First Contract

**Inputs**:

- `command`: runs | view | logs | rerun | cancel | issues | issue | prs | pr | token
- `args`: run-id, issue-number, PR-number, title, body, labels, head-branch, base-branch
- `options`: `--full` (full logs), `--no_issue` (skip issue sync), n (limit results)

**Constraints**:

- Token in `settings.local.json` -> `secrets.github_token.value`
- NEVER commit `settings.local.json`
- NEVER expose token in output (SEC-TOKEN-001)
- Scopes required: `repo` + `workflow`

**Outputs**:

- Formatted table of runs/issues/PRs
- Run logs (truncated or full with --full)
- Operation confirmation (commit hash, comment URL)

**Quality Gates**:

- [ ] Token configured in settings.local.json
- [ ] API response received (not timeout)
- [ ] Operation completed without errors

**Error Codes**:

| Code | Description | Action |
|------|-------------|--------|
| `GH-NO-TOKEN` | No token in settings.local.json | Add token to secrets.github_token.value |
| `GH-API-ERROR` | 401/403/404 from GitHub | Check token scopes (repo, workflow) |
| `GH-NETWORK` | Timeout or network error | Retry or check connection |
| `GH-RATE-LIMIT` | API rate limit exceeded | Wait or use authenticated requests |

---

## Purpose

This skill provides a single entry point for GitHub operations: monitoring CI/CD pipelines, managing issues, creating and merging PRs, and advanced features like issue triage and DORA metrics. All operations use the centralized PAT from `settings.local.json`.

**When to use:** Any GitHub API interaction — from simple "check the CI status" to complex "triage all open issues and assign priorities."

---

## Quick Start

### Token Setup (Required)

Token must exist in `settings.local.json`:

```json
{
  "secrets": {
    "github_token": {
      "value": "ghp_xxxxxxxxxxxx",
      "description": "GitHub PAT - scopes: repo, workflow"
    }
  }
}
```

**Scopes needed:** `repo` (full access) + `workflow` (Actions).

**Generate token:** https://github.com/settings/tokens → Generate new (classic) → Select `repo`, `workflow`.

### Verify Token

```bash
node .claude/core/scripts/github/github-actions.js token
```

---

## Core Commands

### Workflows

```bash
# List recent runs
node .claude/core/scripts/github/github-actions.js runs [n]

# View run details
node .claude/core/scripts/github/github-actions.js view <run-id>

# Get logs (first job, truncated)
node .claude/core/scripts/github/github-actions.js logs <run-id> [--full]

# Re-run failed workflow
node .claude/core/scripts/github/github-actions.js rerun <run-id>

# Cancel running workflow
node .claude/core/scripts/github/github-actions.js cancel <run-id>
```

### Issues

```bash
# List issues (default: 20 open)
node .claude/core/scripts/github/github-actions.js issues [n] [state]

# Create issue with labels
node .claude/core/scripts/github/github-actions.js issue create "Title" "Body" "bug,urgent"

# Add comment
node .claude/core/scripts/github/github-actions.js issue comment <number> "Comment text"

# Close issue
node .claude/core/scripts/github/github-actions.js issue close <number>
```

### Pull Requests

```bash
# List PRs (default: 20 open)
node .claude/core/scripts/github/github-actions.js prs [n] [state]

# Create PR (base defaults to main)
node .claude/core/scripts/github/github-actions.js pr create "Title" head-branch [base-branch] ["Body"]

# Merge PR (squash method)
node .claude/core/scripts/github/github-actions.js pr merge <number>
```

---

## Typical Workflows

### Monitor CI/CD Pipeline

```bash
# 1. Check recent runs
node .claude/core/scripts/github/github-actions.js runs 5

# 2. Investigate failure
node .claude/core/scripts/github/github-actions.js logs 1234567890 --full

# 3. Re-run if flaky
node .claude/core/scripts/github/github-actions.js rerun 1234567890
```

### Bug Fix Workflow

```bash
# 1. Create issue
node .claude/core/scripts/github/github-actions.js issue create \
  "Fix login timeout on slow connections" \
  "Users experience timeouts when connection is slow..." \
  "bug,priority:high"

# 2. (Work on fix...)

# 3. Create PR
node .claude/core/scripts/github/github-actions.js pr create \
  "fix(auth): handle slow connection timeouts" \
  feature/login-timeout-fix \
  main \
  "Closes #42"

# 4. Merge after review
node .claude/core/scripts/github/github-actions.js pr merge 43
node .claude/core/scripts/github/github-actions.js issue close 42
```

---

## Status Indicators

| Output | Meaning |
|--------|---------|
| `[OK]` | Success |
| `[FAIL]` | Run failed |
| `[RUNNING]` | In progress |
| `[DRAFT]` | PR is draft |
| `[MERGED]` | PR merged |

---

## Error Handling

For token and API errors, refer to the IA-First Contract error codes above.
**Always check token first** when encountering API errors — 90% of issues are token-related.

---

## Quality Gates

Before reporting success, verify:

- [ ] Token configured in settings.local.json
- [ ] API response received (not timeout)
- [ ] Operation completed without errors

---

## Advanced Features

For power-user commands (repo health, branch comparison, issue triage, DORA metrics, autonomous agents), read:

→ **[references/advanced-commands.md](references/advanced-commands.md)**

For programmatic API use (integrating with other scripts):

→ **[references/api-reference.md](references/api-reference.md)**

For operational procedures (debug CI failures, CI known issues, Projects v2 GraphQL, WebOS endpoints):

→ **[references/operational-guide.md](references/operational-guide.md)**

For comprehensive documentation including CI workflows, issue templates, webhook setup, and full endpoint reference:

→ **[.claude/core/playBooks/github.md](../../core/playBooks/github.md)** (Complete playbook, verified 2026-03-06)

---

## Security Notes

The token in `settings.local.json` provides full repository access. This file is gitignored — never commit it. If you accidentally expose a token, revoke it immediately at https://github.com/settings/tokens.

---

## Related Files

| File | Purpose |
|------|---------|
| `.claude/core/scripts/github/github-actions.js` | Main CLI |
| `.claude/core/scripts/github/github-agents.js` | Autonomous agents |
| `.claude/settings.local.json` | Token (gitignored) |
| `.claude/core/playBooks/github.md` | Full operations playbook |

---

*mais-github-actions v2.2 | MAIS+ Framework | GitHub API Helper*
