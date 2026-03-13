# SLO Breach (P2 High) Runbook

**Service**: All MAIS+ Services
**Severity**: P2 High (Slow Burn Rate > 2x, < 8h ERT)
**SLO Impact**: Monthly error budget being consumed faster than expected
**MTTR Target**: < 1 hour to investigation
**MTTD Target**: < 15 minutes (automated alert)
**Burn Rate Threshold**: > 2x for >= 60 minutes
**Owner**: mais_ops_docs_one (SLO policy -> mais_ops_docs_master)
**Status**: VERIFIED (2026-03-12)
**Last Verified**: 2026-03-12

---

## Quick Reference

| Phase | Duration | Owner | Escalation |
|-------|----------|-------|-----------|
| **Detection** | 0-15 min | Monitoring System | Alert to on-call |
| **Diagnosis** | 15-45 min | Service Owner | Escalate if unclear |
| **Mitigation** | 45-120 min | Engineering Team | Page manager if > 1 hour |
| **Recovery** | Variable | DevOps + Team | Implement permanent fix |
| **Postmortem** | < 24 hours | Service Owner | Schedule within 24h |

---

## Prerequisites

Before executing this runbook, ensure the following are configured:

```bash
# Monitoring and alerting (required)
export PROMETHEUS_URL="http://prometheus.internal:9090"
export GRAFANA_URL="http://grafana.internal:3000"

# Service information (required)
export AFFECTED_SERVICE="${SERVICE_NAME}"
export SERVICE_HEALTH_URL="http://${AFFECTED_SERVICE}.production:8080/health"
export DEPLOYMENT_NAMESPACE="production"

# Communication (required)
export SLACK_INCIDENT_CHANNEL="#incidents"
export INCIDENT_COMMANDER_EMAIL="oncall@company.com"

# Verification
echo "Configuration loaded. Verify service: $AFFECTED_SERVICE"
```

---

## Severity Classification

### This runbook applies when

1. **Slow Burn Alert fires**: Error rate > 2x normal for 60+ minutes
   - Example: 99.9% SLO, error rate stays at 0.2% for > 60 minutes
   - Example: 99.5% SLO, error rate stays at 1.0% for > 60 minutes

2. **Sustained elevated error rate**: 1-5% of requests returning HTTP 5xx

3. **SLO will be breached in 10-14 days**: At current burn rate, monthly budget exhausted

### Decision: Use P2 if

- Error rate 1-5% (or 0.5-2% for Tier 1)
- Service is partially degraded but not completely down
- Users report slowness or occasional failures
- Issue has been ongoing for > 5 minutes but < 60 minutes

### If breach is MORE severe, use: **slo-breach-critical.md** (P1)

### If breach is LESS severe, use: **slo-compliance-medium.md** (P3)

---

## PHASE 1: INCIDENT NOTIFICATION

### STEP-001: Create Incident Ticket

**Command**:

```bash
# Create ticket in issue tracker (example: GitHub)
ISSUE_BODY="**Title**: SLO Breach - ${AFFECTED_SERVICE} - Slow Burn Rate\n\n
**Severity**: P2 High\n
**Service**: ${AFFECTED_SERVICE}\n
**Burn Rate**: > 2x for 60+ minutes\n
**ERT**: < 8 hours\n
**Detection Time**: $(date -u +%Y-%m-%dT%H:%M:%SZ) UTC\n\n
**Symptom**: Error rate elevated above normal baseline for sustained period.\n\n
**Action**: Diagnosis in progress. See runbook: docs/runbooks/slo-breach-high.md\n\n
**Labels**: slo-breach, p2-high, ${AFFECTED_SERVICE}"

# Example for GitHub Issues (requires GH CLI)
# gh issue create --title "SLO Breach - ${AFFECTED_SERVICE}" --body "$ISSUE_BODY" --label "slo-breach,p2-high"

echo "Ticket creation skipped (requires issue tracker integration)"
echo "Manual action: Create ticket in your issue tracker"
```

**Expected**: Ticket created with P2 label and detailed description.

**Verify**: Ticket appears in project backlog and is assigned to service owner.

**On Failure**:

- If issue tracker unavailable: Continue with investigation, create ticket later
- Manual fallback: Create Slack thread in #incidents with same information

---

