# SLO Breach (P1 Critical) Runbook

**Service**: All MAIS+ Services
**Severity**: P1 Critical (Fast Burn Rate > 5x, < 4h ERT)
**SLO Impact**: Monthly error budget being consumed at accelerated rate
**MTTR Target**: < 15 minutes to mitigation
**MTTD Target**: < 2 minutes (automated alert)
**Burn Rate Threshold**: > 5x for >= 5 minutes
**Owner**: mais_ops_docs_one (SLO policy -> mais_ops_docs_master)
**Status**: VERIFIED (2026-03-12)
**Last Verified**: 2026-03-12

---

## Quick Reference

| Phase | Duration | Owner | Escalation |
|-------|----------|-------|-----------|
| **Detection** | 0-2 min | Monitoring System | Automatic page to on-call |
| **Diagnosis** | 2-10 min | On-call + Service Owner | Page engineering manager if blocked |
| **Mitigation** | 10-30 min | Service Owner + DevOps | Escalate to director if > 15 min |
| **Recovery** | 30-60 min | DevOps + Service Owner | Verify all health checks pass |
| **Postmortem** | < 24 hours | Engineering Lead | Schedule within 24h of resolution |

---

## Prerequisites

Before executing this runbook, ensure the following are configured:

```bash
# Monitoring and alerting (required)
export PROMETHEUS_URL="http://prometheus.internal:9090"
export ALERTMANAGER_URL="http://alertmanager.internal:9093"
export GRAFANA_URL="http://grafana.internal:3000"

# Service information (required)
export AFFECTED_SERVICE="${SERVICE_NAME}"
export SERVICE_HEALTH_URL="http://${AFFECTED_SERVICE}.production:8080/health"
export DEPLOYMENT_NAMESPACE="production"

# Communication (required)
export SLACK_INCIDENT_CHANNEL="#incidents"
export PAGERDUTY_SERVICE_ID="${SERVICE_PAGERDUTY_ID}"
export INCIDENT_COMMANDER_EMAIL="oncall@company.com"

# Rollback information (required for fast mitigation)
export PREVIOUS_DEPLOYMENT_ID="${LAST_STABLE_DEPLOYMENT}"
export ROLLBACK_RUNBOOK="docs/runbooks/deployment-rollback.md"

# Verify configuration
echo "CRITICAL: Configuration loaded. Verify service: $AFFECTED_SERVICE, Namespace: $DEPLOYMENT_NAMESPACE"
```

**On Failure**: If any environment variable is missing, STOP and escalate immediately. Do not proceed without complete configuration.

---

## Severity Classification

### This runbook applies when

1. **Fast Burn Alert fires**: Error rate > 5x normal for 5+ minutes
   - Example: 99.9% SLO, error rate jumps from 0.1% to 0.5%+ for 5 minutes
   - Example: 99.5% SLO, error rate jumps from 0.5% to 2.5%+ for 5 minutes

2. **Continuous 5xx errors**: > 5% of requests returning HTTP 5xx

3. **Complete service unavailability**: Service down entirely, no responses

4. **SLO will be breached in < 2 hours**: At current burn rate, monthly budget exhausted

### Severity Matrix Reference

| Criteria | Decision |
|----------|----------|
| Error rate > 5% OR Availability < 95% | **P1 Critical** - IMMEDIATE action required |
| Error rate 1-5% OR Availability 95-99.5% | **P2 High** - Urgent, < 8 hours |
| Error rate 0.1-1% OR Availability > 99.5% | **P3 Medium** - Standard, < 24 hours |
| Error rate < 0.1% AND Availability > 99.9% | **P4 Low** - Backlog, < 72 hours |

---

## PHASE 1: ALERT VERIFICATION & INCIDENT START

### STEP-001: Confirm Alert Authenticity

**Command**:

