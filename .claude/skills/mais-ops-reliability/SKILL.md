---
name: mais-ops-reliability
description: "Reliability-first operations skill for SRE, observability, release safety, incident response, and workflow friction. Use when evaluating SLOs, validating rollback paths, coordinating incidents, or diagnosing recurring run failures. Typical cases: pre-release reliability check, incident triage, SLO definition, observability gaps. Use by invoking skill and selecting operational mode (assess, release, incident, friction). Capabilities include SLO/SLI definition, error budget tracking, rollback validation, incident coordination, and deterministic status decisions."
---

# MAIS+ Ops Reliability v2.0

> Reliability-first operations with deterministic gates and MAIS+ quality.
> **IA-first, evidence-driven, production-ready.**

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain` first: `product_ui` for internal ops, `marketing` for public-facing services.
2. Select `mode`: `light` (normal ops) or `dark` (incident/crisis mode).
3. Apply MAIS+ color coding: `mais-green` for OK, `mais-lime` for AT_RISK, `mais-navy` for CRITICAL.
4. Use evidence-first approach: no claims without data.

---

## IA-First Contract

**Inputs**:
- `project_slug` (obligatorio)
- `scope`: services/flows/environments to evaluate
- `mode`: assess | release | incident | friction
- `reliability_targets`: SLO/SLA if available
- `context`: release info or incident details

**Constraints**:
- No "safe release" claim without rollback evidence
- Every CRITICAL/HIGH finding needs owner + validation command
- Decisions tied to explicit operational gates
- Max 50 services per assessment (split if larger)

**Outputs**:
- `reliability-decision.json`: OK | AT_RISK | CRITICAL
- `gap-analysis.json`: Prioritized findings by severity
- `action-plan.md`: Owners, ETAs, validation steps
- `runbook-update.md`: Suggested runbook changes

**Quality Gates**:
- All CRITICAL findings have mitigation plan
- Rollback path validated for release mode
- Blast radius mapped for incident mode
- SLO targets defined for assess mode

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `OPS-MISSING-CONTEXT` | Insufficient scope/context | Request specific services |
| `OPS-GATE-UNDEFINED` | Required gate missing | Define gate before proceed |
| `OPS-NO-ROLLBACK` | Rollback path missing | Block release, create rollback |
| `OPS-SLO-UNDEFINED` | No SLO targets | Define SLO before assess |
| `OPS-BLAST-RADIUS-UNKNOWN` | Cannot map dependencies | Run discovery first |
| `OPS-INCIDENT-ESCALATION` | Incident requires escalation | Notify on-call immediately |

---

## Workflow (F0-F4)

### F0: Context Discovery

**Objective**: Gather complete operational context before evaluation.

**Steps**:
1. Load service map from `.claude/Framework/stack/` or generate
2. Identify dependencies (upstream/downstream)
3. Map blast radius (affected services if target fails)
4. Collect recent metrics (24h-7d window)
5. Review recent incidents (30d window)

**Output**: `context-matrix.json` with services, deps, metrics, incidents.

---

### F1: Gate Definition

**Objective**: Define operational gates based on mode.

**Assess Mode Gates**:
| Gate | Criteria | Weight |
|------|----------|--------|
| SLO Compliance | >= 99.9% availability | 30% |
| Error Budget | >= 50% budget remaining | 20% |
| Alert Quality | < 10% false positive rate | 15% |
| Observability | All critical paths instrumented | 20% |
| Runbooks | All critical alerts have runbooks | 15% |

**Release Mode Gates**:
| Gate | Criteria | Weight |
|------|----------|--------|
| Rollback Viability | Rollback tested < 24h | 35% |
| Canary/Blue-Green | Deployment strategy defined | 20% |
| Health Checks | All services have /health endpoints | 15% |
| Monitoring | Dashboards updated for changes | 15% |
| Communication | Stakeholders notified | 15% |

**Incident Mode Gates**:
| Gate | Criteria | Weight |
|------|----------|--------|
| Severity Classification | Correct P1/P2/P3/P4 | 25% |
| Communication | Status page updated | 20% |
| Escalation Path | On-call chain active | 25% |
| Mitigation | Mitigation in progress or identified | 30% |

**Friction Mode Gates**:
| Gate | Criteria | Weight |
|------|----------|--------|
| Reproducibility | Failure is reproducible | 25% |
| Frequency | >= 2 occurrences in 7d | 25% |
| Impact | Blocks team or users | 25% |
| Root Cause | RC identified or hypothesis | 25% |

---

### F2: Assessment Execution

**Objective**: Evaluate current state against defined gates.

**Assessment Process**:
1. Run gate checks in priority order
2. Classify each finding:
   - **P0 CRITICAL**: Outage risk, no rollback, data loss potential
   - **P1 HIGH**: SLO breach imminent, degraded experience
   - **P2 MEDIUM**: Reliability debt, future risk
   - **P3 LOW**: Minor improvement, nice-to-have

3. Calculate gate scores:
```
Gate Score = SUM(criteria_score * weight) / SUM(weights)
Overall Score = Weighted average of all gates
```

**Output**: `assessment-matrix.json` with gate scores and findings.

---

### F3: Decision Engine

**Objective**: Produce deterministic reliability decision.

**Decision Matrix**:
| Overall Score | P0 Count | P1 Count | Decision |
|---------------|----------|----------|----------|
| >= 90% | 0 | 0-2 | **OK** |
| 70-89% | 0 | 3-5 | **AT_RISK** |
| 50-69% | 0 | >5 | **AT_RISK** |
| < 50% | 0 | any | **CRITICAL** |
| any | >= 1 | any | **CRITICAL** |

**Status Codes**:
- **OK**: Operations can proceed normally
- **AT_RISK**: Address HIGH findings before proceeding
- **CRITICAL**: Stop operations, immediate remediation required

---

### F4: Action Plan Generation

**Objective**: Create actionable remediation plan.

**Plan Structure**:
```markdown
# Reliability Action Plan - <project_slug>

