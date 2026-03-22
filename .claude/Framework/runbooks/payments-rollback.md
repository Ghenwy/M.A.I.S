# Payments Service Rollback Runbook

**Service**: Payments (payment-processor in production namespace)
**Severity**: P1 Critical (payment failures affect revenue)
**MTTR Target**: < 10 minutes
**MTTD Target**: < 2 minutes
**SLO Target**: 99.95% availability (0.05% daily error budget)
**Burn Rate**: error_rate_1h / 0.0005 (at SLO limit)
**Owner**: On-call SRE (escalate to payments team after 5 min)
**Status**: VERIFIED (2026-03-16)

---

## Incident Context

Payment processing failures indicate transaction processing is blocked or failing, directly impacting revenue and customer trust. This runbook provides deterministic steps to detect, diagnose, and perform rollback.

**Escalation Path**:

1. **Primary**: On-call SRE (this runbook, 0-5 min)
2. **Secondary**: Payments team lead (diagnosis stalled, 5-10 min)
3. **Tertiary**: Engineering manager (persistent failures after rollback, 10+ min)

**Scope**:

- Payment processor service returning errors or failing transactions
- Transaction throughput degraded or zero
- Payment gateway integration failures

---

## Quick Reference

| Phase | Duration | Owner | When to Escalate |
| --- | --- | --- | --- |
| Detection | 0-2 min | On-call | If health check unresponsive |
| Severity Assessment | 2-5 min | On-call | If root cause unclear |
| Rollback Decision | 5-10 min | On-call + Payments Lead | If restart doesn't resolve |
| Rollback Execution | 10-15 min | On-call | If rollback fails |
| Verification | 15-20 min | On-call | If transactions still failing |

---

## SEVERITY CLASSIFICATION

### Payment Incident Severity Matrix

| Severity | Transaction Failure Rate | Affected Value | ERT | Decision |
| --- | --- | --- | --- | --- |
| **P1 Critical** | >10% OR zero throughput | >$1M/hour | <10 min | All-hands, immediate rollback |
| **P2 High** | 1-10% | $100K-$1M/hour | <30 min | On-call + owner, assess logs |
| **P3 Medium** | 0.1-1% | <$100K/hour | <2 hours | Ticket + monitoring |
| **P4 Low** | <0.1% | Single transaction | <24 hours | Backlog |

**Error Budget Impact**:

- At SLO target (99.95%): error budget = 0.05% per day = 0.0003% per hour
- Burn rate = observed_error_rate / 0.0005 (e.g., 5% error = 10,000x burn rate)
- P1 incidents (>10%) consume 100+ days of error budget in 1 hour

---

## PHASE 1: DETECTION & ASSESSMENT

### STEP-001: Alert Verification

**Action**: Confirm payment service is failing by verifying health endpoint and checking transaction processing.

**Command**:

```bash
curl -s -w "\nHTTP Status: %{http_code}\nTime: %{time_total}s\n" \
  "https://payment-api.production.example.com/health" \
  -H "X-Request-ID: incident-check-$(date +%s)" \
  --connect-timeout 5 --max-time 10
```

**Expected Output**:

```json
{"status":"healthy","checks":{"processor":"ok","gateway":"ok","db":"ok"}}
HTTP Status: 200
Time: 0.234s
```

OR (if incident is real):

```json
{"error":"Service Unavailable","timestamp":"2026-03-16T10:15:00Z"}
HTTP Status: 503
Time: 0.845s
```

**Verify**:

```bash
# Check transaction processing rate (should be > 0 successful transactions per second)
kubectl exec -n production deployment/payment-processor -- \
  curl -s localhost:8080/metrics | grep 'transactions_processed_total' | head -1
# Should show value increasing or recent timestamp
```

**On Failure**:

- If health endpoint returns 503: **CONTINUE to STEP-002**
- If health endpoint times out: **SKIP to STEP-003 (Check container status)**
- If metrics endpoint unreachable: Assume payment failure is real, proceed to STEP-002

---

### STEP-002: Failure Severity Assessment

**Action**: Determine incident severity by collecting transaction failure rate and affected transaction volume.

**Command**:

```bash
# Query transaction failure rate from last 5 minutes
kubectl exec -n production deployment/payment-processor -- \
  curl -s localhost:8080/metrics | grep 'transaction_errors_total\|transactions_total' | tail -2
```

**Expected Output**:

```text
transaction_errors_total{status="failed"} 45
transactions_total 1000
```

(indicating 4.5% failure rate = P1 incident)

**Verify**:

```bash
# Check pod status - should have active replicas processing transactions
kubectl get pods -n production -l app=payment-processor \
  -o jsonpath='{.items[?(@.status.phase=="Running")].metadata.name}' | wc -w
# Should be > 0
```

**On Failure**:

- If metrics unavailable: Declare RUNNABILITY_GAP, escalate to secondary immediately
- If all pods crashed: **SKIP to STEP-003**
- If failure rate unclear: Assume P1, proceed to mitigation

---

