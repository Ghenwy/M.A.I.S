# GitHub Operations Playbook
**MAIS+ Framework v10.3.2**

> All content verified via GitHub API v3 with live token (2026-02-19)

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

---

## CLI Entry Point

```bash
node .claude/core/scripts/github/github-actions.js <command>
```

---

## 1. REPOSITORY INFO (VERIFIED)

```
Owner:           Ghenwy
Repo:            M.A.I.S
Default Branch:  master
Private:         Yes
Language:        JavaScript (169K), Python (28K), PowerShell (1K)
Open Issues:     13
Open PRs:        0
Workflows:       1 active (Tests)
Contributors:    1 (Ghenwy: 289 commits)
Stars/Forks:     0/0
Projects v2:     3 (MAIS+ tables #3, MAIS+ #2, onimal-game #1)
```

### Available Labels (14)

| Label | Color | Usage |
|-------|-------|-------|
| bug | d73a4a | Bug reports |
| documentation | 0075ca | Documentation |
| duplicate | cfd3d7 | Duplicate issues |
| enhancement | a2eeef | Feature requests |
| future | ededed | Future work |
| good first issue | 7057ff | Beginner friendly |
| help wanted | 008672 | Help needed |
| invalid | e4e669 | Invalid issues |
| P1 | ededed | Priority 1 (Critical) |
| P2 | ededed | Priority 2 (High) |
| P3 | ededed | Priority 3 (Medium) |
| question | d876e3 | Questions |
| research | ededed | Research tasks |
| wontfix | ffffff | Won't fix |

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

# View specific run
node .claude/core/scripts/github/github-actions.js view 22181402984
# Output: Status: completed, Conclusion: success, Branch: feature/improvements

# Get full logs
node .claude/core/scripts/github/github-actions.js logs 22181402984 --full