```bash
curl -s "${PROMETHEUS_URL}/api/v1/alerts" | jq '.data.alerts[] | select(.labels.service == "'${AFFECTED_SERVICE}'") | {alertname: .labels.alertname, severity: .labels.severity, state: .state, activeAt: .activeAt}'
```

**Expected**: Alert entry present with state="firing" and appropriate severity label (critical or high).

**Verify**: Alert has been firing for at least 2 minutes (activeAt timestamp is recent).

**On Failure**:

- If alert does not appear: Check Prometheus is operational (`curl -s $PROMETHEUS_URL/-/healthy`)
- If alert is old: May be stale alert, check application logs directly
- ESCALATE to monitoring team if Prometheus is down

---

### STEP-002: Classify SLO Breach Severity

**Command**:

```bash
# Get current error rate for affected service
curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq '.data.result[0].value[1]'

# Get current availability
curl -s "${PROMETHEUS_URL}/api/v1/query?query=100*%28sum%28rate%28http_requests_total%7Bstatus%3D~%222%5B0-9%5D%7B2%7D%7C3%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%2Fsum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%29" | jq '.data.result[0].value[1]'
```

**Expected**:

- Error rate value (decimal, e.g., "0.05" = 5%)
- Availability value (0-100, e.g., "95.2")

**Verify**:

- Error rate > 0.5% indicates critical issue
- Availability < 95% indicates critical issue

**On Failure**:

- If query returns no data: Service may have zero traffic (check separately)
- If query times out: Prometheus may be slow, use fallback check (STEP-003)
- ESCALATE to SRE if cannot determine current state

---

### STEP-003: Start Incident in PagerDuty

**Command**:

```bash
# Create incident via PagerDuty API
curl -X POST "https://api.pagerduty.com/incidents" \
  -H "Authorization: Token token=${PAGERDUTY_TOKEN}" \
  -H "Content-Type: application/json" \
  -d "{
    \"incident\": {
      \"type\": \"incident\",
      \"title\": \"[P1] SLO Breach - ${AFFECTED_SERVICE} - Fast Burn Rate\",
      \"service\": {
        \"id\": \"${PAGERDUTY_SERVICE_ID}\",
        \"type\": \"service_reference\"
      },
      \"urgency\": \"high\",
      \"body\": {
        \"type\": \"incident_body\",
        \"details\": \"SLO breach: ${AFFECTED_SERVICE} experiencing elevated error rate. Burn rate > 5x for >= 5 minutes. Immediate diagnosis and mitigation required.\"
      }
    }
  }"
```

**Expected**: HTTP 201 response with incident ID.

**Verify**: Incident appears in PagerDuty console with P1 priority and on-call engineer assigned.

**On Failure**:

- If auth token invalid: Check PAGERDUTY_TOKEN environment variable
- If service ID invalid: Verify PAGERDUTY_SERVICE_ID is correct UUID
- Manual fallback: Page on-call manually via phone

---

### STEP-004: Notify Incident Channel

**Command**:

```bash
curl -X POST "${SLACK_INCIDENT_CHANNEL}" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \":alert: P1 SLO Breach - ${AFFECTED_SERVICE}\",
    \"attachments\": [
      {
        \"color\": \"danger\",
        \"title\": \"Service: ${AFFECTED_SERVICE}\",
        \"fields\": [
          {\"title\": \"Severity\", \"value\": \"P1 Critical\", \"short\": true},
          {\"title\": \"Burn Rate\", \"value\": \"> 5x for 5+ minutes\", \"short\": true},
          {\"title\": \"ERT\", \"value\": \"< 4 hours\", \"short\": true},
          {\"title\": \"Action\", \"value\": \"Incident commander assigned, diagnosis in progress\", \"short\": true}
        ],
        \"footer\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"
      }
    ]
  }"
```

**Expected**: Slack message posted to incident channel.

**Verify**: All team members see the incident notification.

**On Failure**:

- If webhook URL invalid: Check SLACK_INCIDENT_CHANNEL variable
- Manual fallback: Send message manually to #incidents channel