## Status: OK | AT_RISK | CRITICAL

## Summary
- Gate Score: X%
- P0 Critical: X
- P1 High: X
- P2 Medium: X
- P3 Low: X

## Immediate Actions (Do Now)
| Finding | Owner | ETA | Validation Command |
|---------|-------|-----|-------------------|
| ... | ... | ... | ... |

## Planned Actions (Do Next)
| Finding | Owner | ETA | Validation Command |
|---------|-------|-----|-------------------|

## Monitor (Observe)
| Metric | Threshold | Current | Trend |
|--------|-----------|---------|-------|

## Escalation Path
1. Primary: <on-call>
2. Secondary: <escalation>
3. Management: <manager>
```

---

## CAPACIDADES v2.0

### 1. SLO/SLI Definition Engine

**QUE**: Define and validate Service Level Objectives with proper SLIs.

**USAR**: `/ops-slo <service> --define` or `/ops-slo <service> --validate`

**SLI Types**:
| Type | Formula | Example |
|------|---------|---------|
| Availability | (successful_requests / total_requests) * 100 | 99.9% |
| Latency | percentage of requests < threshold | 95% < 100ms |
| Error Rate | (error_requests / total_requests) * 100 | < 0.1% |
| Throughput | requests_per_second | > 1000 rps |

**OUTPUT**: `slo-definition.json`, `slo-dashboard.json`

---

### 2. Error Budget Tracker

**QUE**: Calculate and track error budget consumption.

**USAR**: `/ops-budget <service> --status` or `/ops-budget <service> --trend`

**Budget Formula**:
```
Error Budget = (1 - SLO) * Time_Window
Budget Remaining = Error Budget - Errors_Consumed
Budget Burn Rate = Errors_Consumed / Time_Elapsed
```

**Alert Thresholds**:
| Budget Remaining | Action |
|------------------|--------|
| > 50% | Normal operations |
| 25-50% | Reduce risk, no experiments |
| 10-25% | Freeze non-critical changes |
| < 10% | Emergency mode, focus on reliability |

---

### 3. Rollback Validator

**QUE**: Validate rollback path for releases.

**USAR**: `/ops-rollback <release> --validate`

**Checklist**:
- [ ] Rollback procedure documented
- [ ] Rollback tested in last 24h
- [ ] Database migrations reversible
- [ ] Feature flags can disable new features
- [ ] Traffic can be redirected to previous version
- [ ] Rollback time < 5 minutes

**OUTPUT**: `rollback-validation.json`

---

### 4. Incident Coordinator

**QUE**: Coordinate incident response with deterministic severity.

**USAR**: `/ops-incident --start` or `/ops-incident --status`

**Severity Matrix**:
| Severity | User Impact | Response Time | Communication |
|----------|-------------|---------------|---------------|
| P1 Critical | Complete outage | 5 min | Immediate status page |
| P2 High | Partial outage | 15 min | Status page within 30 min |
| P3 Medium | Degraded experience | 1 hour | Internal notification |
| P4 Low | Minor issue | 4 hours | Ticket creation |

**Workflow**:
1. Classify severity
2. Assign incident commander
3. Establish communication channel
4. Begin mitigation
5. Post-incident review (within 24h of resolution)

---

### 5. Friction Detector

**QUE**: Detect recurring operational friction points.

**USAR**: `/ops-friction <project> --scan`

**Detection Criteria**:
- Same error appears >= 2 times in 7 days
- Manual intervention required
- No automated remediation
- Blocks team productivity

**Output Categories**:
- **Tooling Friction**: Missing or broken tools
- **Process Friction**: Unclear or missing processes
- **Knowledge Friction**: Missing documentation
- **Infrastructure Friction**: Resource constraints

---

## Tech Stack

**Observability**: Prometheus, Grafana, Datadog, New Relic, OpenTelemetry
**Alerting**: PagerDuty, OpsGenie, VictorOps
**Deployment**: Kubernetes, Docker, Helm, ArgoCD
**CI/CD**: GitHub Actions, GitLab CI, Jenkins
**Communication**: Slack, Microsoft Teams, StatusPage

---

## MAIS+ Integration

```python
# MAIS+Executor - F3 (qa_global)
if ops_mode == "release":
    result = run_skill("mais-ops-reliability", mode="release", target=release_context)
    if result.decision == "CRITICAL":
        qa_global.status = "FAILED"
        qa_global.failed_steps.append({
            "gate": "OPS-RELIABILITY",
            "errors": result.p0_findings,
            "severity": "CRITICAL"
        })

