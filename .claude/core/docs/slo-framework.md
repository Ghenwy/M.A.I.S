# MAIS+ Service Level Objectives (SLO) Framework

**Version**: v1.0.0
**Date**: 2026-03-12
**Owner**: mais_ops_docs_worker_one
**Status**: Active

---

## Executive Summary

This document defines the complete Service Level Objectives (SLOs), Service Level Indicators (SLIs), error budgets, and alerting policies for the MAIS+ Framework. All services operate with defined reliability targets and deterministic breach detection.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│  SLO Targets (High-Level Business Commitment)           │
├─────────────────────────────────────────────────────────┤
│  • Availability: 99.9% / 43 minutes downtime/month     │
│  • Latency: 95th percentile < 200ms                    │
│  • Error Rate: < 0.1%                                  │
└────────────────────┬────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        v                         v
┌───────────────┐        ┌────────────────┐
│  SLIs         │        │ Error Budgets  │
│ (Measured)    │        │ (Calculated)   │
├───────────────┤        ├────────────────┤
│ - Uptime %    │        │ 43.2 min/month │
│ - P95 latency │        │ 25.92 min/week │
│ - Error %     │        │ 5 min/day      │
└────────┬──────┘        └────────┬───────┘
         │                        │
         └────────────┬───────────┘
                      v
         ┌─────────────────────────┐
         │  Burn Rate Calculation  │
         │  (Real-time Monitoring) │
         ├─────────────────────────┤
         │ Budget / Measurement    │
         │ Error Rate / (1 - SLO)  │
         └─────────────────────────┘
```

---

## 1. SLO Targets by Service Tier

### Tier 1: Critical Infrastructure (99.9% SLO)

**Services**: Framework Core, Authentication, Health Check API, Deployment Pipeline

| Service | Availability | Latency P95 | Error Rate | Monthly Budget |
|---------|-------------|------------|-----------|-----------------|
| Framework Core | 99.9% | 50ms | < 0.1% | 43.2 minutes |
| Authentication | 99.9% | 100ms | < 0.1% | 43.2 minutes |
| Health Check API | 99.95% | 20ms | < 0.05% | 21.6 minutes |
| Deployment Pipeline | 99.5% | 5s | < 0.5% | 216 minutes |

### Tier 2: Primary Services (99.5% SLO)

**Services**: API Gateway, Agent Lab, WebOS Backend, Webhook Routes

| Service | Availability | Latency P95 | Error Rate | Monthly Budget |
|---------|-------------|------------|-----------|-----------------|
| API Gateway | 99.5% | 200ms | < 0.5% | 216 minutes |
| Agent Lab | 99.5% | 500ms | < 0.5% | 216 minutes |
| WebOS Backend | 99.5% | 300ms | < 0.5% | 216 minutes |
| Webhook Routes | 99.5% | 1s | < 0.5% | 216 minutes |

### Tier 3: Supporting Services (99.0% SLO)

**Services**: Logging, Metrics Collection, Cache Layer, Queue Processing

| Service | Availability | Latency P95 | Error Rate | Monthly Budget |
|---------|-------------|------------|-----------|-----------------|
| Logging | 99.0% | 100ms | < 1% | 432 minutes |
| Metrics Collection | 99.0% | 200ms | < 1% | 432 minutes |
| Cache Layer | 99.0% | 50ms | < 1% | 432 minutes |
| Queue Processing | 99.0% | 5s | < 1% | 432 minutes |

### Tier 4: Batch & Async (95.0% SLO)

**Services**: Background Jobs, Report Generation, Cleanup Tasks, Maintenance

| Service | Availability | Latency P95 | Error Rate | Monthly Budget |
|---------|-------------|------------|-----------|-----------------|
| Background Jobs | 95.0% | 10s | < 5% | 1,728 minutes |
| Report Generation | 95.0% | 30s | < 5% | 1,728 minutes |
| Cleanup Tasks | 95.0% | 60s | < 5% | 1,728 minutes |

---

## 2. Service Level Indicators (SLIs)

### 2.1 Availability SLI

**Definition**: Percentage of successful HTTP requests / total requests (5xx errors excluded from success).

**Formula**:
```
Availability % = (Successful Requests / Total Requests) * 100
Success = HTTP status in [200-399] range
Failure = HTTP status in [5xx] range OR timeout
```

**Measurement Window**: 1 minute rolling buckets, aggregated to 5 minutes

**Data Source**: Application logs + load balancer logs + reverse proxy metrics

**Example Prometheus Query**:
```promql
100 * (
  sum(rate(http_requests_total{status=~"2[0-9]{2}|3[0-9]{2}"}[5m])) by (service)
  /
  sum(rate(http_requests_total[5m])) by (service)
)
```

---

### 2.2 Latency SLI (P95)

**Definition**: 95th percentile response time for user-facing requests.

**Formula**:
```
P95 Latency = 95th percentile of request_duration_ms
Measured from request arrival to response completion
Includes network latency + server processing + database queries
```

**Measurement Window**: Per-request basis, aggregated to 5-minute buckets

**Data Source**: Load balancer, reverse proxy, APM instrumentation

**Example Prometheus Query**:
```promql
histogram_quantile(0.95, sum(rate(request_duration_seconds_bucket[5m])) by (le, service))
```

---

### 2.3 Error Rate SLI

**Definition**: Percentage of requests that result in application errors (5xx, timeouts, exceptions).

**Formula**:
```
Error Rate % = (Failed Requests / Total Requests) * 100
Failed = 5xx status OR timeout (>30s) OR unhandled exception
```

**Measurement Window**: 1 minute rolling buckets, aggregated to 5 minutes

**Data Source**: Application error logs, structured logging, APM traces

**Example Prometheus Query**:
```promql
100 * (
  sum(rate(http_requests_total{status=~"5[0-9]{2}"}[5m])) by (service)
  /
  sum(rate(http_requests_total[5m])) by (service)
)
```

---

## 3. Error Budget Calculation

### 3.1 Error Budget Formula

```
Error Budget = (1 - SLO_Target) * Time_Window

