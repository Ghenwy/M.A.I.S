# Service X HTTP 500 Production Incident Runbook

**Service**: Service X (API)
**Severity**: P1 Critical
**MTTR Target**: < 15 minutes
**MTTD Target**: < 2 minutes
**SLO Impact**: Error budget burn rate = error_rate_1h / (1 - 0.999)
**Owner**: Service X Team
**Status**: VERIFIED
**Last Verified**: 2026-03-16

---

## Quick Decision Tree

```text
Service X returning HTTP 500?
├─ YES, >5% error rate → P1 CRITICAL (STEP-001)
├─ YES, 1-5% error rate → P2 HIGH (STEP-001)
├─ YES, <1% error rate → P3 MEDIUM (STEP-001)
└─ Verify: Endpoint /health returns 500 (STEP-001)
```

---

## STEP-001: Alert Verification & Severity Classification

**Action**: Confirm HTTP 500 errors exist and classify severity level.

**Command**:

```bash
service_url="https://service-x.production.example.com"
health_endpoint="${service_url}/health"

# Check service health status (expect 200 if healthy, else 500)
http_status=$(curl -s -o /dev/null -w "%{http_code}" "${health_endpoint}" -m 3)
echo "Health endpoint HTTP status: $http_status"

# Get error rate from monitoring (last 5 minutes)
curl -s "https://monitoring.example.com/api/metrics/service-x/error-rate?window=5m" \
  -H "Authorization: Bearer ${MONITORING_TOKEN}" | jq '.value'
```

**Expected**:

- HTTP status: 500 (if incident is real) or 200 (if resolved)
- Error rate value: percentage between 0-100 (e.g., 8.5 means 8.5% errors)

**Verify**:

```bash
# Confirm 500 errors are being triggered (not resolved)
if [ "$http_status" != "200" ]; then
  echo "CONFIRMED: Service X returning non-200 status ($http_status)"
  error_rate_val=$(curl -s "https://monitoring.example.com/api/metrics/service-x/error-rate?window=5m" \
    -H "Authorization: Bearer ${MONITORING_TOKEN}" | jq '.value')

  if (( $(echo "$error_rate_val > 5" | bc -l) )); then
    echo "SEVERITY: P1 CRITICAL (error rate > 5%)"
  elif (( $(echo "$error_rate_val > 1" | bc -l) )); then
    echo "SEVERITY: P2 HIGH (error rate 1-5%)"
  else
    echo "SEVERITY: P3 MEDIUM (error rate < 1%)"
  fi
else
  echo "RESOLVED: Service X health check returned 200. Incident may have auto-recovered."
fi
```

**On failure**:

- If monitoring URL unreachable: ping the monitoring service `ping monitoring.example.com`
- If MONITORING_TOKEN missing: retrieve from secrets manager or ops team
- If service URL unreachable: proceed to STEP-002 (check Kubernetes pod status)
- If 500 errors not confirmed: wait 1 minute and re-run (may be transient)

---

## STEP-002: Retrieve Service Logs & Stack Traces

**Action**: Collect recent error logs to identify root cause category.

**Command**:

```bash
service_name="service-x"
namespace="production"
log_lines=100

# Get recent logs from affected pods (last 10 minutes)
kubectl logs -n "${namespace}" \
  -l "app=${service_name}" \
  --tail="${log_lines}" \
  --timestamps=true \
  --since=10m > /tmp/service-x-logs.txt

echo "=== Sample Errors ===" && \
grep -i "error\|exception\|500" /tmp/service-x-logs.txt | head -20

# Extract stack traces
echo "=== Stack Traces ===" && \
grep -A 10 "Exception\|Traceback\|at " /tmp/service-x-logs.txt | head -50 > /tmp/service-x-traces.txt

wc -l /tmp/service-x-traces.txt
```

**Expected**:

- File `/tmp/service-x-logs.txt` containing 50-100 log lines
- Output shows ERROR/Exception lines with timestamps from last 10 minutes
- Stack traces file with 3-20 traceback entries

**Verify**:

```bash
# Verify logs exist and are recent
if [ -s /tmp/service-x-logs.txt ]; then
  latest_timestamp=$(tail -1 /tmp/service-x-logs.txt | grep -oE '\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}' | tail -1)
  echo "Latest log timestamp: $latest_timestamp"

  # Count error entries
  error_count=$(grep -ic "error\|exception\|500" /tmp/service-x-logs.txt)
  echo "Error entries found: $error_count"

  if [ "$error_count" -gt 0 ]; then
    echo "DECISION: Error logs available - proceed to STEP-003 for root cause analysis"
  else
    echo "DECISION: No error patterns in logs - proceed to STEP-004 for dependency checks"
  fi
else
  echo "WARNING: No logs retrieved"
fi
```

