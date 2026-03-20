# GAP Workarounds — mais-prod-ready

14 GAPs activos en el pipeline. Cobertura actual: ~68% (sin GAPs), ~82% (P0 cerrados), ~96% (todos cerrados).
Restante 4%: red team humano periodico + formal verification para logica critica.

Leer esta referencia antes de ejecutar cualquier fase marcada "GAP activo" en SKILL.md.

---

## Table of Contents

| GAP | Fase | Prioridad | Seccion |
|-----|------|-----------|---------|
| GAP-A | F12 Performance | P1 | Load Testing (k6/Artillery) |
| GAP-B | F12 Enterprise | P1 | Chaos Engineering |
| GAP-C | F9 DAST | P0 | ZAP no integrado en CI |
| GAP-D | F10 Business Logic | P1 | BLS checklist + race conditions |
| GAP-E | F-1 Shift-Left | P0 | STRIDE threat model template |
| GAP-F | F4 Supply Chain | P1 | SBOM generation (cdxgen/syft) |
| GAP-G | F3 Secret History | P0 | gitleaks/trufflehog en CI |
| GAP-H | F7 Contract | P1 | Pact/CDC testing |
| GAP-I | F8 Auth Matrix | P0 | Authorization matrix script |
| GAP-J | F14 Env Parity | P1 | environment-diff.js |
| GAP-K | F15/F16 Release | P1 | Rollback drill periodico |
| GAP-L | F16 Post-Deploy | P1 | Canary metric analysis |
| GAP-M | F17 Observability | P1 | Alert coverage matrix |
| GAP-N | F17 Observability | P2 | DORA metrics tracking |

> P0 GAPs (C, E, G, I): deben resolverse O declararse RUNNABILITY_GAP para scope Prod.
> P1/P2 GAPs: documentar como riesgo aceptado en PARTIAL_GAP_AWARE si no resueltos.

---

## GAP-A — Load Testing (k6/Artillery skill faltante)

| Campo | Valor |
|-------|-------|
| Fase | F12 Performance |
| Prioridad | P1 |
| Tool target | k6 |
| Agente | `mais_back_master` |

**Workaround disponible hoy**:
```bash
# Verificar si k6 esta instalado
which k6 || npm install -g k6

# Run basico con k6
k6 run --vus=50 --duration=5m performance/load-test.js \
  --out json=.claude/Framework/temp/k6-results.json

# Alternativa Artillery (npm, sin instalacion global):
npx artillery run performance/load-test.yml \
  --output .claude/Framework/temp/artillery-results.json
npx artillery report .claude/Framework/temp/artillery-results.json

# Si no existe script de load test — crear template basico:
cat > .claude/Framework/temp/basic-load-test.js << 'EOF'
import http from 'k6/http';
import { sleep, check } from 'k6';
export const options = { vus: 10, duration: '30s' };
export default function () {
  const res = http.get('http://localhost:3000/health');
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(1);
}
EOF
```
**Accion de cierre**: crear skill `mais-load-testing` con k6 + Artillery + SLO analysis.

---

## GAP-B — Chaos Engineering

| Campo | Valor |
|-------|-------|
| Fase | F12 Performance / Enterprise |
| Prioridad | P1 |
| Tools target | Chaos Monkey / Litmus / Gremlin |
| Agente | `mais_back_master` |

**Workaround disponible hoy**:
```bash
# Simulacion manual de fallos (sin Chaos Monkey):
# 1. Kill de dependencia critica y verificar graceful degradation
pkill -f "redis-server" && sleep 5 && redis-server --daemonize yes

# 2. Simular network partition con tc (Linux):
sudo tc qdisc add dev lo root netem delay 200ms loss 10%
# Ejecutar tests / verificar comportamiento
sudo tc qdisc del dev lo root  # Restaurar

# 3. Verificar SIGTERM handling:
kill -TERM $(pgrep -f "node server.js")
# Verificar que el proceso drena connections antes de salir
```
**Accion de cierre**: integrar Litmus para Kubernetes o Gremlin para infra cloud.

