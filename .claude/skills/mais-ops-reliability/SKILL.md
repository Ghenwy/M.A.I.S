---
name: mais-ops-reliability
description: "MAIS+ Ops Reliability — ALWAYS use for ALL SRE, reliability, incident response, and release safety work. Claude cannot execute SLO/SLI evaluation, error budget tracking, rollback validation, or incident coordination without this skill's deterministic gates and decision engine. NEVER skip and use Glob/Grep/Bash directly. Provides F0-F4 workflows, gate definitions, severity matrices, OK/AT_RISK/CRITICAL decisions with evidence. MUST invoke for: SLO/SLI definition, rollback validation, incident triage, error budget tracking, operational friction detection, pre-release checks, runbook generation, alert fatigue analysis, dependency risk scoring. Modes: assess, release, incident, friction. Trigger ES: fiabilidad, SLO, SLI, presupuesto de errores, rollback, incidente produccion, runbook, observabilidad, check pre-release, respuesta a incidentes. Trigger EN: SRE, reliability, SLO, SLI, error budget, rollback, incident response, release safety, pre-release check, runbook, alert fatigue, dependency risk, operational friction."
---

# MAIS+ Ops Reliability v2.2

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

### 0. Auto-Runbook Generator (GC3)

```javascript
// Generate runbooks from alert definitions + incident history
function generateRunbook(alert, options = {}) {
  const template = {
    title: `Runbook: ${alert.name}`,
    alert: { name: alert.name, severity: alert.severity, source: alert.source },
    summary: generateSummary(alert),
    symptoms: extractSymptoms(alert),
    diagnosis: { steps: [], commands: [] },
    mitigation: { immediate: [], rootCause: [], prevention: [] },
    escalation: { contacts: [], threshold: '30min without resolution' },
    metadata: { generated: new Date().toISOString(), version: '1.0' }
  };

  // From alert definition
  template.diagnosis.steps = [
    `Check ${alert.service} health endpoint`,
    `Review ${alert.service} logs for errors`,
    `Check upstream/downstream dependencies`
  ];
  template.diagnosis.commands = [
    `curl -s http://${alert.service}/health | jq`,
    `kubectl logs -l app=${alert.service} --tail=100`,
    `kubectl get pods -l app=${alert.service}`
  ];

  // From incident history (if available)
  if (options.incidentHistory?.length > 0) {
    const pastIncidents = options.incidentHistory.filter(i => i.alert === alert.name);
    template.mitigation.rootCause = [...new Set(pastIncidents.map(i => i.rootCause))];
    template.mitigation.immediate = [...new Set(pastIncidents.flatMap(i => i.actions || []))];
  }

  // Generate markdown
  return `# ${template.title}

## Summary
${template.summary}

## Symptoms
${template.symptoms.map(s => `- ${s}`).join('\n')}

## Diagnosis
### Steps
${template.diagnosis.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

### Commands
\`\`\`bash
${template.diagnosis.commands.join('\n')}
\`\`\`

## Mitigation
### Immediate Actions
${template.mitigation.immediate.map(a => `- [ ] ${a}`).join('\n') || '- Investigate and document'}

### Known Root Causes
${template.mitigation.rootCause.map(r => `- ${r}`).join('\n') || '- Pending investigation'}

## Escalation
- **Threshold**: ${template.escalation.threshold}
- **Contacts**: ${template.escalation.contacts.join(', ') || 'On-call rotation'}

---
*Generated by MAIS+ Ops Reliability | ${template.metadata.generated}*
`;
}
```

### 0.1 Alert Fatigue Analyzer (MR2)

```javascript
const groupBy = (arr, key) => arr.reduce((acc, item) => {
  (acc[item[key]] ??= []).push(item);
  return acc;
}, {});