Example for 99.9% SLO over 30 days:
Error Budget = (1 - 0.999) * (30 days * 24 hours * 60 minutes)
Error Budget = 0.001 * 43,200 minutes
Error Budget = 43.2 minutes of downtime allowed per month
```

### 3.2 Error Budget by Service and Window

#### Tier 1: 99.9% SLO
| Time Window | Error Budget | Daily Budget | Hourly Budget |
|-------------|-------------|-------------|--------------|
| 30 days | 43.2 minutes | 1.44 minutes | 1.8 seconds |
| 7 days | 10.08 minutes | 1.44 minutes | 1.8 seconds |
| 1 day | 1.44 minutes | 1.44 minutes | 1.8 seconds |

#### Tier 2: 99.5% SLO
| Time Window | Error Budget | Daily Budget | Hourly Budget |
|-------------|-------------|-------------|--------------|
| 30 days | 216 minutes | 7.2 minutes | 9 seconds |
| 7 days | 50.4 minutes | 7.2 minutes | 9 seconds |
| 1 day | 7.2 minutes | 7.2 minutes | 9 seconds |

#### Tier 3: 99.0% SLO
| Time Window | Error Budget | Daily Budget | Hourly Budget |
|-------------|-------------|-------------|--------------|
| 30 days | 432 minutes | 14.4 minutes | 18 seconds |
| 7 days | 100.8 minutes | 14.4 minutes | 18 seconds |
| 1 day | 14.4 minutes | 14.4 minutes | 18 seconds |

### 3.3 Error Budget Consumption Tracking

**Burn Rate** = Actual Error Rate / (1 - SLO_Target)

```
Example:
If SLO = 99.9% and actual error rate = 0.2%
Burn Rate = 0.002 / (1 - 0.999) = 0.002 / 0.001 = 2x