---

## GAP-C — DAST (ZAP no integrado en CI)

| Campo | Valor |
|-------|-------|
| Fase | F9 DAST |
| Prioridad | P0 |
| Tool target | OWASP ZAP |
| Agente | `mais_sec_two` |

**Workaround disponible hoy**:
```bash
# Opcion 1: ZAP via Docker (si Docker disponible)
docker run --rm -v $(pwd):/zap/wrk/:rw \
  -t ghcr.io/zaproxy/zaproxy:stable \
  zap-full-scan.py -t http://localhost:3000 \
  -r /zap/wrk/.claude/Framework/temp/zap-report.html

# Opcion 2: Nikto (alternativa ligera, npm-free)
nikto -h http://localhost:3000 -output .claude/Framework/temp/nikto-report.txt

# Opcion 3: Si no hay herramienta — checklist manual OWASP Top 10:
# A01: verificar 403/401 en rutas sin auth
# A02: verificar HTTPS, TLS config
# A03: injection — probar con payloads en cada input
# A05: headers de seguridad (usar F2 + checkSecurityHeaders)
# A07: verificar JWT validation
```

Declarar RUNNABILITY_GAP con justificacion si Docker no disponible.
**Accion de cierre**: integrar ZAP en GitHub Actions como job independiente.

---

## GAP-D — Business Logic Security

| Campo | Valor |
|-------|-------|
| Fase | F10 Business Logic |
| Prioridad | P1 |
| Tool target | checklist + tests dirigidos |
| Agente | `mais_sec_one` |

**Checklist manual obligatorio** (firmar para cada release):

```
[ ] Workflow bypass: verificar que no se puede llegar al paso final de un flujo sin pasar por los anteriores
[ ] IDOR: verificar que /api/resource/:id solo devuelve recursos del usuario autenticado
[ ] Mass assignment: verificar que endpoints PUT/PATCH ignoran campos no permitidos (role, admin, ownerId)
[ ] Race conditions TOCTOU: verificar operaciones criticas (pagos, reservas, stock) con tests concurrentes
[ ] Negative values: verificar que cantidades, precios, indices no aceptan valores negativos
[ ] Replay attacks: verificar que tokens/nonces de un solo uso no son reutilizables
[ ] State machine: verificar que transiciones de estado invalidas son rechazadas (ej: cancelar un pedido ya enviado)
```

Tests concurrentes para race conditions:
```bash
# Simular concurrencia con curl paralelo:
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/purchase \
    -H "Authorization: Bearer $TOKEN" \
    -d '{"item_id": 1, "qty": 1}' &
done
wait
# Verificar que solo una compra fue procesada (o que el stock no quedo negativo)
```
**Accion de cierre**: crear suite de tests de seguridad de logica de negocio para cada dominio.

---

## GAP-E — Threat Modeling STRIDE (sin template ni protocolo)

| Campo | Valor |
|-------|-------|
| Fase | F-1 Shift-Left |
| Prioridad | P0 |
| Tool target | threat-model.md template |
| Agente | `mais_security_master` |

**Template manual** — crear `.claude/Framework/temp/threat-model.md`:

```markdown
# Threat Model — [Project Name]
Date: [ISO date] | Author: mais_security_master | Status: DRAFT/SIGNED

## Attack Surface
| Entrypoint | Description | Trust Level |
|------------|-------------|-------------|
| /api/auth  | Authentication endpoint | Untrusted (public) |
| /api/admin | Admin operations | Authenticated admin |

## Trust Boundaries
- Internet -> Load Balancer -> App servers (boundary: TLS + WAF)
- App servers -> Database (boundary: network ACL + credentials)

## STRIDE Analysis
| Component | Threat Type | Description | Mitigation | Risk |
|-----------|-------------|-------------|------------|------|
| Auth endpoint | Spoofing | Credential stuffing | Rate limiting + MFA | HIGH |
| API tokens | Tampering | JWT manipulation | RS256 + short expiry | HIGH |
| User actions | Repudiation | Deny actions performed | Structured audit log | MEDIUM |
| DB | InfoDisclosure | SQL injection data leak | Parameterized queries | CRITICAL |
| Auth service | DoS | Flood login endpoint | Rate limit + CAPTCHA | HIGH |
| Admin API | Elevation | Bypass role checks | AuthMatrix test F8 | CRITICAL |

## Accepted Risks
[Listar riesgos documentados y aceptados explicitamente por el equipo]

## Sign-off
- [ ] Security: mais_security_master
- [ ] Engineering lead
- [ ] Product owner (para riesgos de negocio)
```
**Accion de cierre**: crear script `threat-model-generator.js` + template en `.claude/templates/`.

