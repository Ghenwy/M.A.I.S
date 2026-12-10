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
- CHANGELOG.md (raiz) se escribe a mano por version (Keep a Changelog); generate.js solo da un informe de actividad
- CHANGELOG.md vacio en releases: PROHIBIDO (AP-OPS-005 minor)
- Incluir migration notes para breaking changes

## Kubernetes/Docker Health
- Liveness probe: /health — responde mientras el proceso esta vivo
- Readiness probe: /ready — responde cuando puede recibir trafico
- Startup probe: para apps con init lento (>30s)
- Resource limits: siempre definir requests y limits en pods

## Error Budget Enforcement
- Error budget = 1 - SLO (ej: SLO 99.9% -> budget 0.1% = ~43min/month)
- Budget <20% remaining: freeze non-critical features, focus on reliability
- Budget consumed >50% in 30 days: escalate to mais_ops_docs_master
- Burn rate alerts: 14.4x in 1h = P0 (page), 6x in 6h = P1 (alert)
- Budget exhausted: full feature freeze until budget replenishes next window

## Change Risk Score
- Formula: (blast_radius * 0.4) + (rollback_complexity * 0.4) + (frequency * 0.2)
- blast_radius: 1-10 (1=single service, 10=all services + data)
- rollback_complexity: 1-10 (1=revert deploy, 10=irreversible data migration)
- frequency: 1-10 (1=first deploy, 10=high-traffic peak)
- Score >7: Master approval required. Score >9: mais_cto + 30min post-deploy watch

## Runbook Quality Gate
- All commands: bash -n validated (syntax check). No untested commands in runbooks
- Dry-run flag: every destructive command must support --dry-run
- Verification step after every action: explicit check that action succeeded
- Unverified >90 days: auto-mark DRAFT until re-verified (AP-OPS-002 enforcement)
- Playbook review cadence: monthly for P0 runbooks, quarterly for P1/P2

## Documentation Freshness SLA
- P0 runbooks (production outage): verified monthly
- P1 runbooks (degradation): verified quarterly
- Architecture docs: updated on any schema/contract change
- API docs (OpenAPI): auto-generated, no manual edits
- CHANGELOG: generated before every release commit

## On-Call Management
- Rotation: weekly, documented in team calendar
- Escalation path: on-call -> domain Diamond -> domain Master -> mais_cto
- P0 response: acknowledge within 5min, update every 15min
- Handoff: written summary at rotation end, include active incidents and known risks

---
*MAIS+ Framework v2.1 | Domain Pack: Ops & Docs*