// Analyze alert patterns to identify noise
function analyzeAlertFatigue(alerts, timeWindow = '7d') {
  const analysis = {
    total: alerts.length,
    bySeverity: {},
    noisy: [],
    deduplicationCandidates: [],
    recommendations: []
  };

  // Group by alert name
  const byName = groupBy(alerts, 'name');

  for (const [name, instances] of Object.entries(byName)) {
    // High frequency = potential noise
    const hourlyRate = instances.length / (parseInt(timeWindow) * 24);

    if (hourlyRate > 2) { // More than 2 per hour
      analysis.noisy.push({
        alert: name,
        frequency: `${instances.length} in ${timeWindow}`,
        hourlyRate: hourlyRate.toFixed(2),
        severity: instances[0].severity
      });
    }

    // Check for flapping (resolved quickly, fires again)
    const flappingScore = calculateFlapping(instances);
    if (flappingScore > 0.5) {
      analysis.deduplicationCandidates.push({
        alert: name,
        flappingScore,
        recommendation: `Add dedup window of ${Math.ceil(flappingScore * 10)}min`
      });
    }
  }

  // Calculate noise ratio
  const noiseRatio = analysis.noisy.reduce((s, n) => s + parseInt(n.frequency), 0) / alerts.length;
  analysis.noiseRatio = `${(noiseRatio * 100).toFixed(1)}%`;

  // Recommendations
  if (analysis.noiseRatio > 30) {
    analysis.recommendations.push('CRITICAL: Noise ratio > 30%. Review noisy alerts immediately.');
  }
  analysis.recommendations.push(...analysis.deduplicationCandidates.map(d =>
    `Add ${d.recommendation} for "${d.alert}"`
  ));

  return analysis;
}

function calculateFlapping(instances) {
  // Check for rapid open/close cycles
  let flaps = 0;
  for (let i = 1; i < instances.length; i++) {
    const timeDiff = (new Date(instances[i].firedAt) - new Date(instances[i-1].resolvedAt)) / 60000;
    if (timeDiff < 5) flaps++; // Re-fired within 5min of resolution
  }
  return flaps / Math.max(instances.length - 1, 1);
}
```

### 0.2 Dependency Risk Scorer (MR4)

```javascript
// Score dependencies by risk factors
function scoreDependencyRisk(deps, options = {}) {
  const results = { low: [], medium: [], high: [], critical: [] };

  for (const dep of deps) {
    const score = calculateRiskScore(dep, options);
    const category = score >= 80 ? 'critical' : score >= 50 ? 'high' : score >= 25 ? 'medium' : 'low';

    results[category].push({
      name: dep.name,
      version: dep.version,
      score,
      factors: score.factors,
      recommendation: getRecommendation(score)
    });
  }

  return {
    summary: {
      total: deps.length,
      critical: results.critical.length,
      high: results.high.length,
      medium: results.medium.length,
      low: results.low.length
    },
    results,
    actionRequired: [...results.critical, ...results.high]
  };
}

function calculateRiskScore(dep, options) {
  let score = 0;
  const factors = [];

  // Age factor (older = more stable)
  const ageMonths = (Date.now() - new Date(dep.lastPublish)) / (30 * 24 * 60 * 60 * 1000);
  if (ageMonths > 24) { factors.push({ factor: 'mature', impact: -10 }); }
  else if (ageMonths < 3) { score += 20; factors.push({ factor: 'new', impact: +20 }); }

  // Maintenance factor
  if (dep.isDeprecated) { score += 40; factors.push({ factor: 'deprecated', impact: +40 }); }
  if (dep.openIssues > 100) { score += 15; factors.push({ factor: 'unmaintained', impact: +15 }); }
  if (dep.lastCommit > 365) { score += 25; factors.push({ factor: 'stale', impact: +25 }); }

  // Security factor
  if (dep.vulnerabilities?.critical > 0) { score += 50; factors.push({ factor: 'critical-vuln', impact: +50 }); }
  if (dep.vulnerabilities?.high > 0) { score += 30; factors.push({ factor: 'high-vuln', impact: +30 }); }

  // Usage factor
  if (dep.weeklyDownloads < 100) { score += 15; factors.push({ factor: 'low-adoption', impact: +15 }); }

  // Criticality factor (how critical is this dep to the system)
  if (options.criticalDeps?.includes(dep.name)) { score += 20; factors.push({ factor: 'system-critical', impact: +20 }); }

  return { total: Math.min(score, 100), factors };
}

function getRecommendation(score) {
  if (score.total >= 80) return 'IMMEDIATE: Replace or patch this dependency';
  if (score.total >= 50) return 'HIGH: Schedule update/replace within 2 weeks';
  if (score.total >= 25) return 'MEDIUM: Monitor and plan alternative';
  return 'LOW: No immediate action required';
}
```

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

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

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

*mais-ops-reliability v2.2 | MAIS+ Framework | Reliability-First Operations*
*SRE, SLO/SLI, Incident Response, Deterministic Gates*
