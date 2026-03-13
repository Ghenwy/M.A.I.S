# SLO Breach Response Runbook

MAIS+ Production SLO Incident Response Guide

Severity: P1-P3 (depends on service and breach magnitude)
Last Updated: 2026-03-12
Status: Production-Ready

---

## Quick Reference

**When to use this runbook**:

- Any service breaching its SLO target for > 5 minutes
- Error rate > 0.5% (for 99.9% SLO services)
- Latency p95 > 500ms (for dashboard SLO)
- Timeout rate > 0.1%
- Burn rate > 2x for 1 hour
- Error budget < 10% remaining

**Escalation Path**:

1. (0-5 min) On-call SRE - execute STEP-001 through STEP-005
2. (5-15 min) Service owner - join incident, provide context
3. (15+ min) Engineering manager - if mitigation stalled

---

## SEV MATRIX

| Severity | Service | Breach Criteria | Budget Impact | Response | ERT |
|----------|---------|-----------------|---|---|---|
| **P1 Critical** | API Gateway | Error > 0.5% or unavailable | > 50%/hour | All-hands | < 4h |
| **P1 Critical** | Auth Service | Error > 1% or unavailable | > 50%/hour | All-hands | < 4h |
| **P1 Critical** | WebOS Server | Unresponsive > 2 min | > 50%/hour | Immediate | < 4h |
| **P2 High** | Dashboard | Latency p95 > 1000ms for 10 min | 10-20%/hour | On-call + owner | < 8h |
| **P2 High** | Any service | Burn rate > 5x for 1 hour | > 20%/hour | On-call + owner | < 8h |
| **P3 Medium** | Agent Lab | Unavailable for 15 min | < 5%/hour | Slack + sprint | < 24h |

---

## PHASE 1: DETECTION & VERIFICATION (0-2 min)

### STEP-001: Alert Reception

**Action**: Receive and acknowledge alert from PagerDuty/Prometheus.

**Expected Alert Information**:

```json
{
  "alert": "HighErrorRate|HighLatency|HighTimeoutRate|ErrorBudgetLow",
  "service": "api-gateway|auth-service|dashboard|webos-server|agent-lab",
  "severity": "critical|warning",
  "value": "0.75% error rate or 650ms latency",
  "timestamp": "2026-03-12T10:15:30Z"
}
```

**Command**: Check Grafana dashboard for confirmation.

```bash
# Open dashboard in browser
open "http://localhost:3000/d/slo-overview"

# Or verify via command line
curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"rate(http_errors_5xx_total[5m])/rate(http_requests_total[5m])*100"}' \
  | jq '.data.result[0].value'
```

**Expected Output**: Current value matching alert threshold.

**Verify**: Confirm alert is not flapping (recent similar alerts).

```bash
# Check alert history (last 10 minutes)
curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"ALERTS{alertstate=\"firing\"}" }' \
  | jq '.data.result | length'
# Should show >= 1 if alert is active
```

**On Failure**:

- If alert received but metric shows normal: Alert may be stale, proceed with STEP-002 anyway
- If metric unavailable: Assume alert is accurate, proceed to STEP-002

---

### STEP-002: Classify Incident Severity

**Action**: Determine severity level using SEV matrix above.

**Command**: Gather incident data.

```bash
# Get current error rate
ERROR_RATE=$(curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"rate(http_errors_5xx_total[5m])/rate(http_requests_total[5m])*100"}' \
  | jq '.data.result[0].value[1]' | bc)

# Get service availability
SERVICE_AVAILABILITY=$(curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"1-(rate(http_errors_5xx_total[30d])/rate(http_requests_total[30d]))"}' \
  | jq '.data.result[0].value[1]' | bc)

# Calculate burn rate
BURN_RATE=$(echo "scale=2; $ERROR_RATE / 0.1" | bc)

echo "Error Rate: ${ERROR_RATE}%"
echo "30-day Availability: ${SERVICE_AVAILABILITY}%"
echo "Burn Rate: ${BURN_RATE}x"
```

**Expected Output**:

```text
Error Rate: 0.75%
30-day Availability: 99.88%
Burn Rate: 7.50x
```