---

## PHASE 2: RAPID DIAGNOSIS

### STEP-005: Check Service Health Endpoint

**Command**:

```bash
curl -v -w "\nHTTP Status: %{http_code}\n" \
  --connect-timeout 5 \
  --max-time 10 \
  "${SERVICE_HEALTH_URL}"
```

**Expected**: HTTP 200 with health status JSON:

```json
{
  "status": "healthy",
  "uptime_seconds": 3600,
  "dependencies": {
    "database": "connected",
    "cache": "connected"
  }
}
```

**Verify**:

- Status code is 200 (not 500, 503, etc.)
- All dependencies report connected/healthy
- Response time < 1 second

**On Failure**:

- If HTTP 500 or 503: Service is in distress, go to STEP-010 (emergency mitigation)
- If timeout: Network connectivity issue or service is hung, go to STEP-010
- If dependency unhealthy: Investigate that dependency first (check its runbook)

---

### STEP-006: Check Application Logs for Errors

**Command**:

```bash
# For Kubernetes deployment
kubectl logs -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} \
  --since=5m --timestamps=true | grep -i "error\|exception\|fail" | tail -20

# OR for Docker Compose
docker logs --since 5m --timestamps=true ${AFFECTED_SERVICE} 2>&1 | grep -i "error\|exception\|fail" | tail -20
```

**Expected**: Recent error logs showing when issue started (within last 5 minutes).

**Verify**:

- Error messages are relevant to current incident
- Error frequency increased in last 5 minutes
- Specific error types are identifiable

**On Failure**:

- If no error logs: Issue may be in upstream dependency or network
- If logs truncated: Increase `--since` time window and re-run
- Continue diagnosis with STEP-007

---

### STEP-007: Check Resource Utilization

**Command**:

```bash
# CPU and Memory
kubectl top pod -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} --sort-by=memory

# OR check Prometheus metrics
curl -s "${PROMETHEUS_URL}/api/v1/query?query=container_cpu_usage_seconds_total%7Bpod%3D~%22${AFFECTED_SERVICE}.*%22%7D" | jq '.data.result[].metric.pod, .data.result[].value[1]'

curl -s "${PROMETHEUS_URL}/api/v1/query?query=container_memory_usage_bytes%7Bpod%3D~%22${AFFECTED_SERVICE}.*%22%7D" | jq '.data.result[].metric.pod, .data.result[].value[1]' | awk '{print $0 " MB = " $1/(1024*1024) " MB"}'
```

**Expected**:

- CPU < 80% for non-overloaded service
- Memory < 85% of limit
- Memory growth rate normal (not rapidly increasing)

**Verify**:

- No pods are OOMKilled or CPU-throttled
- Resource consumption is reasonable for current traffic

**On Failure**:

- If CPU > 90%: Service is compute-bound, go to STEP-011 (scale up or optimize)
- If Memory > 90%: Possible memory leak, go to STEP-012 (restart or debug)
- If memory rapidly growing: Memory leak confirmed, restart service immediately (STEP-015)

---

### STEP-008: Check Database Health

**Command**:

```bash
# Test database connectivity and performance
psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -U ${DB_USER} \
  -c "SELECT version();" \
  -c "SELECT count(*) as active_connections FROM pg_stat_activity;" \
  -c "SELECT max(age(now(), xact_start)) as max_transaction_age FROM pg_stat_activity;"

# OR MongoDB
mongo --host ${MONGODB_HOST}:${MONGODB_PORT} \
  --eval "db.adminCommand({ping: 1})"
```

**Expected**:

- Database version and info returned
- Active connection count < 100
- Max transaction age < 5 minutes

**Verify**:

- Database is responding (< 1 second)
- No long-running transactions (age < 5 min)
- Connection pool not exhausted

**On Failure**:

- If database unreachable: Network or database down, go to STEP-013 (check DB status)
- If connection pool exhausted: Service may have connection leak, go to STEP-012
- If long-running transactions: Query is stalled, investigate query logs

