# MAIS+ SLO/SLI Framework - Implementation Guide

**Date**: 2026-03-12
**Version**: 1.0.0
**Owner**: mais_ops_docs_worker_one
**Status**: Complete

---

## Overview

This guide documents the complete SLO/SLI framework implementation for MAIS+ Framework services. It provides:

1. **Service-level objectives** (SLOs) by tier
2. **Service-level indicators** (SLIs) with measurement formulas
3. **Error budgets** calculated for each service tier
4. **Alerting policies** with burn rate thresholds
5. **Runbook templates** for SLO breach response (P1-P4 severity)
6. **Incident reporting** with DORA metrics integration

---

## Quick Start

### For New Services

1. **Classify Service Tier**:
   - Tier 1 (99.9%): Critical infrastructure
   - Tier 2 (99.5%): Primary user-facing services
   - Tier 3 (99.0%): Supporting services
   - Tier 4 (95.0%): Batch and async jobs

2. **Set SLO Target** from `.claude/core/docs/slo-framework.md`

3. **Create Alerts** using Prometheus rules in `slo-framework.md` section 5.1

4. **Build Dashboard** with Grafana panels from section 7

5. **Document Runbook** using appropriate STEP-NNN template

### For SLO Breach Response

1. **P1 Critical** (fast burn > 5x): Use `docs/runbooks/slo-breach-critical.md`
2. **P2 High** (slow burn > 2x): Use `docs/runbooks/slo-breach-high.md`
3. **Error Budget Exhausted**: Use `docs/runbooks/error-budget-exhausted.md`
4. **Post-Incident**: Complete `docs/templates/incident-report-template.md`

---

## Document Index

### Core Framework Documents

| Document | Purpose | Audience | Update Frequency |
|----------|---------|----------|-----------------|
| `slo-framework.md` | SLO targets, SLIs, error budgets, alerts | All engineers | Quarterly |
| `SLO-IMPLEMENTATION-GUIDE.md` (this) | Quick reference and implementation guide | New team members | As needed |

### Operational Runbooks

| Runbook | Applies When | Severity | ERT |
|---------|------------|----------|-----|
| `slo-breach-critical.md` | Error rate > 5% for 5+ min | P1 | < 4 hours |
| `slo-breach-high.md` | Error rate 1-5% for 60+ min | P2 | < 8 hours |
| `error-budget-exhausted.md` | Monthly SLO target missed | P1 | Immediate |
| `incident-report-template.md` | All incidents require report | N/A | < 24 hours |

### Service Mapping

Each service should have:
- **README.md**: Service description and runbooks
- **Health endpoint**: `/health` returning JSON status
- **Metrics**: Exposed via Prometheus (http_requests_total, request_duration_seconds)
- **Alerting**: Covered by rules in slo-framework.md section 5.1

---

## SLO Service Tiers

### Tier 1: Critical Infrastructure (99.9% SLO)

**Services**:
- Framework Core
- Authentication Service
- Health Check API
- Deployment Pipeline

**Characteristics**:
- Error rate < 0.1%
- P95 Latency < 50-100ms
- Monthly error budget: 43.2 minutes
- Any outage affects entire platform

**Alert Thresholds**:
- Fast burn (5 min window): > 0.5% (5x burn)
- Slow burn (1 hour window): > 0.2% (2x burn)

---

### Tier 2: Primary Services (99.5% SLO)

**Services**:
- API Gateway
- Agent Lab
- WebOS Backend
- Webhook Routes

**Characteristics**:
- Error rate < 0.5%
- P95 Latency < 200-300ms
- Monthly error budget: 216 minutes
- User-facing, significant impact if down

**Alert Thresholds**:
- Fast burn (5 min window): > 2.5% (5x burn)
- Slow burn (1 hour window): > 1.0% (2x burn)

---

### Tier 3: Supporting Services (99.0% SLO)

**Services**:
- Logging
- Metrics Collection
- Cache Layer
- Queue Processing

**Characteristics**:
- Error rate < 1.0%
- P95 Latency < 200ms
- Monthly error budget: 432 minutes
- Impact felt indirectly through dependent services

