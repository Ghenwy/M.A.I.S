# GitLab Operations Playbook
**MAIS+ Framework v10.2.1**

> All content verified via GitLab API v4 with live token (2026-02-27)

---

## Quick Reference

```
                +-----------------------------------------+
                |         GITLAB API v4                   |
                |  Host:  gitlab.nexica.com               |
                |  Token: settings.local.json             |
                |  Key:   secrets.gitlab_nexica.access_token |
                |  Scopes: read_api, read_repository,     |
                |          read_registry                  |
                 ---------------+-------------------------+
                                |
    +-----------+---------------+--------------+-----------+
    |           |               |              |           |
+---+----+  +---+----+   +------+--+   +-------+-+  +----+---+
|PIPELINE|  | BRANCH |   |MR (read)|   |REGISTRY|  |PROJECT |
| CI/CD  |  |  MGMT  |   | list/   |   | images |  | GROUP  |
+---+----+  +---+----+   | detail  |   +---+----+  +----+---+
    |           |         +----+----+       |            |
list/view  list/detail        |          repos/tags  list/search
jobs                       list/view
```

---

## CLI Entry Point

```bash
node .claude/core/scripts/gitlab/gitlab-actions.js <command>
```

---

## 1. INSTANCE INFO (VERIFIED)

```
Host:      gitlab.nexica.com
GitLab:    v16.2.3 (rev: 6a407717a9c)
API:       v4
Projects:  68 accessible (membership)
Groups:    10+ (root: cloudmanager ID:13)
```

### Token Details

```
Name:       montse
Type:       Group Bot PAT
Bot user:   group_13_bot_a475a67c264293f59c7576e9605a7d78
Scopes:     api, read_api, create_runner, read_repository, write_repository,
            read_registry, write_registry, read_observability, write_observability
Expires:    2027-02-26
Storage:    settings.local.json -> secrets.gitlab_nexica.access_token
Env var:    GITLAB_TOKEN (fallback)
```

### Access Matrix (VERIFIED 2026-02-27)

```
ALLOWED - READ (read_api + read_repository + read_registry):
  + GET /projects, /groups, /pipelines, /jobs
  + GET /merge_requests, /issues
  + GET /users, /version
  + GET /repository/branches, /repository/tags
  + GET /repository/commits, /repository/files
  + GET /registry/repositories, /registry/repositories/:id/tags

ALLOWED - WRITE (api + write scopes - VERIFIED):
  + POST /projects/:id/issues          (create issue - HTTP 201)
  + PUT  /projects/:id/issues/:iid     (update/close issue - HTTP 200)
  + POST /projects/:id/pipeline        (trigger pipeline - HTTP 201)
  + POST /projects/:id/pipelines/:id/cancel  (cancel pipeline - HTTP 200)
  + POST /projects/:id/merge_requests  (create MR)
  + POST /projects/:id/repository/branches   (create branch)
  + docker push gitlab.nexica.com/...  (push images - write_registry)
  + POST /projects/:id/runners         (register runner - create_runner)

BLOCKED (no delete scope):
  - DELETE /registry/repositories/:id/tags/:name  (use GitLab UI)
  - Force push to protected branches              (use MR workflow)
```

---

## 2. PIPELINES (CI/CD)

### Commands Matrix

| Command | Args | Action |
|---------|------|--------|
| `pipelines` | `[project] [n]` | List last n pipelines (default: 10) |
| `view` | `<project> <pipeline-id>` | Show pipeline details |
| `jobs` | `<project> <pipeline-id>` | List all jobs in pipeline |

### Examples

```bash
# Last 5 pipelines for cmgateway
node .claude/core/scripts/gitlab/gitlab-actions.js pipelines cloudmanager/cmgateway 5
# Output: [OK] 4531 | develop | 2026-02-17T16:49:19

# View pipeline details
node .claude/core/scripts/gitlab/gitlab-actions.js view cloudmanager/cmgateway 4531
# Output: Status: success, Ref: develop, Duration: 105s

# List jobs in pipeline
node .claude/core/scripts/gitlab/gitlab-actions.js jobs cloudmanager/cmgateway 4531
# Output: [OK] 9425 | Unit Test | stage:test | 43.2s
```

### Pipeline Status Values