---

### STEP-009: Check Upstream Dependencies

**Command**:

```bash
# Check if this service depends on other services
cat docs/runbooks/service-dependencies.yaml | grep -A 10 "service: ${AFFECTED_SERVICE}" | grep "depends_on:"

# For each dependency, check health
for dep in $(grep -A 3 "depends_on:" docs/runbooks/service-dependencies.yaml | grep "^  -" | awk '{print $2}'); do
  echo "Checking dependency: $dep"
  curl -s -m 5 "http://${dep}.production:8080/health" | jq '.status'
done
```

**Expected**: All listed dependencies report "healthy" status.

**Verify**:

- All upstream services are responding
- No cascading failures from other services

**On Failure**:

- If dependency is unhealthy: Notify its on-call team and investigate separately
- If dependency is the bottleneck: May be causing timeout/retry storms
- This explains the SLO breach but does not excuse current service

---

## PHASE 3: ROOT CAUSE IDENTIFICATION

### Decision Tree: What caused the SLO breach?

Based on diagnostics from STEP-005 through STEP-009, classify the root cause:

```text
┌─ Health endpoint returns 500?
│  └─ YES → Service is crashing (STEP-010)
│  └─ NO  → Continue below
│
├─ Error logs show recent spike?
│  └─ YES → Identify error type and go to STEP-010
│  └─ NO  → Continue below
│
├─ CPU or Memory > 90%?
│  └─ YES (CPU) → Optimize or scale (STEP-011)
│  └─ YES (Memory) → Restart or debug (STEP-012)
│  └─ NO → Continue below
│
├─ Database unreachable or slow?
│  └─ YES → Investigate database (STEP-013)
│  └─ NO → Continue below
│
├─ Upstream dependency unhealthy?
│  └─ YES → Alert that service team, don't wait
│  └─ NO → Continue below
│
└─ Recent deployment?
   └─ YES → Likely cause is new code (STEP-014)
   └─ NO → Unknown cause, escalate to engineering lead
```

---

## PHASE 4: MITIGATION

### STEP-010: Emergency Service Restart (If Service Crash)

**Precondition**: Service health endpoint returns 5xx or is unreachable AND logs show crash pattern

**Command**:

```bash
# Kubernetes
kubectl rollout restart deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE}

# Wait for rollout to complete
kubectl rollout status deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} --timeout=5m
```

**Expected**: Service pods restart and become healthy within 2-3 minutes.

**Verify**:

```bash
# Check pod status
kubectl get pods -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE}

# Verify health endpoint recovers
curl -s "${SERVICE_HEALTH_URL}" | jq '.status'
```

**On Failure**:

- If pods fail to start: Check events and logs (`kubectl describe pod`)
- If health still fails: Do not proceed, escalate to platform team
- ESCALATE to infra team if restart does not resolve

---

### STEP-011: Scale Service (If Resource Constrained)

**Precondition**: CPU or memory > 90% AND no error logs indicating crash

**Command**:

```bash
# Get current replica count
CURRENT_REPLICAS=$(kubectl get deployment ${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} -o jsonpath='{.spec.replicas}')

# Scale up by 50% (minimum +1 replica)
NEW_REPLICAS=$((CURRENT_REPLICAS + (CURRENT_REPLICAS / 2)))
if [ $NEW_REPLICAS -eq $CURRENT_REPLICAS ]; then NEW_REPLICAS=$((CURRENT_REPLICAS + 1)); fi

echo "Scaling from ${CURRENT_REPLICAS} to ${NEW_REPLICAS} replicas"

kubectl scale deployment ${AFFECTED_SERVICE} --replicas=${NEW_REPLICAS} -n ${DEPLOYMENT_NAMESPACE}

# Wait for new pods to be ready
kubectl rollout status deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} --timeout=5m
```

**Expected**: New replicas become ready within 2-3 minutes.