**Classify Severity**:

- If error rate > 0.5% OR burn rate > 5x: **P1 CRITICAL** -> Escalate immediately
- If error rate 0.1-0.5% OR burn rate 2-5x: **P2 HIGH** -> Page service owner
- If error rate < 0.1% OR burn rate < 2x: **P3 MEDIUM** -> Slack notification only

**Verify**: Confirm classification matches SEV matrix.

**On Failure**:

- If metrics unavailable: Classify as P1 (assume worst case)
- If multiple services affected: Use highest severity

---

### STEP-003: Notify Stakeholders

**Action**: Send incident notification to on-call team.

**Command**: Notify via PagerDuty, Slack, and email.

**For P1 Critical (0 minutes)**:

```bash
# Escalate to all on-call
curl -X POST "https://events.pagerduty.com/v2/enqueue" \
  -H "Content-Type: application/json" \
  -d '{
    "routing_key": "R123...",
    "event_action": "trigger",
    "payload": {
      "summary": "API Gateway SLO Breach: Error rate 0.75% (P1 Critical)",
      "severity": "critical",
      "source": "Prometheus",
      "custom_details": {
        "error_rate": "0.75%",
        "slo_target": "99.9%",
        "burn_rate": "7.5x",
        "runbook": "runbooks/slo-breach-response.md"
      }
    }
  }'

# Post to #incidents Slack channel
slack_msg="@here P1 CRITICAL: API Gateway SLO Breach\\n
- Error Rate: 0.75% (threshold: 0.1%)\\n
- Burn Rate: 7.5x\\n
- Status: Incident response started\\n
- Runbook: /runbooks/slo-breach-response.md"

curl -X POST -d "payload={\"channel\":\"#incidents\",\"text\":\"$slack_msg\"}" \
  https://hooks.slack.com/services/YOUR/WEBHOOK
```

**For P2 High (5-10 minutes)**:

```bash
# Notify via Slack + email
slack_msg="@on-call P2 HIGH: Dashboard SLO Breach\\n
- Latency p95: 750ms (threshold: 500ms)\\n
- Duration: 8 minutes\\n
- Service Owner: contact-me"

curl -X POST -d "payload={\"channel\":\"#incidents\",\"text\":\"$slack_msg\"}" \
  https://hooks.slack.com/services/YOUR/WEBHOOK

# Email notification
mail -s "P2 Alert: Dashboard Latency SLO Breach" \
  dashboard-owner@example.com << EOF
Dashboard latency SLI breach detected.
p95 latency: 750ms (threshold: 500ms)
Runbook: /runbooks/slo-breach-response.md
EOF
```

**For P3 Medium (Slack only)**:

```bash
slack_msg="P3 MEDIUM: Agent Lab offline for 15 minutes\\n
- Service: Agent Lab\\n
- Duration: 15 minutes\\n
- Impact: Development environment only\\n
- Action: Page SRE if persists > 30 min"

curl -X POST -d "payload={\"channel\":\"#incidents\",\"text\":\"$slack_msg\"}" \
  https://hooks.slack.com/services/YOUR/WEBHOOK
```

**Expected Output**: Notification sent successfully (HTTP 200).

**Verify**: Confirm team acknowledged in Slack/PagerDuty.

**On Failure**:

- If Slack unavailable: Try email directly
- If PagerDuty unavailable: Page manually via phone

---

## PHASE 2: ROOT CAUSE INVESTIGATION (2-10 min)

### STEP-004: Initial Diagnostics

**Action**: Perform rapid diagnostics to identify root cause category.

**Command**: Run diagnostic suite.

```bash
#!/bin/bash
# SLO Breach Diagnostic Suite

echo "=== SERVICE HEALTH ==="
# Check pod status
kubectl get pods -n production -l app=api-service --field-selector=status.phase=Running

echo "=== ERROR PATTERNS ==="
# Get recent error logs
kubectl logs -n production -l app=api-service --tail=50 --timestamps=true \
  --since=10m | grep -i "error\|exception\|panic" | tail -10

echo "=== RESOURCE UTILIZATION ==="
# Check CPU and memory
kubectl top pods -n production -l app=api-service --no-headers

echo "=== DATABASE CONNECTIVITY ==="
# Check connection pool
curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"db_connections_in_use"}' | jq '.data.result[0].value[1]'

echo "=== DEPENDENCY STATUS ==="
# Check upstream services
for service in auth-service database cache; do
  curl -s http://$service:3000/health && echo "OK" || echo "FAIL"
done
```