Interpretation: Consuming error budget at 2x normal rate.
At this rate, monthly budget exhausted in 15 days instead of 30.
```

**Budget Remaining** = Error Budget - (Current Actual Errors × Time Period)

---

## 4. Alerting Policy

### 4.1 Burn Rate Alert Thresholds

Alert thresholds based on projected budget exhaustion:

#### Fast Burn Alerts (5-minute window)

Triggered when burn rate > 5x for 5 minutes (exhausts monthly budget in < 6 hours).

| Service Tier | SLO | Error Rate Threshold | Alert Severity | Action |
|-------------|-----|-------------------|-----------------|--------|
| Tier 1 (99.9%) | 0.1% | > 0.5% (5x burn) | **CRITICAL** | Page on-call, start incident |
| Tier 2 (99.5%) | 0.5% | > 2.5% (5x burn) | **CRITICAL** | Page on-call, start incident |
| Tier 3 (99.0%) | 1.0% | > 5% (5x burn) | **CRITICAL** | Page on-call, start incident |
| Tier 4 (95.0%) | 5.0% | > 25% (5x burn) | **WARNING** | Create ticket, monitor |

**Rationale**: 5x burn rate for 5 minutes = 150 minutes of error budget consumed in 5 minutes. Immediate action required.

#### Slow Burn Alerts (1-hour window)

Triggered when burn rate > 2x for 60 minutes (exhausts monthly budget in < 15 days).

| Service Tier | SLO | Error Rate Threshold | Alert Severity | Action |
|-------------|-----|-------------------|-----------------|--------|
| Tier 1 (99.9%) | 0.1% | > 0.2% (2x burn) | **HIGH** | Alert on-call, investigate |
| Tier 2 (99.5%) | 0.5% | > 1.0% (2x burn) | **HIGH** | Alert on-call, investigate |
| Tier 3 (99.0%) | 1.0% | > 2.0% (2x burn) | **MEDIUM** | Alert team, schedule review |
| Tier 4 (95.0%) | 5.0% | > 10% (2x burn) | **LOW** | Log metric, review weekly |

**Rationale**: 2x burn rate for 60 minutes = 1,440 minutes of error budget consumed hourly. Trending toward budget exhaustion, investigation needed.

### 4.2 SLO Compliance Alerts

#### Daily Compliance Check

- **Time**: 11:00 UTC daily
- **Threshold**: If daily error rate >= daily error budget (consumed 100% of daily budget)
- **Action**: Alert team, analyze root cause, update postmortem checklist

#### Weekly Compliance Check

- **Time**: Monday 09:00 UTC
- **Threshold**: If weekly error rate >= 70% of weekly error budget
- **Action**: Alert oncall + engineering lead, schedule retrospective

#### Monthly Compliance Check

- **Time**: 1st of month 08:00 UTC
- **Threshold**: If monthly error rate >= error budget (SLO breached)
- **Action**: Full incident postmortem, blameless review, publish RCA

---

### 4.3 Alert Suppression Rules

Suppress duplicate/cascading alerts to prevent alert fatigue:

| Condition | Suppression | Reason |
|-----------|-------------|--------|
| Same service, same alert, < 10 min apart | Suppress | Prevent alert spamming |
| Upstream dependency alert + downstream alert | Suppress downstream | Prevent cascading alerts |
| Scheduled maintenance window | Suppress all | Expected downtime |
| Load shedding in progress | Suppress non-critical | Temporary valid state |

---

## 5. Prometheus Alert Rules

### 5.1 Alert Rules Configuration

Save to: `.prometheus/rules/slo-alerts.yml`

```yaml
groups:
  - name: slo_burn_rate_alerts
    interval: 30s
    rules:
      # Tier 1: 99.9% SLO - Fast Burn (5 min window)
      - alert: Tier1FastBurnRate
        expr: |
          (sum(rate(http_requests_total{status=~"5[0-9]{2}"}[5m])) by (service)
          /
          sum(rate(http_requests_total[5m])) by (service))
          > 0.005
        for: 5m
        labels:
          severity: critical
          slo_tier: tier1
          burn_window: 5m
        annotations:
          summary: "{{ $labels.service }} - Fast burn rate (5x) detected"
          description: |
            Service: {{ $labels.service }}
            Current Error Rate: {{ $value | humanizePercentage }}
            SLO Target: 99.9%
            Burn Rate: {{ $value | div 0.001 }}x
            Action: Page on-call immediately, start incident

      # Tier 1: 99.9% SLO - Slow Burn (1 hour window)
      - alert: Tier1SlowBurnRate
        expr: |
          (sum(rate(http_requests_total{status=~"5[0-9]{2}"}[1h])) by (service)
          /
          sum(rate(http_requests_total[1h])) by (service))
          > 0.002
        for: 60m
        labels:
          severity: high
          slo_tier: tier1
          burn_window: 1h
        annotations:
          summary: "{{ $labels.service }} - Slow burn rate (2x) detected"
          description: |
            Service: {{ $labels.service }}
            Current Error Rate: {{ $value | humanizePercentage }}
            SLO Target: 99.9%
            Burn Rate: {{ $value | div 0.001 }}x
            Action: Alert on-call, investigate within 1 hour

      # Tier 2: 99.5% SLO - Fast Burn (5 min window)
      - alert: Tier2FastBurnRate
        expr: |
          (sum(rate(http_requests_total{status=~"5[0-9]{2}"}[5m])) by (service)
          /
          sum(rate(http_requests_total[5m])) by (service))
          > 0.025
        for: 5m
        labels:
          severity: critical
          slo_tier: tier2
          burn_window: 5m
        annotations:
          summary: "{{ $labels.service }} - Fast burn rate (5x) detected"
          description: |
            Service: {{ $labels.service }}
            Current Error Rate: {{ $value | humanizePercentage }}
            SLO Target: 99.5%
            Burn Rate: {{ $value | div 0.005 }}x
            Action: Page on-call immediately, start incident

      # Tier 2: 99.5% SLO - Slow Burn (1 hour window)
      - alert: Tier2SlowBurnRate
        expr: |
          (sum(rate(http_requests_total{status=~"5[0-9]{2}"}[1h])) by (service)
          /
          sum(rate(http_requests_total[1h])) by (service))
          > 0.01
        for: 60m
        labels:
          severity: high
          slo_tier: tier2
          burn_window: 1h
        annotations:
          summary: "{{ $labels.service }} - Slow burn rate (2x) detected"
          description: |
            Service: {{ $labels.service }}
            Current Error Rate: {{ $value | humanizePercentage }}
            SLO Target: 99.5%
            Burn Rate: {{ $value | div 0.005 }}x
            Action: Alert on-call, investigate within 1 hour

      # Tier 3: 99.0% SLO - Fast Burn (5 min window)
      - alert: Tier3FastBurnRate
        expr: |
          (sum(rate(http_requests_total{status=~"5[0-9]{2}"}[5m])) by (service)
          /
          sum(rate(http_requests_total[5m])) by (service))
          > 0.05
        for: 5m
        labels:
          severity: critical
          slo_tier: tier3
          burn_window: 5m
        annotations:
          summary: "{{ $labels.service }} - Fast burn rate (5x) detected"
          description: |
            Service: {{ $labels.service }}
            Current Error Rate: {{ $value | humanizePercentage }}
            SLO Target: 99.0%
            Burn Rate: {{ $value | div 0.01 }}x
            Action: Page on-call immediately, start incident

      # Tier 3: 99.0% SLO - Slow Burn (1 hour window)
      - alert: Tier3SlowBurnRate
        expr: |
          (sum(rate(http_requests_total{status=~"5[0-9]{2}"}[1h])) by (service)
          /
          sum(rate(http_requests_total[1h])) by (service))
          > 0.02
        for: 60m
        labels:
          severity: high
          slo_tier: tier3
          burn_window: 1h
        annotations:
          summary: "{{ $labels.service }} - Slow burn rate (2x) detected"
          description: |
            Service: {{ $labels.service }}
            Current Error Rate: {{ $value | humanizePercentage }}
            SLO Target: 99.0%
            Burn Rate: {{ $value | div 0.01 }}x
            Action: Alert on-call, investigate within 1 hour

      # Latency SLI Alerts - Tier 1
      - alert: Tier1HighLatency
        expr: |
          histogram_quantile(0.95, sum(rate(request_duration_seconds_bucket[5m])) by (le, service))
          > 0.2
        for: 10m
        labels:
          severity: high
          slo_tier: tier1
          sli_type: latency
        annotations:
          summary: "{{ $labels.service }} - P95 latency exceeded (> 200ms)"
          description: |
            Service: {{ $labels.service }}
            Current P95 Latency: {{ $value | humanizeDuration }}
            SLO Target: 50ms
            Action: Investigate database queries, cache hits, compute resources

      # Latency SLI Alerts - Tier 2
      - alert: Tier2HighLatency
        expr: |
          histogram_quantile(0.95, sum(rate(request_duration_seconds_bucket[5m])) by (le, service))
          > 0.3
        for: 10m
        labels:
          severity: high
          slo_tier: tier2
          sli_type: latency
        annotations:
          summary: "{{ $labels.service }} - P95 latency exceeded (> 300ms)"
          description: |
            Service: {{ $labels.service }}
            Current P95 Latency: {{ $value | humanizeDuration }}
            SLO Target: 200ms
            Action: Investigate database queries, cache hits, compute resources

      # Monthly SLO Breach Detection
      - alert: MonthlyBudgetExhausted
        expr: |
          (sum(increase(http_requests_total{status=~"5[0-9]{2}"}[30d])) by (service)
          /
          sum(increase(http_requests_total[30d])) by (service))
          >= on(service) group_left() slo_target_monthly
        for: 5m
        labels:
          severity: critical
          alert_type: slo_breach
        annotations:
          summary: "{{ $labels.service }} - SLO breached (30-day window)"
          description: |
            Service: {{ $labels.service }}
            Action: Start incident postmortem, blameless review, publish RCA