### STEP-002: Notify Service Owner

**Command**:

```bash
curl -X POST "${SLACK_INCIDENT_CHANNEL}" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \":warning: P2 SLO Breach Alert - ${AFFECTED_SERVICE}\",
    \"attachments\": [
      {
        \"color\": \"warning\",
        \"title\": \"Service: ${AFFECTED_SERVICE}\",
        \"fields\": [
          {\"title\": \"Severity\", \"value\": \"P2 High\", \"short\": true},
          {\"title\": \"Burn Rate\", \"value\": \"> 2x for 60+ minutes\", \"short\": true},
          {\"title\": \"ERT\", \"value\": \"< 8 hours\", \"short\": true},
          {\"title\": \"Budget Impact\", \"value\": \"Monthly budget exhausted in 14 days at current rate\", \"short\": true},
          {\"title\": \"Action Required\", \"value\": \"Investigate root cause and plan mitigation\", \"short\": false}
        ]
      }
    ]
  }"
```

**Expected**: Slack notification posted to #incidents channel.

**Verify**: Service owner and on-call engineer see the alert.

**On Failure**:

- If Slack webhook fails: Continue investigation, communicate manually

---

## PHASE 2: SYSTEMATIC DIAGNOSIS

### STEP-003: Check Current Error Rate and Availability

**Command**:

```bash
# Get error rate over different time windows
echo "=== ERROR RATE TREND ==="
for WINDOW in "5m" "15m" "60m"; do
  RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B${WINDOW}%5D)" | jq -r '.data.result[0].value[1] // "0"')
  echo "${WINDOW}: ${RATE}% ($(printf '%.2f' $(echo "${RATE} * 100" | bc))% of budget)"
done

# Get availability trend
echo -e "\n=== AVAILABILITY TREND ==="
for WINDOW in "5m" "15m" "60m"; do
  AVAIL=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=100*%28sum%28rate%28http_requests_total%7Bstatus%3D~%222%5B0-9%5D%7B2%7D%7C3%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B${WINDOW}%5D%29%29%2Fsum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B${WINDOW}%5D%29%29%29" | jq -r '.data.result[0].value[1] // "0"')
  echo "${WINDOW}: ${AVAIL}%"
done
```

**Expected**:

- Error rate between 0.5% and 5%
- Availability between 95% and 99.5%
- Consistent trend over time windows (not random spikes)

**Verify**: Error rate is elevated but not critical.

**On Failure**:

- If error rate > 5%: Escalate to P1 Critical runbook (slo-breach-critical.md)
- If error rate < 0.1%: May be false alarm, investigate alert rules

---

### STEP-004: Identify When SLO Breach Started

**Command**:

```bash
# Query Prometheus to find start time of elevated error rate
curl -s "${PROMETHEUS_URL}/api/v1/query_range?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)&start=$(date -d '2 hours ago' -u +%s)&end=$(date -u +%s)&step=60" | jq -r '.data.result[0].values[] | "\(.[0] | tonumber | todate): \(.[1])"' | head -20

# Find first occurrence of high error rate
echo -e "\n=== FIRST HIGH ERROR RATE OCCURRENCE ==="
curl -s "${PROMETHEUS_URL}/api/v1/query_range?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)&start=$(date -d '2 hours ago' -u +%s)&end=$(date -u +%s)&step=60" | jq -r '.data.result[0].values[] | select(.[1] | tonumber > 0.005) | "\(.[0] | tonumber | todate): \(.[1])"' | head -1
```

**Expected**: Timestamp showing when error rate exceeded baseline (typically within last 60 minutes for P2 alert).

**Verify**: Timeline matches with recent events (deployment, traffic spike, etc.).

**On Failure**:

- If query returns no data: Prometheus may be down or service has zero traffic
- If timestamp is stale (> 2 hours): Issue may have resolved already, check current state

---

### STEP-005: Check Service Logs for Error Messages

**Command**:

```bash
# Get logs from affected service (last 60 minutes)
kubectl logs -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} \
  --since=60m --timestamps=true 2>/dev/null | grep -i "error\|exception\|fail\|panic" | tail -50

# Count errors by type
echo -e "\n=== ERROR DISTRIBUTION ==="
kubectl logs -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} \
  --since=60m 2>/dev/null | grep -oP '(?<=error=")[^"]*|(?<=Error: )\w+' | sort | uniq -c | sort -rn | head -10

# Check for OOMKilled pods
echo -e "\n=== POD RESTART STATUS ==="
kubectl get pods -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} -o custom-columns=NAME:.metadata.name,RESTARTS:.status.containerStatuses[0].restartCount,STATUS:.status.phase
```

