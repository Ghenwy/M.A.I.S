# API Reference — mais-gitlab-actions

## Uso Programatico (Node.js)

```javascript
const path = require('path');
const gl = require(path.join(process.cwd(), '.claude/core/scripts/gitlab/gitlab-actions.js'));

// Pipelines
const pipes = await gl.listPipelines('cloudmanager/cmgateway', { limit: 5, ref: 'develop' });
const pipe  = await gl.getPipeline('cloudmanager/cmgateway', 4531);
const jobs  = await gl.getPipelineJobs('cloudmanager/cmgateway', 4531);

// Branches
const branches = await gl.listBranches('cloudmanager/cmgateway');
const branch   = await gl.getBranch('cloudmanager/cmgateway', 'develop');

// MRs
const mrs = await gl.listMRs('cloudmanager/cmgateway', { state: 'opened' });
const mr  = await gl.getMR('cloudmanager/cmgateway', 5);

// Issues
const issues = await gl.listIssues('cloudmanager/cmgateway', { state: 'opened' });

// Projects & Groups
const projects = await gl.listProjects({ search: 'ia-stuff' });
const project  = await gl.getProject(270);
const groups   = await gl.listGroups();

// Registry
const repos = await gl.listRegistryRepos('cloudmanager/cmgateway');
const tags  = await gl.listRegistryTags('cloudmanager/cmgateway', 62);
```

---

## Integracion con MAIS+ Workflow

```javascript
// Verificar pipeline tras executor
const pipes = await gl.listPipelines('cloudmanager/cmgateway', { limit: 1 });
const latest = pipes[0];
if (latest.status === 'failed') {
  const jobs = await gl.getPipelineJobs('cloudmanager/cmgateway', latest.id);
  const failed = jobs.filter(j => j.status === 'failed');
  console.log(`[FAIL] Pipeline ${latest.id} - Failed stages: ${failed.map(j => j.stage).join(', ')}`);
}

// Verificar proteccion de rama antes de recomendar git ops
const branches = await gl.listBranches('cloudmanager/cmgateway');
const develop = branches.find(b => b.name === 'develop');
if (develop?.protected) {
  console.log('[INFO] develop is protected - use MR workflow, not direct push');
}
```

---

## Token Scopes

| Scope | Grants |
|-------|--------|
| `api` | Full API access - create/update/delete all resources |
| `read_api` | Read-only fallback |
| `create_runner` | Register and manage CI/CD runners |
| `read_repository` | Read branches, commits, tags, files |
| `write_repository` | Push commits, create/delete branches |
| `read_registry` | Read container registry repos and tags |
| `write_registry` | Push/delete images in container registry |
| `read_observability` | Read metrics and observability data |
| `write_observability` | Write metrics and observability data |

## Write Operations Confirmadas (VERIFIED 2026-02-27)

| Accion | Estado | Endpoint |
|--------|--------|---------|
| Create issue | YES (201) | POST /projects/:id/issues |
| Close/update issue | YES (200) | PUT /projects/:id/issues/:iid |
| Trigger pipeline | YES (201) | POST /projects/:id/pipeline |
| Cancel pipeline | YES (200) | POST /projects/:id/pipelines/:id/cancel |
| Create MR | YES (api scope) | POST /projects/:id/merge_requests |
| Create branch | YES (write_repository) | POST /projects/:id/repository/branches |
| Push to repo | YES (write_repository) | git push with token |
| Write registry | YES (write_registry) | docker push |

---

*mais-gitlab-actions v1.0 - MAIS+ Framework*
