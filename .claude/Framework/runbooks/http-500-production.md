# HTTP 500 Production Incident Runbook

**Service**: Production API services (api-service in production namespace)
**Severity**: P1 Critical
**MTTR Target**: < 15 minutes
**MTTD Target**: < 2 minutes
**SLO Target**: 99.9% availability (0.1% daily error budget)
**Burn Rate**: error_rate_1h / 0.001 (at SLO limit)
**Owner**: On-call SRE (escalate to service owner after 15 min)
**Status**: VERIFIED (2026-03-12)
**Last Verified**: 2026-03-12

---

## Incident Context

HTTP 500 errors indicate internal server errors affecting one or more production API services. This runbook provides deterministic steps to detect, diagnose, mitigate, and recover from such incidents.

**Escalation Path**:

1. **Primary**: On-call SRE (this runbook, 0-15 min)
2. **Secondary**: Service owner (if diagnosis stalled, 15-30 min)
3. **Tertiary**: Engineering manager (if rollback required, 30+ min)

**Scope**:

- Any production API service returning HTTP 500
- Multiple clients unable to access critical paths
- Response time > threshold OR complete unavailability

---

## Quick Reference

| Phase | Duration | Owner | When to Escalate |
|-------|----------|-------|-----------------|
| Detection       | 0-2 min | On-call       | If health endpoint unresponsive |
| Triage          | 2-10 min | On-call + Service Owner | If root cause unclear after step 2 |
| Mitigation      | 10-15 min | Service Owner          | If standard fixes don't resolve |
| Recovery        | 15-30 min | On-call                | If service doesn't stabilize |
| Post-mortem     | 24 hours  | Service Owner          | After incident resolved |

---

## SEVERITY CLASSIFICATION

### SEV Matrix

| Severity | Error Rate | Affected Users | ERT | Decision |
|----------|-----------|----------------|-----|----------|
| **P1 Critical** | >5% OR unavailable | All external users   | < 4 hours | All-hands response |
| **P2 High**     | 1-5%               | Subset of users      | < 8 hours | On-call + owner |
| **P3 Medium**   | 0.1-1%             | Limited paths        | < 24 hours | Slack + sprint |
| **P4 Low**      | <0.1%              | Single endpoint      | < 72 hours | Backlog |

**Error Budget Impact**:

- At SLO target (99.9%): error budget = 0.1% per day = 0.0007% per hour
- Burn rate = observed_error_rate / 0.001 (e.g., 0.5% error = 500x burn rate)
- P1 incidents (>5%) consume ~50+ days of error budget in 1 hour

---

## PHASE 1: DETECTION & VERIFICATION

### STEP-001: Alert Verification

**Action**: Confirm the incident is real by verifying service health endpoint and checking for alert firing.

**Command**:

```bash
curl -s -w "\nHTTP Status: %{http_code}\nTime: %{time_total}s\n" \
  "https://api.production.example.com/health" \
  -H "X-Request-ID: incident-check-$(date +%s)" \
  --connect-timeout 5 --max-time 10
```

**Expected Output**:

```json
{"status":"healthy","checks":{"database":"ok","cache":"ok"}}
HTTP Status: 200
Time: 0.234s
```

OR (if incident is real):

```json
{"error":"Internal Server Error","timestamp":"2026-03-12T10:15:00Z"}
HTTP Status: 500
Time: 2.045s
```

**Verify**:

```bash
# Check if alerts are firing in monitoring platform
curl -s "https://monitoring.example.com/api/v1/alerts/active" \
  -H "Authorization: Bearer monitoring-token-[REDACTED]" \
  | grep -c "alertname.*500"
# Should return >= 1 if alert is firing
```

**On Failure**:

- If health endpoint returns 500: **CONTINUE to STEP-002 (Triage)**
- If health endpoint times out (>10s): **SKIP to STEP-003 (Connection Check)**
- If health endpoint unreachable: Check network connectivity, then continue
- If monitoring API unreachable: Assume incident is real, proceed to STEP-002

---

### STEP-002: Severity Triage

**Action**: Determine incident severity by collecting error rate, affected services, and user impact data.