**Expected**: Error logs showing patterns related to the elevated error rate.

**Verify**: Error types are identifiable and correlate with SLO breach timeline.

**On Failure**:

- If no error logs: Issue may be upstream or network-related
- If logs show OOMKilled: Memory issue detected, go to STEP-009
- Continue diagnosis with remaining steps

---

### STEP-006: Check Service Health Status

**Command**:

```bash
# Query service health endpoint
curl -s -w "\nHTTP Status: %{http_code}\nResponse Time: %{time_total}s\n" \
  --connect-timeout 5 --max-time 10 \
  "${SERVICE_HEALTH_URL}" | jq '.' 2>/dev/null || echo "Health check failed"

# Check health metrics
echo -e "\n=== HEALTH METRICS ==="
curl -s "${PROMETHEUS_URL}/api/v1/query?query=up%7Bjob%3D%22${AFFECTED_SERVICE}%22%7D" | jq '.data.result[0]'

# Check dependency health
echo -e "\n=== DEPENDENCY STATUS ==="
kubectl get endpoints -n ${DEPLOYMENT_NAMESPACE} | grep -E "database|cache|queue"
```

**Expected**:

- Health endpoint returns 200 OK
- Health status shows "healthy" or "degraded" (not "down")
- Dependencies are reachable

**Verify**: Service is operational but experiencing elevated error rate.

**On Failure**:

- If health endpoint returns 5xx: Service is in distress, go to critical runbook
- If dependencies show 0 endpoints: Dependency is down, investigate separately

---

### STEP-007: Analyze Request Latency

**Command**:

```bash
# Get latency percentiles
echo "=== LATENCY PERCENTILES ==="
for PERCENTILE in "50" "75" "95" "99"; do
  LATENCY=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=histogram_quantile%280.${PERCENTILE}%2Csum%28rate%28request_duration_seconds_bucket%5B5m%5D%29%29%20by%20%28le%2Cservice%29%29%20and%20%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D" | jq -r '.data.result[0].value[1] // "N/A"')
  echo "P${PERCENTILE}: ${LATENCY}s"
done

# Get request count distribution
echo -e "\n=== REQUEST VOLUME ==="
curl -s "${PROMETHEUS_URL}/api/v1/query?query=sum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29" | jq '.data.result[0].value[1]'
echo " requests/sec"
```

**Expected**:

- P95 latency < 500ms (acceptable for sustained period)
- P99 latency < 2s
- Request volume consistent (not spiking)

**Verify**: Latency degradation correlates with error rate increase.

**On Failure**:

- If latency is high: May indicate resource exhaustion or downstream issue
- If request volume spiked: May indicate legitimate traffic increase
- Continue root cause analysis

---

### STEP-008: Check Database Performance

**Command**:

```bash
# Connect to database and check query performance
psql -h ${DB_HOST:-localhost} -p ${DB_PORT:-5432} -d ${DB_NAME:-main} -U ${DB_USER:-postgres} \
  --command "SELECT query, calls, mean_time FROM pg_stat_statements WHERE mean_time > 100 ORDER BY mean_time DESC LIMIT 10;" \
  2>/dev/null || echo "Database query check skipped (no DB access)"

# Check active connections
echo -e "\n=== DATABASE CONNECTIONS ==="
psql -h ${DB_HOST:-localhost} -p ${DB_PORT:-5432} -d ${DB_NAME:-main} -U ${DB_USER:-postgres} \
  --command "SELECT count(*) as active_connections FROM pg_stat_activity;" \
  2>/dev/null || echo "Connection count check skipped"

# Check for long-running transactions
echo -e "\n=== LONG TRANSACTIONS ==="
psql -h ${DB_HOST:-localhost} -p ${DB_PORT:-5432} -d ${DB_NAME:-main} -U ${DB_USER:-postgres} \
  --command "SELECT pid, xact_start, query FROM pg_stat_activity WHERE xact_start < now() - interval '5 minutes' ORDER BY xact_start;" \
  2>/dev/null || echo "Transaction check skipped"
```