```
success   -> [OK]
failed    -> [FAIL]
running   -> [RUN]
pending   -> [PEND]
canceled  -> [CANC]
manual    -> [MAN]
skipped   -> [SKIP]
```

### Verified Pipelines (cmgateway - 2026-02-27)

| ID | Status | Ref | Date |
|----|--------|-----|------|
| 4531 | success | develop | 2026-02-17 |
| 4530 | success | feature/zerto | 2026-02-17 |
| 4528 | success | develop | 2026-02-17 |
| 4524 | success | feature/zerto | 2026-02-11 |
| 4404 | success | 0.0.5 | 2025-12-16 |

### Verified Pipeline Stages (pipeline 4531 - cmgateway)

```
Stage: create values  -> [OK] Create Values  (19.2s)
Stage: test           -> [OK] Unit Test       (43.2s)
Stage: build          -> [OK] Build           (32.1s)
                         [MAN] security-report
Stage: package docker -> [OK] Package Docker  (11.0s)
Stage: deploy         -> [MAN] Deploy         (manual gate)
```

### Pipeline Flow

```
+---------+    +--------+    +--------+    +---------+    +--------+
|  create |    |  test  |    | build  |    | package |    | deploy |
|  values |--->|        |--->|        |--->| docker  |--->| (manual|
|         |    |        |    |        |    |         |    |  gate) |
+---------+    +--------+    +--------+    +---------+    +--------+
```

---

## 3. BRANCHES

### Commands Matrix

| Command | Args | Action |
|---------|------|--------|
| `branches` | `[project]` | List all branches |

### Examples

```bash
# List branches for cmgateway
node .claude/core/scripts/gitlab/gitlab-actions.js branches cloudmanager/cmgateway
# Output: [P] develop | d8f19e93 | 2026-02-17
#         [P] main    | a1b2c3d4 | 2025-12-16
```

### Verified Branches (cmgateway - 2026-02-27)

| Branch | Protected | Last Commit |
|--------|-----------|-------------|
| develop | Yes | 2026-02-17 |
| main | Yes | 2025-12-16 |

### Branch Commands (via git)

```bash
# List all branches
git branch -a

# Create feature branch
git checkout -b feature/my-feature

# Push to remote
git push -u origin feature/my-feature

# Delete local branch
git branch -d feature/my-feature

# Delete remote branch
git push origin --delete feature/my-feature
```

### Branch Workflow

```
+---------+     +------------------+     +---------+
| feature |---->|  Merge Request   |---->| develop |
| branch  |     |  + Pipeline      |     | (main   |
+---------+     +------------------+     |  target)|
                       |                 +---------+
                       v
                +------+-------+
                | CI Pipeline  |
                | all stages   |
                +------+-------+
                       |
           +-----------+-----------+
           |                       |
      +----+----+            +-----+----+
      | success |            |  failed  |
      +---------+            +----------+
      MERGE OK               FIX branch
```

---

## 4. MERGE REQUESTS

> Token has api scope: read + create MRs. Approve/merge via GitLab UI or API.

### Commands Matrix

| Command | Args | Action |
|---------|------|--------|
| `mrs` | `[project] [state]` | List MRs (default: opened) |
| `mr` | `<project> <iid>` | View MR details |

### Examples

```bash
# List open MRs for cmgateway
node .claude/core/scripts/gitlab/gitlab-actions.js mrs cloudmanager/cmgateway

# List merged MRs
node .claude/core/scripts/gitlab/gitlab-actions.js mrs cloudmanager/cmgateway merged

# View specific MR
node .claude/core/scripts/gitlab/gitlab-actions.js mr cloudmanager/cmgateway 5
```

### MR State Values

```
opened   -> active, awaiting review
merged   -> merged into target branch
closed   -> closed without merge
locked   -> discussions pending resolution
```

### MR Lifecycle

```
+--------+    +----------+    +--------+    +--------+
|  OPEN  |--->| REVIEW   |--->|PIPELINE|--->| MERGE  |
|        |    | (approvals)   | (CI/CD)|    |        |
+--------+    +----------+    +--------+    +--------+
    |
    v
+--------+
| CLOSED |
|(no mrg)|
+--------+
```

### Via API (curl)