```

---

## 6. SLO Breach Response Runbooks

See dedicated runbook files for detailed procedures:

- **slo-breach-critical.md**: Response to P1 Critical SLO breaches (fast burn)
- **slo-breach-high.md**: Response to P2 High SLO breaches (slow burn)
- **error-budget-exhausted.md**: Response when error budget reaches 0%
- **latency-sli-breach.md**: Response to sustained latency SLI violations

---

## 7. Dashboard Configuration

### Grafana SLO Dashboard

Key panels:

1. **Error Budget Overview**
   - Stacked area chart: Budget consumed vs. remaining by service
   - Color coding: Green (> 50%), Yellow (25-50%), Red (< 25%)

2. **Burn Rate Heatmap**
   - X-axis: Service
   - Y-axis: Time (1h windows)
   - Color intensity: Burn rate (0x to 5x+)

3. **SLI Trends**
   - Availability % (30-day rolling)
   - P95 Latency (30-day rolling)
   - Error Rate % (30-day rolling)

4. **Alert Firing History**
   - Timeline of all SLO alerts fired
   - Grouped by service and severity

5. **Error Budget Forecast**
   - Projected budget exhaustion date at current burn rate
   - Linear extrapolation from past 7 days

---

## 8. Operational Procedures

### 8.1 Weekly SLO Review

**Schedule**: Every Monday 09:00 UTC
**Duration**: 30 minutes
**Attendees**: Engineering lead, on-call engineer, service owners

**Agenda**:
1. Review breached SLOs from past week
2. Analyze burn rates and trends
3. Identify patterns in errors
4. Update error budget forecast
5. Prioritize improvements for next sprint

**Output**: Weekly SLO report (email + Slack)

### 8.2 Monthly SLO Review

**Schedule**: 1st of month 08:00 UTC
**Duration**: 1 hour
**Attendees**: Engineering lead, product, ops team

**Agenda**:
1. Review month-end SLO compliance
2. Analyze all incidents from month
3. Calculate actual vs. target reliability
4. Review error budget utilization
5. Plan reliability improvements for next month

**Output**: Monthly reliability report (public + internal)

### 8.3 Quarterly SLO Adjustment

**Schedule**: Q1/Q2/Q3/Q4 planning meetings
**Duration**: 1.5 hours
**Attendees**: Engineering leadership, product, customers

**Agenda**:
1. Review SLO performance vs. targets
2. Assess if targets are appropriate
3. Identify services that need SLO changes
4. Plan reliability initiatives
5. Communicate changes to stakeholders

**Output**: Updated SLO targets for next quarter (documented change)

---

## 9. Governance and Change Control

### 9.1 SLO Target Changes

**Approval Process**:
1. Engineering lead proposes change + justification
2. Review by ops team (1 week)
3. Approval by engineering director
4. Announcement to stakeholders
5. Implementation with 30-day grace period for old target

**Justified Reasons for SLO Changes**:
- Service was consistently exceeding target (increase SLO)
- Business requirements changed (increase or decrease SLO)
- New dependency added (may require SLO change)
- Cost/benefit analysis showed different target is appropriate

**Not Acceptable Reasons**:
- "Team is struggling to meet this SLO" (improve reliability instead)
- "We exceeded budget last month" (reduce error rate instead)

### 9.2 Alert Rule Changes

**Process**:
1. Test in non-production first
2. Deploy during low-traffic period
3. Monitor for alert spam (false positives)
4. Document alert purpose and thresholds
5. Review effectiveness weekly for first month

---

## 10. Metrics and Reporting

### 10.1 Key Metrics

**DORA Metrics Integration**:
- **Deployment Frequency**: Tracked separately, not SLO-dependent
- **Lead Time for Change**: Tracked separately, not SLO-dependent
- **Mean Time to Recovery (MTTR)**: Directly tied to SLO breach response
- **Change Failure Rate**: Incidents caused by recent deployments vs. total deployments

**SLO-Specific Metrics**:
- **Availability Percentage**: Monthly uptime by service
- **Error Budget Burn Rate**: How fast error budget is consumed
- **Time to Detect (MTTD)**: From error introduction to alert firing
- **Time to Resolve (MTTR)**: From alert firing to full recovery

### 10.2 Reporting

**Daily Report** (automated email, 09:00 UTC):
- Previous day availability %
- Current error budget consumption
- Any critical alerts fired
- Forecast: budget exhaustion date

**Weekly Report** (Slack, Mondays 09:00 UTC):
- 7-day availability by service
- Burn rate trends
- Incident summary (if any)
- Action items from SLO review

**Monthly Report** (public + internal, Slack + email):
- 30-day availability vs. target (SLO compliance %)
- Error budget utilization
- All incidents and RCAs
- Reliability improvements delivered
- Forecast for next month

---

## Appendix A: SLI Calculation Examples

### Example 1: Availability SLI Calculation

```
Time Window: 1 hour
Total Requests: 10,000
Successful Requests (2xx, 3xx): 9,950
Failed Requests (5xx, timeout): 50