---

## GAP-F — SBOM Generation

| Campo | Valor |
|-------|-------|
| Fase | F4 Supply Chain |
| Prioridad | P1 |
| Tools target | cdxgen / syft |
| Agente | `mais_sec_two` |

**Workaround disponible hoy**:
```bash
# license-checker (npm) — inventario de licencias
npx license-checker --json > .claude/Framework/temp/licenses.json
npx license-checker --summary

# Para SBOM CycloneDX (si cdxgen disponible):
npx @cyclonedx/cdxgen -o .claude/Framework/temp/sbom.json

# Para syft (si instalado):
syft . -o cyclonedx-json > .claude/Framework/temp/sbom-syft.json

# Alternativa basica: listar todos los packages con versiones
npm list --all --json > .claude/Framework/temp/npm-tree.json 2>/dev/null
```
**Accion de cierre**: integrar cdxgen como step en GitHub Actions.

---

## GAP-G — Secret History Scan

| Campo | Valor |
|-------|-------|
| Fase | F3 Secret History |
| Prioridad | P0 |
| Tools target | gitleaks / trufflehog |
| Agente | `mais_sec_worker_one` |

**Workaround disponible hoy**:
```bash
# gitleaks (si instalado — preferido):
gitleaks detect --source=. --report-format=json \
  --report-path=.claude/Framework/temp/gitleaks-report.json \
  --no-git  # scan current state
gitleaks detect --source=. --log-opts="--all" \
  --report-format=json \
  --report-path=.claude/Framework/temp/gitleaks-history.json  # full history

# trufflehog (si instalado):
trufflehog filesystem --directory=. \
  --json > .claude/Framework/temp/trufflehog-report.json

# Fallback manual (grep en git history):
git log --all -p | grep -E "(AKIA[0-9A-Z]{16}|ghp_[a-zA-Z0-9]{36}|-----BEGIN.*PRIVATE KEY)" \
  | head -20
git log --all -p --follow -- "*.env" | grep "^+" | grep -v "^+++" | head -30
```

Si se encuentra un secret en historial: STOP. Rotar credencial inmediatamente antes de continuar.
**Accion de cierre**: integrar gitleaks como pre-commit hook y GitHub Actions step.

---

## GAP-H — Pact/CDC Contract Testing

| Campo | Valor |
|-------|-------|
| Fase | F7 Contract Testing |
| Prioridad | P1 |
| Tool target | pact.io |
| Agente | `mais_back_two` |

**Workaround disponible hoy**:
```bash
# OpenAPI diff para detectar breaking changes:
# Prerequisito: spec anterior en git o en archivo
git show HEAD~1:openapi.json > .claude/Framework/temp/old-spec.json
npx @openapitools/openapi-diff .claude/Framework/temp/old-spec.json openapi.json \
  --fail-on-incompatible

# Si no hay Pact ni OpenAPI spec: verificacion manual de consumers
# 1. Listar todos los consumers de este servicio
# 2. Verificar que cada cambio de contrato es backward compatible
# 3. Si breaking change: version bump + notificacion a consumers + migration guide
```
**Accion de cierre**: integrar Pact.io con Pact Broker para consumer-driven contract testing.

---

## GAP-I — Authorization Matrix (rol x endpoint)

