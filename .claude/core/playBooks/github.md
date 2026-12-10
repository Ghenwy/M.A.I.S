# GitHub Operations Playbook
**MAIS+ Framework v10.3.2**

> All content verified via GitHub API v3 with live token (2026-03-06)

---

## Quick Reference

```
                ┌─────────────────────────────────────┐
                │         GITHUB API v3               │
                │  Token: settings.local.json         │
                │  Scopes: repo, workflow             │
                 ───────────┬────────────────────────┘
                            │
    ┌───────────┬───────────┼──────────────┬────────────┐
    │           │           │              │            │
┌───▼───┐  ┌───▼───┐   ┌────▼───┐   ┌────▼───┐  ┌───▼───┐
│WORKFLOW│ │BRANCH │   │ ISSUES │   │  PRs   │  │ REPO  │
│ CI/CD │  │ MGMT  │   │Tracking│   │ Merge  │  │ INFO  │
└───┬───┘  └───┬───┘   └────┬───┘   └────┬───┘  └───┬───┘
    │          │             │             │          │
runs/rerun list/create  create/close create/merge stats/logs
view/logs   delete      comment      list        labels
cancel                            merge       releases
                                               webhooks
```

**CLI**: `node .claude/core/scripts/github/github-actions.js <command>`

---

## 1. REPOSITORY INFO (VERIFIED)

```
Owner:           Ghenwy
Repo:            M.A.I.S
Default Branch:  master
Private:         Yes
Open Issues:     13
Open PRs:        0
Workflows:       1 active (Tests)
Stars/Forks:     0/0
Projects v2:     3 (MAIS+ tables #3, MAIS+ #2, onimal-game #1)
```

### Contributors

```
Contributors: 1 (Ghenwy) | Commits: 289
First Commit: 2026-02-12  | Last: 2026-03-05
```

### Language Breakdown

```
JavaScript: 169,575 bytes (~85%) | Python: 28,299 bytes (~14%) | PowerShell: 1,240 bytes (~1%)
```

```
┌─────────────┬──────────┬─────────────┐
│ JavaScript  │████████  │ CLI scripts │
│ Python      │██        │ Tests, tools│
│ PowerShell  │█         │ Windows ops │
└─────────────┴──────────┴─────────────┘
```

### Token

```
Storage: settings.local.json -> secrets.github_token.value
Scopes:  repo (full control), workflow (CI/CD)
Type:    Personal Access Token (PAT)
Check:   node .claude/core/scripts/github/github-actions.js token
```

### Available Labels (14)

```
bug(d73a4a)  documentation(0075ca)  duplicate(cfd3d7)  enhancement(a2eeef)  future(ededed)
good-first-issue(7057ff)  help-wanted(008672)  invalid(e4e669)  question(d876e3)  wontfix(ffffff)
P1(ededed)  P2(ededed)  P3(ededed)  research(ededed)
```

---

## 2. WORKFLOWS (CI/CD)

### Commands Matrix

| Command | Args | Action |
|---------|------|--------|
| `runs` | `[n]` | List last n runs (default: 10) |
| `workflows` | - | List all workflows |
| `view` | `<run-id>` | Show run details |
| `logs` | `<run-id> [--full]` | Show jobs + logs |
| `rerun` | `<run-id>` | Re-trigger failed run |
| `cancel` | `<run-id>` | Cancel running workflow |

### Examples

```bash
# Last 5 runs
node .claude/core/scripts/github/github-actions.js runs 5
# Output: [OK] 22181402984 | Tests | feature/improvements | 2026-02-19T12:16:29Z

# Get full logs for a run
node .claude/core/scripts/github/github-actions.js logs 22181402984 --full
```

### Current Workflow (VERIFIED)

```yaml
Tests (.github/workflows/test.yml)
|-- Triggers: push (master), PR to master, manual
|-- OS: ubuntu (Linux only)
|-- Node: 24, pnpm via corepack (.github/actions/setup-workspace)
|-- Jobs: framework, unit-tests, e2e-tests, webos-quality, agent-lab-quality,
|         agent-lab-e2e, security, bundle-check
`-- test-gate: "Test Gate (All Passed)" fails unless every job above succeeded
```

**IMPORTANT**: CI runs on Linux only. `Test Gate (All Passed)` is the single result to look at.

> **NOTE**: Workflow triggers on both "master" and "main" (plus feature/* and develop).

### Workflow Graph

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   PUSH/PR   │──▶│   TRIGGER   │───▶│    TEST     │
│ to master/  │    │  Workflow   │    │   Runner    │
│ feature/*   │    │             │    └──────┬──────┘
└─────────────┘    └─────────────┘           │
                                             │
                                    ┌────────▼────────┐
                                    │  SUCCESS/FAIL   │
                                    │  + artifacts    │
                                    └─────────────────┘
```