**Alert Thresholds**:
- Fast burn (5 min window): > 5% (5x burn)
- Slow burn (1 hour window): > 2.0% (2x burn)

---

### Tier 4: Batch & Async (95.0% SLO)

**Services**:
- Background Jobs
- Report Generation
- Cleanup Tasks
- Maintenance Jobs

**Characteristics**:
- Error rate < 5.0%
- Latency flexible (hours to days acceptable)
- Monthly error budget: 1,728 minutes
- No immediate user impact

**Alert Thresholds**:
- Fast burn (5 min window): > 25% (5x burn)
- Slow burn (1 hour window): > 10% (2x burn)

---

## Implementation Checklist

### Phase 1: Planning (Week 1)

- [ ] Review service dependencies and criticality
- [ ] Assign each service to a tier (1-4)
- [ ] Define SLO target based on tier
- [ ] Document SLI measurement approach
- [ ] Calculate error budget
- [ ] Identify on-call rotation

### Phase 2: Instrumentation (Week 2-3)

- [ ] Add Prometheus metrics to each service:
  - `http_requests_total` (counter)
  - `request_duration_seconds` (histogram)
  - `http_requests_total{status="5xx"}` (for errors)

- [ ] Implement health check endpoint:
  ```json
  GET /health
  {
    "status": "healthy",
    "uptime_seconds": 3600,
    "dependencies": {
      "database": "connected",
      "cache": "connected"
    }
  }
  ```

- [ ] Validate metrics are exported to Prometheus

### Phase 3: Alerting (Week 3)

- [ ] Add Prometheus alert rules from `slo-framework.md` section 5.1
- [ ] Configure PagerDuty/AlertManager integration
- [ ] Test alerts fire with correct severity
- [ ] Verify alert routing to on-call
- [ ] Document alert runbook links

### Phase 4: Dashboards (Week 4)

- [ ] Create Grafana dashboard with:
  - Error rate trend (7d + 30d)
  - Availability percentage
  - P95 latency trend
  - Error budget remaining
  - Alert firing history

- [ ] Share dashboard with team
- [ ] Document key thresholds on dashboard

### Phase 5: Runbooks (Week 4)

- [ ] Review applicable runbooks (P1, P2, error budget)
- [ ] Customize runbook steps for your service
- [ ] Test rollback procedure
- [ ] Link runbook in alert definitions
- [ ] Train on-call on runbook usage

### Phase 6: Monitoring (Week 5+)

- [ ] Run weekly SLO review meetings
- [ ] Track error budget consumption
- [ ] Update runbooks based on incidents
- [ ] Monitor false positive rate of alerts
- [ ] Plan quarterly SLO adjustments

---

## SLI Measurement Guide

### Availability SLI

**Definition**: % of successful HTTP requests / total requests

**Formula**:
```promql
100 * (
  sum(rate(http_requests_total{status=~"2[0-9]{2}|3[0-9]{2}"}[5m])) by (service)
  /
  sum(rate(http_requests_total[5m])) by (service)
)
```

**What Counts as Success**:
- HTTP 2xx: Successful
- HTTP 3xx: Redirect (successful)
- HTTP 4xx: Client error (successful request)
- HTTP 5xx: Server error (FAILURE)
- Timeout: FAILURE

**What NOT to Count**:
- Health check traffic (use separate labels)
- Synthetic monitoring (separate label)
- Load tests (separate label)

---

### Latency SLI (P95)

**Definition**: 95th percentile response time

**Formula**:
```promql
histogram_quantile(
  0.95,
  sum(rate(request_duration_seconds_bucket[5m])) by (le, service)
)
```

**Measurement**:
- Start: Request arrives at load balancer
- End: Response sent to client
- Includes: Network latency, server processing, database queries

**Percentile Targets**:
| Service Tier | P50 | P90 | P95 | P99 |
|------------|-----|-----|-----|-----|
| Tier 1 | 10ms | 30ms | 50ms | 100ms |
| Tier 2 | 50ms | 100ms | 200ms | 500ms |
| Tier 3 | 100ms | 200ms | 500ms | 1s |
| Tier 4 | 1s | 5s | 10s | 30s |

---

### Error Rate SLI