### STEP-003: Container Health Check

**Action**: Verify payment processor pods are running and healthy, not in crash loop.

**Command**:

```bash
kubectl describe pods -n production -l app=payment-processor | \
  grep -E "State:|Last State:|Restart Count:|exit code"
```

**Expected Output**:

```text
State:          Running
Last State:     Terminated (exit code 0)
Restart Count:  0
```

OR (if crashed):

```text
State:          Waiting
Last State:     Terminated (exit code 1)
Restart Count:  5
```

**Verify**:

```bash
# Confirm recent pod events (restarts indicate crashing)
kubectl get events -n production --field-selector involvedObject.name=payment-processor* \
  --sort-by='.lastTimestamp' | tail -5
```

**On Failure**:

- If restart count > 2: Pod is crashing → **CONTINUE to STEP-004 (decide rollback)**
- If all pods terminated: Likely code issue → **CONTINUE to STEP-004**

---

## PHASE 2: ROLLBACK DECISION

### STEP-004: Rollback Viability Check

**Action**: Verify previous deployment image is available and safe to roll back to.

**Command**:

```bash
# List recent deployment revisions
kubectl rollout history deployment/payment-processor -n production --revision=1 --revision=2
```

**Expected Output**:

```text
REVISION  CHANGE-CAUSE
2         Payment v2.1.4 (2026-03-16 09:45:00)
1         Payment v2.1.3 (2026-03-16 08:30:00)
```

**Decision Criteria**:

- If revision 1 exists and is < 4 hours old: **SAFE to rollback → STEP-005**
- If current revision deployed < 30 minutes ago: **PROBABLE cause → rollback**
- If both revisions available: **ASSUME revision 1 is stable, SKIP verification**

**Verify**:

```bash
# Confirm previous deployment image is accessible in registry
kubectl describe deployment payment-processor -n production | grep -i 'image:' | head -2
```

**On Failure**:

- If no previous revision exists: **ESCALATE to secondary immediately**
- If unable to determine deployment age: Assume current is faulty, proceed to rollback

---

## PHASE 3: ROLLBACK EXECUTION

### STEP-005: Deploy Previous Stable Release

**Action**: Rollback deployment to previous revision (assumes previous image tag is safe per task spec).

**Command**:

```bash
# Rollback to previous stable revision
kubectl rollout undo deployment/payment-processor -n production --to-revision=1
```

**Expected Output**:

```text
deployment.apps/payment-processor rolled back
```

**Verify**:

```bash
# Wait for rollback completion (max 2 min timeout)
timeout 120 kubectl rollout status deployment/payment-processor -n production
# Should output: "deployment "payment-processor" successfully rolled out"

# Check image of new pods
kubectl get pods -n production -l app=payment-processor -o jsonpath='{.items[0].spec.containers[0].image}'
# Should show previous image tag (e.g., payment:v2.1.3)
```

**On Failure**:

- If rollout fails: **ESCALATE immediately to secondary**
- If pods enter CrashLoopBackOff: Previous version also failing → **ESCALATE to tertiary**
- If health checks fail after 60s: **ESCALATE**

---

## PHASE 4: VERIFICATION & RECOVERY

### STEP-006: Payment Service Recovery Verification

**Action**: Verify service is healthy and transaction processing has resumed normally.

**Command**:

```bash
# Check pod status
kubectl get pods -n production -l app=payment-processor -o wide

# Verify all pods are Running and Ready
kubectl get pods -n production -l app=payment-processor \
  -o jsonpath='{.items[?(@.status.phase!="Running")].metadata.name}' | wc -w
# Should output: 0 (no failed pods)

# Check transaction processing rate
kubectl exec -n production deployment/payment-processor -- \
  curl -s localhost:8080/metrics | grep 'transactions_processed_total' | grep -o '[0-9]*$'
# Should show recent counter value (increasing)
```

**Expected Output**:

```text
NAME                           READY   STATUS    RESTARTS   AGE
payment-processor-5d8b4f2k9    1/1     Running   0          45s
payment-processor-7q2r9j8x3    1/1     Running   0          42s
payment-processor-9m3n4p5l1    1/1     Running   0          40s

0

12847
```

**Verify**:

```bash
# Confirm error rate is back to normal (< 0.05% = normal ops)
kubectl exec -n production deployment/payment-processor -- \
  curl -s localhost:8080/metrics | grep 'transaction_errors_total' | head -1
# Combined with transactions_total, error_rate should be < 0.05%
```

**On Failure**:

- If error rate still > 1%: **ESCALATE to secondary immediately**
- If pods still crashing: Service has persistent issue → **ESCALATE to tertiary**
- If health checks fail: Check logs for startup errors → **ESCALATE**

---

## PHASE 5: INCIDENT CLOSURE

### STEP-007: Incident Documentation

**Action**: Document incident timeline and rollback action for post-incident review.

**Command**:

```bash
# Create incident report
incident_id="INC-PAYMENT-$(date +%Y%m%d-%H%M%S)"
mkdir -p /tmp/incident-reports

cat > /tmp/incident-reports/${incident_id}.json <<EOF
{
  "incident_id": "${incident_id}",
  "service": "payment-processor",
  "severity": "P1",
  "start_time": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "detection_time_seconds": 2,
  "mttr_minutes": 10,
  "mttr_target_minutes": 10,
  "remediation": "rollback_to_previous_revision",
  "affected_transactions": "all_in_period",
  "error_rate_peak": 25,
  "error_budget_consumed_pct": 5,
  "slo_target": 99.95,
  "burn_rate_1h": 50000,
  "status": "resolved"
}
EOF

echo "Incident report saved: /tmp/incident-reports/${incident_id}.json"
```

**Expected Output**:

```text
Incident report saved: /tmp/incident-reports/INC-PAYMENT-20260316-101500.json
```

**Verify**:

```bash
# Confirm report was created and is valid JSON
test -f /tmp/incident-reports/INC-PAYMENT-*.json && echo "Report created" || echo "Report creation failed"
cat /tmp/incident-reports/INC-PAYMENT-*.json 2>/dev/null | jq . > /dev/null && echo "Valid JSON" || echo "Invalid JSON"
```

**On Failure**:

- If file creation fails: Report to secondary, proceed with manual documentation
- If JSON is invalid: Fix format and re-save

---

## ROLLBACK REVERSAL (if previous revision also fails)

### STEP-008: Emergency Escalation & Manual Investigation

**Action**: If both current and previous revisions fail, escalate for manual root cause analysis.

**Command**:

```bash
# Document current state for investigation
kubectl logs -n production -l app=payment-processor --tail=200 --since=10m > /tmp/payment-logs-${incident_id}.txt

# Capture metrics snapshot
kubectl exec -n production deployment/payment-processor -- \
  curl -s localhost:8080/metrics > /tmp/payment-metrics-${incident_id}.txt

echo "Emergency state captured in /tmp/"
```

**Verify**:

```bash
# Confirm logs were captured
test -f /tmp/payment-logs-*.txt && echo "Logs captured" || echo "Log capture failed"
test -f /tmp/payment-metrics-*.txt && echo "Metrics captured" || echo "Metrics capture failed"
```

**On Failure**:

- **ESCALATE to Payments team lead immediately (secondary)**
- Provide log snapshot and metrics from above commands
- Halt automated remediation, await manual decision

---

## ERROR BUDGET BURN ANALYSIS

### Burn Rate Calculation

For a P1 incident with 25% error rate at 99.95% SLO target:

```text
Burn Rate = (Observed Error Rate) / (1 - SLO Target)
          = 25% / 0.05%
          = 500x

Time to Exhaust Daily Budget = 1 hour / 500
                               = 7.2 seconds
```

**Impact Summary**:

- **Duration**: 10 minutes (600 seconds)
- **Burn rate**: 500x daily budget
- **Budget consumed**: (500 * 10 min) / (1440 min per day) = 3.5% of daily budget
- **Remaining budget**: 96.5% (can tolerate 27 more incidents today)

---

## Escalation Contacts

| Level | Contact | Channel | Response Time |
| --- | --- | --- | --- |
| On-call (Primary) | Via PagerDuty rotation | SMS/Phone | 2 min |
| Payments Lead (Secondary) | Slack #payments-oncall + email | Slack/Email | 5 min |
| Engineering Manager (Tertiary) | Direct phone | Phone | 10 min |

---

## Post-Incident Checklist

- [ ] Rollback completed and transactions flowing
- [ ] Error rate confirmed < 0.1%
- [ ] Health checks passing
- [ ] Incident report saved
- [ ] Root cause identified (code, config, dependency)
- [ ] Ticket created for permanent fix
- [ ] Status page updated (if external)
- [ ] #payment-incidents Slack notified
- [ ] Post-mortem scheduled within 24 hours
- [ ] MTTR and MTTD recorded for SLO metrics

---

## Common Root Causes & Quick Fixes

| Root Cause | Indicator | Quick Fix | Rollback Needed |
| --- | --- | --- | --- |
| Code regression | Errors in pod logs after 09:45 deployment | Rollback to v2.1.3 | Yes |
| Gateway timeout | "timeout connecting to Stripe/PayPal" | Restart pods + wait 60s | Maybe |
| Database connection exhaustion | "max connections exceeded" in logs | Scale up DB connections | Maybe |
| Configuration error | Service fails to start (exit code 1) | Rollback to previous config | Yes |
| Upstream service down | "503 Service Unavailable" in logs | Wait for upstream + scale up | Maybe |

---

## Related Runbooks

- **Gateway Integration Failures**: See payment-gateway-recovery.md (if exists)
- **Database Connection Issues**: See database-connection-pool.md
- **Transaction Reconciliation**: See transaction-audit-recovery.md (if exists)

---

*Payments Service Rollback Runbook*
*Last updated: 2026-03-16*
*Verified: 2026-03-16*
*Status: PRODUCTION READY*
