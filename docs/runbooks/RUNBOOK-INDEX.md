# Runbook Library Index

MAIS+ Framework v10.3.2
Maintained by: mais_ops_docs_one
Last Updated: 2026-03-12

---

## Overview

This index covers all operational runbooks across MAIS+ services. Runbooks are organized by
service domain. Each runbook must have: STEP-NNN format, executable commands, on_failure paths,
and canonical header fields (Service, Severity, MTTR Target, Owner, Status, Last Verified).

Standard: AP-OPS-002 (Runbook Creation Protocol)

---

## Runbook Status Legend

| Status | Meaning |
|--------|---------|
| VERIFIED | Commands tested in staging/production |
| DRAFT | Commands not yet verified in live environment |
| AUTHORITATIVE | Primary source for this incident type |
| DEPRECATED | Superseded by a newer version |

---

## Canonical Runbook Library

### docs/runbooks/ (User-Facing, Canonical)

| File | Service | Severity | Status | Steps |
|------|---------|----------|--------|-------|
| http-500-production-enhanced.md | Any production API | P1 Critical | AUTHORITATIVE | 20 |
| slo-breach-critical.md | All MAIS+ Services | P1 Critical | VERIFIED | 20+ |
| slo-breach-high.md | All MAIS+ Services | P2 High | VERIFIED | 20+ |
| error-budget-exhausted.md | All MAIS+ Services | P1 Critical | VERIFIED | 13 |
| memory-leak-debug.md | WebOS / browser apps | P3 Medium | VERIFIED | 3 |
| security-incident.md | All MAIS+ Services | P1/P2 | VERIFIED | 5 |
| test-failure-triage.md | All MAIS+ Services | P2 Medium | VERIFIED | 5 |
| http-500-production.md | Any production API | P1 Critical | DEPRECATED | - |

### .claude/Framework/runbooks/ (Framework-Internal)

| File | Service | Severity | Status | Steps |
|------|---------|----------|--------|-------|
| SERVICE_X_HTTP500_DIAGNOSIS.md | Service X (prod) | P1 Critical | DRAFT | 18 |
| http-500-production.md | Production API (generic) | P1 Critical | VERIFIED | 7 |
| slo-breach-response.md | All MAIS+ Services | P1-P3 | VERIFIED | 9 |

---

## Deprecation Notice

**docs/runbooks/http-500-production.md** is DEPRECATED.
Use **docs/runbooks/http-500-production-enhanced.md** (AUTHORITATIVE, 20 STEP-NNN, full compliance).

---

## Runbook Routing by Incident Type

| Incident Type | Severity | Primary Runbook |
|---------------|----------|-----------------|
| HTTP 500 production errors | P1 | http-500-production-enhanced.md |
| SLO fast burn (> 5x burn rate) | P1 | slo-breach-critical.md |
| SLO slow burn (> 2x for 1h) | P2 | slo-breach-high.md |
| Error budget at 0% | P1 | error-budget-exhausted.md |
| Memory leak in browser app | P3 | memory-leak-debug.md |
| npm audit CRITICAL/HIGH | P1/P2 | security-incident.md |
| CI/CD test failures | P2 | test-failure-triage.md |
| Service X HTTP 500 (internal) | P1 | SERVICE_X_HTTP500_DIAGNOSIS.md |
| Generic SLO breach (framework) | P1-P3 | slo-breach-response.md |

---

## AP-OPS Compliance Summary (Post-Consolidation)

| AP Code | Rule | Status |
|---------|------|--------|
| AP-OPS-001 | Deploy without rollback plan | N/A (not a deploy runbook task) |
| AP-OPS-002 | Runbooks with verified commands | All 10 runbooks: STEP-NNN + on_failure PASS |
| AP-OPS-003 | SLO without error budget | All SLO runbooks include error budget |
| AP-OPS-004 | Incident report without RCA | RCA mandatory step in all incident runbooks |
| AP-OPS-005 | Empty CHANGELOG on release | N/A (runbook library, not a release) |

---

## RUNNABILITY_GAP Declarations

| File | Gap | Resolution |
|------|-----|-----------|
| SERVICE_X_HTTP500_DIAGNOSIS.md | Hostname service-x.prod is a placeholder | Replace with actual service hostname before production use |
| All SLO runbooks | PROMETHEUS_URL requires env var configuration | Set env var from ops config before execution |

---

## Maintenance Schedule

- Verify all runbooks after major infrastructure changes
- Re-verify DRAFT runbooks in staging within 30 days
- DEPRECATED runbooks: remove after 90 days (deadline: 2026-06-12)
- Owner review: quarterly

---

MAIS+ Framework | Runbook Library Index | v1.0 | opd_1 | 2026-03-12