**Expected**:

- No extremely slow queries (mean_time < 1000ms)
- Active connections < 100
- No transactions older than 5 minutes

**Verify**: Database is responsive and not the bottleneck.

**On Failure**:

- If queries are slow: Optimize or escalate to database team
- If connections are high: Connection pool exhaustion, likely cause identified
- If transactions are old: Blocked query, investigate and kill if safe

---

### STEP-009: Check Resource Utilization

**Command**:

```bash
# CPU utilization by pod
echo "=== CPU USAGE ==="
kubectl top pods -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} --sort-by=cpu 2>/dev/null || echo "Metrics unavailable"

# Memory utilization by pod
echo -e "\n=== MEMORY USAGE ==="
kubectl top pods -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} --sort-by=memory 2>/dev/null || echo "Metrics unavailable"

# Check disk usage
echo -e "\n=== DISK USAGE ==="
kubectl exec -n ${DEPLOYMENT_NAMESPACE} \
  $(kubectl get pod -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} -o jsonpath='{.items[0].metadata.name}' 2>/dev/null) \
  -- df -h 2>/dev/null | grep -E "Filesystem|/data|/var" || echo "Disk check skipped"

# Network I/O
echo -e "\n=== NETWORK I/O ==="
kubectl exec -n ${DEPLOYMENT_NAMESPACE} \
  $(kubectl get pod -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} -o jsonpath='{.items[0].metadata.name}' 2>/dev/null) \
  -- ss -s 2>/dev/null | head -5 || echo "Network check skipped"
```

**Expected**:

- CPU < 80%
- Memory < 85% of limit
- Disk > 20% free
- Network connections normal (< 10000)

**Verify**: No resource constraints causing the error rate increase.

**On Failure**:

- If CPU > 90%: Optimize code or scale horizontally (STEP-011)
- If Memory > 90%: Memory leak or insufficient allocation (STEP-012)
- If Disk < 10%: Critical, free disk space immediately
- If network connections excessive: Connection leak, restart service (STEP-013)

---

### STEP-010: Check Recent Deployments or Configuration Changes

**Command**:

```bash
# Get recent deployment history
echo "=== RECENT DEPLOYMENTS ==="
kubectl rollout history deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} 2>/dev/null | tail -5

# Get deployment details for current version
echo -e "\n=== CURRENT DEPLOYMENT ==="
kubectl describe deployment ${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} 2>/dev/null | grep -A 5 "Image\|Environment"

# Check recent configuration changes
echo -e "\n=== CONFIGMAP CHANGES ==="
kubectl describe configmap ${AFFECTED_SERVICE}-config -n ${DEPLOYMENT_NAMESPACE} 2>/dev/null | head -20

# Check git changes in last 24 hours
echo -e "\n=== RECENT GIT COMMITS ==="
git log --oneline --since="24 hours ago" 2>/dev/null | grep -i "${AFFECTED_SERVICE}" | head -5
```

**Expected**:

- Recent deployment timestamp (within last 60 minutes) OR no recent deployments
- Configuration changes are intentional and documented
- Git commits show service-related changes if deployment is recent

**Verify**: Recent changes correlate with SLO breach timeline.

**On Failure**:

- If no recent changes: Issue may be environmental or external
- If changes look unrelated: Investigate further
- If deployment timing matches breach: Likely cause identified (consider rollback)

---

## PHASE 3: ROOT CAUSE ANALYSIS

### Decision Tree: Categorize Root Cause

Based on diagnostics from STEP-003 through STEP-010:

```text
┌─ Service health endpoint returns 5xx?
│  └─ YES → Service is in distress, escalate to P1 runbook
│  └─ NO  → Continue
│
├─ Recent deployment or config change in last 60 min?
│  └─ YES → Likely cause is recent change, consider rollback
│  └─ NO  → Continue
│
├─ Database slow queries or high connection count?
│  └─ YES → Database issue identified
│  └─ NO  → Continue
│
├─ CPU or Memory > 90%?
│  └─ YES (CPU) → Optimize code or scale
│  └─ YES (Memory) → Memory leak or insufficient allocation
│  └─ NO → Continue
│
├─ Latency is very high (P95 > 500ms)?
│  └─ YES → Performance degradation identified
│  └─ NO → Errors are likely application-level
│
├─ Request volume spiked?
│  └─ YES → Legitimate traffic increase, may be normal
│  └─ NO → Continue
│
└─ Unknown cause?
   └─ Insufficient data → Continue investigation
   └─ Unable to determine → Escalate to engineering lead
```

