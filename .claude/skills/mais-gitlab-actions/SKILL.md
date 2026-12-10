---
name: mais-gitlab-actions
description: "GitLab Helper for read operations on any GitLab instance (gitlab.com or self-managed) via GitLab API v4: list pipelines and jobs, branches, merge requests, issues, container registry, projects and groups. Host, token and default project are configurable. Includes a standard issue template and the API endpoints for write operations. Typical cases: inspect a failed pipeline, monitor job status, audit branch protection, browse projects, inspect registry images, prepare a GitLab ticket with the standard template. Trigger on Spanish: pipeline de gitlab, MR de gitlab, merge request gitlab, ramas gitlab, auditoria de pipelines, lista proyectos gitlab, imagenes de registro, issues gitlab, listar pipelines, ver jobs, ramas protegidas, plantilla de issue gitlab."
---

# MAIS+ GitLab Actions Helper v2.0

> GitLab API v4 contra cualquier instancia (gitlab.com o self-managed).
> Host, token y proyecto por defecto se configuran; nada va fijo en el codigo.
> El script es de solo lectura. Las escrituras se hacen por API con confirmacion del usuario.

---

## IA-First Contract

**Inputs**:
- `command`: pipelines | view | jobs | branches | mrs | mr | issues | projects | registry | tags | groups | token
- `project`: path (`<group>/<project>`) o ID numerico
- `options`: segun comando (pipeline ID, MR IID, state, limit, search, registry repo ID)

**Constraints**:
- Configuracion: variables de entorno o bloque `secrets.gitlab` de `.claude/settings.local.json` (el entorno gana)
- NEVER commit `settings.local.json`
- Proyecto por defecto: `GITLAB_PROJECT` / `secrets.gitlab.default_project`; si no hay, se detecta del remote git que apunte al host configurado; si tampoco, el comando falla con `GL-CONFIG`

**Outputs**: listado en texto por stdout; errores por stderr con codigo; exit code 0/1.

**Quality Gates**:
- [ ] `gitlab-actions.js token` responde `[OK]`
- [ ] Comando termina con exit code 0

**Error Codes**:

| Codigo | Descripcion | Accion |
|--------|-------------|--------|
| `GL-CONFIG` | Host invalido, falta proyecto o argumento | Revisar configuracion o argumentos |
| `GL-NO-TOKEN` | Token no encontrado | Definir `GITLAB_TOKEN` o `secrets.gitlab.access_token` |
| `GL-API-401` | Token invalido o expirado | Regenerar el token |
| `GL-API-403` | Scope insuficiente | Ver scopes en `references/api-reference.md` |
| `GL-API-404` | Proyecto o recurso no encontrado | Verificar path o ID numerico |
| `GL-NETWORK` | Timeout (15 s) o conexion cortada a mitad de respuesta | Reintentar; verificar red/VPN hacia el host |
| `GL-PAGINATION` | Mas de 50 paginas (5000 elementos) en un listado completo | Acotar la consulta |

---

## Setup

### Opcion A: settings.local.json (gitignored)

```json
{
  "secrets": {
    "gitlab": {
      "host": "gitlab.com",
      "access_token": "<your-token>",
      "default_project": "<group>/<project>"
    }
  }
}
```

### Opcion B: variables de entorno

```bash
export GITLAB_HOST="gitlab.com"          # opcional, por defecto gitlab.com
export GITLAB_TOKEN="<your-token>"
export GITLAB_PROJECT="<group>/<project>"  # opcional
```

`host` es solo el nombre de host (con puerto opcional), sin `https://` ni ruta.
Scope minimo del token para este script: `read_api`.

---

## Comandos

```bash
GL="node .claude/core/scripts/gitlab/gitlab-actions.js"

$GL pipelines [project] [n]          # ultimas n pipelines (10 por defecto)
$GL view <project> <pipeline-id>     # detalle de una pipeline
$GL jobs <project> <pipeline-id>     # jobs de una pipeline
$GL branches [project]               # [P] = rama protegida
$GL mrs [project] [state]            # opened (default) | merged | closed
$GL mr <project> <iid>
$GL issues [project] [state]         # opened (default) | closed
$GL projects [search]
$GL groups
$GL registry [project]
$GL tags <project> <registry-repo-id>
$GL token                            # verifica que hay token (no lo muestra)
$GL                                  # ayuda
```

Indicadores: `[OK]` `[FAIL]` `[RUN]` `[MAN]` `[PEND]` `[CANC]` `[SKIP]`.

---

## MUST DO

- ALWAYS verificar token antes de una serie de llamadas: `gitlab-actions.js token`
- ALWAYS usar el Issue Template al preparar un ticket (`references/issue-template.md`)
- ALWAYS seguir la convencion de boards y labels del equipo si existe (`references/project-defaults.md`)
- ALWAYS pedir confirmacion explicita del usuario antes de cualquier escritura por API

## MUST NOT DO

- NEVER commit settings.local.json
- NEVER mostrar el token en logs, chat o salida (SEC-TOKEN-001)
- NEVER asumir IDs de proyecto: resolverlos con `projects [search]`
- NEVER eliminar imagenes de registry o ramas, ni disparar pipelines en ramas protegidas, sin confirmacion explicita

---

## Related Files

| Fichero | Proposito |
|---------|-----------|
| `.claude/core/scripts/gitlab/gitlab-actions.js` | Script principal (solo lectura) |
| `.claude/core/test/gitlab/gitlab-actions.test.js` | Tests (sin red) |
| `.claude/core/playBooks/gitlab.md` | Playbook operacional |
| `.claude/settings.template.json` | Plantilla del bloque `secrets.gitlab` |
| `references/project-defaults.md` | Convencion de boards, labels y milestones |
| `references/issue-template.md` | Plantilla estandar de tickets |
| `references/api-reference.md` | API JS, scopes y endpoints de escritura |
| `references/usage-examples.md` | Ejemplos por caso |

---

*mais-gitlab-actions v2.0 | MAIS+ Framework | GitLab API v4*