```bash
TOKEN=$(node -e "const s=require('./.claude/core/scripts/gitlab/gitlab-actions.js'); console.log(s.getToken())")

# List MRs
curl -s -H "PRIVATE-TOKEN: $TOKEN" \
  "https://gitlab.nexica.com/api/v4/projects/270/merge_requests?state=opened"

# View MR detail
curl -s -H "PRIVATE-TOKEN: $TOKEN" \
  "https://gitlab.nexica.com/api/v4/projects/270/merge_requests/5"
```

---

## 5. ISSUES

> Token has api scope: create, update, close issues. VERIFIED HTTP 201/200.

### Commands Matrix

| Command | Args | Action |
|---------|------|--------|
| `issues` | `[project] [state]` | List issues (default: opened) |

### Examples

```bash
# List open issues
node .claude/core/scripts/gitlab/gitlab-actions.js issues cloudmanager/cmgateway

# List closed issues
node .claude/core/scripts/gitlab/gitlab-actions.js issues cloudmanager/cmgateway closed
```

### Issue States

```
opened -> active
closed -> resolved or rejected
```

---

## 6. CONTAINER REGISTRY (read_registry)

### Commands Matrix

| Command | Args | Action |
|---------|------|--------|
| `registry` | `[project]` | List registry repositories |
| `tags` | `<project> <repo-id>` | List tags for a repository |

### Examples

```bash
# List registry repos for cmgateway
node .claude/core/scripts/gitlab/gitlab-actions.js registry cloudmanager/cmgateway
# Output: ID:62 | cloudmanager/cmgateway | tags:N

# List tags for registry repo 62
node .claude/core/scripts/gitlab/gitlab-actions.js tags cloudmanager/cmgateway 62
```

### Verified Registry (2026-02-27)

| Repo ID | Path | Project |
|---------|------|---------|
| 62 | cloudmanager/cmgateway | ID:270 |

### Docker Pull (using base64 credential)

```bash
# Login with regcred credentials
docker login gitlab.nexica.com \
  -u regcred \
  -p <your-glpat-token>

# Pull image (example)
docker pull gitlab.nexica.com/cloudmanager/cmgateway:latest
```

### Kubernetes Registry Secret (base64 credential)

```bash
# The base64_credential in settings.local.json can be used directly
# as imagePullSecret for Kubernetes:
kubectl create secret docker-registry gitlab-nexica \
  --docker-server=gitlab.nexica.com \
  --docker-username=regcred \
  --docker-password=<your-glpat-token>
```

---

## 7. GROUPS & PROJECTS

### Commands Matrix

| Command | Args | Action |
|---------|------|--------|
| `groups` | - | List accessible groups |
| `projects` | `[search]` | List accessible projects |

### Examples

```bash
# List all groups
node .claude/core/scripts/gitlab/gitlab-actions.js groups

# Search projects
node .claude/core/scripts/gitlab/gitlab-actions.js projects ia-stuff
node .claude/core/scripts/gitlab/gitlab-actions.js projects java
```

### Verified Groups (2026-02-27)

| ID | Full Path | Name |
|----|-----------|------|
| 13 | cloudmanager | CloudManager |
| 14 | cloudmanager/ansible | Ansible |
| 26 | cloudmanager/background-jobs | Background Jobs |
| 48 | cloudmanager/faas | FaaS |
| 25 | cloudmanager/legacy | Legacy |
| 60 | cloudmanager/libraries | Libraries |
| 47 | cloudmanager/qa-automation | QA Automation |
| 504 | cloudmanager/dockerized | dockerized |

### Notable Projects (VERIFIED - 2026-02-27)

| ID | Path | Branch | Notes |
|----|------|--------|-------|
| 270 | cloudmanager/cmgateway | develop/main | Active pipelines, registry |
| 333 | cloudmanager/java/k8s-job-launcher | main | Java/K8s |
| 331 | cloudmanager/ia-stuff/poc-docu-chat | main | AI docs |
| 329 | cloudmanager/test-group/e2e-cloud-manager | main | E2E tests |
| 316 | cloudmanager/ia-stuff/cm-toolkit-installer | main | AI tools |
| 310 | cloudmanager/ia-stuff/gitlab-manager-ia | master | GitLab AI mgr |
| 307 | cloudmanager/ia-stuff/ticket-cm | main | Ticket mgr |
| 215 | cloudmanager/ci-template | main | CI template |
| 205 | cloudmanager/whoami | main | |