---

## 3. BRANCHES

### Current Branches (VERIFIED - 2026-02-26)

| Branch | Status |
|--------|--------|
| master | Default (d722ace) |
| remotes/origin/feature/agents_refactor | Remote only |
| remotes/origin/feature/dashboard | Remote only |
| remotes/origin/feature/mini_ide | Remote only |
| remotes/origin/feature/rag_graph | Remote only |
| remotes/origin/feature/web-desktop_App | Remote only |

### Essential Commands

```bash
git branch -a                              # List all
git checkout -b feature/my-feature         # Create new
git push origin --delete feature/old       # Delete remote
```

### Branch Workflow

```
┌────────┐     ┌────────────────┐     ┌────────┐
│ master │◀───│  Pull Request  │◀────│ feature│
│ (prod) │     │  + CI/CD Test  │     │ branch │
└────────┘     └────────────────┘     └────────┘
     ▲
     │ merge
     │
┌────┴────┐
│ deploy  │
└─────────┘
```

---

## 4. ISSUES

### Commands Matrix

| Command | Args | Action |
|---------|------|--------|
| `issues` | `[n] [state]` | List issues (default: 20, open) |
| `issue create` | `"Title" "Body" [labels]` | Create new issue |
| `issue close` | `<number>` | Close issue |
| `issue comment` | `<number> "Text"` | Add comment |

### Examples

```bash
# Create bug report with priority
node .claude/core/scripts/github/github-actions.js issue create \
  "Fix login" "Users cannot authenticate after update" "bug,P1"

# Add comment to issue #5
node .claude/core/scripts/github/github-actions.js issue comment \
  5 "Investigating root cause - found null pointer"
```

### Active Issues (VERIFIED - 2026-02-26)

| # | Title | Labels | Board Status |
|---|-------|--------|--------------|
| 13 | PROMPTS | P0 | ESTATIC REFERENCES |
| 12 | telegram control | - | Ready (2026-03-03/05) |
| 11 | telegram notificationbot | - | Ready (2026-02-26/27) |
| 10 | tablas | - | Backlog |
| 9 | Dashboard | - | Ready (2026-02-28/03-02) |
| 8 | Refactorizacion de agentes | - | Ready (2026-03-06/09) |
| 6 | [RESEARCH-10] GitHub Actions Pipeline | enhancement, research, P2 | not in board |
| 5 | MAIS+ Command Scripts | enhancement, research, P1 | not in board |
| 4 | [RESEARCH-09] Desktop App / Claude Code Wrapper | enhancement, research, P3, future | Ready (2026-03-12/16) |
| 3 | [RESEARCH-08] Mini IDE Implementation | enhancement, research, P2 | Ready (2026-03-10/11) |
| 2 | [RESEARCH-07] RAG Graph Implementation | enhancement, research, P1 | Backlog (2026-03-17/21) |
| 1 | [RESEARCH-04] Context & Knowledge System | enhancement, research, P2 | Backlog |

### Issue Lifecycle

```
┌────────┐     ┌────────┐     ┌────────┐     ┌────────┐
│  OPEN  │────▶│ASSIGNED│────▶│ IN PR  │────▶│ CLOSED │
└────────┘     └────────┘     └────────┘     └────────┘
                    │                              ▲
                    │                              │
               ┌────▼────┐                         │
               │ BLOCKED │─────────────────────────┘
               └─────────┘       (resolution)
```

---

## 5. PULL REQUESTS

### Commands Matrix

| Command | Args | Action |
|---------|------|--------|
| `prs` | `[n] [state]` | List PRs (default: 20, open) |
| `pr create` | `"Title" <head> [base] ["Body"]` | Create PR |
| `pr merge` | `<number>` | Merge PR (squash) |

### Examples

```bash
# Create PR from feature branch to master
node .claude/core/scripts/github/github-actions.js pr create \
  "Add feature X" feature-my-feature master "Implements X, closes #42"

# Merge PR (squash merge)
node .claude/core/scripts/github/github-actions.js pr merge 42
```

