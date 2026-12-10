# Operational Guide

> Advanced procedures and troubleshooting. Read this when debugging CI failures, working with Projects v2, or integrating with WebOS.

---

## Debug CI Failure Workflow

When a CI run fails, follow this sequence:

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

---

## CI Known Issues

| Issue | Pattern | Fix |
|-------|---------|-----|
| ENOENT on temp dir write | Script writes to dir that does not exist in fresh CI | Add `fs.mkdirSync(path.dirname(file), { recursive: true })` before write |
| ENOENT on `/tmp/` in tests | Hardcoded `/tmp/mais-*.json` -> Windows `D:\tmp\` | Replace with `path.join(os.tmpdir(), 'filename')` |
| File watcher drops after rename | `fs.watch(file)` loses inode on Linux atomic rename | Watch the directory, filter by filename |
| agent-v2-structure FAIL | Test required tier/parent/codename not in canonical frontmatter | Fix the test REQUIRED_FM_FIELDS -- never add fields to agent .md frontmatters; use agents.json as source of truth for hierarchy data |
| cascade-cache ENOENT (Windows) | Integration test tries to load cache from non-existent dir | Non-fatal -- CascadeCache logs error and starts fresh. No test failures caused. |

---

## Projects v2 (GraphQL)

> Projects v1 REST returns 404. Use GraphQL API for Projects v2.

### Active Projects

| # | Title | Status | Updated |
|---|-------|--------|---------|
| 3 | MAIS+ tables | Open (Private) | Active |
| 2 | MAIS+ | Open (Private) | Active |
| 1 | onimal-game | Open (Private) | Legacy |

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

## WebOS GitHub Endpoints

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

## Branch Operations

### Essential Git Commands

```bash
git branch -a                              # List all (local + remote)
git checkout -b feature/my-feature         # Create new branch
git push origin --delete feature/old       # Delete remote branch
```

### Branch Workflow

```
master (prod) <--- Pull Request + CI/CD <--- feature branch
     ^
     | merge
     |
   deploy
```

---

## Releases & Webhooks

### Release Workflow

```bash
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0
# Then: https://github.com/Ghenwy/M.A.I.S/releases/new -> select tag, title, changelog
```

### Webhook Configuration

```
Management: https://github.com/Ghenwy/M.A.I.S/settings/hooks
Available Events: Push / Pull Request / Issue / Workflow Run / Release / Branch-Tag / Repository
Payload: application/json | Secret recommended for HMAC verification
```

### Webhook HMAC Verification

```javascript
const crypto = require('crypto');
function verifySignature(payload, signature, secret) {
  const expected = 'sha256=' + crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
```

---

## CI Workflows Reference

| Workflow | Trigger | Purpose |
|----------|---------|---------|
| `test.yml` | push to master + PR | Framework, MaisMcp, MaisRag, WebOS and Agent Lab tests, security scan, bundle size and the final Test Gate (ubuntu). Concurrency: cancels duplicate runs. |
| `health.yml` | weekly cron (Mon 08:00 UTC) + manual | `framework-health.js --strict` + `release-gate.js --strict`. Drift detection. |
| `labeler.yml` | PR open/sync | Auto-labels PRs by changed paths (10 labels: agents/core/skills/commands/rules/framework/templates/webos/ci/docs) |

**IMPORTANT**: CI runs on Linux only (ubuntu). The job `Test Gate (All Passed)` is the single result to look at.

---

## Endpoints Tested (16)

```
[Repo]     /repos/Ghenwy/M.A.I.S  |  /branches  |  /tags  |  /releases  |  /hooks
[Social]   /contributors  |  /commits  |  /languages  |  /stargazers  |  /forks
[Tracking] /milestones  |  /labels  |  /issues  |  /pulls
[Actions]  /actions/workflows  |  /actions/runs
```

---

*Operational Guide v1.0*