**Expected Output**:

```text
=== SERVICE HEALTH ===
NAME                 READY   STATUS    RESTARTS   AGE
api-service-5d8b4f2k 1/1     Running   0          2h

=== ERROR PATTERNS ===
2026-03-12T10:14:23Z ERROR [db-pool] Connection pool exhausted: max (50) reached

=== RESOURCE UTILIZATION ===
450m  1.2Gi

=== DATABASE CONNECTIVITY ===
50 (connections in use)

=== DEPENDENCY STATUS ===
OK
OK
OK
```

**Root Cause Categories** (based on error patterns):

| Error Pattern | Root Cause | Action |
|---|---|---|
| "Connection pool exhausted" | Database overload | STEP-005A: Scale DB connections |
| "OOMKilled" or "OutOfMemory" | Memory leak | STEP-005B: Restart or rollback |
| "timeout" or "connection refused" | Upstream service down | STEP-005C: Check dependency |
| "NullPointerException" | Code regression | STEP-005D: Consider rollback |
| "High CPU/Memory" | Resource exhaustion | STEP-005E: Scale up pods |

**On Failure**:

- If logs unavailable: Check if logging is disabled
- If kubectl unavailable: Use SSH to check directly
- If diagnostics inconclusive: Escalate to STEP-005

---

### STEP-005: Execute Mitigation

**Action**: Execute mitigation based on root cause category (5-30 min target).

---

#### STEP-005A: Database Connection Pool Exhaustion

**Trigger**: "Connection pool exhausted" in logs OR connection usage > 95%

**Command**: Increase connection pool or restart service.

```bash
# Check current pool size
curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"db_connections_max"}' | jq '.data.result[0].value[1]'

# Check connection usage
USAGE=$(curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"db_connections_in_use / db_connections_max * 100"}' \
  | jq '.data.result[0].value[1]')

if (( $(echo "$USAGE > 95" | bc -l) )); then
  # Kill idle connections
  kubectl exec -n production svc/api-service -- \
    psql -d production -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle' LIMIT 10;"

  # If usage still high, increase pool size
  kubectl set env deployment/api-service -n production DB_POOL_SIZE=100 --record

  # Trigger rolling restart
  kubectl rollout restart deployment/api-service -n production
fi
```

**Expected Output**: Service recovers within 2 minutes.

**Verify**:

```bash
# Check connection pool usage drops below 60%
timeout 120 bash -c 'while true; do
  USAGE=$(curl -s "https://prometheus:9090/api/v1/query" \
    -d "{\"query\":\"db_connections_in_use / db_connections_max * 100\"}" | jq ".data.result[0].value[1]")
  echo "Usage: $USAGE%"
  if (( $(echo "$USAGE < 60" | bc -l) )); then
    echo "Pool recovered"
    break
  fi
  sleep 10
done'
```

**On Failure**: ESCALATE to database team if issue persists > 5 minutes.

---

#### STEP-005B: Memory Leak or OOM

**Trigger**: "OOMKilled" in events OR memory growing consistently

**Command**: Perform rolling restart.

```bash
# Confirm memory pressure
kubectl describe node -l role=worker | grep -A 5 "MemoryPressure"

# Perform rolling restart
kubectl rollout restart deployment/api-service -n production

# Wait for restart to complete
timeout 120 kubectl rollout status deployment/api-service -n production
```

**Expected Output**: All pods restarted, error rate returns to normal.

**Verify**:

```bash
# Check error rate dropped
curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"rate(http_errors_5xx_total[5m])/rate(http_requests_total[5m])*100"}' \
  | jq '.data.result[0].value[1]'
# Should be < 0.1%
```