Availability = 9,950 / 10,000 * 100 = 99.5%

For 99.9% SLO:
Burn Rate = 0.005 / 0.001 = 5x burn
Error Budget for 1 hour = 0.001 * 60 min = 0.06 minutes = 3.6 seconds
Actual consumption = 0.005 * 60 min = 0.3 minutes = 18 seconds
Budget consumed at 5x rate
```

### Example 2: Latency SLI Calculation

```
Measurement Period: 5 minutes
Sample Size: 500 requests

Sorted response times (ms): [10, 12, 15, ..., 195, 198, 200, 205, 210, ...]
95th percentile position: 500 * 0.95 = 475th request
P95 value: 198ms

For 99.5% SLO with P95 target of 200ms:
Current P95: 198ms
Status: PASSING (< 200ms)
Buffer: 2ms until SLO breach
```

---

## Appendix B: Severity Classification Matrix

| Severity | Error Rate | SLI | Impact | ERT | Action |
|----------|-----------|-----|--------|-----|--------|
| **P1 Critical** | > 5% OR availability < 95% | Latency P95 > 1s | Complete outage or near-outage | < 4h | Page all-hands, start incident |
| **P2 High** | 1-5% OR availability 95-99.5% | Latency P95 > 500ms | Partial outage, user-facing | < 8h | Page on-call, senior engineer |
| **P3 Medium** | 0.1-1% OR availability > 99.5% | Latency P95 > 200ms | Degraded experience | < 24h | Alert team, schedule fix |
| **P4 Low** | < 0.1% AND availability > 99.9% | Latency P95 normal | No user impact | < 72h | Log ticket, backlog |

---

**End of SLO Framework Document**

*This framework is the source of truth for all MAIS+ reliability commitments. All alerts, dashboards, and runbooks derive from these definitions.*