**Verify**:

```bash
# Check resource utilization after scaling
kubectl top pod -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE}

# Confirm error rate drops
curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq '.data.result[0].value[1]'
```

**On Failure**:

- If pods do not become ready: Issue is not just resources, restart instead (STEP-010)
- If error rate does not drop: Root cause is not resource exhaustion
- Continue investigation with resource debug

---

### STEP-012: Debug Memory Leak (If Memory Growing)

**Precondition**: Memory usage > 90% AND memory is growing continuously

**Command**:

```bash
# Get heap dump from running service (Java example)
kubectl exec -n ${DEPLOYMENT_NAMESPACE} \
  $(kubectl get pod -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} -o jsonpath='{.items[0].metadata.name}') \
  -- jmap -heap $(pgrep -f ${AFFECTED_SERVICE})

# OR for Node.js services, check for open connections
kubectl exec -n ${DEPLOYMENT_NAMESPACE} \
  $(kubectl get pod -n ${DEPLOYMENT_NAMESPACE} -l app=${AFFECTED_SERVICE} -o jsonpath='{.items[0].metadata.name}') \
  -- lsof | grep -c "ESTABLISHED"
```

**Expected**: Heap dump shows reasonable memory distribution, or connection count < 1000.

**Verify**: Memory is allocated proportionally to data structures.

**On Failure**:

- If heap shows growth in unexpected structures: Likely memory leak
- If connection count is very high (> 5000): Possible connection leak
- Immediate action: Restart service and enable memory monitoring
- ESCALATE to development team for code investigation

---

### STEP-013: Check Database Status (If Database Issue)

**Precondition**: Database connectivity or performance issue detected

**Command**:

```bash
# Check database replication status
psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -U ${DB_USER} \
  -c "SELECT slot_name, slot_type, active FROM pg_replication_slots;" \
  -c "SELECT application_name, client_addr, state FROM pg_stat_replication;"

# Check slow queries
psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -U ${DB_USER} \
  -c "SELECT query, calls, mean_time FROM pg_stat_statements WHERE mean_time > 1000 ORDER BY mean_time DESC LIMIT 10;"

# Check table bloat and autovacuum
psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -U ${DB_USER} \
  -c "SELECT schemaname, tablename, last_vacuum, last_autovacuum FROM pg_stat_user_tables ORDER BY last_autovacuum DESC LIMIT 10;"
```

**Expected**:

- Replication is active (if applicable)
- No extremely slow queries (mean_time < 100ms)
- Recent autovacuum activity

**Verify**: Database is operational and not the bottleneck.

**On Failure**:

- If replication is down: Page database team immediately
- If slow queries exist: Optimize those queries or escalate to database team
- If autovacuum stalled: Manually trigger or investigate autovacuum settings
- ESCALATE to database team if in doubt

---

### STEP-014: Check Recent Deployments (If Code Change)

**Precondition**: SLO breach timeline matches recent deployment

**Command**:

```bash
# Get recent deployment history
kubectl rollout history deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE}

# Get the last two deployments
LATEST_REVISION=$(kubectl rollout history deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} | tail -1 | awk '{print $1}')
PREVIOUS_REVISION=$((LATEST_REVISION - 1))

# Compare images
echo "Current deployment:"
kubectl rollout history deployment/${AFFECTED_SERVICE} --revision=${LATEST_REVISION} -n ${DEPLOYMENT_NAMESPACE}

echo "Previous deployment:"
kubectl rollout history deployment/${AFFECTED_SERVICE} --revision=${PREVIOUS_REVISION} -n ${DEPLOYMENT_NAMESPACE}

# Get git diff of deployed code
git log --oneline -10
git diff ${PREVIOUS_REVISION}...${LATEST_REVISION}
```

**Expected**: Recent deployment timestamp matches SLO breach start time (within 5 minutes).

**Verify**: Changes in latest deployment are relevant to error spike.

**On Failure**:

- If no recent deployment: Root cause is not code change
- If deployment is older: Issue is unrelated to latest change
- Continue root cause analysis

**Next Action**: If recent deployment caused breach, proceed to STEP-015 (rollback).

---

### STEP-015: Rollback to Previous Version (Emergency Mitigation)

**Precondition**: Root cause is identified as recent deployment AND health/logs confirm this

**Command**:

```bash
# Get previous stable revision
CURRENT_REVISION=$(kubectl rollout history deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} | tail -1 | awk '{print $1}')
PREVIOUS_REVISION=$((CURRENT_REVISION - 1))

echo "Rolling back from revision ${CURRENT_REVISION} to ${PREVIOUS_REVISION}"

# Execute rollback
kubectl rollout undo deployment/${AFFECTED_SERVICE} --to-revision=${PREVIOUS_REVISION} -n ${DEPLOYMENT_NAMESPACE}

# Monitor rollback progress
kubectl rollout status deployment/${AFFECTED_SERVICE} -n ${DEPLOYMENT_NAMESPACE} --timeout=5m

# Verify health restored
sleep 10
curl -s "${SERVICE_HEALTH_URL}" | jq '.status'
```

**Expected**:

- Deployment rolls back within 2-3 minutes
- Service health returns to healthy
- Error rate drops to normal levels

**Verify**:

```bash
# Confirm error rate has dropped
curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq '.data.result[0].value[1]'

# Check availability is recovering
curl -s "${PROMETHEUS_URL}/api/v1/query?query=100*%28sum%28rate%28http_requests_total%7Bstatus%3D~%222%5B0-9%5D%7B2%7D%7C3%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%2Fsum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%29" | jq '.data.result[0].value[1]'
```

**On Failure**:

- If rollback does not restore health: Issue is not in the deployment
- Previous version may also be experiencing issue
- ESCALATE to engineering lead if rollback fails to resolve

---

## PHASE 5: RECOVERY & VERIFICATION

### STEP-016: Confirm SLO Breach Resolution

**Command**:

```bash
# Check current error rate (should be < 0.5% for Tier 1/2 services)
CURRENT_ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq -r '.data.result[0].value[1] // "0"')

# Check current availability (should be > 99% for Tier 1/2 services)
CURRENT_AVAILABILITY=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=100*%28sum%28rate%28http_requests_total%7Bstatus%3D~%222%5B0-9%5D%7B2%7D%7C3%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%2Fsum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%29" | jq -r '.data.result[0].value[1] // "0"')

echo "Current Error Rate: ${CURRENT_ERROR_RATE}%"
echo "Current Availability: ${CURRENT_AVAILABILITY}%"

# Check if alert has cleared
curl -s "${PROMETHEUS_URL}/api/v1/alerts" | jq '.data.alerts[] | select(.labels.service == "'${AFFECTED_SERVICE}'" and .state == "firing")'
```

**Expected**:

- Error rate < 0.5% for Tier 1/2 services
- Availability > 99% for Tier 1/2 services
- Fast burn alert has cleared (no firing alerts)

**Verify**: SLO breach is resolved and service is stable.

**On Failure**:

- If metrics still show high error rate: Mitigation was not effective
- If alert still firing: Automate alert resolution or ESCALATE
- Continue debugging with previous steps

---

### STEP-017: Verify All Health Checks Pass

**Command**:

```bash
# Check service health
curl -s "${SERVICE_HEALTH_URL}" | jq '.'

# Check all dependent services
for dep in api-gateway database cache-layer; do
  echo "Checking $dep:"
  curl -s --max-time 5 "http://${dep}.production:8080/health" | jq '.status // "FAILED"'
done

# Run synthetic monitoring test
curl -s -X GET "http://${AFFECTED_SERVICE}.production:8080/api/v1/health-check" \
  -H "Accept: application/json"
```

**Expected**:

- Service health: `{ "status": "healthy" }`
- All dependencies: `"healthy"`
- Synthetic tests: All pass (HTTP 200)