**Definition**: % of requests resulting in errors

**Formula**:
```promql
100 * (
  sum(rate(http_requests_total{status=~"5[0-9]{2}"}[5m])) by (service)
  /
  sum(rate(http_requests_total[5m])) by (service)
)
```

**What Counts as Error**:
- HTTP 5xx response
- Timeout (> 30s)
- Connection reset
- Unhandled exception
- No response

**What NOT to Count**:
- Client errors (4xx) - these are usually client issues
- Rate limiting (429) - intentional response
- Not found (404) - may be expected

---

## Error Budget Calculation

### Formula

```
Error Budget = (1 - SLO_Target) × Time_Window

Example:
SLO = 99.9%
Time Window = 30 days
Error Budget = (1 - 0.999) × 30 × 24 × 60 minutes
Error Budget = 0.001 × 43,200 minutes
Error Budget = 43.2 minutes
```

### Budget By Tier

| Tier | SLO | Daily | Weekly | Monthly |
|------|-----|-------|--------|---------|
| 1 | 99.9% | 1.44 min | 10.08 min | 43.2 min |
| 2 | 99.5% | 7.2 min | 50.4 min | 216 min |
| 3 | 99.0% | 14.4 min | 100.8 min | 432 min |
| 4 | 95.0% | 72 min | 504 min | 2,160 min |

### Burn Rate Calculation

```
Burn Rate = (Actual Error Rate) / (1 - SLO_Target)

Example:
Actual Error Rate = 0.5%
SLO Target = 99.9% (0.1% budget)
Burn Rate = 0.5% / 0.1% = 5x

Meaning: Consuming error budget at 5x the normal rate.
At this rate, a 43.2-minute monthly budget is exhausted in 8.64 minutes.
```

---

## Alert Decision Tree

```
┌─ Error rate spike detected
│
├─ > 5x burn rate for 5+ minutes?
│  └─ YES → CRITICAL (P1) - Page all-hands
│  └─ NO  → Continue below
│
├─ > 2x burn rate for 60+ minutes?
│  └─ YES → HIGH (P2) - Page on-call
│  └─ NO  → Continue below
│
├─ > 1x burn rate trending upward?
│  └─ YES → MEDIUM (P3) - Alert team
│  └─ NO  → Continue below
│
└─ Metric looks normal?
   └─ LOW (P4) - Log metric, no alert needed
```

---

## Runbook Selection Guide

### Which Runbook to Use?

**Fast Burn (5x+ for 5 min)**
→ Use: `slo-breach-critical.md`

**Slow Burn (2x+ for 60 min)**
→ Use: `slo-breach-high.md`

**Error Rate 1-5%**
→ Use: `slo-breach-high.md`

**Complete Outage (no responses)**
→ Use: `slo-breach-critical.md` + escalate immediately

**Monthly SLO Target Missed**
→ Use: `error-budget-exhausted.md` + freeze changes

**Post-Incident Documentation**
→ Use: `incident-report-template.md`

---

## DORA Metrics Integration

Every incident should track:

| Metric | How Measured | Target | Notes |
|--------|-------------|--------|-------|
| **MTTD** | Time from error to alert | < 5 min | Automated |
| **MTTR** | Time from alert to recovery | < 15 min (P1), < 1 hour (P2) | Manual ops |
| **Change Failure Rate** | % incidents caused by deployments | < 10% | Track per sprint |
| **Deployment Frequency** | Deployments per week | > 10/week | Growth metric |

**Recording**:
- Complete `incident-report-template.md` after each incident
- Attach metrics to incident ticket
- Review trends in weekly SLO meeting

---

## Weekly SLO Review Meeting

**Schedule**: Every Monday 09:00 UTC
**Duration**: 30 minutes
**Attendees**: Engineering lead, on-call, service owners

**Agenda**:

1. **Budget Status** (5 min)
   - Which services are at risk?
   - Any services at < 25% budget?
   - Forecast for budget exhaustion?

2. **Incidents Review** (15 min)
   - Which incidents last week?
   - Any patterns detected?
   - RCAs complete?

3. **Alert Quality** (5 min)
   - Any false positives?
   - Missed alerts?
   - Runbook effectiveness?