# MAIS+Analist - F2
if reliability_assessment:
    result = run_skill("mais-ops-reliability", mode="assess", target=services)
    if result.overall_score < 70:
        flags.append("OPS-AT-RISK")
```

---

## Quick Reference

### Decision Flowchart
```
┌─────────────┐
│   START     │
└──────┬──────┘
       │
       v
┌─────────────┐     NO      ┌─────────────┐
│ Rollback    │────────────>│ CRITICAL    │
│ Validated?  │              │ Block Release│
└──────┬──────┘              └─────────────┘
       │ YES
       v
┌─────────────┐     NO      ┌─────────────┐
│ SLO >= 99%? │────────────>│ AT_RISK     │
│             │              │ Review Gates│
└──────┬──────┘              └─────────────┘
       │ YES
       v
┌─────────────┐     YES     ┌─────────────┐
│ P0 Finding? │────────────>│ CRITICAL    │
│             │              │ Immediate   │
└──────┬──────┘              └─────────────┘
       │ NO
       v
┌─────────────┐
│    OK       │
│  Proceed    │
└─────────────┘
```

### Color Coding (MAIS+)
- **OK**: `--mais-green` (#32CD32)
- **AT_RISK**: `--mais-lime` (#7FFF00)
- **CRITICAL**: `--mais-navy` (#0B0B45)

---

*mais-ops-reliability v2.0 - MAIS+ Framework*
*Reliability-First Operations with Deterministic Gates*
