---
name: mais-github-actions
description: "GitHub Actions Helper for workflow monitoring, issue management, and PR operations via GitHub API. Uses stored PAT from settings.local.json. Capabilities: list/runs, view run details, logs, rerun/cancel workflows, issue CRUD, PR create/merge, repo health/vitality, branch compare, workflow-gen (--reusable), issue-graph, label CRUD, release management, issue triage (MR-01), PR code review (MR-10). Typical cases: monitor CI/CD, manage issues, create PRs, automate GitHub operations."
---

# MAIS+ GitHub Actions Helper v2.0 (Deep Cap)

> GitHub API integration for workflows, issues, and PRs.
> **Uses PAT from settings.local.json (gitignored).**

## Purpose

This skill provides a unified interface to interact with GitHub Actions workflows, Issues, and Pull Requests via the GitHub API. It reads credentials from the centralized secrets location.

---

## IA-First Contract

**Inputs**:
- `command`: Action to perform (runs, workflows, view, logs, rerun, cancel, issues, issue, prs, pr, token)
- `owner/repo`: Repository (auto-detected from git remote or defaults to Ghenwy/M.A.I.S)
- `options`: Command-specific options (ids, titles, labels, etc.)

**Constraints**:
- Token MUST be in `settings.local.json` at `secrets.github_token.value`
- NEVER commit `settings.local.json` (gitignored)
- Token scopes required: `repo`, `workflow`, `admin:org`

**Outputs**:
- Workflow run status and details
- Issue/PR creation confirmation with URLs
- Operation success/failure status

**Quality Gates**:
- [ ] Token configured in settings.local.json
- [ ] API response received (not timeout)
- [ ] Operation completed without errors

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `GH-NO-TOKEN` | No GitHub token found | Add to settings.local.json |
| `GH-API-ERROR` | GitHub API error (401/403/404) | Check token scopes |
| `GH-NETWORK` | Network timeout | Retry or check connection |
| `GH-RATE-LIMIT` | API rate limit exceeded | Wait or use authenticated requests |

---

## Setup

### Token Configuration

Token stored in `settings.local.json` (gitignored):

```json
{
  "secrets": {
    "github_token": {
      "value": "ghp_xxxxxxxxxxxx",
      "description": "GitHub PAT - scopes: repo, workflow, admin:org"
    }
  }
}
```

### Token Scopes Required

| Scope | Purpose |
|-------|---------|
| `repo` | Full repository access |
| `workflow` | Update GitHub Actions workflows |
| `admin:org` | Organization management (if needed) |

### Generate Token

1. Go to: https://github.com/settings/tokens
2. Generate new token (classic)
3. Select scopes: `repo`, `workflow`, `admin:org`
4. Copy to `settings.local.json`

---

## Commands

### Workflow Commands

#### List Workflow Runs
```bash
node .claude/core/scripts/github/github-actions.js runs [n]
```
- Lists last n workflow runs (default: 10)
- Shows: status, run ID, name, branch, timestamp

#### List Available Workflows
```bash
node .claude/core/scripts/github/github-actions.js workflows
```
- Lists all workflows in the repository

#### View Run Details
```bash
node .claude/core/scripts/github/github-actions.js view <run-id>
```
- Shows: name, status, conclusion, branch, commit, URL

#### View Run Logs
```bash
node .claude/core/scripts/github/github-actions.js logs <run-id> [--full]
```
- Lists jobs in run
- `--full`: Shows logs for first job (truncated to 2000 chars)

#### Re-run Workflow
```bash
node .claude/core/scripts/github/github-actions.js rerun <run-id>
```
- Triggers a new run of the workflow

#### Cancel Workflow
```bash
node .claude/core/scripts/github/github-actions.js cancel <run-id>
```
- Cancels a running workflow

---

### Issue Commands

#### List Issues
```bash
node .claude/core/scripts/github/github-actions.js issues [n] [state]
```
- Lists issues (default: 20, open)
- State: `open`, `closed`, `all`

