# Incident Report Template - MAIS+ Framework

**Report Version**: 1.0
**Date Created**: [YYYY-MM-DD]
**Incident ID**: [INC-XXXX or GitHub Issue #]
**Service**: [Service Name]
**Severity**: [P1 Critical | P2 High | P3 Medium | P4 Low]

---

## Executive Summary

**One-sentence description**: [Describe what happened in one sentence]

**Impact**: [Who was affected and how? Include user count, feature availability, data loss if any]

**Duration**: [Start time - End time, UTC]
**Time to Detect (MTTD)**: [minutes]
**Time to Resolve (MTTR)**: [minutes]
**Root Cause**: [One sentence - what actually went wrong]

---

## Severity Classification

**Classification Matrix**:

| Severity | Error Rate | Availability | User Impact | ERT | This Incident |
|----------|-----------|-------------|-------------|-----|-------|
| **P1 Critical** | > 5% OR < 95% | < 95% | Complete outage | < 4h | [ ] |
| **P2 High** | 1-5% OR 95-99.5% | 95-99.5% | Partial outage | < 8h | [ ] |
| **P3 Medium** | 0.1-1% OR > 99.5% | > 99.5% | Degraded experience | < 24h | [ ] |
| **P4 Low** | < 0.1% AND > 99.9% | > 99.9% | No user impact | < 72h | [ ] |

**This Incident**: [Check applicable severity box above]

**Justification**: [Explain why this classification was chosen]

---

## Incident Timeline

**Format**: [HH:MM UTC] [Status] [Event Description]

```
[14:32 UTC] DETECTED   Alert fires - HTTP error rate > 5%
[14:33 UTC] REPORTED   PagerDuty page sent to on-call
[14:35 UTC] RESPONDED  On-call engineer acknowledged
[14:40 UTC] DIAGNOSED  Root cause identified: recent deployment
[14:45 UTC] MITIGATED  Rollback initiated
[14:50 UTC] RECOVERED  Service returns to healthy state
[15:00 UTC] VERIFIED   Error rate < 0.1%, SLO recovering
[15:05 UTC] RESOLVED   Incident commander closes incident
```

---

## DORA Metrics

**Definition**: Key metrics for deployment velocity and reliability tracking.

| Metric | Value | Unit | Notes |
|--------|-------|------|-------|
| **MTTD** | [X] | minutes | From error introduction to alert firing |
| **MTTR** | [X] | minutes | From alert to full service recovery |
| **Change Failure Rate** | [X]% | % | 1 if caused by deployment, 0 if not |
| **Burn Rate** | [X]x | multiplier | Error rate / (1 - SLO target) |
| **Error Budget Impact** | [X] | minutes | Duration × burn rate = budget consumed |

**Calculations**:

```
MTTD = Detection Time - Error Introduction Time
MTTR = Resolution Time - Detection Time
Burn Rate = Actual Error Rate / (1 - SLO Target)
Error Budget Impact = Duration (minutes) × Burn Rate
Change Failure Rate = 1 if deployment caused incident, 0 otherwise
```

**Example**:
```
Service: API Gateway
SLO Target: 99.5% (0.5% error budget)
Incident Duration: 15 minutes
Actual Error Rate: 2.5%
Burn Rate: 2.5% / 0.5% = 5x
Error Budget Consumed: 15 minutes × 5 = 75 minutes
Monthly Budget: 216 minutes
Budget Remaining: 216 - 75 = 141 minutes (65% remaining)
```

---

## Services Affected

**Primary Service**: [Service Name]

**Tier**: [Tier 1 Critical | Tier 2 Primary | Tier 3 Supporting | Tier 4 Batch]

**Dependent Services Affected** (cascading failures):
- [Service 1] - Impact: [degraded|failed|recoverable]
- [Service 2] - Impact: [degraded|failed|recoverable]

**Customer Impact**:
- [Feature 1]: Unavailable/Degraded/Failed
- [Feature 2]: Unavailable/Degraded/Failed
- Estimated User Count: [X] users
- Data Loss: [Yes/No] - If yes, describe

---

## Root Cause Analysis

### What Happened (Narrative)

[Describe the incident in chronological order. What was the user-visible symptom? What was happening in the system?]

Example:
```
At 14:32 UTC, the monitoring system detected a spike in HTTP 5xx errors
for the API Gateway service. Error rate rose from 0.1% to 5% in 30 seconds.
Concurrent requests to the authentication service increased 10x due to a
deployment that introduced a caching bug. This caused authentication to fail
for 95% of requests, cascading to all downstream services depending on auth.

The error rate remained elevated for 15 minutes while the on-call engineer
diagnosed the issue by examining logs and identifying the recent deployment.
A rollback was initiated and service recovered within 5 minutes of rollback start.
```

### Root Cause (The Why)

[What was the actual root cause? Not the symptom, but the underlying reason.]

**Root Cause**: [One sentence]

**Category**: [Recent Deployment | Infrastructure Failure | Resource Exhaustion | Dependency Failure | Configuration Error | External Service | Unknown]

**Contributing Factors**:
1. [Factor 1] - [Why this contributed]
2. [Factor 2] - [Why this contributed]
3. [Factor 3] - [Why this contributed]

**Evidence**:
- [Log excerpt showing error]
- [Metric query showing spike]
- [Code diff showing bug]
- [Configuration showing misconfiguration]

**Example**:
```
Root Cause: Caching bug in authentication service introduced in deployment #234.

Category: Recent Deployment

Contributing Factors:
1. Authentication cache had no TTL, grew unbounded
   → Cache evicted all valid entries, causing all auth to fail
2. No integration test covered cache behavior under load
   → Bug was not caught during development
3. No circuit breaker between API Gateway and auth service
   → Auth failure cascaded to all downstream services

Evidence:
- Error log shows: "Cache miss for all keys - eviction occurred"
- Deployment #234 changed cache behavior
- Metric shows auth latency increased from 10ms to 500ms
- Git diff shows cache TTL was removed (commit 12ab34cd)
```

---

## Detection

**Alert Name**: [Alert rule that fired]

**Alert Threshold**: [Threshold that triggered alert]

**Actual Value**: [What was the actual metric value when alert fired]

**Time to Detect**: [MTTD value in minutes]

**Detection Method**:
- [ ] Automated alert
- [ ] User report
- [ ] Manual monitoring
- [ ] Other: [specify]

**Alert Quality**:
- [ ] Alert was actionable (led to diagnosis)
- [ ] Alert fired with appropriate severity
- [ ] No false positives in past week
- [ ] Runbook was helpful

**Improvements**:
- [Alert threshold too sensitive/not sensitive enough]
- [Runbook was incomplete/incorrect]
- [Alert took too long to fire]
- [Other improvement]

---

## Mitigation Steps

### Immediate Actions (0-15 minutes)

**STEP-001**: [Action taken]
- **Time**: [HH:MM UTC]
- **Owner**: [Who performed this]
- **Result**: [What happened]
- **Verification**: [How did you verify it worked]

**STEP-002**: [Action taken]
- **Time**: [HH:MM UTC]
- **Owner**: [Who performed this]
- **Result**: [What happened]
- **Verification**: [How did you verify it worked]

**STEP-003**: [Action taken]
- **Time**: [HH:MM UTC]
- **Owner**: [Who performed this]
- **Result**: [What happened]
- **Verification**: [How did you verify it worked]

### Permanent Fix (Hours to Days)

**Action**: [Description of permanent fix]
- **Owner**: [Who will implement]
- **Target Date**: [When it will be complete]
- **Verification**: [How to verify fix is complete]

**Example**:
```
STEP-001: Escalate to on-call manager
- Time: 14:35 UTC
- Owner: Monitoring system (automated)
- Result: On-call engineer paged via PagerDuty
- Verification: Slack notification confirmed page received

STEP-002: Review service logs for error messages
- Time: 14:38 UTC
- Owner: On-call engineer
- Result: Identified cache eviction error in logs
- Verification: Log excerpt: "Cache miss for all keys - eviction occurred"

STEP-003: Check recent deployments
- Time: 14:40 UTC
- Owner: On-call engineer
- Result: Found deployment #234 in last 30 minutes
- Verification: kubectl rollout history showed revision N just deployed

STEP-004: Initiate rollback to previous version
- Time: 14:42 UTC
- Owner: On-call engineer
- Result: Service rolled back in 3 minutes
- Verification: Error rate dropped from 5% to 0.1%

Permanent Fix: Code review and cache TTL implementation
- Owner: Authentication team lead
- Target Date: 2026-03-14
- Verification: Code merged to main with test coverage
```

---

## SLO and Error Budget Impact

**Service SLO**: [SLO Target, e.g., 99.9% availability]

**Monthly Error Budget**: [X] minutes

**Error Budget Consumed This Month**:
- Previous incidents: [X] minutes
- This incident: [X] minutes
- **Total**: [X] minutes ([X]% of monthly budget)

**Remaining Budget**: [X] minutes ([X]%)

**Budget Status**:
- [ ] Healthy (> 50% remaining)
- [ ] At Risk (25-50% remaining)
- [ ] Critical (< 25% remaining)
- [ ] Exhausted (≤ 0%)

**Burn Rate Trend**:
```
[Chart or data showing error rate over time]

14:30 UTC: 0.1% (normal)
14:31 UTC: 0.2% (slightly elevated)
14:32 UTC: 1.5% (warning)
14:33 UTC: 3.2% (high)
14:34 UTC: 5.0% (critical)
14:35 UTC: 5.2% (peak)
14:40 UTC: 4.8% (still high)
14:45 UTC: 0.5% (recovering)
14:50 UTC: 0.2% (recovered)
```

**Forecast**: If monthly pattern continues at this rate, error budget exhaustion: [Date TBD]

---

## What Went Well (Positive Observations)

List things that went well during incident response:

1. **[Area]**: [What went well and why]
   - Example: "On-call engineer responded within 3 minutes (target was 5 minutes)"
   - Example: "Runbook guided diagnosis correctly"
   - Example: "Rollback procedure was smooth and practiced"

2. **[Area]**: [What went well and why]

3. **[Area]**: [What went well and why]

---

## What Could Be Improved (Opportunities)

List opportunities for improvement:

| Area | Problem | Solution | Owner | Target Date | Status |
|------|---------|----------|-------|-------------|--------|
| **Alert Timing** | Alert took 2 minutes to fire | Reduce alert evaluation window from 5min to 2min | SRE Team | 2026-03-20 | [ ] |
| **Runbook** | Runbook did not mention rollback procedure | Add rollback steps to slo-breach-critical.md | Ops Team | 2026-03-15 | [ ] |
| **Testing** | No test covered cache behavior under load | Add integration test for cache exhaustion | Dev Team | 2026-03-21 | [ ] |
| **Monitoring** | No alert for cache hit ratio drop | Add cache hit ratio alert at 80% drop | SRE Team | 2026-03-18 | [ ] |

---

## Action Items (Post-Incident)

Format: [Priority] [Owner] [Description] [Target Date] [Status]

### Critical (Must do before next deployment)
- [ ] **[Owner]** [Description] - Due: [Date]
- [ ] **[Owner]** [Description] - Due: [Date]

### High (Must do this week)
- [ ] **[Owner]** [Description] - Due: [Date]
- [ ] **[Owner]** [Description] - Due: [Date]

### Medium (Must do this sprint)
- [ ] **[Owner]** [Description] - Due: [Date]

### Low (Nice to have, when time permits)
- [ ] **[Owner]** [Description] - Due: [Date]

**Tracking**: All action items in GitHub Issues or project tracking system

---

## Communication & Escalation

**Communication Timeline**:

| Time | Channel | Message | Audience |
|------|---------|---------|----------|
| 14:32 UTC | PagerDuty | Alert page sent | On-call engineer |
| 14:35 UTC | Slack #incidents | Incident started, investigating | Engineering team |
| 14:40 UTC | Status page | Service degraded (if applicable) | Customers |
| 14:50 UTC | Slack #incidents | Incident resolved | Engineering team |
| 15:00 UTC | Status page | All systems operational | Customers |

**Escalation Path**:
- [ ] On-call engineer
- [ ] Service owner
- [ ] Engineering manager
- [ ] VP Engineering
- [ ] Executive (if customer-facing)

**Escalation Trigger**: [What condition triggers next level of escalation]
- Example: "If not resolved within 15 minutes, escalate to VP"

---

## Postmortem Details

**Postmortem Date**: [YYYY-MM-DD]
**Postmortem Duration**: [X] minutes
**Attendees**: [List names and roles]

**Postmortem Notes**:
- [Key discussion point 1]
- [Key discussion point 2]
- [Key discussion point 3]

**Recording**: [Link to postmortem recording if available]

**Document**: [Link to full postmortem document when completed]

---

## Prevention & Process Improvements

**How will we prevent this from happening again?**

1. **Code Changes**:
   - [Change 1]: Implement cache TTL with max age
   - [Change 2]: Add circuit breaker pattern
   - [Change 3]: Add integration tests for cache behavior

2. **Monitoring**:
   - [Alert 1]: Add cache hit ratio alert
   - [Alert 2]: Add downstream service latency alert
   - [Dashboard]: Add cache metrics dashboard

3. **Process**:
   - [Process 1]: Require cache load testing in deployment review
   - [Process 2]: Add integration tests to deployment checklist
   - [Process 3]: Weekly SRE + Dev sync to review alert quality

4. **Training**:
   - [Training 1]: Cache eviction policies workshop
   - [Training 2]: Circuit breaker implementation workshop

---

## References

- **SLO Framework**: `.claude/core/docs/slo-framework.md`
- **Runbook Used**: [docs/runbooks/slo-breach-critical.md] [docs/runbooks/slo-breach-high.md]
- **Service Documentation**: [Link to service README]
- **Related Incidents**: [Incident #X] [Incident #Y]
- **Status Page**: https://status.company.com
- **Metrics Dashboard**: [Grafana URL]

---

## Appendix: Metrics & Data

### Error Rate Chart

```
[Embed screenshot of error rate metric during incident]
```

### Service Health Timeline

```
[Embed screenshot of health check endpoint during incident]
```

### Resource Utilization

| Resource | Peak Usage | Normal | Headroom |
|----------|-----------|--------|----------|
| CPU | 95% | 40% | 5% |
| Memory | 88% | 60% | 12% |
| Disk | 72% | 50% | 28% |
| Network | 82% | 30% | 18% |

---

**Report Approved By**: [Incident Commander Name]
**Date Approved**: [YYYY-MM-DD]

**Next Review Date**: [YYYY-MM-DD] (typically 1 week post-incident)

---

*This template follows MAIS+ Framework standards for incident documentation and DORA metrics tracking.*