| Campo | Valor |
|-------|-------|
| Fase | F8 Auth Matrix |
| Prioridad | P0 |
| Tool target | script custom |
| Agente | `mais_sec_one` |

**Checklist de auth matrix manual** — rellenar para cada release:

```
Roles del sistema: [admin / user / guest / service / ...]
Endpoints a verificar: [listar todos los endpoints de la API]

Por cada combinacion (rol x endpoint):
[ ] admin + GET /api/admin/users     -> 200 OK        (esperado: acceso)
[ ] user  + GET /api/admin/users     -> 403 Forbidden (esperado: denegado)
[ ] guest + GET /api/admin/users     -> 401 Unauthorized (esperado: sin auth)
...
```

Script de verificacion basico:
```bash
# Verificar que un endpoint protegido rechaza sin token:
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/admin/users
# Debe devolver 401

# Verificar que un rol sin permisos recibe 403:
USER_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -d '{"email":"user@test.com","password":"test"}' | jq -r .token)
curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer $USER_TOKEN" \
  http://localhost:3000/api/admin/users
# Debe devolver 403
```
**Accion de cierre**: crear script `auth-matrix-runner.js` que ejecute la matrix automaticamente.

---

## GAP-J — Environment Parity

| Campo | Valor |
|-------|-------|
| Fase | F14 Environment Parity |
| Prioridad | P1 |
| Tool target | `environment-diff.js` (no existe) |
| Agente | `mais_ops_docs_one` |

**Workaround manual**:
```bash
# Comparar variables de entorno (solo keys, nunca valores — SEC-TOKEN-001):
# En staging:
env | grep -E "^(DB_|REDIS_|API_|NODE_|PORT|LOG_)" | sort > /tmp/staging-env-keys.txt
# En prod (o env.production.example):
sort .env.production.example > /tmp/prod-env-keys.txt
diff /tmp/staging-env-keys.txt /tmp/prod-env-keys.txt

# Verificar runtime versions:
node --version  # debe coincidir en staging y prod
cat .nvmrc 2>/dev/null
cat .node-version 2>/dev/null

# Feature flags activos (verificar que no hay flags stale en prod):
grep -rn "featureFlag\|feature_flag\|isEnabled\|FEATURE_" src/ | grep -v "test" | wc -l
```
**Accion de cierre**: crear `environment-diff.js` que conecte a staging y prod APIs para comparar config.

---

## GAP-K — Rollback Drill Periodico

| Campo | Valor |
|-------|-------|
| Fase | F15/F16 Release/Post-Deploy |
| Prioridad | P1 |
| Tool target | runbook exercise |
| Agente | `mais_ops_docs_master` |

**Workaround**: documentar el procedimiento de rollback y ejercerlo manualmente antes de cada release mayor.

```markdown
# Rollback Procedure — [Service Name]

## Verificar version anterior disponible
git log --oneline -5  # identificar SHA del commit anterior
docker images | grep <service>  # verificar imagen anterior disponible

## Ejecutar rollback
# Kubernetes:
kubectl rollout undo deployment/<service>
kubectl rollout status deployment/<service>

# Docker Compose:
docker-compose up -d --scale service=0
docker tag <image>:<previous-tag> <image>:latest
docker-compose up -d

## Verificar rollback exitoso
curl http://localhost:3000/health  # debe responder 200
# Ejecutar smoke suite
```
**Accion de cierre**: automatizar rollback drill mensual como GitHub Actions scheduled workflow.

---

## GAP-L — Canary Automated Metric Analysis

| Campo | Valor |
|-------|-------|
| Fase | F16 Post-Deploy |
| Prioridad | P1 |
| Tool target | custom analyzer |
| Agente | `mais_ops_docs_one` |

**Workaround**: canary manual con observacion humana durante 15 minutos.

Metricas a comparar (canary vs baseline):
- Error rate: `(errors_canary / requests_canary) vs (errors_baseline / requests_baseline)`
- P95 latencia: `p95_canary vs p95_baseline` — BLOCK si >20% peor
- CPU/Memory: `cpu_canary vs cpu_baseline` — alerta si >30% peor