4. **Action Items** (5 min)
   - Assign owners
   - Set deadlines
   - Track weekly

---

## Monthly SLO Review Meeting

**Schedule**: 1st of month 08:00 UTC
**Duration**: 1 hour
**Attendees**: Engineering lead, product, ops, executive sponsor

**Agenda**:

1. **Compliance Report** (10 min)
   - Month-end SLO status
   - All services in compliance?
   - SLA credit requirements?

2. **Incident Analysis** (20 min)
   - Root causes by category
   - Prevention improvements
   - Pattern analysis

3. **Reliability Initiatives** (15 min)
   - What improved this month?
   - What's planned for next month?
   - Resource allocation

4. **Stakeholder Communication** (15 min)
   - Customer communication plan
   - Internal postmortem publish
   - Executive summary

---

## SLO Target Review (Quarterly)

**Process**:
1. Analyze 3-month trend
2. Compare actual vs. target
3. Assess if target is appropriate
4. Propose changes (if any) with justification
5. Communicate to stakeholders
6. Document in CHANGELOG

**Valid Reasons to Change SLO**:
- Service consistently exceeds target (tighten SLO)
- Business requirements changed (adjust SLO)
- New dependency added (may affect SLO)
- Cost/benefit analysis shows different target is appropriate

**Invalid Reasons**:
- "We're struggling to meet this SLO" (improve reliability instead)
- "We had a bad month" (adjust targets, not results)

---

## Common Patterns & Troubleshooting

### Pattern: Regular Spikes at Specific Times

**Symptom**: Error rate spikes every Sunday at 2 AM

**Likely Cause**: Scheduled job or maintenance

**Solution**:
1. Check cron jobs and batch schedules
2. Verify resource consumption during spike
3. Add monitoring for that specific time
4. Consider rescheduling if during critical hours

### Pattern: Cascading Failures

**Symptom**: One service down causes all downstream services to fail

**Likely Cause**: Missing circuit breaker or timeout handling

**Solution**:
1. Implement circuit breaker pattern
2. Add timeout limits on calls
3. Implement fallback behavior
4. Test failure scenarios

### Pattern: High Latency with Low Error Rate

**Symptom**: P95 latency degrading but error rate normal

**Likely Cause**: Resource exhaustion or database slow

**Solution**:
1. Check CPU, memory, disk utilization
2. Analyze database slow query logs
3. Review network connectivity
4. Scale if needed

### Pattern: Frequent False Alerts

**Symptom**: Alert fires but service is healthy

**Likely Cause**: Alert threshold too sensitive

**Solution**:
1. Raise alert threshold slightly
2. Increase alert evaluation window
3. Add confirmation rule (must fire twice)
4. Use baseline anomaly detection

---

## Quick Reference

### Command Cheat Sheet

```bash
# Check current SLO status
curl prometheus.internal:9090/api/v1/query?query=slo_status_gauge

# Get error budget remaining
curl prometheus.internal:9090/api/v1/query?query=error_budget_remaining_minutes

# Check for firing alerts
curl alertmanager.internal:9093/api/v1/alerts

# View SLO dashboard
open http://grafana.internal:3000/d/slo-dashboard

# Create incident ticket
# See: incident-report-template.md for structure

# View runbook
cat docs/runbooks/slo-breach-critical.md
```

### Contact Information

- **On-Call Engineer**: Via PagerDuty
- **Incident Commander**: Manager on-call rotation
- **VP Engineering**: Executive escalation
- **SRE Team**: sre@company.com
- **War Room**: #critical Slack channel

---

## Further Reading

- **DORA Metrics**: https://dora.dev/
- **Error Budgets**: https://landing.google.com/sre/sre-book/chapters/error-budgets/
- **Burn Rate Alerts**: https://monitoring.mixpanel.com/blog/alerting-on-slos
- **Incident Command**: https://en.wikipedia.org/wiki/Incident_Command_System

---

**Document Status**: COMPLETE
**Last Updated**: 2026-03-12
**Next Review**: 2026-06-12 (Quarterly)

*This framework is a living document. Updates are made as we learn from incidents and improve our processes.*