**On Failure**: If OOM persists after restart, ESCALATE for memory leak investigation.

---

#### STEP-005C: Upstream Dependency Down

**Trigger**: "503 Service Unavailable" or "connection refused" in logs

**Command**: Check upstream service and activate fallback.

```bash
# Verify upstream is actually down
curl -s -w "Status: %{http_code}\n" http://upstream-service:3000/health

# If down, check if fallback available
kubectl get deployment -n production -l "fallback=true" | grep -v NAME

# If fallback available, switch to it
kubectl set env deployment/api-service -n production \
  UPSTREAM_URL=http://upstream-fallback:3000 --record

# Notify upstream service owner
slack_msg="Upstream service down, switched to fallback. ETA for recovery?"
curl -X POST -d "payload={\"channel\":\"#incidents\",\"text\":\"$slack_msg\"}" \
  https://hooks.slack.com/services/YOUR/WEBHOOK
```

**Expected Output**: Requests route to fallback service.

**Verify**:

```bash
# Check error rate with fallback
curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"rate(http_errors_5xx_total[5m])/rate(http_requests_total[5m])*100"}' \
  | jq '.data.result[0].value[1]'
# Should drop significantly
```

**On Failure**: If fallback also unavailable, ESCALATE to incident commander.

---

#### STEP-005D: Code Regression (Recent Deployment)

**Trigger**: "NullPointerException" or "TypeError" in logs AND recent deployment within 1 hour

**Command**: Check recent deployments and rollback if needed.

```bash
# Check deployment history
kubectl rollout history deployment/api-service -n production | head -5

# If recent deployment detected, check for changes
kubectl rollout history deployment/api-service -n production --revision=1 \
  --revision=2 --compare

# If suspected, perform rollback
if [ $(kubectl rollout history deployment/api-service -n production | wc -l) -gt 2 ]; then
  # Rollback to previous version
  kubectl rollout undo deployment/api-service -n production --to-revision=0

  # Wait for rollout
  timeout 120 kubectl rollout status deployment/api-service -n production
fi
```

**Expected Output**: Service rolls back to previous stable version.

**Verify**:

```bash
# Confirm error rate drops
curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"rate(http_errors_5xx_total[5m])/rate(http_requests_total[5m])*100"}' \
  | jq '.data.result[0].value[1]'
# Should be < 0.1%

# Create incident ticket to investigate deployment
curl -X POST "https://jira.example.com/rest/api/3/issue" \
  -H "Authorization: Bearer $JIRA_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "fields": {
      "project": {"key": "INCIDENT"},
      "summary": "Investigate rollback of api-service",
      "description": "Rollback performed due to code regression"
    }
  }'
```

**On Failure**: If rollback fails, ESCALATE to service owner immediately.

---

#### STEP-005E: Resource Exhaustion (High CPU/Memory)

**Trigger**: CPU > 80% OR Memory > 85% for > 5 minutes

**Command**: Scale up replicas.

```bash
# Check current replica count
REPLICAS=$(kubectl get deployment/api-service -n production --no-headers | awk '{print $2}')
echo "Current replicas: $REPLICAS"

# Scale up by 50%
NEW_REPLICAS=$((REPLICAS * 3 / 2))
kubectl scale deployment/api-service -n production --replicas=$NEW_REPLICAS --record

# Wait for new pods to be ready
timeout 180 kubectl rollout status deployment/api-service -n production
```

**Expected Output**: Additional pods created and become ready.

**Verify**:

```bash
# Monitor error rate as new pods come online
watch -n 5 'curl -s "https://prometheus:9090/api/v1/query" \
  -d "{\"query\":\"rate(http_errors_5xx_total[5m])/rate(http_requests_total[5m])*100\"}" \
  | jq ".data.result[0].value[1]"'
# Should drop as pods come online
```

**On Failure**: If scaling doesn't help, investigate root cause (possible memory leak).

---

## PHASE 3: VERIFICATION & RECOVERY (10-30 min)

### STEP-006: Verify SLO Recovery

**Action**: Confirm service is healthy and SLO target is being met.

**Command**: Run comprehensive health check.