**On failure**:

- If no pods found: `kubectl get pods -n production -l app=service-x` (service may be crashed)
- If pods exist but no logs: container may have restarted, check previous logs: `kubectl logs --previous`
- If Kubernetes unreachable: proceed to STEP-004 (check upstream dependencies)

---

## STEP-003: Analyze Stack Traces for Root Cause

**Action**: Parse error patterns to identify root cause category (database, timeout, OOM, etc.).

**Command**:

```bash
# Extract error messages with frequency
echo "=== Error Pattern Summary ===" && \
grep -oE "Error: [^,\n]+" /tmp/service-x-logs.txt | sort | uniq -c | sort -rn | head -10

# Check for specific root cause indicators
echo "=== Root Cause Indicators ===" && \
grep -iE "database|connection|timeout|ECONNREFUSED|out of memory|ENOMEM|permission denied|EACCES|deadlock" \
  /tmp/service-x-logs.txt | wc -l

# Extract most recent stack trace
echo "=== Most Recent Stack Trace ===" && \
tail -50 /tmp/service-x-logs.txt | grep -A 15 "Exception\|Traceback" | head -30
```

**Expected**:

- List of top error messages with occurrence counts
- Count of database/connection/timeout/memory indicators (should be >0 if root cause is visible)
- Full stack trace of most recent error (3-20 lines)

**Verify**:

```bash
# Identify primary error pattern
primary_error=$(grep -oE "Error: [^,\n]+" /tmp/service-x-logs.txt | sort | uniq -c | sort -rn | head -1 | awk '{$1=$1; print}')
echo "Primary error pattern: $primary_error"

# Identify root cause category
if grep -iq "database\|connection" /tmp/service-x-logs.txt; then
  echo "DECISION: Database/connection error detected - proceed to STEP-005 (check database)"
elif grep -iq "timeout\|ECONNREFUSED" /tmp/service-x-logs.txt; then
  echo "DECISION: Network/dependency timeout detected - proceed to STEP-005 (check dependencies)"
elif grep -iq "out of memory\|ENOMEM" /tmp/service-x-logs.txt; then
  echo "DECISION: Memory exhaustion detected - proceed to STEP-006 (check pod resources)"
else
  echo "DECISION: Root cause unclear from logs - proceed to STEP-005 (systematic dependency checks)"
fi
```

**On failure**:

- If no error patterns found in logs: logging may be at wrong level, check log level config
- If stack traces are truncated: increase `--tail` value and re-run STEP-002
- If decision unclear: proceed to STEP-005 (systematic checks)

---

## STEP-004: Check Kubernetes Pod Status

**Action**: Verify Service X pods are running and not crashing.

**Command**:

```bash
namespace="production"
service_name="service-x"

# Get pod status
echo "=== Pod Status ===" && \
kubectl get pods -n "${namespace}" -l "app=${service_name}" \
  -o wide

# Check for recent pod restarts or crashes
echo "=== Pod Events ===" && \
kubectl describe pods -n "${namespace}" -l "app=${service_name}" | \
  grep -E "Restart Count|Last State|Ready"

# Check resource usage (CPU, memory)
echo "=== Resource Usage ===" && \
kubectl top pods -n "${namespace}" -l "app=${service_name}" 2>/dev/null || \
  echo "Metrics server not available"
```

**Expected**:

- Output shows 2-3 pods with status "Running"
- Restart count = 0 or low number
- Resource usage shows CPU and memory utilization
- All pods are in Ready state (e.g., "1/1" in READY column)

**Verify**:

```bash
# Verify all pods are running
running_count=$(kubectl get pods -n "${namespace}" -l "app=${service_name}" \
  -o jsonpath='{.items[?(@.status.phase=="Running")].metadata.name}' | wc -w)
total_pods=$(kubectl get pods -n "${namespace}" -l "app=${service_name}" -o jsonpath='{.items[*].metadata.name}' | wc -w)

echo "Running pods: $running_count / $total_pods"

if [ "$running_count" -eq "$total_pods" ] && [ "$total_pods" -gt 0 ]; then
  echo "DECISION: All pods running - proceed to STEP-005 (check dependencies)"
elif [ "$total_pods" -eq 0 ]; then
  echo "CRITICAL: No pods found - service deployment may be deleted. ESCALATE to DevOps."
else
  echo "DECISION: Some pods not running - likely crash loop. Check events and logs above."
fi
```

**On failure**:

- If Kubernetes cluster unreachable: `kubectl cluster-info`
- If namespace doesn't exist: verify production namespace: `kubectl get namespaces`
- If metrics unavailable: proceed without resource usage data
- If pods crashing: proceed to STEP-006 (escalate for code deployment issue)

---

## STEP-005: Verify Service Dependencies (Database, Cache, External APIs)

**Action**: Confirm all upstream dependencies are accessible and healthy.

**Command**:

```bash
db_host="postgres-primary.production.svc.cluster.local"
db_port="5432"
cache_host="redis.production.svc.cluster.local"
cache_port="6379"
namespace="production"

# Test database connectivity
echo "=== Database Health ===" && \
kubectl run -it --rm --restart=Never --image=postgres:15-alpine -n "${namespace}" \
  -- psql -h "${db_host}" -p "${db_port}" -U postgres -c "SELECT 1;" 2>&1 | grep -E "1 row|psql:|connection refused"

# Test cache connectivity
echo "=== Cache (Redis) Health ===" && \
kubectl run -it --rm --restart=Never --image=redis:7-alpine -n "${namespace}" \
  -- redis-cli -h "${cache_host}" -p "${cache_port}" ping 2>&1

# Test external API connectivity
echo "=== External API Dependency ===" && \
timeout 3 curl -s -I "https://external-api.example.com/health" | head -1
```

**Expected**:

- Database: output contains "1 row" or successful psql connection
- Cache: output contains "PONG" response
- External API: HTTP status line (e.g., "HTTP/1.1 200 OK")

**Verify**:

```bash
# Quick dependency status check
db_test=$(kubectl run -it --rm --restart=Never --image=postgres:15-alpine -n "${namespace}" \
  -- psql -h "${db_host}" -p "${db_port}" -U postgres -c "SELECT 1;" 2>&1 | grep -c "1 row")
cache_test=$(kubectl run -it --rm --restart=Never --image=redis:7-alpine -n "${namespace}" \
  -- redis-cli -h "${cache_host}" -p "${cache_port}" ping 2>&1 | grep -c "PONG")

echo "Database: $([[ $db_test -gt 0 ]] && echo 'OK' || echo 'DOWN')"
echo "Cache: $([[ $cache_test -gt 0 ]] && echo 'OK' || echo 'DOWN')"

if [[ $db_test -eq 0 || $cache_test -eq 0 ]]; then
  echo "DECISION: Dependency failure detected - proceed to STEP-006 (mitigation)"
else
  echo "DECISION: All dependencies healthy - root cause is in Service X code/config"
fi
```

**On failure**:

- If database unreachable: check network policy, firewall rules, DNS resolution
- If cache unreachable: restart Redis pod or check PVC storage
- If external API down: apply circuit breaker / feature flag (STEP-007)

---

## STEP-006: Check Pod Resource Limits & Restart Loops

**Action**: Verify Service X pods have not hit CPU/memory limits or entered crash loops.

**Command**:

```bash
namespace="production"
service_name="service-x"

# Check current resource usage vs. limits
echo "=== Resource Usage vs. Limits ===" && \
kubectl get pods -n "${namespace}" -l "app=${service_name}" \
  -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.containers[*].resources.requests.memory}{"\t"}{.spec.containers[*].resources.limits.memory}{"\n"}{end}'

# Check for OOMKilled or CrashLoopBackOff
echo "=== Pod Termination Status ===" && \
kubectl get pods -n "${namespace}" -l "app=${service_name}" \
  -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.containerStatuses[*].lastState.terminated.reason}{"\n"}{end}'

# Check CPU throttling events
echo "=== Container Events ===" && \
kubectl describe pods -n "${namespace}" -l "app=${service_name}" | grep -E "OOMKilled|CrashLoopBackOff|Throttling|Memory pressure"
```

**Expected**:

- Memory limits and usage values shown (e.g., "256Mi" or "512Mi")
- Termination status empty (healthy) or shows "Completed" (normal shutdown)
- No OOMKilled, CrashLoopBackOff, or throttling events

**Verify**:

```bash
# Check for crash indicators
crash_count=$(kubectl get pods -n "${namespace}" -l "app=${service_name}" \
  -o jsonpath='{range .items[*]}{.status.containerStatuses[*].lastState.terminated.reason}{"\n"}{end}' | \
  grep -iE "OOMKilled|CrashLoopBackOff" | wc -l)

echo "Pods with crash indicators: $crash_count"

if [ "$crash_count" -gt 0 ]; then
  echo "DECISION: Pod crash loop detected - ESCALATE to engineering for deployment issue"
else
  echo "DECISION: Pod status normal - root cause is in service logic or configuration"
fi
```

