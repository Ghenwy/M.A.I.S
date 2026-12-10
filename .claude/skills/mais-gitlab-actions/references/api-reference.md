# API Reference — mais-gitlab-actions

## Uso Programatico (Node.js)

```javascript
const path = require('path');
const gl = require(path.join(process.cwd(), '.claude/core/scripts/gitlab/gitlab-actions.js'));

// Pipelines
const pipes = await gl.listPipelines('<group>/<project>', { limit: 5, ref: 'develop' });
const pipe  = await gl.getPipeline('<group>/<project>', <pipeline-id>);
const jobs  = await gl.getPipelineJobs('<group>/<project>', <pipeline-id>);

// Branches
const branches = await gl.listBranches('<group>/<project>');
const branch   = await gl.getBranch('<group>/<project>', 'develop');

// MRs
const mrs = await gl.listMRs('<group>/<project>', { state: 'opened' });
const mr  = await gl.getMR('<group>/<project>', 5);

// Issues
const issues = await gl.listIssues('<group>/<project>', { state: 'opened' });

// Projects & Groups
const projects = await gl.listProjects({ search: '<search>' });
const project  = await gl.getProject(<project-id>);
const groups   = await gl.listGroups();

// Registry
const repos = await gl.listRegistryRepos('<group>/<project>');
const tags  = await gl.listRegistryTags('<group>/<project>', <repo-id>);
```

---

## Integracion con MAIS+ Workflow

```javascript
// Verificar pipeline tras executor
const pipes = await gl.listPipelines('<group>/<project>', { limit: 1 });
const latest = pipes[0];
if (latest.status === 'failed') {
  const jobs = await gl.getPipelineJobs('<group>/<project>', latest.id);
  const failed = jobs.filter(j => j.status === 'failed');
  const failedStages = failed.map(j => j.stage);
  // failedStages -> stages a revisar en el pipeline latest.id
}

// Verificar proteccion de rama antes de recomendar git ops
const branches = await gl.listBranches('<group>/<project>');
const develop = branches.find(b => b.name === 'develop');
if (develop?.protected) {
  // develop protegida -> usar flujo de MR, no push directo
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

## Endpoints de escritura (no envueltos por el script)

El script solo lee. Estas operaciones se hacen llamando a la API directamente,
con token de scope suficiente y confirmacion explicita del usuario.

| Accion | Scope | Endpoint |
|--------|-------|----------|
| Create issue | api | POST /projects/:id/issues |
| Close/update issue | api | PUT /projects/:id/issues/:iid |
| Trigger pipeline | api | POST /projects/:id/pipeline |
| Cancel pipeline | api | POST /projects/:id/pipelines/:pipeline_id/cancel |
| Create MR | api | POST /projects/:id/merge_requests |
| Create branch | write_repository | POST /projects/:id/repository/branches |

---

*mais-gitlab-actions v2.0 - MAIS+ Framework*