```bash
#!/bin/bash
# SLO Recovery Verification

echo "=== STEP 1: Error Rate Check ==="
ERROR_RATE=$(curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"rate(http_errors_5xx_total[5m])/rate(http_requests_total[5m])*100"}' \
  | jq '.data.result[0].value[1]')

if (( $(echo "$ERROR_RATE < 0.1" | bc -l) )); then
  echo "✓ Error rate OK: $ERROR_RATE%"
else
  echo "✗ Error rate still elevated: $ERROR_RATE%"
  exit 1
fi

echo ""
echo "=== STEP 2: Pod Status Check ==="
FAILED_PODS=$(kubectl get pods -n production -l app=api-service \
  --field-selector=status.phase!=Running | grep -v NAME | wc -l)

if [ $FAILED_PODS -eq 0 ]; then
  echo "✓ All pods running"
else
  echo "✗ Failed pods detected: $FAILED_PODS"
  exit 1
fi

echo ""
echo "=== STEP 3: Health Endpoint Check ==="
HEALTH=$(curl -s -w "\n%{http_code}" "https://api.production.example.com/health")
HTTP_CODE=$(echo "$HEALTH" | tail -1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✓ Health endpoint OK"
else
  echo "✗ Health endpoint failed: HTTP $HTTP_CODE"
  exit 1
fi

echo ""
echo "=== STEP 4: Latency Check ==="
LATENCY=$(curl -s "https://prometheus:9090/api/v1/query" \
  -d '{"query":"histogram_quantile(0.95,rate(http_request_duration_ms_bucket[5m]))"}' \
  | jq '.data.result[0].value[1]')

if (( $(echo "$LATENCY < 500" | bc -l) )); then
  echo "✓ Latency OK: ${LATENCY}ms"
else
  echo "✗ Latency still high: ${LATENCY}ms"
  exit 1
fi

echo ""
echo "✓ ALL CHECKS PASSED - SLO RECOVERED"
```

**Expected Output**:

```text
=== STEP 1: Error Rate Check ===
✓ Error rate OK: 0.05%

=== STEP 2: Pod Status Check ===
✓ All pods running

=== STEP 3: Health Endpoint Check ===
✓ Health endpoint OK

=== STEP 4: Latency Check ===
✓ Latency OK: 285ms

✓ ALL CHECKS PASSED - SLO RECOVERED
```

**Verify**: Monitor for 5-10 minutes to ensure stability.

```bash
# Set alarm to check again in 5 minutes
(sleep 300; echo "Verify SLO recovery") | espeak
```

**On Failure**:

- If error rate still > 0.1%: ESCALATE to secondary (service owner)
- If pods still failing: Check logs for startup errors
- If latency still high: Check database and cache status

---

### STEP-007: Update Incident Record

**Action**: Document incident details and timeline.

**Command**: Create incident report.

```bash
#!/bin/bash
# Create incident report

INCIDENT_ID="INC-$(date +%Y%m%d-%H%M%S)"
DURATION_SECONDS=$(($(date +%s) - START_TIME_EPOCH))
DURATION_MINUTES=$((DURATION_SECONDS / 60))

cat > /tmp/incident-reports/${INCIDENT_ID}.json <<EOF
{
  "incident_id": "$INCIDENT_ID",
  "service": "api-gateway",
  "severity": "P1",
  "start_time": "2026-03-12T10:15:00Z",
  "end_time": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "duration_minutes": $DURATION_MINUTES,
  "mttr_minutes": $DURATION_MINUTES,
  "mttr_target_minutes": 15,
  "mttd_minutes": 2,
  "root_cause": "database_connection_pool_exhaustion",
  "root_cause_analysis": "Recent traffic spike exhausted connection pool (50 connections). Connections were idle waiting for upstream service response.",
  "mitigation": "killed_idle_connections, scaled_pool_to_100",
  "affected_users": "all external users",
  "peak_error_rate": 0.75,
  "error_budget_consumed_pct": 2.5,
  "slo_target": 99.9,
  "burn_rate_peak": 7.5,
  "status": "resolved",
  "follow_up_actions": [
    "Implement connection pool monitoring",
    "Add upstream timeout to prevent idle connections",
    "Load test with 2x expected traffic"
  ]
}
EOF

echo "Incident report: /tmp/incident-reports/${INCIDENT_ID}.json"
```

