# Ops & Docs Anti-Patterns — MAIS+ v2.1

## AP-OPS-001: Deploy sin rollback plan documentado
**Severity**: critical
**Description**: Desplegar cambios sin rollback plan documentado y verificado significa que cuando algo falla (siempre ocurre), el equipo improvisa bajo presion, aumentando el MTTR y el impacto.
**Bad example**:
```
# PR description
Deploy new payment flow
```
**Good example**:
```
# PR description
Deploy new payment flow
Rollback plan:
  1. git revert HEAD && git push
  2. kubectl rollout undo deployment/payment-service
  3. Verificar: curl /health retorna 200
  4. Notificar en #incidents channel
  Decision deadline: 15min post-deploy
```
**Detection**: PRs a main/production sin seccion "Rollback plan" en la descripcion
**Action**: critical — PR bloqueado hasta que rollback plan este documentado

## AP-OPS-002: Runbook sin commands ejecutables verificados
**Severity**: major
**Description**: Runbooks con pasos como "restart the service" sin el comando exacto son inutil bajo presion. Durante un incident, el operador no tiene tiempo para googlear el comando correcto.
**Bad example**:
```markdown
## Step 3: Restart the application
Restart the service to clear the issue.
```
**Good example**:
```markdown
## STEP-003: Restart application service
Command: `kubectl rollout restart deployment/myapp -n production`
Expected: deployment restarted, `kubectl rollout status` retorna "successfully rolled out"
on_failure: Check pod logs: `kubectl logs -l app=myapp --tail=50 -n production`
```
**Detection**: revision manual de runbooks en .claude/core/playBooks/ y docs/
**Action**: major — runbooks sin comandos verificados marcados como DRAFT

## AP-OPS-003: SLO sin error budget definido
**Severity**: major
**Description**: Definir un SLO sin su error budget correspondiente hace imposible tomar decisiones basadas en datos sobre cuando priorizar reliability vs features.
**Bad example**:
```yaml
# slo.yaml
availability_target: 99.9%
# Sin error budget, sin burn rate alerts
```
**Good example**:
```yaml
# slo.yaml
availability_target: 99.9%
error_budget: 0.1% # = 43.8 min/month
burn_rate_alerts:
  - threshold: 14.4x # consume budget en 1h -> page immediately
  - threshold: 6x    # consume budget en 6h -> ticket immediately
```
**Detection**: revision de slo.yaml / monitoring config sin error_budget fields
**Action**: major — SLO incompleto = metrica sin valor operacional

## AP-OPS-004: Incident report sin root cause analysis
**Severity**: major
**Description**: Incident reports sin RCA (root cause analysis) resultan en recurrencia del mismo incidente. Sin entender la causa raiz, solo se tratan los sintomas.
**Bad example**:
```markdown
# Incident 2026-03-01
Duration: 45 min
Resolution: Restarted the service and it came back up.
```
**Good example**:
```markdown
# Incident 2026-03-01
Duration: 45 min
Timeline: [detallado por minuto]
Root Cause: Memory leak en connection pool por upgrade de driver sin configuracion correcta del pool.
Contributing Factors: Falta de alertas en memory usage, no habia test de leak en pipeline
Action Items:
  - Add memory alert (threshold 80%) [due: 2026-03-08] [owner: @team]
  - Add connection pool leak test to CI [due: 2026-03-15] [owner: @qa]
```
**Detection**: incident reports en docs/ sin seccion "Root Cause" o "RCA"
**Action**: major — incident no cerrado hasta que RCA este documentado

## AP-OPS-005: CHANGELOG vacio en releases
**Severity**: minor
**Description**: Releases sin CHANGELOG dificultan el tracking de cambios para QA, auditorias, y comunicacion con stakeholders. Los usuarios no saben que cambia entre versiones.
**Bad example**:
```markdown
# CHANGELOG
## v1.5.0 (2026-03-01)
- Various improvements and bug fixes
```
**Good example**:
```markdown
## v1.5.0 (2026-03-01)
### Features
- feat(auth): add OAuth2 Google login (#45)
### Bug Fixes
- fix(api): resolve race condition in order processing (#52)
### Performance
- perf(db): add index on orders.created_at reducing query time 80% (#50)
```
**Detection**: `grep -A2 "## v" CHANGELOG.md | grep "Various improvements\|misc\|minor"`
**Action**: minor — advisory, mejorar en siguiente release

---
*MAIS+ Framework v2.1 | Ops & Docs Anti-Patterns*
