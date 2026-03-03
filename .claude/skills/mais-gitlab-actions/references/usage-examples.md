# Usage Examples — mais-gitlab-actions

## Ejemplo 1: Inspeccionar Pipeline Fallido

```bash
# 1. Listar pipelines recientes
node .claude/core/scripts/gitlab/gitlab-actions.js pipelines exampleapp/cmgateway 10

# 2. Ver detalles del fallido
node .claude/core/scripts/gitlab/gitlab-actions.js view exampleapp/cmgateway <pipeline-id>

# 3. Ver jobs para identificar stage fallido
node .claude/core/scripts/gitlab/gitlab-actions.js jobs exampleapp/cmgateway <pipeline-id>

# 4. Obtener trace del job via API
TOKEN="<your-glpat-token>"
curl -s -H "PRIVATE-TOKEN: $TOKEN" \
  "https://gitlab.example.com/api/v4/projects/270/jobs/<job-id>/trace"
```

---

## Ejemplo 2: Inspeccionar Registry

```bash
# 1. Listar repos del registry
node .claude/core/scripts/gitlab/gitlab-actions.js registry exampleapp/cmgateway

# 2. Listar tags disponibles
node .claude/core/scripts/gitlab/gitlab-actions.js tags exampleapp/cmgateway 62

# 3. Pull imagen especifica
docker login gitlab.example.com -u regcred -p <your-glpat-token>
docker pull gitlab.example.com/exampleapp/cmgateway:<tag>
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
node .claude/core/scripts/gitlab/gitlab-actions.js branches exampleapp/cmgateway
# [P] = rama protegida

# Multiples proyectos
for project in exampleapp/cmgateway exampleapp/test-group/e2e-example-app; do
  echo "=== $project ==="
  node .claude/core/scripts/gitlab/gitlab-actions.js branches $project
done
```

---

*mais-gitlab-actions v1.0 - MAIS+ Framework*