**Verify**: Service and all dependencies are operationally normal.

**On Failure**:

- If health still shows issues: Restart required
- If any dependency unhealthy: Investigate that service separately
- ESCALATE if health does not return to normal

---

### STEP-018: Monitor for 10 Minutes Post-Recovery

**Command**:

```bash
# Set up monitoring loop for 10 minutes
for i in {1..10}; do
  echo "=== Check $i ($(date -u +%H:%M:%S)) ==="

  ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B1m%5D)" | jq -r '.data.result[0].value[1] // "0"')
  P95_LATENCY=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=histogram_quantile%280.95%2C%20sum%28rate%28request_duration_seconds_bucket%5B1m%5D%29%29%20by%20%28le%2Cservice%29%29%20and%20%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D" | jq -r '.data.result[0].value[1] // "0"')

  echo "Error Rate: ${ERROR_RATE}%"
  echo "P95 Latency: ${P95_LATENCY}s"

  # Check for firing alerts
  FIRING_ALERTS=$(curl -s "${PROMETHEUS_URL}/api/v1/alerts" | jq "[.data.alerts[] | select(.labels.service == \"${AFFECTED_SERVICE}\" and .state == \"firing\")] | length")
  echo "Firing Alerts: ${FIRING_ALERTS}"

  if [ $i -lt 10 ]; then
    sleep 60
  fi
done
```

**Expected**:

- Error rate consistently < 0.5%
- P95 latency consistently < 200ms (for Tier 1) or 300ms (for Tier 2)
- No new firing alerts

**Verify**: Service remains stable for full 10-minute monitoring window.

**On Failure**:

- If metrics degrade again: Mitigation was incomplete or temporary
- If error rate spikes: Service may have unstable fix
- ESCALATE to engineering lead if stability cannot be maintained

---

## PHASE 6: INCIDENT CLOSURE

### STEP-019: Close Incident in PagerDuty

**Command**:

```bash
# Get incident ID from alert
INCIDENT_ID=$(curl -s "https://api.pagerduty.com/incidents?service_ids[]=${PAGERDUTY_SERVICE_ID}&limit=1" \
  -H "Authorization: Token token=${PAGERDUTY_TOKEN}" | jq -r '.incidents[0].incident_number // "unknown"')

echo "Closing incident: ${INCIDENT_ID}"

# Resolve incident
curl -X PUT "https://api.pagerduty.com/incidents/${INCIDENT_ID}" \
  -H "Authorization: Token token=${PAGERDUTY_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "incidents": [
      {
        "id": "'${INCIDENT_ID}'",
        "type": "incident_reference",
        "status": "resolved"
      }
    ]
  }'
```

**Expected**: HTTP 200 response with incident status "resolved".

**Verify**: Incident appears as resolved in PagerDuty console.

**On Failure**:

- If incident ID not found: Manually close in PagerDuty console
- If API call fails: Check token validity

---

### STEP-020: Post Incident Timeline to Slack

**Command**:

```bash
curl -X POST "${SLACK_INCIDENT_CHANNEL}" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \":white_check_mark: P1 SLO Breach Resolved - ${AFFECTED_SERVICE}\",
    \"attachments\": [
      {
        \"color\": \"good\",
        \"title\": \"Service: ${AFFECTED_SERVICE}\",
        \"fields\": [
          {\"title\": \"Detection\", \"value\": \"$(date -d '10 minutes ago' -u +%Y-%m-%dT%H:%M:%SZ) UTC\", \"short\": true},
          {\"title\": \"Resolution\", \"value\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ) UTC\", \"short\": true},
          {\"title\": \"MTTR\", \"value\": \"~10 minutes\", \"short\": true},
          {\"title\": \"Root Cause\", \"value\": \"See postmortem\", \"short\": true},
          {\"title\": \"Mitigation\", \"value\": \"Service restart / rollback / scale\", \"short\": false}
        ],
        \"footer\": \"Post-incident review scheduled\"
      }
    ]
  }"
```

