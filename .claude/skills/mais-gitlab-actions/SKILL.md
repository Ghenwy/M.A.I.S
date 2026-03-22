---
name: mais-gitlab-actions
description: "GitLab Helper for full API operations via GitLab API v4 (gitlab.example.com). Full write access: trigger pipelines, create/close issues, create MRs, manage branches, push to registry, manage runners. Read access: list pipelines/jobs, branches, MRs, issues, registry, projects, groups. Issue template generation included. Typical cases: trigger CI/CD pipeline, create a GitLab issue, inspect registry images, browse projects, audit branch protection, create MR, monitor job status, prepare tickets with standard template. Trigger on Spanish: crea issue gitlab, pipeline de gitlab, MR de gitlab, merge request gitlab, gestiona ramas gitlab, auditoria de pipelines, lista proyectos gitlab, imagenes de registro, trigger pipeline, crear merge request, gestionar issues gitlab, listar pipelines, ver jobs, ramas protegidas."
---

# MAIS+ GitLab Actions Helper v1.1

> GitLab API v4 — gitlab.example.com.
> Token: Group Bot PAT desde `settings.local.json` (gitignored).
> Write access completo verificado (VERIFIED 2026-02-27).

---

## IA-First Contract

**Inputs**:
- `command`: pipelines | view | jobs | branches | mrs | mr | issues | projects | registry | tags | groups | token
- `project`: path (e.g., `exampleapp/cmgateway`) o ID numerico
- `options`: segun comando (pipeline ID, MR IID, state, limit, search, registry repo ID)

**Constraints**:
- Token en `settings.local.json` -> `secrets.gitlab_examplecorp.access_token`
- NEVER commit `settings.local.json`
- Proyecto por defecto: auto-detect desde `.git/config`; fallback `exampleapp/cmgateway`
- Issues: SIEMPRE en `exampleapp/management` (ID:50) salvo indicacion explicita

**Quality Gates**:
- [ ] Token configurado en settings.local.json
- [ ] API response HTTP 200 (sin timeout)
- [ ] Operacion completada sin errores

**Error Codes**:

| Codigo | Descripcion | Accion |
|--------|-------------|--------|
| `GL-NO-TOKEN` | Token no encontrado | Agregar a settings.local.json |
| `GL-API-401` | Token invalido o expirado | Regenerar PAT (expira 2026-06-20) |
| `GL-API-403` | Scope insuficiente | Verificar scopes en api-reference.md |
| `GL-API-404` | Proyecto o recurso no encontrado | Verificar path o ID numerico |
| `GL-NETWORK` | Timeout de red | Reintentar o verificar VPN/gitlab.example.com |

---

## Setup

### Token en settings.local.json

```json
{
  "secrets": {
    "gitlab_examplecorp": {
      "host": "gitlab.example.com",
      "api_base": "https://gitlab.example.com/api/v4",
      "access_token": "<your-glpat-token>",
      "token_type": "group_bot_pat",
      "expires_at": "<expiry-date>"
    }
  }
}
```

### Fallback env var

```bash
export GITLAB_TOKEN="<your-glpat-token>"
```

---

## Comandos

### Pipelines

```bash
# Listar ultimas N pipelines
node .claude/core/scripts/gitlab/gitlab-actions.js pipelines [project] [n]

# Ver detalles de pipeline
node .claude/core/scripts/gitlab/gitlab-actions.js view <project> <pipeline-id>

# Listar jobs de un pipeline
node .claude/core/scripts/gitlab/gitlab-actions.js jobs <project> <pipeline-id>
```

### Ramas

```bash
node .claude/core/scripts/gitlab/gitlab-actions.js branches [project]
# [P] = rama protegida
```

### Merge Requests

```bash
# state: opened (default) | merged | closed
node .claude/core/scripts/gitlab/gitlab-actions.js mrs [project] [state]
node .claude/core/scripts/gitlab/gitlab-actions.js mr <project> <iid>
```

### Issues

```bash
# state: opened (default) | closed
node .claude/core/scripts/gitlab/gitlab-actions.js issues [project] [state]
```

### Proyectos y Grupos

```bash
node .claude/core/scripts/gitlab/gitlab-actions.js projects [search]
node .claude/core/scripts/gitlab/gitlab-actions.js groups
```

### Registry

```bash
node .claude/core/scripts/gitlab/gitlab-actions.js registry [project]
node .claude/core/scripts/gitlab/gitlab-actions.js tags <project> <registry-repo-id>
```

### Utilidades

```bash
node .claude/core/scripts/gitlab/gitlab-actions.js token   # verificar token
node .claude/core/scripts/gitlab/gitlab-actions.js         # help
```

---

## Status Indicators

| Indicador | Significado |
|-----------|-------------|
| `[OK]` | Pipeline/job OK |
| `[FAIL]` | Pipeline/job fallido |
| `[RUN]` | En ejecucion |
| `[MAN]` | Trigger manual requerido |
| `[PEND]` | Pendiente |
| `[CANC]` | Cancelado |
| `[SKIP]` | Omitido |
| `[P]` | Rama protegida |

---

## MUST DO

- ALWAYS usar Issue Template al preparar un ticket GitLab (ver `references/issue-template.md`)
- ALWAYS crear issues en `exampleapp/management` (ID:50) salvo indicacion explicita
- ALWAYS verificar milestones y boards existentes antes de crear nuevos (ver `references/project-defaults.md`)
- ALWAYS buscar labels del board antes de crear issue: `GET /projects/50/labels?search=<NombreBoard>`
- ALWAYS asignar `Todo <NombreBoard>` y `<NombreBoard>` al crear issue en un board
- ALWAYS verificar que existen las 5 labels del patron; crearlas si faltan
- ALWAYS verificar token antes de llamadas: `gitlab-actions.js token`
- ALWAYS usar settings.local.json para el token (nunca hardcode)

## MUST NOT DO

- NEVER commit settings.local.json
- NEVER exponer el PAT en logs o output
- NEVER asumir projectId = 270 — detectar siempre del contexto
- NEVER eliminar imagenes de registry o ramas sin confirmacion explicita del usuario
- NEVER disparar pipelines en ramas protegidas sin confirmacion explicita del usuario

---

## Related Files

| Fichero | Proposito |
|---------|-----------|
| `.claude/core/scripts/gitlab/gitlab-actions.js` | Script principal |
| `.claude/core/playBooks/gitlab.md` | Playbook operacional completo |
| `.claude/settings.local.json` | Token (gitignored) |
| `.claude/settings.template.json` | Template con placeholders |
| `references/project-defaults.md` | Boards, labels, milestones, protocolo creacion |
| `references/issue-template.md` | Plantilla estandar de tickets |
| `references/api-reference.md` | API JS programatica + scopes + write ops |
| `references/usage-examples.md` | Ejemplos de uso por caso |

---

*mais-gitlab-actions v1.1 | MAIS+ Framework | GitLab API v4*
*gitlab.example.com | API v4 | GitLab 16.2.3*