#### Create Issue
```bash
node .claude/core/scripts/github/github-actions.js issue create "Title" "Body" [labels]
```
- Labels: comma-separated (e.g., "bug,urgent")

#### Close Issue
```bash
node .claude/core/scripts/github/github-actions.js issue close <number>
```

#### Add Comment
```bash
node .claude/core/scripts/github/github-actions.js issue comment <number> "Comment text"
```

---

### PR Commands

#### List Pull Requests
```bash
node .claude/core/scripts/github/github-actions.js prs [n] [state]
```
- Lists PRs (default: 20, open)
- State: `open`, `closed`, `all`

#### Create Pull Request
```bash
node .claude/core/scripts/github/github-actions.js pr create "Title" head-branch [base-branch] ["Body"]
```
- Base branch defaults to `main`

#### Merge Pull Request
```bash
node .claude/core/scripts/github/github-actions.js pr merge <number>
```
- Uses squash merge method

---

### Utility Commands

#### Check Token
```bash
node .claude/core/scripts/github/github-actions.js token
```
- Verifies token is configured

#### Help
```bash
node .claude/core/scripts/github/github-actions.js
```
- Shows all available commands

---

### Phase 2 CLI Expansion

```bash
# Repo vitality score (health metrics)
node .claude/core/scripts/github/github-actions.js health [--json]

# Compare two branches
node .claude/core/scripts/github/github-actions.js compare <branch1> <branch2>

# Generate CI workflow YAML
node .claude/core/scripts/github/github-actions.js workflow-gen [stack] [type]
node .claude/core/scripts/github/github-actions.js workflow-gen nodejs ci --reusable

# Issue dependency graph
node .claude/core/scripts/github/github-actions.js issue-graph [--json]

# Verify playbook links
node .claude/core/scripts/github/github-actions.js playbook [--verify]

# Memory health scan
node .claude/core/scripts/github/github-actions.js memory [--scan]

# Label management
node .claude/core/scripts/github/github-actions.js labels

# Create release
node .claude/core/scripts/github/github-actions.js release [--draft] [--notes]

# Link commit to issue
node .claude/core/scripts/github/github-actions.js commit-link <sha>

# Test run summary
node .claude/core/scripts/github/github-actions.js test-report [--json]
```

---

### Phase 4 CLI Commands (github-actions.js)

```bash
# Triage all open issues (score + priority + suggested labels)
node .claude/core/scripts/github/github-actions.js triage [--json]

# Triage single issue
node .claude/core/scripts/github/github-actions.js triage 42 [--json]

# PR code review (domain detection + MAIS+ agent assignment)
node .claude/core/scripts/github/github-actions.js pr-review 7 [--dry-run] [--json]
```

### Phase 4 Autonomous Agents (github-agents.js)

> Kill switch: `MAIS_GITHUB_AGENTS_DISABLED=1`

```bash
# CI failure pattern analysis
node .claude/core/scripts/github/github-agents.js ci-triage [--json]

# Auto-fix CI issues
node .claude/core/scripts/github/github-agents.js ci-heal [--dry-run]

# AI PR review
node .claude/core/scripts/github/github-agents.js review-pr <pr-number> [--dry-run]

# AI issue triage + priority assignment
node .claude/core/scripts/github/github-agents.js issue-triage <issue-number> [--dry-run]

# Issue velocity (4 weeks open/close)
node .claude/core/scripts/github/github-agents.js velocity [--json]

# DORA metrics (deployment freq, lead time, CFR, MTTR)
node .claude/core/scripts/github/github-agents.js dora [--json]

# Commit frequency (4 weeks)
node .claude/core/scripts/github/github-agents.js commit-freq [--json]

# Sync issues to project board
node .claude/core/scripts/github/github-agents.js board [--dry-run]

# Start local webhook server
node .claude/core/scripts/github/github-agents.js webhook-start [--port=3001] [--dry-run]
```

---

## Usage Examples

### Example 1: Monitor CI/CD