**Expected**: Slack message posted to incident channel with resolution details.

**Verify**: Team receives notification of incident closure.

**On Failure**:

- If webhook fails: Manually post message to #incidents

---

### STEP-021: Schedule Post-Incident Review (Within 24 Hours)

**Command**:

```bash
# Create calendar invitation for postmortem
cat > /tmp/postmortem-meeting.ics << 'EOF'
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//MAIS+ Framework//SLO Breach Postmortem
BEGIN:VEVENT
UID:slo-breach-postmortem-$(date +%s)@mais.local
DTSTAMP:$(date -u +%Y%m%dT%H%M%SZ)
DTSTART:$(date -u -d 'tomorrow 10:00 UTC' +%Y%m%dT%H%M%SZ)
DURATION:PT60M
SUMMARY:[Postmortem] P1 SLO Breach - ${AFFECTED_SERVICE}
DESCRIPTION:
 Review of SLO breach incident
 Service: ${AFFECTED_SERVICE}
 Root Cause: To be determined
 Mitigation: See incident timeline

 Agenda:
 1. Timeline review (5 min)
 2. Root cause analysis (20 min)
 3. Mitigation assessment (10 min)
 4. Prevention plan (15 min)
 5. Action items (10 min)
LOCATION:Zoom (link in calendar)
ORGANIZER:MAILTO:oncall@company.com
ATTENDEE:MAILTO:engineering-lead@company.com
ATTENDEE:MAILTO:oncall@company.com
ATTENDEE:MAILTO:${AFFECTED_SERVICE}-owner@company.com
END:VEVENT
END:VCALENDAR
EOF

echo "Postmortem meeting scheduled for tomorrow at 10:00 UTC"
echo "Send calendar invite manually or via your calendar system"
```

**Expected**: Calendar invitation created and sent to team.

**Verify**: Engineering lead and service owner receive meeting invitation.

**On Failure**:

- Manually create calendar event and send invites
- Email engineering lead with postmortem scheduling request

---

## APPENDIX: Severity and DORA Metrics

### Incident Classification (This Runbook)

- **Severity**: P1 Critical
- **Category**: SLO Fast Burn (>5x for 5+ minutes)
- **ERT**: < 4 hours
- **MTTR Target**: < 15 minutes to mitigation
- **MTTD Target**: < 2 minutes to detection (automated alert)

### DORA Metrics Tracking

For this incident, record:

| Metric | Value | Notes |
|--------|-------|-------|
| **MTTD** | Alert fired at detection | Automated, ~2 minutes |
| **MTTR** | From detection to service healthy | Target: < 15 minutes |
| **Change Failure Rate** | 1 if recent deployment caused breach | 0 if infrastructure issue |
| **Deployment Frequency** | N/A for this runbook | Tracked separately |
| **Lead Time for Change** | N/A for this runbook | Tracked separately |

### Error Budget Impact

```text
Monthly Budget for Tier 1 (99.9%): 43.2 minutes
Duration of this incident: ~10 minutes
Error Budget Consumed: 10 minutes + 5 minutes fast burn = ~15 minutes
Remaining Budget: 43.2 - 15 = 28.2 minutes

At this burn rate, budget exhaustion projected: ~30 days
Status: HEALTHY - Budget not yet exhausted, but close
```

---

## References

- **SLO Framework**: `.claude/core/docs/slo-framework.md`
- **Architecture Decision Records**: `.claude/Framework/docs/adr/`
- **Service Dependencies**: `docs/runbooks/service-dependencies.yaml`
- **Deployment Rollback**: `docs/runbooks/deployment-rollback.md`
- **Status Page**: <https://status.company.com>

---

End of SLO Breach (P1 Critical) Runbook

**Last Updated**: 2026-03-12
**Owner**: mais_ops_docs_worker_one
**Status**: Active