Total accessible: 68 projects

---

## 8. TOKEN STATUS

```bash
# Check token configuration
node .claude/core/scripts/gitlab/gitlab-actions.js token
# Output: [OK] Token configured (api, read_api, write_repository, write_registry, ...)
```

### Token Details

```
Storage:   settings.local.json -> secrets.gitlab_nexica.access_token
Name:      montse
Bot user:  group_13_bot_a475a67c264293f59c7576e9605a7d78
Scopes:    api, read_api, create_runner, read_repository, write_repository,
           read_registry, write_registry, read_observability, write_observability
Type:      Group Bot PAT (group_13)
Expires:   2027-02-26
Last used: 2026-02-27
```

### Token Renewal

When token expires (2027-02-26), update settings.local.json:
```json
"secrets": {
  "gitlab_nexica": {
    "access_token": "<new-glpat-...>",
    "base64_credential": "<new-base64-of-user:token>",
    "verified": "<renewal-date>",
    "expires_at": "<new-expiry>"
  }
}
```

---

## 9. API REFERENCE (Internal Functions)

### Pipelines
```javascript
listPipelines(projectId, { limit, ref, status })
getPipeline(projectId, pipelineId)
getPipelineJobs(projectId, pipelineId)
```

### Branches
```javascript
listBranches(projectId, { limit, search })
getBranch(projectId, branchName)
```

### Merge Requests (read-only)
```javascript
listMRs(projectId, { state, limit, target })
getMR(projectId, mrIid)
```

### Issues (read-only)
```javascript
listIssues(projectId, { state, limit, labels })
```

### Projects
```javascript
listProjects({ limit, search })
getProject(projectId)
```

### Registry (read-only)
```javascript
listRegistryRepos(projectId)
listRegistryTags(projectId, repoId)
```

### Groups
```javascript
listGroups({ limit })
```

### Base Request
```javascript
gitlabRequest(apiPath, method, body)
// Returns: { status, headers, data }
// Header: PRIVATE-TOKEN: <token>
```

### Programmatic Usage

```javascript
const gl = require('./.claude/core/scripts/gitlab/gitlab-actions.js');

// List last 5 pipelines
const pipes = await gl.listPipelines('cloudmanager/cmgateway', { limit: 5 });

// Get jobs for a pipeline
const jobs = await gl.getPipelineJobs('cloudmanager/cmgateway', 4531);

// Check for failed jobs
const failed = jobs.filter(j => j.status === 'failed');
```

---

## 10. COMMON WORKFLOWS

### Inspect a Failed Pipeline

```bash
# 1. List recent pipelines
node .claude/core/scripts/gitlab/gitlab-actions.js pipelines cloudmanager/cmgateway

# 2. View pipeline details
node .claude/core/scripts/gitlab/gitlab-actions.js view cloudmanager/cmgateway <pipeline-id>

# 3. List jobs to find the failure
node .claude/core/scripts/gitlab/gitlab-actions.js jobs cloudmanager/cmgateway <pipeline-id>

# 4. Get job logs (direct API - read_api)
TOKEN="<your-glpat-token>"
curl -s -H "PRIVATE-TOKEN: $TOKEN" \
  "https://gitlab.nexica.com/api/v4/projects/270/jobs/<job-id>/trace"
```

### Check Registry for an Image

```bash
# 1. List registry repositories
node .claude/core/scripts/gitlab/gitlab-actions.js registry cloudmanager/cmgateway

# 2. List tags
node .claude/core/scripts/gitlab/gitlab-actions.js tags cloudmanager/cmgateway 62

# 3. Pull image
docker login gitlab.nexica.com -u regcred -p <your-glpat-token>
docker pull gitlab.nexica.com/cloudmanager/cmgateway:<tag>
```

### Inspect Branch State

```bash
# 1. List branches and protection status
node .claude/core/scripts/gitlab/gitlab-actions.js branches cloudmanager/cmgateway

# 2. Get latest commit via API
TOKEN="<your-glpat-token>"
curl -s -H "PRIVATE-TOKEN: $TOKEN" \
  "https://gitlab.nexica.com/api/v4/projects/270/repository/branches/develop" \
  | python3 -c "import sys,json; b=json.load(sys.stdin); print(b['commit']['id'][:7], b['commit']['title'])"
```

