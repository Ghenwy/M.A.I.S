# Usage Examples — mais-gitlab-actions

## Ejemplo 1: Inspeccionar Pipeline Fallido

```bash
# 1. Listar pipelines recientes
node .claude/core/scripts/gitlab/gitlab-actions.js pipelines cloudmanager/cmgateway 10

# 2. Ver detalles del fallido
node .claude/core/scripts/gitlab/gitlab-actions.js view cloudmanager/cmgateway <pipeline-id>

# 3. Ver jobs para identificar stage fallido
node .claude/core/scripts/gitlab/gitlab-actions.js jobs cloudmanager/cmgateway <pipeline-id>

# 4. Obtener trace del job via API
TOKEN="<your-glpat-token>"
curl -s -H "PRIVATE-TOKEN: $TOKEN" \
  "https://gitlab.nexica.com/api/v4/projects/270/jobs/<job-id>/trace"
```

---

## Ejemplo 2: Inspeccionar Registry

```bash
# 1. Listar repos del registry
node .claude/core/scripts/gitlab/gitlab-actions.js registry cloudmanager/cmgateway

# 2. Listar tags disponibles
node .claude/core/scripts/gitlab/gitlab-actions.js tags cloudmanager/cmgateway 62

# 3. Pull imagen especifica
docker login gitlab.nexica.com -u regcred -p <your-glpat-token>
docker pull gitlab.nexica.com/cloudmanager/cmgateway:<tag>
```

---

## Ejemplo 3: Explorar Proyectos por Dominio

```bash
# Proyectos IA
node .claude/core/scripts/gitlab/gitlab-actions.js projects ia-stuff

# Proyectos Java
node .claude/core/scripts/gitlab/gitlab-actions.js projects java

# Grupos disponibles
node .claude/core/scripts/gitlab/gitlab-actions.js groups
```

---

## Ejemplo 4: Auditar Branch Protection

```bash
# Verificar proteccion de ramas en un proyecto
node .claude/core/scripts/gitlab/gitlab-actions.js branches cloudmanager/cmgateway
# [P] = rama protegida

# Multiples proyectos
for project in cloudmanager/cmgateway cloudmanager/test-group/e2e-cloud-manager; do
  echo "=== $project ==="
  node .claude/core/scripts/gitlab/gitlab-actions.js branches $project
done
```

---

*mais-gitlab-actions v1.0 - MAIS+ Framework*