### Root Cause Categories

| Category | Indicators | Action |
|----------|-----------|--------|
| **Recent Deployment** | Code changed < 60 min, error timeline matches | Plan rollback (STEP-014) |
| **Database Issue** | Slow queries, high connections, locks | Debug database (STEP-015) |
| **Resource Exhaustion** | CPU/Memory > 90%, latency high | Scale or optimize (STEP-011, STEP-012) |
| **Traffic Spike** | Request volume increased 2-3x | Monitor or apply rate limiting (STEP-016) |
| **Configuration** | Config changed, service restarted recently | Revert config, restart service |
| **Dependency** | Upstream service slow/down, cascading | Notify upstream team, isolate (STEP-017) |
| **Unknown** | No clear indicators | Escalate to engineering lead |

---

## PHASE 4: MITIGATION STRATEGIES

### STEP-011: Scale Service Horizontally (If CPU Constrained)

**Precondition**: CPU > 80% for 10+ minutes AND error rate correlates with CPU spike

**Command**:

```bash
# Get current replica count
CURRENT_REPLICAS=$(kubectl get deployment ${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} -o jsonpath='{.spec.replicas}' 2>/dev/null)

# Increase replicas by 25-50%
NEW_REPLICAS=$((CURRENT_REPLICAS * 3 / 2))  # 50% increase

echo "Scaling ${AFFECTED_SERVICE} from ${CURRENT_REPLICAS} to ${NEW_REPLICAS} replicas"

kubectl scale deployment ${AFFECTED_SERVICE} --replicas=${NEW_REPLICAS} -n ${DEPLOYMENT_NAMESPACE}

# Wait for new pods to be ready
kubectl rollout status deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} --timeout=5m

# Verify metrics improve
sleep 30
echo "=== CPU AFTER SCALING ==="
kubectl top pods -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} --sort-by=cpu
```

**Expected**: New replicas become ready within 3-5 minutes and CPU usage drops per pod.

**Verify**:

- All new pods are in "Running" state
- CPU per pod is now < 60%
- Error rate begins to drop

**On Failure**:

- If pods fail to start: Resource quota may be hit, check cluster resources
- If CPU still high: Issue is not just resource exhaustion, investigate further
- Continue with root cause analysis

---

### STEP-012: Investigate Memory Usage (If Memory Constrained)

**Precondition**: Memory > 85% AND memory is growing or near limit

**Command**:

```bash
# Get current memory allocation
kubectl get pods -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.containers[0].resources.limits.memory}{"\t"}{.spec.containers[0].resources.requests.memory}{"\n"}{end}'

# Check if memory is actually growing (memory leak)
echo "=== MEMORY TREND (check every 30 seconds) ==="
for i in {1..3}; do
  echo "Sample $i:"
  kubectl top pod -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE}
  sleep 30
done

# If memory is growing, get heap dump or check for leaks
echo -e "\n=== CHECKING FOR MEMORY LEAK ==="
POD=$(kubectl get pod -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} -o jsonpath='{.items[0].metadata.name}')

# For Java services
kubectl exec -n ${DEPLOYMENT_NAMESPACE} ${POD} -- jmap -heap $(pgrep -f ${AFFECTED_SERVICE}) 2>/dev/null | head -20

# For Node.js services
kubectl exec -n ${DEPLOYMENT_NAMESPACE} ${POD} -- ps aux | grep node 2>/dev/null
```

**Expected**:

- Memory allocation shows reasonable limits (1-4 GB typical)
- Memory usage is stable (not continuously growing)
- Heap structure is normal (if Java)

**Verify**: Memory is stable or growing slowly.

**On Failure**:

- If memory continuously growing: Memory leak likely, restart service (STEP-013)
- If memory is stable at 90%: Increase memory limit or optimize
- If cannot determine: ESCALATE to development team

---

### STEP-013: Restart Service (If Unstable)