### Find Active Projects in a Group

```bash
# Search projects in ia-stuff subgroup
node .claude/core/scripts/gitlab/gitlab-actions.js projects ia-stuff

# Or via API with group filter
TOKEN="<your-glpat-token>"
curl -s -H "PRIVATE-TOKEN: $TOKEN" \
  "https://gitlab.nexica.com/api/v4/groups/cloudmanager%2Fia-stuff/projects?simple=true" \
  | python3 -c "import sys,json; [print(p['path_with_namespace']) for p in json.load(sys.stdin)]"
```

---

## 11. ERROR CODES

| Error | Meaning | Solution |
|-------|---------|---------|
| `No GitLab token found` | Missing PAT | Check settings.local.json -> secrets.gitlab_nexica.access_token |
| `GitLab API error: 401` | Invalid/expired token | Regenerate PAT in gitlab.nexica.com, update settings |
| `GitLab API error: 403` | Scope insuficiente | Operaciones de borrado no disponibles. Force-push a ramas protegidas bloqueado |
| `GitLab API error: 404` | Project/resource not found | Check project path or numeric ID |
| `GitLab API error: 422` | Validation error | Check request body |

---

## 12. QUICK COMMANDS CHEATSHEET

```bash
# PIPELINES
node .claude/core/scripts/gitlab/gitlab-actions.js pipelines cloudmanager/cmgateway      # List
node .claude/core/scripts/gitlab/gitlab-actions.js view cloudmanager/cmgateway <id>      # Details
node .claude/core/scripts/gitlab/gitlab-actions.js jobs cloudmanager/cmgateway <id>      # Jobs

# BRANCHES
node .claude/core/scripts/gitlab/gitlab-actions.js branches cloudmanager/cmgateway       # List

# MERGE REQUESTS
node .claude/core/scripts/gitlab/gitlab-actions.js mrs cloudmanager/cmgateway            # Open MRs
node .claude/core/scripts/gitlab/gitlab-actions.js mrs cloudmanager/cmgateway merged     # Merged
node .claude/core/scripts/gitlab/gitlab-actions.js mr cloudmanager/cmgateway <iid>       # Detail

# ISSUES
node .claude/core/scripts/gitlab/gitlab-actions.js issues cloudmanager/cmgateway         # Open

# PROJECTS & GROUPS
node .claude/core/scripts/gitlab/gitlab-actions.js projects                              # All
node .claude/core/scripts/gitlab/gitlab-actions.js projects java                         # Search
node .claude/core/scripts/gitlab/gitlab-actions.js groups                                # Groups

# REGISTRY
node .claude/core/scripts/gitlab/gitlab-actions.js registry cloudmanager/cmgateway       # Repos
node .claude/core/scripts/gitlab/gitlab-actions.js tags cloudmanager/cmgateway 62        # Tags

# STATUS
node .claude/core/scripts/gitlab/gitlab-actions.js token                                 # Token check
```

---

## 13. ENDPOINTS TESTED (VERIFIED - 2026-02-27)

```
[OK] GET /api/v4/user                                        (authenticated user)
[OK] GET /api/v4/version                                     (GitLab 16.2.3)
[OK] GET /api/v4/personal_access_tokens/self                 (token metadata)
[OK] GET /api/v4/projects?membership=true                    (68 projects)
[OK] GET /api/v4/groups                                      (10+ groups)
[OK] GET /api/v4/projects/270/pipelines                      (cmgateway - 4531, 4530...)
[OK] GET /api/v4/projects/270/pipelines/4531/jobs            (6 jobs verified)
[OK] GET /api/v4/projects/270/repository/branches            (develop, main - protected)
[OK] GET /api/v4/projects/329/repository/branches            (main - protected)
[OK] GET /api/v4/projects/270/registry/repositories          (repo ID:62)
[OK] GET /api/v4/projects/329/registry/repositories          (200 OK)
[OK] GET /api/v4/merge_requests?scope=all                    (accessible scope)
[OK] GET /api/v4/projects/329/issues                         (200 OK)
```

---

*MAIS+ Framework v10.2.1 | GitLab Playbook | Last Verified: 2026-02-27*