```bash
# Check recent runs
node .claude/core/scripts/github/github-actions.js runs 5

# View failed run
node .claude/core/scripts/github/github-actions.js view 1234567890

# Check logs
node .claude/core/scripts/github/github-actions.js logs 1234567890 --full

# Re-run if needed
node .claude/core/scripts/github/github-actions.js rerun 1234567890
```

### Example 2: Create Issue for Bug

```bash
# Create issue with labels
node .claude/core/scripts/github/github-actions.js issue create \
  "Fix login timeout on slow connections" \
  "Users experience timeouts when connection is slow. Steps to reproduce: ..." \
  "bug,priority:high"

# Output: [OK] Issue created: https://github.com/Ghenwy/M.A.I.S/issues/42
```

### Example 3: Create PR After Work

```bash
# Create PR from feature branch
node .claude/core/scripts/github/github-actions.js pr create \
  "feat(auth): add OAuth2 PKCE flow" \
  feature/oauth-pkce \
  main \
  "Implements OAuth2 PKCE for enhanced security. Closes #42"

# Output: [OK] PR created: https://github.com/Ghenwy/M.A.I.S/pull/43
```

### Example 4: Close Completed Issue

```bash
# Add closing comment
node .claude/core/scripts/github/github-actions.js issue comment 42 \
  "Fixed in PR #43. PKCE flow now handles slow connections gracefully."

# Close issue
node .claude/core/scripts/github/github-actions.js issue close 42

# Output: [OK] Issue #42 closed
```

---

## Status Indicators

| Indicator | Meaning |
|-----------|---------|
| `[OK]` | Completed successfully |
| `[FAIL]` | Run failed |
| `[RUNNING]` | In progress |
| `[DRAFT]` | PR is draft |
| `[MERGED]` | PR was merged |

---

## API Functions (Programmatic Use)

```javascript
const gh = require('./github-actions.js');

// Workflows
await gh.listRuns(owner, repo, { limit: 10, status: 'completed' });
await gh.getRun(owner, repo, runId);
await gh.getRunJobs(owner, repo, runId);
await gh.getJobLogs(owner, repo, jobId);
await gh.rerunWorkflow(owner, repo, runId);
await gh.cancelRun(owner, repo, runId);

// Issues
await gh.listIssues(owner, repo, { state: 'open', labels: 'bug' });
await gh.createIssue(owner, repo, title, body, { labels: ['bug'] });
await gh.closeIssue(owner, repo, issueNumber);
await gh.addComment(owner, repo, issueNumber, commentBody);

// PRs
await gh.listPRs(owner, repo, { state: 'open', base: 'main' });
await gh.createPR(owner, repo, title, head, base, body);
await gh.getPR(owner, repo, prNumber);
await gh.mergePR(owner, repo, prNumber, { mergeMethod: 'squash' });
```

---

## Integration with MAIS+ Workflow

```javascript
// After task completion - create issue for tracking
if (task.requiresIssue) {
  await gh.createIssue(owner, repo,
    `Task: ${task.title}`,
    task.description,
    { labels: ['task', task.scope] }
  );
}

// After PR created - merge if checks pass
if (prReady && checksPassed) {
  await gh.mergePR(owner, repo, prNumber);
  await gh.closeIssue(owner, repo, linkedIssueNumber);
}
```

---

## MUST DO

- ALWAYS check token is configured before API calls
- ALWAYS use settings.local.json for token storage
- ALWAYS handle API errors gracefully
- ALWAYS verify run status before rerun/cancel

## MUST NOT DO

- NEVER commit settings.local.json
- NEVER hardcode tokens in scripts
- NEVER expose tokens in logs
- NEVER bypass API rate limits

---

## Related Files

| File | Purpose |
|------|---------|
| `.claude/core/scripts/github/github-actions.js` | Main script |
| `.claude/settings.local.json` | Token storage (gitignored) |
| `.claude/settings.template.json` | Template with placeholders |

---

*mais-github-actions v2.0 - MAIS+ Framework*
*Deep Cap Actions Helper*
