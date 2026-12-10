# Usage Examples — mais-gitlab-actions

## Ejemplo 1: Inspeccionar Pipeline Fallido

```bash
# 1. Listar pipelines recientes
node .claude/core/scripts/gitlab/gitlab-actions.js pipelines <group>/<project> 10

# 2. Ver detalles del fallido
node .claude/core/scripts/gitlab/gitlab-actions.js view <group>/<project> <pipeline-id>

# 3. Ver jobs para identificar stage fallido
node .claude/core/scripts/gitlab/gitlab-actions.js jobs <group>/<project> <pipeline-id>

# 4. Obtener trace del job via API
# (GITLAB_TOKEN ya exportado en el entorno; no lo escribas en el comando)
curl -s --max-time 15 -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
  "https://<gitlab-host>/api/v4/projects/<project-id>/jobs/<job-id>/trace"
```

---

## Ejemplo 2: Inspeccionar Registry

```bash
# 1. Listar repos del registry
node .claude/core/scripts/gitlab/gitlab-actions.js registry <group>/<project>

# 2. Listar tags disponibles
node .claude/core/scripts/gitlab/gitlab-actions.js tags <group>/<project> <repo-id>

# 3. Pull imagen especifica
printf '%s' "$GITLAB_TOKEN" | docker login <registry-host> -u <username> --password-stdin
docker pull <registry-host>/<group>/<project>:<tag>
```

---

## Ejemplo 3: Explorar Proyectos

```bash
# Proyectos cuyo nombre o path contiene un texto
node .claude/core/scripts/gitlab/gitlab-actions.js projects <search>

# Grupos disponibles
node .claude/core/scripts/gitlab/gitlab-actions.js groups
```

---

## Ejemplo 4: Auditar Branch Protection

```bash
# Verificar proteccion de ramas en un proyecto
node .claude/core/scripts/gitlab/gitlab-actions.js branches <group>/<project>
# [P] = rama protegida

# Multiples proyectos
for project in <group>/<project> <group>/<other-project>; do
  echo "=== $project ==="
  node .claude/core/scripts/gitlab/gitlab-actions.js branches $project
done
```

---

*mais-gitlab-actions v2.0 - MAIS+ Framework*