**Precondition**: Service is unstable OR memory leak suspected AND quick restart is safe

**Command**:

```bash
# Rolling restart (zero downtime)
echo "Executing rolling restart of ${AFFECTED_SERVICE}"

kubectl rollout restart deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE}

# Monitor restart progress
kubectl rollout status deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} --timeout=10m

# Verify service recovers
sleep 30
curl -s "${SERVICE_HEALTH_URL}" | jq '.status'

# Check metrics post-restart
echo -e "\n=== METRICS AFTER RESTART ==="
ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq -r '.data.result[0].value[1] // "0"')
echo "Error Rate: ${ERROR_RATE}%"
```

**Expected**:

- Pods restart successfully (rolling update)
- Service health returns to "healthy"
- Error rate drops to normal levels within 2 minutes

**Verify**: Service is stable post-restart.

**On Failure**:

- If pods fail to start: Deployment issue, check events
- If health still fails: Restart did not resolve issue
- ESCALATE to platform team if pods are stuck

---

### STEP-014: Rollback Recent Deployment (If Code Change Likely)

**Precondition**: Recent deployment (< 60 min) timeline matches SLO breach

**Command**:

```bash
# Get current and previous deployment revisions
echo "=== DEPLOYMENT HISTORY ==="
kubectl rollout history deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} | tail -3

# Get previous stable revision
CURRENT_REVISION=$(kubectl rollout history deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} | tail -1 | awk '{print $1}')
PREVIOUS_REVISION=$((CURRENT_REVISION - 1))

echo "Rolling back from revision ${CURRENT_REVISION} to ${PREVIOUS_REVISION}"

# Execute rollback
kubectl rollout undo deployment/${AFFECTED_SERVICE} --to-revision=${PREVIOUS_REVISION} -n ${DEPLOYMENT_NAMESPACE}

# Monitor rollback
kubectl rollout status deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} --timeout=5m

# Verify health and metrics
sleep 20
echo -e "\n=== POST-ROLLBACK VERIFICATION ==="
curl -s "${SERVICE_HEALTH_URL}" | jq '.status'

ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq -r '.data.result[0].value[1] // "0"')
echo "Error Rate: ${ERROR_RATE}%"
```

**Expected**:

- Rollback completes in 2-3 minutes
- Service health returns to "healthy"
- Error rate drops significantly

**Verify**: Rollback resolved the SLO breach.

**On Failure**:

- If error rate still high: Issue is not in the latest deployment
- If rollback fails: Infrastructure issue, ESCALATE
- Continue root cause analysis with other potential causes

---

### STEP-015: Debug Database Issue (If DB Performance Issue)

**Precondition**: Database slow queries or connection pool exhaustion identified

**Command**:

```bash
# Kill long-running queries (CAREFUL: do this only if safe)
psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -U ${DB_USER} \
  --command "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE query_start < now() - interval '10 minutes' AND usename != 'postgres';"

# Analyze query performance and create index if needed
psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -U ${DB_USER} \
  --command "ANALYZE;" \
  --command "EXPLAIN ANALYZE SELECT * FROM <slow_table> WHERE <slow_condition>;" 2>/dev/null || echo "Query analysis skipped"

# Check and reset connection pool
echo "=== DATABASE RESTART PLAN ==="
echo "If connection pool is exhausted, consider restarting database service:"
echo "1. Switch all traffic to secondary database (if HA setup)"
echo "2. Restart primary database"
echo "3. Verify all connections reset"
echo "4. Failover back to primary"

# Temporary mitigation: Lower connection timeout
psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -U ${DB_USER} \
  --command "ALTER SYSTEM SET statement_timeout = '30s';" 2>/dev/null || echo "Config change skipped"
```

**Expected**:

- Long-running queries are terminated
- Query performance is analyzed
- Connection pool is managed

**Verify**: Database performance improves.

**On Failure**:

- If cannot kill queries: Database is locked, requires restart
- If performance still poor: Escalate to database team
- ESCALATE if database restart is required

---

### STEP-016: Apply Rate Limiting (If Traffic Spike)

**Precondition**: Request volume increased 2-3x AND legitimate traffic increase is expected

**Command**:

```bash
# Check current request rate
CURRENT_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=sum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29" | jq -r '.data.result[0].value[1]')

# Calculate new rate limit (add 25% headroom)
NEW_LIMIT=$(echo "${CURRENT_RATE} * 1.25" | bc)

echo "Current rate: ${CURRENT_RATE} req/sec"
echo "New limit: ${NEW_LIMIT} req/sec"

# Update rate limiting config
kubectl patch configmap ${AFFECTED_SERVICE}-config -n ${DEPLOYMENT_NAMESPACE} \
  --type merge -p '{"data":{"rate_limit_requests_per_second":"'${NEW_LIMIT}'"}}'

# Trigger rolling restart to apply config
kubectl rollout restart deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE}

# Monitor impact
sleep 30
kubectl rollout status deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} --timeout=5m
```

**Expected**:

- Rate limit applied to service configuration
- Service restarts with new limit
- Excess traffic is rejected with 429 status (not 5xx)

**Verify**:

- Error rate decreases (429 does not count as SLO failure)
- Service remains stable under new limit

**On Failure**:

- If rate limiting causes more errors: Limit too low, increase
- If no improvement: Traffic spike is not the issue
- Continue root cause analysis

---

### STEP-017: Isolate Upstream Dependency (If Cascading Failure)

**Precondition**: Upstream service is slow/down AND is causing cascading failures

**Command**:

```bash
# Implement circuit breaker or fallback (temporary)
kubectl patch deployment ${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} \
  --type='json' -p='[
    {
      "op": "add",
      "path": "/spec/template/spec/containers/0/env/-",
      "value": {
        "name": "CIRCUIT_BREAKER_THRESHOLD",
        "value": "50"
      }
    },
    {
      "op": "add",
      "path": "/spec/template/spec/containers/0/env/-",
      "value": {
        "name": "CIRCUIT_BREAKER_TIMEOUT",
        "value": "5000"
      }
    }
  ]'

# Restart service to apply circuit breaker config
kubectl rollout restart deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE}

# Notify upstream team
echo "Circuit breaker enabled. Notify upstream team of the issue:"
echo "Service: ${UPSTREAM_SERVICE}"
echo "Estimated fix: 30-60 minutes"

# Monitor if errors decrease after isolation
sleep 30
ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq -r '.data.result[0].value[1]')
echo "Error rate after isolation: ${ERROR_RATE}%"
```

**Expected**:

- Circuit breaker is enabled
- Service no longer propagates upstream failures
- Error rate may decrease or stabilize

**Verify**: Downstream service is protected from upstream issue.

**On Failure**:

- If circuit breaker does not work: Configuration issue
- If errors still high: Multiple issues, continue investigation
- ESCALATE to upstream service team

---

## PHASE 5: VERIFICATION & CLOSURE

### STEP-018: Verify SLO Metrics Have Improved

**Command**:

```bash
# Compare error rate before and after mitigation
echo "=== SLO METRICS POST-MITIGATION ==="

# Current error rate
ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq -r '.data.result[0].value[1]')

# Current availability
AVAILABILITY=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=100*%28sum%28rate%28http_requests_total%7Bstatus%3D~%222%5B0-9%5D%7B2%7D%7C3%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%2Fsum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%29" | jq -r '.data.result[0].value[1]')

# P95 latency
P95_LATENCY=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=histogram_quantile%280.95%2Csum%28rate%28request_duration_seconds_bucket%5B5m%5D%29%29%20by%20%28le%2Cservice%29%29%20and%20%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D" | jq -r '.data.result[0].value[1]')

echo "Error Rate: ${ERROR_RATE}%"
echo "Availability: ${AVAILABILITY}%"
echo "P95 Latency: ${P95_LATENCY}s"

# Check if metrics are back to normal
if (( $(echo "${ERROR_RATE} < 0.5" | bc -l) )); then
  echo "✓ Error rate acceptable (< 0.5%)"
else
  echo "✗ Error rate still elevated (> 0.5%)"
fi

if (( $(echo "${AVAILABILITY} > 99.5" | bc -l) )); then
  echo "✓ Availability acceptable (> 99.5%)"
else
  echo "✗ Availability still degraded (< 99.5%)"
fi
```

**Expected**:

- Error rate < 0.5% (Tier 1/2 target)
- Availability > 99% (minimum for any service)
- P95 latency < 200-300ms (service-dependent)

**Verify**: SLO metrics are improving.

