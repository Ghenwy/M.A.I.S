# GitLab Operations Playbook

> Status: DRAFT. Rewritten 2026-12-10 to be instance-agnostic. The helper is
> covered by offline tests; this playbook has not been re-verified against a
> live GitLab instance since the rewrite.

- **Trigger**: any read operation on GitLab (pipelines, jobs, branches, MRs, issues, registry, projects, groups).
- **Scope**: any GitLab instance reachable over HTTPS, API v4 (gitlab.com or self-managed).
- **Owner**: mais_ops_docs_one
- **Skill**: `/mais-gitlab-actions`
- **CLI**: `node .claude/core/scripts/gitlab/gitlab-actions.js`

---

## 1. Configuration

| Value | Environment | settings.local.json | Default |
|-------|-------------|---------------------|---------|
| Host | `GITLAB_HOST` | `secrets.gitlab.host` | `gitlab.com` |
| Token | `GITLAB_TOKEN` | `secrets.gitlab.access_token` | none |
| Default project | `GITLAB_PROJECT` | `secrets.gitlab.default_project` | git remote of that host |

- The environment wins over `.claude/settings.local.json` (gitignored).
- Host is a bare host name with optional port: no scheme, no path.
- Minimum token scope for the CLI: `read_api`.
- SEC-TOKEN-001: never print, paste or commit the token.

---

## 2. Steps

### STEP-001: Check configuration

```bash
node .claude/core/scripts/gitlab/gitlab-actions.js token
```

- Expected: `[OK] Token configured (host: <host>)`, exit code 0.
- on_failure: exit code 1 means no token. Set `GITLAB_TOKEN` or `secrets.gitlab.access_token` and repeat.

### STEP-002: Resolve the project

```bash
node .claude/core/scripts/gitlab/gitlab-actions.js projects <search>
```

- Expected: lines `ID:<id> | <group>/<project> | <default-branch>`.
- on_failure: `GL-API-401` -> token invalid or expired, regenerate it. `GL-NETWORK` -> check network/VPN to the host.

### STEP-003: Run the read command

| Need | Command |
|------|---------|
| Last n pipelines | `pipelines [project] [n]` |
| Pipeline detail | `view <project> <pipeline-id>` |
| Jobs of a pipeline | `jobs <project> <pipeline-id>` |
| Branches (`[P]` = protected) | `branches [project]` |
| Merge requests | `mrs [project] [opened|merged|closed]` |
| One merge request | `mr <project> <iid>` |
| Issues | `issues [project] [opened|closed]` |
| Registry repositories | `registry [project]` |
| Registry tags | `tags <project> <repo-id>` |
| Groups | `groups` |

- Expected: exit code 0 and a listing on stdout.
- on_failure: read the error code on stderr and apply the table in section 4.

### STEP-004: Inspect a failed pipeline

```bash
GL="node .claude/core/scripts/gitlab/gitlab-actions.js"
$GL pipelines <group>/<project> 10
$GL view <group>/<project> <pipeline-id>
$GL jobs <group>/<project> <pipeline-id>
```

- Expected: the failed job is marked `[FAIL]` with its stage.
- on_failure: if the pipeline has no jobs, it was blocked before start; check the pipeline in the web UI.

### STEP-005: Write operations (outside the CLI)

The CLI is read-only by design. Writes go straight to the API and need a token
with scope `api` (or `write_repository` for branches) and explicit user confirmation.

| Action | Endpoint |
|--------|----------|
| Create issue | `POST /projects/:id/issues` |
| Update/close issue | `PUT /projects/:id/issues/:iid` |
| Trigger pipeline | `POST /projects/:id/pipeline` |
| Cancel pipeline | `POST /projects/:id/pipelines/:pipeline_id/cancel` |
| Create merge request | `POST /projects/:id/merge_requests` |
| Create branch | `POST /projects/:id/repository/branches` |

- Expected: HTTP 200/201.
- on_failure: `403` -> the token lacks the scope; do not retry with a broader token without asking the user.

---

## 3. Programmatic use

```javascript
const gitlab = require('./.claude/core/scripts/gitlab/gitlab-actions.js');

const pipelines = await gitlab.listPipelines('<group>/<project>', { limit: 5, ref: 'main' });
const jobs = await gitlab.getPipelineJobs('<group>/<project>', pipelines[0].id);
```

Exports: `listPipelines`, `getPipeline`, `getPipelineJobs`, `listBranches`, `getBranch`,
`listMRs`, `getMR`, `listIssues`, `listProjects`, `getProject`, `listRegistryRepos`,
`listRegistryTags`, `listGroups`, `gitlabRequest`, `resolveConfig`, `getToken`.

---

## 4. Three Ways

### Prevention
- Keep the token in `settings.local.json` or the environment, never in commands or docs.
- Use the narrowest scope that works (`read_api` for the CLI).
- Resolve project IDs with `projects <search>`; never assume them.

### Detection

| Code | Meaning |
|------|---------|
| `GL-CONFIG` | Invalid host, missing project or missing argument |
| `GL-NO-TOKEN` | No token configured |
| `GL-API-401` | Token invalid or expired |
| `GL-API-403` | Insufficient scope |
| `GL-API-404` | Project or resource not found |
| `GL-NETWORK` | No answer within 15 s, or connection dropped mid-response |
| `GL-PAGINATION` | More than 50 pages (5000 items) in a full listing |

### Recovery
- `GL-API-401`: create a new token in GitLab (User Settings > Access Tokens), replace the stored value, run STEP-001.
- `GL-NETWORK`: check DNS/VPN to the host, then retry once.
- `GL-API-404`: run STEP-002 and use the exact path or numeric ID.

---

## 5. Verification

```bash
node .claude/core/test/runner.js --suite=gitlabActions --verbose
node .claude/core/scripts/gitlab/gitlab-actions.js token
```

---
*MAIS+ Framework | GitLab Playbook | DRAFT (rewritten 2026-12-10)*