Auto-rollback trigger: si error_rate_canary > 2x error_rate_baseline durante 5min consecutivos.
**Accion de cierre**: integrar Flagger o Argo Rollouts para canary automatico.

---

## GAP-M — Alert Coverage Matrix (SLO -> alert -> runbook)

| Campo | Valor |
|-------|-------|
| Fase | F17 Observability |
| Prioridad | P1 |
| Tool target | custom script |
| Agente | `mais_ops_docs_one` |

**Workaround — verificacion manual**:
```bash
# Listar todos los SLOs definidos
grep -rn "SLO\|slo_target\|error_budget" infrastructure/ monitoring/ --include="*.yaml" --include="*.json"

# Verificar que cada SLO tiene exactamente 1 alert + 1 runbook asociado
# Crear tabla:
# SLO | Alert Name | Runbook URL | Status
# API latency P95 < 200ms | api-latency-alert | runbook/api-latency.md | [OK/MISSING]
```
**Accion de cierre**: crear script que valide la matrix SLO-alert-runbook automaticamente.

---

## GAP-N — DORA Metrics Tracking

| Campo | Valor |
|-------|-------|
| Fase | F17 Observability |
| Prioridad | P2 |
| Tool target | custom dashboard |
| Agente | `mais_ops_docs_master` |

**Workaround — calculo manual**:
```bash
# Deployment Frequency (deploys en los ultimos 30 dias):
git log --oneline --after="30 days ago" | grep -i "deploy\|release\|prod" | wc -l

# Lead Time (tiempo desde primer commit hasta deploy en prod):
# Manual: revisar fecha del primer commit del feature vs fecha del merge a main

# Change Failure Rate (% de deploys que causaron incidente):
# Manual: (N incidentes en 30 dias) / (N deploys en 30 dias) * 100

# MTTR (tiempo medio de recovery):
# Manual: suma(tiempo_recovery_por_incidente) / N_incidentes
```

Baseline objetivo (DORA Elite):
- Deployment Frequency: multiple veces/dia
- Lead Time: < 1 hora
- Change Failure Rate: < 5%
- MTTR: < 1 hora

**Accion de cierre**: integrar DORA dashboard con `mais-github-actions` skill para calculo automatico.

---

## Estado de GAPs

| ID | Prioridad | Tool faltante | Workaround disponible | Accion de cierre |
|----|-----------|--------------|----------------------|-----------------|
| GAP-A | P1 | k6 skill | Artillery / k6 manual | Skill mais-load-testing |
| GAP-B | P1 | Chaos Monkey | tc + manual kill | Litmus/Gremlin integration |
| GAP-C | P0 | ZAP en CI | Docker run / Nikto | GitHub Actions job |
| GAP-D | P1 | Automated BLS | Checklist manual | Test suite por dominio |
| GAP-E | P0 | STRIDE template | Template manual arriba | threat-model-generator.js |
| GAP-F | P1 | cdxgen/syft | license-checker | cdxgen en CI |
| GAP-G | P0 | gitleaks en CI | gitleaks/trufflehog manual | Pre-commit hook + CI |
| GAP-H | P1 | Pact.io | openapi-diff | Pact Broker integration |
| GAP-I | P0 | auth-matrix script | Checklist manual | auth-matrix-runner.js |
| GAP-J | P1 | environment-diff.js | Manual diff | environment-diff.js |
| GAP-K | P1 | Rollback drill auto | Manual runbook | Scheduled workflow |
| GAP-L | P1 | Canary analyzer | Manual 15min | Flagger/Argo Rollouts |
| GAP-M | P1 | Alert matrix script | Manual verificacion | SLO-alert validator |
| GAP-N | P2 | DORA dashboard | Calculo manual | mais-github-actions |

---
*GAP Workarounds | mais-prod-ready v1.0 | MAIS+ Framework v10.3.2 | 2026-03-20*