**On Failure**:

- If metrics still poor: Mitigation was incomplete
- If only partially improved: Multiple issues, continue debugging
- ESCALATE if cannot achieve acceptable metrics

---

### STEP-019: Monitor for 30 Minutes Post-Mitigation

**Command**:

```bash
# Continuous monitoring loop (30 minutes)
echo "Starting 30-minute post-mitigation monitoring..."
for i in {1..30}; do
  echo "=== Check $i @ $(date -u +%H:%M:%S) ==="

  # Get current metrics
  ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq -r '.data.result[0].value[1] // "0"')
  AVAILABILITY=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=100*%28sum%28rate%28http_requests_total%7Bstatus%3D~%222%5B0-9%5D%7B2%7D%7C3%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%2Fsum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%29" | jq -r '.data.result[0].value[1] // "0"')

  echo "Error Rate: ${ERROR_RATE}% | Availability: ${AVAILABILITY}%"

  # Check for firing alerts
  ALERTS=$(curl -s "${PROMETHEUS_URL}/api/v1/alerts" | jq "[.data.alerts[] | select(.labels.service == \"${AFFECTED_SERVICE}\" and .state == \"firing\")] | length")
  echo "Active Alerts: ${ALERTS}"

  if [ $i -lt 30 ]; then
    sleep 60
  fi
done

echo "Monitoring complete. Review metrics above."
```

**Expected**:

- Metrics remain stable throughout 30-minute window
- Error rate consistently < 0.5%
- No new alerts firing

**Verify**: Service is stable and SLO breach is resolved.

**On Failure**:

- If metrics degrade again: Mitigation is not permanent
- If alerts fire again: Issue not fully resolved
- ESCALATE if instability continues

---

### STEP-020: Close Incident and Schedule Postmortem

**Command**:

```bash
# Close incident ticket
echo "Closing incident for ${AFFECTED_SERVICE}"

# Post incident closure to Slack
curl -X POST "${SLACK_INCIDENT_CHANNEL}" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \":white_check_mark: P2 SLO Breach Resolved - ${AFFECTED_SERVICE}\",
    \"attachments\": [
      {
        \"color\": \"good\",
        \"title\": \"Service: ${AFFECTED_SERVICE}\",
        \"fields\": [
          {\"title\": \"Severity\", \"value\": \"P2 High\", \"short\": true},
          {\"title\": \"Duration\", \"value\": \"~90 minutes\", \"short\": true},
          {\"title\": \"Root Cause\", \"value\": \"See postmortem\", \"short\": true},
          {\"title\": \"Mitigation\", \"value\": \"Service restart / scale / rollback\", \"short\": true}
        ]
      }
    ]
  }"

# Schedule postmortem for tomorrow
echo -e "\nScheduling postmortem review for tomorrow at 10:00 UTC"
echo "Attendees: ${AFFECTED_SERVICE} owner, engineering lead, on-call engineer"
echo "Duration: 30 minutes"
echo "Agenda: Timeline → Root cause → Prevention"
```

**Expected**: Incident closure notification posted.

**Verify**: Team is aware incident is resolved and postmortem is scheduled.

**On Failure**: Manually create postmortem meeting invite.

---

## Appendix A: DORA Metrics for P2 Incidents

| Metric | Typical Value | Notes |
|--------|---------------|-------|
| **MTTD** | 15-30 minutes | Automated alert detection |
| **MTTR** | 45-90 minutes | Diagnosis + mitigation time |
| **Change Failure Rate** | 1 if deployment caused | 0 if environmental |
| **Error Budget Impact** | 5-15 minutes consumption | Depends on incident duration |

---

## Appendix B: Service Tier Reference

| Tier | SLO | Error Rate Threshold | Burn Rate Alert |
|------|-----|-------------------|-----------------|
| Tier 1 | 99.9% | 0.1% | > 0.2% for 60 min |
| Tier 2 | 99.5% | 0.5% | > 1.0% for 60 min |
| Tier 3 | 99.0% | 1.0% | > 2.0% for 60 min |
| Tier 4 | 95.0% | 5.0% | > 10% for 60 min |

---

End of SLO Breach (P2 High) Runbook

**Last Updated**: 2026-03-12
**Owner**: mais_ops_docs_worker_one
**Status**: Active