**Expected Output**:

```text
Incident report: /tmp/incident-reports/INC-20260312-102800.json
```

**Verify**: Confirm report is valid JSON.

```bash
jq . /tmp/incident-reports/${INCIDENT_ID}.json > /dev/null && echo "Valid JSON" || echo "Invalid JSON"
```

**On Failure**: If file creation fails, document manually.

---

## PHASE 4: POST-INCIDENT ACTIONS (30-60+ min)

### STEP-008: Post-Mortem & Learning

**Action**: Schedule post-incident review and document learnings.

**Command**: Create post-mortem ticket.

```bash
# Create post-mortem ticket in Jira
curl -X POST "https://jira.example.com/rest/api/3/issue" \
  -H "Authorization: Bearer $JIRA_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "fields": {
      "project": {"key": "INCIDENT"},
      "issuetype": {"name": "Post-Mortem"},
      "summary": "Post-Mortem: API Gateway SLO Breach (INC-20260312-101500)",
      "description": "Root cause: Database connection pool exhaustion\\n\\nTimeline:\\n- 10:15 Alert fires (error rate > 0.5%)\\n- 10:17 Root cause identified (connection pool)\\n- 10:20 Mitigation applied (kill idle connections, scale pool)\\n- 10:23 Service recovered (error rate < 0.1%)\\n\\nLearnings:\\n1. No upstream timeout on database connections\\n2. No connection pool monitoring/alerts\\n3. Load test needed for 2x traffic\\n\\nOwner: Service Owner Name",
      "customfields": {
        "postmortem_date": "2026-03-13T10:00:00Z",
        "postmortem_attendees": "SRE-lead, service-owner, manager"
      }
    }
  }'

# Schedule post-mortem meeting
curl -X POST "https://calendar.example.com/api/events" \
  -H "Authorization: Bearer $CALENDAR_TOKEN" \
  -d '{
    "title": "Post-Mortem: API Gateway SLO Breach",
    "start": "2026-03-13T10:00:00Z",
    "end": "2026-03-13T11:00:00Z",
    "attendees": ["sre-lead@example.com", "service-owner@example.com", "manager@example.com"]
  }'
```

**Expected Output**: Post-mortem ticket and calendar invite created.

**On Failure**: If ticket creation fails, schedule meeting manually.

---

### STEP-009: Root Cause Analysis (RCA) - Follow-up

**Deliverables** (within 24 hours):

```markdown
# Root Cause Analysis Report

## Timeline
- 10:15:00 UTC: Alert fired (error rate > 0.5%)
- 10:17:00 UTC: Root cause identified (connection pool exhaustion)
- 10:20:00 UTC: Mitigation applied (killed idle connections, scaled pool)
- 10:23:00 UTC: Service recovered

## Root Cause
Database connection pool exhausted due to:
1. Traffic spike (2x normal load)
2. Upstream database responding slowly (300ms latency)
3. Connections held open waiting for responses
4. Pool size (50) insufficient for load pattern

## Contributing Factors
- No connection pool monitoring/alerts
- No upstream timeout on database connections
- Load test did not include 2x traffic scenario
- No circuit breaker for slow upstream

## Permanent Fixes
1. **Monitoring**: Add alert when pool > 60% utilized
2. **Code**: Add upstream timeout to database queries (1 second)
3. **Testing**: Add load test scenario for 2x traffic
4. **Architecture**: Consider connection pooling layer (pgBouncer)

## Prevention
- Quarterly load testing with 2x expected peak traffic
- Connection pool monitoring and auto-scaling
- Upstream dependency timeouts
- Circuit breaker pattern for slow dependencies
```

**On Failure**:

- If RCA cannot be completed within 24h: Notify engineering manager, request 48h extension with justification.
- If root cause remains unknown after 48h: Escalate to mais_ops_docs_master for blameless postmortem facilitation.
- If contributing factors unresolvable (third-party dependency): Document as accepted risk with monitoring improvement.