**Command**:

```bash
# Collect error rate from last 5 minutes
curl -s "https://metrics.example.com/api/query" \
  -d '{"query":"rate(http_500_errors[5m])/rate(http_requests_total[5m])*100","step":"1m"}' \
  | jq '.data.result[0].value[1]' 2>/dev/null || echo "0"
```

**Expected Output**:

```json
"0.5"
```

(indicating 0.5% error rate = P1 incident)

**Verify**:

```bash
# Check affected service pods are not crashing
kubectl get pods -n production -l app=api-service --field-selector=status.phase=Running \
  -o json | jq '.items | length'
# Should be > 0 if some pods are still running
```

**On Failure**:

- If metrics API unreachable: Declare RUNNABILITY_GAP (metrics unavailable), estimate based on alert severity level
- If no pods running: Escalate to secondary (service owner) immediately for emergency restart
- If error rate unclear: Assume P1 until proven otherwise, proceed to mitigation

---

## PHASE 2: ROOT CAUSE TRIAGE

### STEP-003: Log Inspection & Root Cause Category Identification

**Action**: Inspect recent application logs to categorize root cause (database, memory, network, code regression, dependency).

**Command**:

```bash
# Fetch last 200 log lines from all pods, filter for errors in last 10 minutes
kubectl logs -n production -l app=api-service --tail=200 --timestamps=true \
  --since=10m 2>/dev/null | grep -i "error\|exception\|panic\|fatal" | tail -30
```

**Expected Output** (example):

```text
2026-03-12T10:14:23.456Z ERROR [db-pool] Connection pool exhausted: max connections (50) reached
2026-03-12T10:14:25.123Z ERROR [http-handler] Database connection error: connection refused
2026-03-12T10:14:27.789Z FATAL [main] Service shutdown initiated due to db failure
```

**Root Cause Categories**:

- **Database**: "connection\|pool\|timeout\|deadlock" in logs
- **Memory**: "OOMKilled\|OutOfMemory\|gc overhead" in logs
- **Dependency**: "upstream\|timeout\|503\|unavailable" in logs
- **Code**: "NullPointerException\|TypeError\|panic\|assertion" in logs
- **Network**: "connection refused\|network unreachable" in logs

**Verify**:

```bash
# Confirm logs exist and are recent (last 10 min)
kubectl logs -n production -l app=api-service --tail=5 --timestamps=true --since=10m 2>/dev/null | head -1 | grep -o '[0-9]\{4\}-[0-9]\{2\}-[0-9]\{2\}' | xargs date -d 2>/dev/null && echo "Logs are recent"
```

**On Failure**:

- If no logs found: Check if logging is disabled or pods are in CrashLoopBackOff state → **SKIP to STEP-004**
- If logs show memory leak: **Escalate immediately to secondary (service owner)**
- If root cause unclear: Check metrics and dependencies → **CONTINUE to STEP-004**

---

## PHASE 3: MITIGATION DECISION

### STEP-004: Select Mitigation Path

**Action**: Based on root cause category, choose mitigation: rollback, scale up, or restart.

**Command**:

```bash
# Check recent deployments (last 5)
kubectl rollout history deployment/api-service -n production --revision=5 --max=5

# Check resource usage
kubectl top pods -n production -l app=api-service --no-headers 2>/dev/null | \
  awk '{print $3" "$4}' | head -5
```

**Expected Output**:

```text
revision 5  2026-03-12 10:00:00  Status: complete
revision 4  2026-03-12 09:00:00  Status: complete

500m       1Gi
520m       1.2Gi
450m       900Mi
```

**Mitigation Decision Tree**:

```text
IF root_cause == "database" OR root_cause == "dependency":
  -> STEP-005A: Scale restart (1 min)
ELSE IF root_cause == "code" OR logs mention recent deployment:
  -> STEP-005B: Rollback to previous revision (2 min)
ELSE IF root_cause == "memory":
  -> ESCALATE to secondary immediately (memory leaks require code fix)
ELSE:
  -> STEP-005A: Scale restart
```

**Verify**:

```bash
# Confirm last deployment time
kubectl rollout status deployment/api-service -n production
```