### PR Workflow (VERIFIED)

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  feature/*   │────▶│      PR      │────▶│    master     │
│   branch     │     │   created    │     │   merged      │
└──────────────┘     └──────────────┘     └──────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │  CI/CD Test  │
                    │   (Tests)    │
                    │   REQUIRED   │
                    └──────┬───────┘
                           │
              ┌────────────┴────────────┐
              │                         │
         ┌────▼────┐              ┌────▼────┐
         │ PASS    │              │ FAIL    │
         └────┬────┘              └────┬────┘
              │                        │
              ▼                        ▼
         ┌─────────┐            ┌─────────┐
         │ MERGE   │            │ FIX     │
         └─────────┘            └─────────┘
```

Merge methods: squash (default) / merge (full history) / rebase (linear)

---

## 6. RELEASES & WEBHOOKS

### Releases

```
Releases: 0 | Tags: 0
```

```bash
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0
# Then: https://github.com/Ghenwy/M.A.I.S/releases/new -> select tag, title, changelog
```

### Release Graph

```
┌────────┐     ┌────────┐     ┌────────┐     ┌────────┐
│DEVELOP │────▶│  TAG   │────▶│RELEASE │────▶│ DEPLOY │
└────────┘     └────────┘     └────────┘     └────────┘
                     │
                     ▼
              ┌──────────────┐
              │ git push tag │
              └──────────────┘
```

### Webhooks

```
Configured: 0 | Management: https://github.com/Ghenwy/M.A.I.S/settings/hooks
```

**Available Events**: Push / Pull Request / Issue / Workflow Run / Release / Branch-Tag / Repository
**Payload**: `application/json` | Secret recommended for HMAC verification

### Webhook Flow

```
┌──────────┐     ┌──────────┐     ┌──────────┐
│  EVENT   │────▶│  WEBHOOK │────▶│  ENDPOINT│
│ (GitHub) │     │  (POST)  │     │  (Your   │
└──────────┘     └──────────┘     │  Server) │
                                  └──────────┘
                                       │
                                       ▼
                                ┌──────────────┐
                                │  HMAC Verify │
                                │   (Optional) │
                                └──────────────┘
```

> **Note**: Releases and Webhooks documented but not yet implemented in github-actions.js. API support exists with current token scopes.

---

## 7. PROJECTS V2 (VERIFIED - 2026-02-26)

> Projects v1 REST returns 404. Use GraphQL API for Projects v2.

### Active Projects

| # | Title | Status | Updated |
|---|-------|--------|---------|
| 3 | MAIS+ tables | Open (Private) | 2026-02-26 |
| 2 | MAIS+ | Open (Private) | 2026-02-26 |
| 1 | onimal-game | Open (Private) | 2025-06-14 |

### MAIS+ tables Board (#3) -- Field Schema

```
Status:      ESTATIC REFERENCES | Backlog | Ready | In progress | In review | Done
Priority:    P0 | P1 | P2
Size:        XS | S | M | L | XL
Estimate:    NUMBER
Start/Target: DATE
```

### GraphQL Query (Projects v2)

```javascript
// Auth: bearer <token> | Endpoint: https://api.github.com/graphql
{ user(login: "Ghenwy") {
    projectsV2(first: 20) { nodes { id number title url updatedAt } }
    projectV2(number: 3) {
      items(first: 50) { nodes {
        fieldValues(first: 20) { nodes {
          ... on ProjectV2ItemFieldSingleSelectValue {
            name field { ... on ProjectV2SingleSelectField { name } } }
          ... on ProjectV2ItemFieldDateValue {
            date field { ... on ProjectV2Field { name } } }
        } }
        content { ... on Issue { number title state } }
      } }
    }
} }
```

---

## 8. API REFERENCE (Internal Functions)

### Workflows
```javascript
listWorkflows(owner, repo)
listRuns(owner, repo, { limit, status, branch })
getRun(owner, repo, runId) / getRunJobs(owner, repo, runId)
getJobLogs(owner, repo, jobId)
rerunWorkflow(owner, repo, runId) / cancelRun(owner, repo, runId)
```

### Issues
```javascript
listIssues(owner, repo, { state, limit, labels })
createIssue(owner, repo, title, body, { labels, assignees })
closeIssue(owner, repo, issueNumber) / addComment(owner, repo, issueNumber, body)
```

### PRs
```javascript
listPRs(owner, repo, { state, limit, base, head })
createPR(owner, repo, title, head, base, body)
getPR(owner, repo, prNumber) / mergePR(owner, repo, prNumber, { commitTitle, mergeMethod })
```

### Base
```javascript
githubRequest(path, method, body)  // Returns: { status, headers, data }
```

---

## 9. OPERATIONAL WORKFLOWS

### Debug CI Failure

```bash
# 1. Check recent runs
node .claude/core/scripts/github/github-actions.js runs

# 2. View failed run details -- identify which OS failed
node .claude/core/scripts/github/github-actions.js logs <run-id>
# Output: job IDs per OS + conclusion (success/failure)

# 3. Get actual log content -- use redirect pattern (logs endpoint returns 302)
TOKEN="ghp_..."
JOB_ID=<from step 2>
LOC=$(curl -s -I -H "Authorization: token $TOKEN" \
  "https://api.github.com/repos/Ghenwy/M.A.I.S/actions/jobs/$JOB_ID/logs" \
  | grep -i "^location:" | tr -d '\r' | sed 's/location: //i')
curl -s "$LOC" | grep -A5 "FAIL\|Error\|ENOENT"

# 4. Fix and push. CI re-triggers automatically on push.
```

### CI Known Issues

| Issue | Pattern | Fix |
|-------|---------|-----|
| ENOENT on temp dir write | Script writes to dir that does not exist in fresh CI | Add `fs.mkdirSync(path.dirname(file), { recursive: true })` before write |
| ENOENT on `/tmp/` in tests | Hardcoded `/tmp/mais-*.json` -> Windows `D:\tmp\` | Replace with `path.join(os.tmpdir(), 'filename')` |
| File watcher drops after rename | `fs.watch(file)` loses inode on Linux atomic rename | Watch the directory, filter by filename |
| agent-v2-structure FAIL | Test required tier/parent/codename not in canonical frontmatter | Fix the test REQUIRED_FM_FIELDS -- never add fields to agent .md frontmatters; use agents.json as source of truth for hierarchy data |
| cascade-cache ENOENT (Windows) | Integration test tries to load cache from non-existent dir | Non-fatal -- CascadeCache logs error and starts fresh. No test failures caused. |

---

## 10. ISSUE TEMPLATES

Location: `.github/ISSUE_TEMPLATE/` -- YAML form-based (enforced structure, no blank issues)

| Template | File | Required Fields |
|----------|------|-----------------|
| Feature Request | `feature_request.yml` | scope, problem, solution, priority, horizon, scope_matrix, acceptance criteria |
| Bug Report | `bug_report.yml` | scope, description, reproduction steps, expected, actual, severity, priority, environment, branch, logs |
| Epic / Research | `epic.yml` | scope, summary, motivation, roadmap with phases, priority, horizon, scope_matrix, success criteria |

Config: `config.yml` -- `blank_issues_enabled: false` (prevents empty issues)

DevFamily trio fields (priority P0-P3, severity, horizon NOW/SOON/LATER) built into all templates. Scope Matrix dropdown aligns with `.claude/core/scopeMatrix/`.

---

## 11. CI WORKFLOWS

| Workflow | Trigger | Purpose |
|----------|---------|---------|
| `test.yml` | push to master + PR | Framework, MaisMcp, MaisRag, WebOS and Agent Lab tests, security scan, bundle size and the final Test Gate (ubuntu). Concurrency: cancels duplicate runs. |
| `health.yml` | weekly cron (Mon 08:00 UTC) + manual | `framework-health.js --strict` + `release-gate.js --strict`. Drift detection. |
| `labeler.yml` | PR open/sync | Auto-labels PRs by changed paths (10 labels: agents/core/skills/commands/rules/framework/templates/webos/ci/docs) |

---

## 12. ERROR CODES

| Error | Meaning | Solution |
|-------|---------|----------|
| `No GitHub token found` | Missing PAT | Check `settings.local.json` -> `secrets.github_token.value` |
| `GitHub API error: 401` | Invalid/expired token | Regenerate PAT, update settings |
| `GitHub API error: 403` | Insufficient permissions | Verify token scopes: `repo`, `workflow` |
| `GitHub API error: 404` | Repo/resource not found | Check owner/repo: `Ghenwy/M.A.I.S` |
| `GitHub API error: 422` | Validation error | Check request body (duplicate PR, etc.) |

---

## 13. ENDPOINTS TESTED (VERIFIED - 2026-03-05)

```
[Repo]     /repos/Ghenwy/M.A.I.S  |  /branches  |  /tags  |  /releases  |  /hooks
[Social]   /contributors  |  /commits  |  /languages  |  /stargazers  |  /forks
[Tracking] /milestones  |  /labels  |  /issues  |  /pulls
[Actions]  /actions/workflows  |  /actions/runs
```

All 16 endpoints verified via GET with live token.

---

## 14. GITHUB AUTOMATION (PHASES 2-4)

### Phase 2 CLI Expansion (github-actions.js)

| Command | Purpose |
|---------|---------|
| `health` | Repo vitality score (issues, PRs, CI, contributors) |
| `vitality` | Alias for health |
| `compare` | Branch diff summary |
| `workflow-gen` | Generate CI YAML (nodejs/python/unknown + --reusable flag) |
| `issue-graph` | Issue dependency map via labels |
| `playbook` | Verify playbook file links |
| `memory` | Memory health scan |
| `labels` | Label CRUD management |
| `release` | Create release tag + notes |
| `commit-link` | Link commit SHA to related issue |
| `test-report` | Test run summary from CI |

### Phase 4 CLI Commands (github-actions.js)

| Command | Purpose | Flags |
|---------|---------|-------|
| `triage [n]` | Score + prioritize issue(s). No arg: last 20 open issues. | `--json` |
| `pr-review <n>` | AI domain detection + MAIS+ agent review comment on PR. | `--dry-run`, `--json` |

```bash
# Triage all open issues
node .claude/core/scripts/github/github-actions.js triage
# Triage single issue
node .claude/core/scripts/github/github-actions.js triage 42
# PR review dry-run (no comment posted)
node .claude/core/scripts/github/github-actions.js pr-review 7 --dry-run
```

### Phase 4 Autonomous Agents (github-agents.js)

Kill switch: `MAIS_GITHUB_AGENTS_DISABLED=1` (disables ALL autonomous operations)

| Command | Purpose | Safety |
|---------|---------|--------|
| `ci-triage` | Analyze CI failure patterns | read-only |
| `ci-heal` | Auto-fix CI issues | --dry-run available |
| `review-pr <n>` | AI-generated PR review comment | --dry-run available |
| `issue-triage <n>` | AI priority + label assignment | --dry-run available |
| `velocity` | Issue open/close velocity (4 weeks) | read-only |
| `dora` | DORA metrics (freq, leadtime, CFR, MTTR) | read-only |
| `commit-freq` | Commit frequency (4 weeks) | read-only |
| `board` | Sync issues to Projects v2 board | --dry-run available |
| `webhook-start` | Start local webhook server (HMAC verified) | --dry-run available |

```bash
# Example: dry-run all write operations before enabling
MAIS_GITHUB_AGENTS_DISABLED=0 node .claude/core/scripts/github/github-agents.js review-pr 42 --dry-run
MAIS_GITHUB_AGENTS_DISABLED=0 node .claude/core/scripts/github/github-agents.js board --dry-run
```

---

## 15. WEBOS GITHUB ENDPOINTS

Vite dev server exposes GitHub data via `vite-github-plugin.ts`.
Path: `webos/src/server/vite-github-plugin.ts` | Cache: 5-min TTL in-memory.

```
GET  /api/github/ci              -> last 10 workflow runs
GET  /api/github/workflows       -> list all workflows
GET  /api/github/issues          -> last 20 open issues
GET  /api/github/prs             -> last 20 open PRs
GET  /api/github/branches        -> list branches
GET  /api/github/milestones      -> list milestones
GET  /api/github/health-score    -> vitality score
GET  /api/github/dora            -> DORA metrics object
GET  /api/github/velocity        -> alias for /dora
GET  /api/github/issue-velocity  -> weekly issue open/close velocity
GET  /api/github/analytics       -> DORA + issueVelocity + rows combined
POST /api/github/issues          -> create issue {title, body, labels}
POST /api/github/ci/:id/rerun    -> rerun workflow run
```

Dashboard component: `webos/src/apps/mais-dashboard/components/GithubPanel.svelte`
Sub-tabs: CI | Issues | PRs | Branches | Milestones | DORA | Velocity | Analytics

```bash
# Verify all endpoints (requires WebOS running on :5173)
for ep in ci issues prs branches milestones health-score dora velocity issue-velocity analytics; do
  curl -s "http://localhost:5173/api/github/$ep" | head -c 100
done
```

---

*MAIS+ Framework v10.3.2 | GitHub Playbook | Last Verified: 2026-03-06*