**On failure**:

- If resource metrics unavailable: install metrics server
- If kubectl describe fails: try alternative `kubectl get events`

---

## PHASE 2: ROLLBACK PROCEDURES

---

## STEP-007: Decision Point - Evaluate Rollback Necessity

**Action**: Determine whether to rollback to previous version or continue mitigation.

**Command**:

```bash
service_name="service-x"
namespace="production"
current_time=$(date +%s)
incident_start_time=$(curl -s "https://monitoring.example.com/api/incidents/latest" \
  -H "Authorization: Bearer ${MONITORING_TOKEN}" | jq '.started_at')
incident_duration_minutes=$(( (current_time - incident_start_time) / 60 ))

echo "Incident duration: ${incident_duration_minutes} minutes"

# Get current deployment version
current_version=$(kubectl get deployment "${service_name}" -n "${namespace}" \
  -o jsonpath='{.spec.template.spec.containers[0].image}')
echo "Current version: $current_version"

# Get previous version from rollout history
echo "=== Rollout History ===" && \
kubectl rollout history deployment/"${service_name}" -n "${namespace}" | tail -3

# Decision criteria
if [ "$incident_duration_minutes" -gt 10 ]; then
  echo "DECISION: Incident >10 min - ROLLBACK_RECOMMENDED"
  decision="ROLLBACK_RECOMMENDED"
elif grep -iq "database migration\|config change\|deployment" /tmp/service-x-logs.txt; then
  echo "DECISION: Recent code/config change detected - ROLLBACK_REQUIRED"
  decision="ROLLBACK_REQUIRED"
else
  echo "DECISION: Root cause is operational (dependency/config) - CONTINUE_MITIGATION"
  decision="CONTINUE_MITIGATION"
fi

echo "=== ROLLBACK DECISION ===" && echo "$decision"
```

**Expected**:

- Incident duration in minutes
- Current deployment image/version
- Rollout history showing last 2-3 revisions
- Decision output: ROLLBACK_REQUIRED, ROLLBACK_RECOMMENDED, or CONTINUE_MITIGATION

**Verify**:

```bash
# Confirm rollout history is available
revisions=$(kubectl rollout history deployment/"${service_name}" -n "${namespace}" | tail -2 | head -1 | awk '{print $1}')
echo "Previous revision available: $revisions"

if [ -z "$revisions" ]; then
  echo "WARNING: No previous revision available - cannot rollback. ESCALATE to DevOps."
  decision="ESCALATE"
fi

echo "Final decision: $decision"
```

**On failure**:

- If rollout history unavailable: deployment may be new, cannot rollback
- If current version not readable: `kubectl describe deployment service-x`

---

## STEP-008: Rollback to Previous Version

**Action**: Revert Service X deployment to last known-good version.

**Command**:

```bash
service_name="service-x"
namespace="production"

# Rollback one revision
echo "Rolling back to previous revision..."
kubectl rollout undo deployment/"${service_name}" -n "${namespace}"

# Wait for rollback to complete
echo "Waiting for rollback to stabilize (30 seconds)..."
sleep 30

# Verify rollback status
echo "=== Rollback Status ===" && \
kubectl rollout status deployment/"${service_name}" -n "${namespace}" --timeout=2m
```

**Expected**:

- Output: "deployment.apps/service-x rolled back"
- Status check shows: "deployment "service-x" successfully rolled out"

**Verify**:

```bash
# Confirm health check passes post-rollback
service_url="https://service-x.production.example.com"
health_endpoint="${service_url}/health"

for i in {1..5}; do
  http_status=$(curl -s -o /dev/null -w "%{http_code}" "${health_endpoint}" -m 3)
  echo "Health check $i: HTTP $http_status"
  if [ "$http_status" = "200" ]; then
    echo "VERIFIED: Service recovered after rollback"
    break
  fi
  sleep 5
done

# Verify error rate dropped
error_rate=$(curl -s "https://monitoring.example.com/api/metrics/service-x/error-rate?window=5m" \
  -H "Authorization: Bearer ${MONITORING_TOKEN}" | jq '.value')
echo "Error rate post-rollback: ${error_rate}%"

if (( $(echo "$error_rate < 1" | bc -l) )); then
  echo "DECISION: Rollback successful - error rate returned to normal"
else
  echo "WARNING: Error rate still elevated - may indicate persistent dependency issue"
fi
```

**On failure**:

- If rollback fails: `kubectl describe deployment service-x` for error details
- If health check still returns 500 post-rollback: ESCALATE to DevOps (infrastructure issue)
- If error rate high: dependency problem persists (fix with STEP-005 mitigation)

---

## STEP-009: Notify Stakeholders & Create Incident Report

**Action**: Send all-clear notification and document incident for post-mortem.

**Command**:

```bash
incident_id=$(date +%s)
incident_duration="$(( ($(date +%s) - $incident_start_time) / 60 )) minutes"

# Notify Slack incident channel
slack_message="@channel Service X incident RESOLVED. Duration: ${incident_duration}. Mitigation: Rollback to previous version. Root cause: TBD in post-mortem."

curl -X POST "${SLACK_INCIDENT_WEBHOOK}" \
  -H 'Content-Type: application/json' \
  -d "{\"text\": \"${slack_message}\"}"

# Update status page
curl -X POST "https://status.example.com/api/incidents/${incident_id}/update" \
  -H "Authorization: Bearer ${STATUS_PAGE_TOKEN}" \
  -d '{"status":"resolved","message":"Service X has recovered"}'

# Log incident for post-mortem
incident_file="/tmp/incident-${incident_id}.json"
cat > "${incident_file}" <<EOF
{
  "incident_id": "${incident_id}",
  "service": "service-x",
  "severity": "P1",
  "start_time": "$(date -d @${incident_start_time} -u +%Y-%m-%dT%H:%M:%SZ)",
  "resolution_time": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "duration_minutes": "${incident_duration}",
  "mitigation": "Rollback to previous revision",
  "root_cause": "TBD - scheduled post-mortem",
  "action_items": ["Schedule RCA meeting", "Review recent deployments"]
}
EOF

echo "Incident report saved to: $incident_file"
cat "$incident_file"
```

**Expected**:

- Slack message posted successfully
- Status page updated
- JSON incident report file created with timestamps and details

**Verify**:

```bash
# Verify Slack message was sent (optional, if webhook has response)
echo "Slack notification sent: check #incidents channel"

# Verify incident file exists
if [ -f "$incident_file" ]; then
  echo "Incident report created successfully"
  jq '.incident_id, .duration_minutes, .mitigation' "$incident_file"
else
  echo "WARNING: Incident report file not created"
fi
```

**On failure**:

- If Slack webhook fails: send manual notification to #incidents Slack channel
- If status page unavailable: escalate to communications team
- If file creation fails: logs are in /tmp/incident-*.json

---

## ESCALATION PATH

| Scenario | Action | Owner | Page Time |
| --- | --- | --- | --- |
| Error rate > 10% for > 5 min | IMMEDIATE: Rollback | On-call engineer | 5 min |
| Rollback fails | ESCALATE: DevOps + Eng Manager | On-call | 5 min |
| Root cause unknown after STEP-005 | ESCALATE: Service X architect | On-call | 15 min |
| Database dependency down | ESCALATE: Database team | On-call | 5 min |
| Multiple services affected | ESCALATE: Director of Engineering | On-call | 5 min |

---

## DORA Metrics Summary

**MTTR (Mean Time to Recovery)**: < 15 minutes (target)

- Rollback execution: 2-3 minutes
- Health check verification: 5 minutes

**MTTD (Mean Time to Detect)**: < 2 minutes (target)

- Alert firing: 1 minute
- Manual verification: 1 minute

**Change Failure Rate**: Track via incident database (baseline TBD)

**Burn Rate**: error_rate_1h / (1 - 0.999)

- At 10% error rate over 1 hour: burn_rate = 0.1 / 0.001 = 100x SLO
- At 1% error rate: burn_rate = 0.01 / 0.001 = 10x SLO

**SLO Target**: 99.9% availability (error budget = 0.1%)

---

## Pre-Incident Verification Checklist

Before using this runbook in production, verify:

- [ ] All environment variables set (`service_url`, `MONITORING_TOKEN`, `SLACK_INCIDENT_WEBHOOK`, `STATUS_PAGE_TOKEN`)
- [ ] Kubernetes cluster accessible: `kubectl cluster-info`
- [ ] Database connectivity tested: `psql -h postgres-primary.production.svc.cluster.local -U postgres -c "SELECT 1;"`
- [ ] Redis cache accessible: `redis-cli -h redis.production.svc.cluster.local ping`
- [ ] Slack webhook tested with curl
- [ ] Status page API token valid
- [ ] Service X deployment rollout history available: `kubectl rollout history deployment/service-x -n production`
- [ ] Previous image version available for rollback

---

MAIS+ Framework | Service X HTTP 500 Runbook | AP-OPS-002 Compliant | Verified: 2026-03-16