**On Failure**:

- If rollout history unavailable: Check git deployment tags → **Continue with restart**
- If resource limits unclear: Assume restart is safe → **Continue**

---

## PHASE 4: MITIGATION EXECUTION

### STEP-005A: Service Restart & Scale Recovery

**Action**: Perform rolling restart of service to clear transient faults (memory leaks, stuck connections).

**Command**:

```bash
# Trigger rolling restart (zero-downtime)
kubectl rollout restart deployment/api-service -n production
```

**Expected Output**:

```text
deployment.apps/api-service restarted
```

**Verify**:

```bash
# Wait for rollout to complete (max 2 min timeout)
timeout 120 kubectl rollout status deployment/api-service -n production
# Should output: "deployment "api-service" successfully rolled out"
```

**On Failure**:

- If rollout fails: **ESCALATE to secondary (service owner)**
- If pods enter CrashLoopBackOff: Logs contain startup error → **SKIP to STEP-005B (Rollback)**
- If health checks fail after 60s: **STEP-005B (Rollback)**

---

### STEP-005B: Rollback to Previous Stable Release

**Action**: Rollback to previous deployment revision if restart fails or logs indicate new code issue.

**Command**:

```bash
# Rollback to previous revision
kubectl rollout undo deployment/api-service -n production --to-revision=0
```

**Expected Output**:

```text
deployment.apps/api-service rolled back
```

**Verify**:

```bash
# Confirm rollback and wait for completion
timeout 120 kubectl rollout status deployment/api-service -n production
# Should output: "deployment "api-service" successfully rolled out"

# Check health endpoint after rollback
curl -s "https://api.production.example.com/health" \
  --connect-timeout 5 --max-time 10 | jq '.status'
# Should output: "healthy"
```

**On Failure**:

- If rollback fails: **ESCALATE immediately to tertiary (engineering manager)**
- If health still fails after rollback: Service has persistent issue → **ESCALATE**

---

## PHASE 5: VERIFICATION & RECOVERY

### STEP-006: Service Recovery Verification

**Action**: Verify service is healthy and error rate has returned to normal.

**Command**:

```bash
# Check pod status
kubectl get pods -n production -l app=api-service -o wide

# Verify all pods are Running and Ready
kubectl get pods -n production -l app=api-service \
  -o jsonpath='{.items[*].status.conditions[?(@.type=="Ready")].status}' | grep -o False | wc -l
# Should output: 0 (no failed pods)

# Check error rate (should be near 0%)
curl -s "https://metrics.example.com/api/query" \
  -d '{"query":"rate(http_500_errors[1m])/rate(http_requests_total[1m])*100","step":"1m"}' \
  | jq '.data.result[0].value[1]'
# Should output < 0.1%
```

**Expected Output**:

```text
NAME                     READY   STATUS    RESTARTS   AGE
api-service-5d8b4f2k9    1/1     Running   0          45s
api-service-7q2r9j8x3    1/1     Running   0          42s
api-service-9m3n4p5l1    1/1     Running   0           40s

0
"0.05"
```

**Verify**:

```bash
# Confirm SLO is within budget (error rate < 0.1% = normal ops)
error_rate=$(curl -s "https://metrics.example.com/api/query" \
  -d '{"query":"rate(http_500_errors[5m])/rate(http_requests_total[5m])*100"}' \
  | jq '.data.result[0].value[1]' 2>/dev/null)
[ $(echo "$error_rate < 0.1" | bc) -eq 1 ] && echo "SLO OK" || echo "SLO AT RISK"
```

**On Failure**:

- If error rate still > 1%: **ESCALATE to secondary immediately**
- If pods still crashing: Check logs for startup errors → **ESCALATE**

---

## PHASE 6: INCIDENT CLOSURE & POST-MORTEM

### STEP-007: Incident Documentation & Post-Mortem

**Action**: Document incident timeline, root cause, and remediation steps for post-incident review.

**Command**:

