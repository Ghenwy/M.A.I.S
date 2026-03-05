# Domain Pack: Ops & Docs — MAIS+ v2.1

## SRE: SLO/SLI Definition
- SLI: metrica medible (latencia p99, error rate, availability)
- SLO: target del SLI (ej: p99 latencia <200ms en 99.9% del tiempo)
- Error Budget: 1 - SLO. Consumo >50% en 30d -> freeze features, focus reliability
- SLA: contrato externo basado en SLO con penalizacion definida

## Deployment Protocol
- No deploy sin rollback plan documentado (AP-OPS-001 critical)
- Rollback plan: comando exacto, responsable, tiempo maximo de decision (15min)
- Blue-green o canary para cambios criticos: porcentaje de trafico, metricas de exito
- Feature flags para cambios de alto riesgo: gradual rollout + kill switch

## Runbook Structure (Obligatorio)
- Titulo + trigger condition (cuando ejecutar este runbook)
- Prerequisites: accesos, herramientas, contexto necesario
- Steps: STEP-NNN + comando ejecutable verificado + resultado esperado + on_failure
- Verification: comandos para confirmar estado correcto
- Escalation: a quien escalar si runbook falla

## Incident Management
- Severity: P0 (site down), P1 (degradacion critica), P2 (degradacion menor), P3 (cosmetic)
- P0/P1: declarar incident channel inmediatamente, update cada 15min
- Incident report: root cause analysis OBLIGATORIO (AP-OPS-004 major)
- Post-mortem: dentro de 48h para P0, 5 dias para P1

## Conventional Commits (OBLIGATORIO en todos los commits)
feat: nueva funcionalidad | fix: bug fix | chore: maintenance
refactor: restructura sin cambio funcional | test: tests | docs: documentacion
- Breaking changes: ! despues del tipo (feat!:) + BREAKING CHANGE en footer
- Scope: feat(auth): / fix(api): / chore(deps):

## CHANGELOG
- Generar antes de cada release: node .claude/core/scripts/changelog/generate.js
- CHANGELOG.md vacio en releases: PROHIBIDO (AP-OPS-005 minor)
- Incluir migration notes para breaking changes

## Kubernetes/Docker Health
- Liveness probe: /health — responde mientras el proceso esta vivo
- Readiness probe: /ready — responde cuando puede recibir trafico
- Startup probe: para apps con init lento (>30s)
- Resource limits: siempre definir requests y limits en pods

---
*MAIS+ Framework v2.1 | Domain Pack: Ops & Docs*