---

## Escalation & Communication

### PagerDuty Escalation Path

1. **Primary** (Page immediately): On-call SRE
   - Expected response: 5 minutes
   - If no ack: Page secondary after 3 minutes

2. **Secondary** (Page after 15 min): Service Owner
   - Expected response: 10 minutes
   - If no ack: Page tertiary after 5 minutes

3. **Tertiary** (Page after 20 min): Engineering Manager
   - Expected response: 15 minutes
   - If no response: Page VP Engineering

---

### Slack Notification Template

```text
:warning: P1 CRITICAL: API Gateway SLO Breach
Service: API Gateway
Severity: P1 Critical
Time: 2026-03-12T10:15:00Z

Metrics:
- Error Rate: 0.75% (SLO: 99.9%, threshold: 0.1%)
- Burn Rate: 7.5x daily budget
- Duration: 8 minutes
- Affected Users: All external users

Status:
- Cause: Database connection pool exhausted
- Action: Killed idle connections, scaled pool to 100
- ETA Recovery: 5 minutes

Links:
- Dashboard: http://localhost:3000/d/slo-overview
- Incident: INC-20260312-101500
- Runbook: /runbooks/slo-breach-response.md

Incident Commander: @on-call-sre
```

---

## Rollback Decision Tree

```text
IF (error_rate > 0.5% OR latency_p95 > 1000ms) AND
   (recent_deployment within 1 hour) AND
   (logs show NullPointerException OR TypeError)
THEN
  -> Consider rollback
  -> Execute STEP-005D

IF rollback_successful AND error_rate < 0.1%
THEN
  -> Incident resolved
  -> Create ticket for code review

ELSE IF mitigation_failed for > 5 minutes
THEN
  -> ESCALATE to secondary (service owner)
  -> Assess if rollback needed
```

---

## Common Patterns & Solutions

### Pattern 1: Error Rate Spike on Deployments

**Indicator**: Error rate jumps within 5 minutes of deployment
**Root Cause**: Code regression, incomplete migration, or feature flag issue
**Solution**: Rollback (STEP-005D)
**Prevention**: Canary deployment (5% traffic), automated smoke tests

### Pattern 2: Gradual Latency Increase

**Indicator**: p95 latency increases gradually over hours
**Root Cause**: Memory leak, connection leak, or query performance degradation
**Solution**: Restart/rollback if memory leak, or optimize queries
**Prevention**: Memory profiling in staging, query analysis

### Pattern 3: Dependency-Driven Outage

**Indicator**: Timeouts spike when upstream service is slow
**Root Cause**: No timeout on upstream calls, no circuit breaker
**Solution**: Enable fallback or wait for upstream recovery
**Prevention**: Upstream timeouts, circuit breaker pattern, fallback logic

### Pattern 4: Capacity-Driven Outage

**Indicator**: Error rate increases with load, CPU/memory high
**Root Cause**: Insufficient resources for actual traffic
**Solution**: Scale up pods immediately
**Prevention**: Load testing, auto-scaling policies, capacity planning

---

## Success Criteria

**Incident is resolved when ALL of the following are true**:

- [ ] Error rate < 0.1% for 10 consecutive minutes
- [ ] All pods in Running state with 100% Ready
- [ ] Health endpoint returns 200 OK
- [ ] Latency p95 < 500ms
- [ ] Database connection pool < 60% utilized
- [ ] No ongoing alerts in Prometheus
- [ ] Status page shows "All Systems Operational"
- [ ] Incident ticket closed with root cause documented

---

## Related Documents

- `.claude/Framework/docs/SLO-SLI-FRAMEWORK.md` - Complete SLO framework
- `.claude/Framework/runbooks/http-500-production.md` - HTTP 500 handling
- `.claude/Framework/docs/prometheus-alerts.yaml` - Alert definitions

---

**Status**: PRODUCTION READY
**Last Tested**: 2026-03-12
**Next Review**: 2026-06-12 (Quarterly)

*MAIS+ SLO Breach Response Runbook v1.0*
*Deterministic incident response with measured recovery*