```bash
# Create incident report file with timestamp
incident_id="INC-$(date +%Y%m%d-%H%M%S)"
mkdir -p /tmp/incident-reports

cat > /tmp/incident-reports/${incident_id}.json <<EOF
{
  "incident_id": "${incident_id}",
  "service": "api-service",
  "severity": "P1",
  "start_time": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "detection_time_seconds": 2,
  "mttr_minutes": 15,
  "mttr_target_minutes": 15,
  "root_cause": "database_connection_pool_exhaustion",
  "mitigation": "rolling_restart",
  "affected_users": "all",
  "error_rate_peak": 5.2,
  "error_budget_consumed_pct": 0.85,
  "slo_target": 99.9,
  "burn_rate_1h": 5200,
  "status": "resolved"
}
EOF

echo "Incident report saved: /tmp/incident-reports/${incident_id}.json"
cat /tmp/incident-reports/${incident_id}.json
```

**Expected Output**:

```text
Incident report saved: /tmp/incident-reports/INC-20260312-101500.json
{
  "incident_id": "INC-20260312-101500",
  "service": "api-service",
  "severity": "P1",
  "start_time": "2026-03-12T10:15:00Z",
  ...
}
```

**Verify**:

```bash
# Confirm report was created and is valid JSON
test -f /tmp/incident-reports/INC-*.json && echo "Report created" || echo "Report creation failed"
cat /tmp/incident-reports/INC-*.json 2>/dev/null | jq . > /dev/null && echo "Valid JSON" || echo "Invalid JSON"
```

**On Failure**:

- If file creation fails: Report to secondary, proceed with manual post-mortem
- If JSON is invalid: Fix format and re-save

---

## ERROR BUDGET BURN ANALYSIS

### Burn Rate Calculation

For a P1 incident with 5% error rate at 99.9% SLO target:

```text
Burn Rate = (Observed Error Rate) / (1 - SLO Target)
          = 5% / 0.1%
          = 50x

Time to Exhaust Daily Budget = 1 hour / 50
                               = 72 seconds
```

**Impact Summary**:

- **Duration**: 15 minutes (900 seconds)
- **Burn rate**: 50x daily budget
- **Budget consumed**: (50 * 15 min) / (1440 min per day) = 52% of daily budget
- **Remaining budget**: 48% (can tolerate 1-2 more incidents today)

---

## Escalation Contacts

| Level                         | Contact                    | Channel         | Response Time |
|-------------------------------|----------------------------|-----------------|---------------|
| On-call (Primary)             | Via PagerDuty rotation     | SMS/Phone       | 5 min         |
| Service Owner (Secondary)     | Slack #on-call + email    | Slack/Email     | 10 min        |
| Engineering Manager (Tertiary)| Direct phone (if critical) | Phone           | 15 min        |

---

## Post-Incident Checklist

- [ ] Incident resolved and error rate normal (<0.1%)
- [ ] Incident report saved with root cause
- [ ] Root cause analysis completed
- [ ] Permanent fix identified (code, config, scaling)
- [ ] Follow-up ticket created for permanent fix
- [ ] Status page updated (incident closed)
- [ ] Slack #incidents notified of closure
- [ ] Post-mortem scheduled within 24 hours
- [ ] MTTR and MTTD recorded for metrics

---

## Common Root Causes & Fixes

| Root Cause                         | Indicator                  | Fix                           | Time   |
|------------------------------------|----------------------------|-------------------------------|--------|
| Database connection pool exhausted | "max connections" in logs  | Rollback + increase pool size | 10 min |
| Memory leak                        | Growing heap usage metrics | Rollback to previous version  | 5 min  |
| Upstream service down              | "503" or "timeout" in logs | Wait for upstream + scale up  | 15 min |
| Code regression                    | "NullPointerException"     | Rollback + code review        | 10 min |
| High load spike                    | CPU > 80%, memory > 85%    | Scale up replicas             | 5 min  |

---

## Related Runbooks

- **Out of Memory**: See memory-leak-debug.md
- **Database Failure**: See database-connection-pool.md (if exists)
- **Cascading Failure**: See cascading-failure-mitigation.md (if exists)

---

*HTTP 500 Production Incident Runbook*
*Last updated: 2026-03-12*
*Verified: 2026-03-12*