# Re-run failed workflow
node .claude/core/scripts/github/github-actions.js rerun 22180320035
```

### Current Workflow (VERIFIED)

```yaml
Tests (ID: 235778903, State: active)
├── Triggers: push (main, feature/*), PR to (main, develop)
├── OS: ubuntu-latest, windows-latest  [MATRIX - both must pass]
├── Node: 22
├── Steps:
│   ├── checkout@v4
│   ├── setup-node@v4
│   ├── npm install
│   └── node .claude/core/test/runner.js --all
└── On failure: Upload test report (7 days retention)
```

**IMPORTANT**: CI is a 2-OS matrix. A run is only SUCCESS if BOTH ubuntu AND windows pass.

> **NOTE**: Workflow triggers on both "master" and "main" (plus feature/* and develop). CI fires correctly on pushes to master.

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

### Branch Commands (via git)

```bash
# List all branches
git branch -a

# Create new branch
git checkout -b feature/my-feature

# Delete branch (local)
git branch -d feature/my-feature

# Delete branch (remote)
git push origin --delete feature/my-feature

# Rename branch
git branch -m old-name new-name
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
# List all open issues
node .claude/core/scripts/github/github-actions.js issues

# Create bug report with priority
node .claude/core/scripts/github/github-actions.js issue create \
  "Fix login" "Users cannot authenticate after update" "bug,P1"

# Close issue #42
node .claude/core/scripts/github/github-actions.js issue close 42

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
│  OPEN  │────▶│ASSIGNED │────▶│ IN PR  │────▶│ CLOSED │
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
# List open PRs
node .claude/core/scripts/github/github-actions.js prs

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

### Merge Methods Available

```
✓ squash   (default) - Single commit, PR title
✓ merge               - Merge commit, all history
✓ rebase              - Linear history, individual commits
```

---

## 6. RELEASES

### Current Status

```
Releases: 0
Tags: 0
```

### Release Workflow (Documented)

```bash
# 1. Create tag
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0

# 2. Create release on GitHub
# Visit: https://github.com/Ghenwy/M.A.I.S/releases/new
# - Select tag: v1.0.0
# - Title: Release v1.0.0
# - Description: Changelog...
# - Assets: Upload binaries if needed
```

**Note**: This is the documented workflow. Creating releases via API is possible with the current token but not implemented in github-actions.js.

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

---

## 7. WEBHOOKS

### Current Status

```
Webhooks: 0 configured
```

### Webhook Information

```
Management URL: https://github.com/Ghenwy/M.A.I.S/settings/hooks

Available Events:
├── Push              (triggered on commit)
├── Pull Request      (opened, synchronized, closed)
├── Issue             (opened, edited, deleted)
├── Workflow Run      (completed, requested)
├── Release           (published)
├── Branch/Tag        (created, deleted)
└── Repository        (any event)

Webhook Payload Format: application/json
Secret: Recommended for HMAC verification
```

**Note**: This section documents available event types. Webhook management via API is possible with the current token but not implemented in github-actions.js.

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

---

## 8. PROJECTS V2 (VERIFIED - 2026-02-26)

> Projects v1 REST returns 404. Use GraphQL API for Projects v2.

### Active Projects

| # | Title | Status | Updated |
|---|-------|--------|---------|
| 3 | MAIS+ tables | Open (Private) | 2026-02-26 |
| 2 | MAIS+ | Open (Private) | 2026-02-26 |
| 1 | onimal-game | Open (Private) | 2025-06-14 |

### MAIS+ tables Board (#3) — Field Schema

```
Status:     ESTATIC REFERENCES | Backlog | Ready | In progress | In review | Done
Priority:   P0 | P1 | P2
Size:       XS | S | M | L | XL
Estimate:   NUMBER
Start date: DATE
Target date: DATE
```

### GraphQL Query (Projects v2)

```javascript
// Requires: Authorization: bearer <token>
// Endpoint: https://api.github.com/graphql

{ user(login: "Ghenwy") {
    projectsV2(first: 20) { nodes { id number title url updatedAt } }
    projectV2(number: 3) {
      items(first: 50) {
        nodes {
          fieldValues(first: 20) {
            nodes {
              ... on ProjectV2ItemFieldSingleSelectValue { name field { ... on ProjectV2SingleSelectField { name } } }
              ... on ProjectV2ItemFieldDateValue { date field { ... on ProjectV2Field { name } } }
            }
          }
          content { ... on Issue { number title state } }
        }
      }
    }
  }
}
```

---

## 9. CONTRIBUTORS

### Current Contributors (VERIFIED)

| User | Contributions |
|------|---------------|
| Ghenwy | 47 commits |

### Contributor Stats

```
Total Contributors: 1
Total Commits: 289
First Commit: 2026-02-12
Last Commit: 2026-03-05
```

---

## 9. LANGUAGES

### Language Breakdown (VERIFIED)

```
JavaScript: 169,575 bytes (~85%)
Python:      28,299 bytes (~14%)
PowerShell:   1,240 bytes (~1%)
```

### Language Usage

```
┌─────────────┬──────────┬─────────────┐
│ JavaScript  │████████  │ CLI scripts │
│ Python      │██        │ Tests, tools│
│ PowerShell  │█         │ Windows ops │
└─────────────┴──────────┴─────────────┘
```

---

## 10. TOKEN STATUS

```bash
# Check token configuration
node .claude/core/scripts/github/github-actions.js token
# Output: [OK] Token configured
```

### Token Details

```
Storage:    settings.local.json → secrets.github_token.value
Scopes:     repo (full control), workflow (CI/CD)
Type:       Personal Access Token (PAT)
Location:   ~/.claude/projects/C--Proyectos-Mais-Framework/
            settings.local.json
```

---

## 11. API REFERENCE (Internal Functions)

### Workflows
```javascript
listWorkflows(owner, repo)
listRuns(owner, repo, { limit, status, branch })
getRun(owner, repo, runId)
getRunJobs(owner, repo, runId)
getJobLogs(owner, repo, jobId)
rerunWorkflow(owner, repo, runId)
cancelRun(owner, repo, runId)
```

### Issues
```javascript
listIssues(owner, repo, { state, limit, labels })
createIssue(owner, repo, title, body, { labels, assignees })
closeIssue(owner, repo, issueNumber)
addComment(owner, repo, issueNumber, body)
```

### PRs
```javascript
listPRs(owner, repo, { state, limit, base, head })
createPR(owner, repo, title, head, base, body)
getPR(owner, repo, prNumber)
mergePR(owner, repo, prNumber, { commitTitle, mergeMethod })
```

### Base Request
```javascript
githubRequest(path, method, body)
// Returns: { status, headers, data }
```

---

## 12. COMMON WORKFLOWS

### Debug CI Failure

```bash
# 1. Check recent runs
node .claude/core/scripts/github/github-actions.js runs

# 2. View failed run details — identify which OS failed
node .claude/core/scripts/github/github-actions.js logs <run-id>
# Output: job IDs per OS + conclusion (success/failure)

# 3. Get actual log content — use redirect pattern (logs endpoint returns 302)
TOKEN="ghp_..."
JOB_ID=<from step 2>
LOC=$(curl -s -I -H "Authorization: token $TOKEN" \
  "https://api.github.com/repos/Ghenwy/M.A.I.S/actions/jobs/$JOB_ID/logs" \
  | grep -i "^location:" | tr -d '\r' | sed 's/location: //i')
curl -s "$LOC" | grep -A5 "FAIL\|Error\|ENOENT"

# 4. Fix and push. CI re-triggers automatically on push.
```

### CI Known Issues (Windows-specific)

| Issue | Pattern | Fix |
|-------|---------|-----|
| ENOENT on temp dir write | Script writes to dir that does not exist in fresh CI | Add `fs.mkdirSync(path.dirname(file), { recursive: true })` before write |
| ENOENT on `/tmp/` in tests | Hardcoded `/tmp/mais-*.json` → `D:\tmp\` on Windows | Replace with `path.join(os.tmpdir(), 'filename')` |
| File watcher drops after rename | `fs.watch(file)` loses inode on Linux atomic rename | Watch the directory, filter by filename |
| agent-v2-structure FAIL | Test required tier/parent/codename not in canonical frontmatter | Fix the test REQUIRED_FM_FIELDS -- never add fields to agent .md frontmatters; use agents.json as source of truth for hierarchy data |
| cascade-cache ENOENT (Windows) | Integration test tries to load cache from non-existent dir | Non-fatal -- CascadeCache logs error and starts fresh. No test failures caused. |

### Create Feature PR

```bash
# 1. Create feature branch from master
git checkout master
git pull
git checkout -b feature/my-feature

# 2. Make changes and commit
git commit -m "feat: add my feature"

# 3. Push to remote
git push -u origin feature/my-feature

# 4. Create PR to master
node .claude/core/scripts/github/github-actions.js pr create \
  "Add my feature" feature-my-feature master "Implements X"
```

### Issue → PR Flow

```bash
# 1. Create issue
node .claude/core/scripts/github/github-actions.js issue create \
  "Implement X" "Requirements..." "enhancement,P2"

# 2. Implement on feature branch
git checkout -b feature/X
# ... implement ...
git commit -m "feat: implement X"

# 3. Create PR linking issue
node .claude/core/scripts/github/github-actions.js pr create \
  "Implement X" feature/X master "Closes #42"
```

### Hotfix to Production

```bash
# 1. Create hotfix branch from master
git checkout master
git pull
git checkout -b hotfix/critical-bug

# 2. Fix, commit, push
git commit -m "fix: critical bug"

# 3. Create expedited PR
node .claude/core/scripts/github/github-actions.js pr create \
  "Hotfix: critical bug" hotfix/critical-bug master "Urgent fix"

# 4. Merge immediately after CI passes
node .claude/core/scripts/github/github-actions.js pr merge <pr-number>
```

---

## 13. ERROR CODES

| Error | Meaning | Solution |
|-------|---------|----------|
| `No GitHub token found` | Missing PAT | Check `settings.local.json` → `secrets.github_token.value` |
| `GitHub API error: 401` | Invalid/expired token | Regenerate PAT, update settings |
| `GitHub API error: 403` | Insufficient permissions | Verify token scopes: `repo`, `workflow` |
| `GitHub API error: 404` | Repo/resource not found | Check owner/repo: `Ghenwy/M.A.I.S` |
| `GitHub API error: 422` | Validation error | Check request body (duplicate PR, etc.) |

---

## 14. QUICK COMMANDS CHEATSHEET

```bash
# WORKFLOWS
node .claude/core/scripts/github/github-actions.js runs              # List runs
node .claude/core/scripts/github/github-actions.js workflows         # List workflows
node .claude/core/scripts/github/github-actions.js view <id>         # View run
node .claude/core/scripts/github/github-actions.js logs <id>         # Get logs
node .claude/core/scripts/github/github-actions.js rerun <id>        # Re-run
node .claude/core/scripts/github/github-actions.js cancel <id>       # Cancel

# ISSUES
node .claude/core/scripts/github/github-actions.js issues            # List issues
node .claude/core/scripts/github/github-actions.js issue create ...  # Create
node .claude/core/scripts/github/github-actions.js issue close <#>   # Close
node .claude/core/scripts/github/github-actions.js issue comment <#> # Comment

# PRs
node .claude/core/scripts/github/github-actions.js prs               # List PRs
node .claude/core/scripts/github/github-actions.js pr create ...     # Create
node .claude/core/scripts/github/github-actions.js pr merge <#>      # Merge

# STATUS
node .claude/core/scripts/github/github-actions.js token             # Check token
```

---

## 15. ENDPOINTS TESTED (VERIFIED)

All endpoints below tested with live token on 2026-02-19:

```
✓ GET /repos/Ghenwy/M.A.I.S                  (Repository info)
✓ GET /repos/Ghenwy/M.A.I.S/branches         (Branch list)
✓ GET /repos/Ghenwy/M.A.I.S/tags             (Tags)
✓ GET /repos/Ghenwy/M.A.I.S/releases         (Releases)
✓ GET /repos/Ghenwy/M.A.I.S/hooks            (Webhooks)
✓ GET /repos/Ghenwy/M.A.I.S/contributors     (Contributors)
✓ GET /repos/Ghenwy/M.A.I.S/commits          (Commit history)
✓ GET /repos/Ghenwy/M.A.I.S/languages        (Language stats)
✓ GET /repos/Ghenwy/M.A.I.S/stargazers       (Stars)
✓ GET /repos/Ghenwy/M.A.I.S/forks            (Forks)
✓ GET /repos/Ghenwy/M.A.I.S/milestones       (Milestones)
✓ GET /repos/Ghenwy/M.A.I.S/labels           (Labels)
✓ GET /repos/Ghenwy/M.A.I.S/issues           (Issues)
✓ GET /repos/Ghenwy/M.A.I.S/pulls            (PRs)
✓ GET /repos/Ghenwy/M.A.I.S/actions/workflows (Workflows)
✓ GET /repos/Ghenwy/M.A.I.S/actions/runs     (Workflow runs)
```

---

*MAIS+ Framework v10.3.2 | GitHub Playbook | Last Verified: 2026-03-05*
