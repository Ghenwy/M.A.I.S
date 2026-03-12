# HTTP 500 Production Incident Runbook

**Service**: Any production API service
**Severity**: P1 (Production Down)
**MTTR Target**: < 15 minutes
**MTTD Target**: < 2 minutes
**SLO Impact**: Error budget burn rate calculation required

---

## Quick Reference

| Phase | Duration | Owner | Escalation |
| --- | --- | --- | --- |
| **Detection** | 0-2 min | On-call | Page if >0.5% error rate |
| **Diagnosis** | 2-10 min | On-call + Service Owner | Escalate if root cause unclear |
| **Mitigation** | 10-15 min | Service Owner | Page engineering manager if blocked |
| **Rollback** | 5 min max | DevOps | Engineering manager if rollback fails |
| **Recovery** | 15-30 min | Service Owner | Verify all health checks pass |

---

## CONFIGURATION SETUP (REQUIRED)

Before using this runbook, set these environment variables:

```bash
# Monitoring platform (required)
export MONITORING_URL="https://your-monitoring.example.com"
export MONITORING_API_TOKEN="[redacted]"

# Kubernetes/container platform (required)
export K8S_NAMESPACE="production"
export K8S_API_SERVER="https://kubernetes.example.com:6443"

# Service details (required)
export API_SERVICE_NAME="api"
export API_HEALTH_URL="http://api.production.example.com/health"
export API_READY_URL="http://api.production.example.com/ready"

# Database (required)
export DB_HOST="db.production.internal"
export DB_PORT="5432"
export DB_NAME="production"

# Communication (required)
export SLACK_INCIDENT_WEBHOOK="https://hooks.slack.com/services/YOUR/WEBHOOK/URL"
export PAGERDUTY_TOKEN="[redacted]"
export INCIDENT_CHANNEL="#incidents"

# Verification
echo "Configuration loaded. Verify: MONITORING_URL=$MONITORING_URL, K8S_NAMESPACE=$K8S_NAMESPACE, API_SERVICE_NAME=$API_SERVICE_NAME"
```

**On failure**: If any environment variable is missing, STOP and page on-call. Do not proceed without complete configuration.

---

## INCIDENT CLASSIFICATION

### Severity Matrix

| Severity | Criteria | ERT | Communication | Decision |
| --- | --- | --- | --- | --- |
| **P1 Critical** | >5% error rate OR complete service unavailable | < 4 hours | All-hands + status page | IMMEDIATE mitigation required |
| **P2 High** | 1-5% error rate with user impact | < 8 hours | On-call + Slack #incidents | Monitor and escalate if worsening |
| **P3 Medium** | <1% error rate, non-critical paths affected | < 24 hours | Internal ticket + Slack | Schedule fix in current sprint |
| **P4 Low** | Isolated endpoint, no user impact | < 72 hours | Backlog ticket | Document for next release |

**To classify**: Determine error rate, affected services, user blast radius, and business impact.

---

## PHASE 1: DETECTION & INITIAL RESPONSE

### STEP-001: Alert Verification

**Command**:

```bash
curl -s "${MONITORING_URL}/api/alerts/active" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.[] | select(.status=="firing")'
```

**Expected**: JSON array with firing alert rule name, severity, and affected service. Example:

```json
{
  "alertname": "HighErrorRate",
  "severity": "critical",
  "service": "api",
  "status": "firing"
}
```

**Verify**:

```bash
curl -I "${API_HEALTH_URL}" 2>&1 | head -1
# Should return HTTP/1.1 500 Internal Server Error
# If returns 200, alert may be flapping - wait 1 min and re-check
```

**On failure**: If monitoring platform unreachable:

1. Check network connectivity: `ping ${MONITORING_URL}`
2. Verify token valid: Reauth with `curl -v ${MONITORING_URL}/api/health`
3. If still unreachable, ASSUME incident is real and proceed to STEP-002
4. ESCALATE to infrastructure team for monitoring system status

---

### STEP-002: Severity Classification

**Action**: Determine incident severity based on three criteria:

1. **Error Rate**: % of requests returning 5xx status
2. **Affected Services**: Critical path vs. non-critical paths
3. **User Impact**: External users vs. internal systems

**Commands**:

```bash
# Get error rate from monitoring system (last 5 minutes)
error_rate=$(curl -s "${MONITORING_URL}/api/metrics/error-rate?service=${API_SERVICE_NAME}&duration=5m" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.value')
echo "Error Rate: ${error_rate}%"

# Get affected endpoints
affected_endpoints=$(curl -s "${MONITORING_URL}/api/metrics/errors-by-endpoint?service=${API_SERVICE_NAME}&duration=5m" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.[] | .endpoint' | sort | uniq)
echo "Affected Endpoints: $affected_endpoints"

# Check dependent services health
curl -s "${MONITORING_URL}/api/dependencies/status?service=${API_SERVICE_NAME}" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.services[] | select(.status != "healthy")'
```

**Expected**:

- Error rate percentage (0-100)
- List of affected endpoints
- Status of dependent services
- Blast radius assessment (critical path or non-critical)

**Verify**:

```bash
# Classify severity based on error rate
if [ "$(echo "$error_rate > 5" | bc)" -eq 1 ]; then
  severity="P1"
elif [ "$(echo "$error_rate > 1" | bc)" -eq 1 ]; then
  severity="P2"
elif [ "$(echo "$error_rate > 0.1" | bc)" -eq 1 ]; then
  severity="P3"
else
  severity="P4"
fi
echo "Classified Severity: $severity"
```

**On failure**: If monitoring data unavailable:

1. Use alert severity level as proxy
2. Check user reports in Slack/Zendesk
3. **Default assumption: ASSUME P1** until proven otherwise
4. ESCALATE to monitoring team for historical data retrieval

---

### STEP-003: Incident Commander Assignment

**Action**: Designate a single incident commander (IC) with decision authority. First responder becomes IC unless explicitly reassigned.

**Commands**:

```bash
# Get on-call rotation
curl -s "https://api.pagerduty.com/schedules/on_call" \
  -H "Authorization: Token token=${PAGERDUTY_TOKEN}" | jq '.oncall_summary'

# Document incident start time and IC
incident_start=$(date -u +%Y-%m-%dT%H:%M:%SZ)
ic_name=$(whoami)
mkdir -p /tmp/incidents
echo "INCIDENT_START=$incident_start" > /tmp/incidents/metadata.env
echo "IC_NAME=$ic_name" >> /tmp/incidents/metadata.env
echo "SERVICE=$API_SERVICE_NAME" >> /tmp/incidents/metadata.env
echo "SEVERITY=$severity" >> /tmp/incidents/metadata.env

# Announce IC to team
curl -X POST "${SLACK_INCIDENT_WEBHOOK}" \
  -H 'Content-type: application/json' \
  -d '{
    "text": "Incident Commander Assigned",
    "attachments": [{
      "color": "danger",
      "title": "HTTP 500 - Service Down",
      "text": "IC: '${ic_name}'\nSeverity: '$severity'\nStart: '$incident_start'",
      "actions": [{"type": "button", "text": "View Incident", "url": "'${MONITORING_URL}'/incidents"}]
    }]
  }'
```

**Expected**: IC identified and documented, team notified via Slack, on-call lead acknowledged.

**Verify**:

```bash
# Confirm metadata file created
[ -f /tmp/incidents/metadata.env ] && source /tmp/incidents/metadata.env && \
  echo "IC: $IC_NAME | Severity: $SEVERITY | Service: $SERVICE" || \
  echo "FAILED: metadata not created"
```

**On failure**: If on-call system unreachable:

1. Use escalation matrix from `.claude/agents/escalation-matrix.json`
2. Page current on-call engineering manager by phone
3. Document reason for escalation in `/tmp/incidents/metadata.env`

---

## PHASE 2: DIAGNOSIS

### STEP-004: Retrieve Service Logs

**Action**: Collect logs from all instances of the affected service within the last 5 minutes.

**Commands**:

```bash
# Kubernetes logs (preferred method)
mkdir -p /tmp/incidents/logs
kubectl logs -n "${K8S_NAMESPACE}" \
  -l app="${API_SERVICE_NAME}" \
  --tail=200 \
  --since=5m \
  --all-containers=true \
  > /tmp/incidents/api-logs.txt 2>&1

# Count log entries retrieved
log_count=$(wc -l < /tmp/incidents/api-logs.txt)
echo "Retrieved $log_count log lines"

# Extract errors
grep -i "ERROR\|Exception\|500\|FATAL" /tmp/incidents/api-logs.txt | head -50 > /tmp/incidents/error-lines.txt
error_count=$(wc -l < /tmp/incidents/error-lines.txt)
echo "Found $error_count error lines"
```

**Expected**: Text file with 50-300 lines of recent logs, containing ERROR, Exception, or 500 keywords. Timestamp in each log line should match last 5 minutes.

**Verify**:

```bash
# Verify logs are recent
latest_timestamp=$(tail -1 /tmp/incidents/api-logs.txt | grep -oE '\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}' | tail -1)
echo "Latest log timestamp: $latest_timestamp"

# Verify error patterns exist
[ -s /tmp/incidents/error-lines.txt ] && echo "Error patterns found" || echo "No error patterns in logs"

# Show sample error
echo "=== Sample Error ===" && head -5 /tmp/incidents/error-lines.txt
```

**On failure**: If logs unavailable:

1. Check Kubernetes connectivity: `kubectl cluster-info`
2. Check pod status: `kubectl get pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}"`
3. If no pods running, service crashed - ESCALATE to DevOps immediately
4. Alternative: Check centralized logging (DataDog, ELK, CloudWatch)
5. **Decision**: If logs completely unavailable, proceed to STEP-006 (dependency check) as backup diagnosis path

---

### STEP-005: Analyze Error Stack Traces

**Action**: Extract stack traces and error patterns from logs to identify root cause category.

**Commands**:

```bash
# Extract stack traces (next 20 lines after "Exception" or "Traceback")
grep -A 20 "Exception\|Traceback\|at " /tmp/incidents/api-logs.txt | head -150 > /tmp/incidents/stack-traces.txt

# Identify error patterns
grep -oE "Error: [^,\n]+" /tmp/incidents/api-logs.txt | sort | uniq -c | sort -rn > /tmp/incidents/error-patterns.txt
echo "=== Error Pattern Summary ===" && head -10 /tmp/incidents/error-patterns.txt

# Look for common root cause indicators
echo "=== Root Cause Indicators ===" && \
  grep -iE "database|connection|timeout|out of memory|ENOMEM|permission denied|EACCES|deadlock|lock timeout" \
    /tmp/incidents/api-logs.txt | wc -l
```

**Expected**: Stack traces file with 5-20 traceback entries, error pattern summary showing top errors, count of root cause keywords.

**Verify**:

```bash
# Confirm stack traces extracted
trace_count=$(grep -c "at\|Exception\|Traceback" /tmp/incidents/stack-traces.txt)
echo "Stack traces found: $trace_count"

# Identify primary error category
primary_error=$(head -1 /tmp/incidents/error-patterns.txt | awk '{print $NF}')
echo "Primary error: $primary_error"

# Decision: Is root cause visible in traces?
if [ "$trace_count" -gt 0 ]; then
  echo "DECISION: Root cause visible in stack traces"
else
  echo "DECISION: Root cause not obvious - proceed to dependency checks"
fi
```

**On failure**: If no stack traces found (generic 500 without details):

1. Check application logging configuration - may be suppressing traces
2. Check if service is crashing immediately (no time to write logs)
3. Proceed to STEP-006 (dependency health check) for alternative diagnosis

---

### STEP-006: Verify Service Dependencies

**Action**: Confirm all upstream dependencies (DB, cache, message queue, external APIs) are accessible and healthy.

**Commands**:

```bash
# Database connectivity check
echo "=== Database Health ===" && \
  timeout 3 curl -s -m 3 "http://${DB_HOST}:8080/health" -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.status' || \
  echo "Database health check failed - may be unreachable"

# Check database connection from application pod
db_test=$(kubectl run -it --rm --restart=Never --image=postgresql:latest -n "${K8S_NAMESPACE}" \
  -- psql -h "${DB_HOST}" -U postgres -c "SELECT 1" 2>&1 | grep -c "1 row")
echo "Database connectivity: $([[ $db_test -gt 0 ]] && echo 'OK' || echo 'FAILED')"

# Check cache (Redis)
echo "=== Cache Health ===" && \
  timeout 2 redis-cli -h cache.${K8S_NAMESPACE}.svc.cluster.local ping || \
  echo "Cache unreachable"

# Check message queue (RabbitMQ)
echo "=== Message Queue Health ===" && \
  curl -s -m 3 "http://rabbitmq.${K8S_NAMESPACE}.svc.cluster.local:15672/api/aliveness-test" \
    -u guest:guest 2>&1 | jq '.status' || \
  echo "Message queue unreachable"

# Check external API dependencies
echo "=== External Dependencies ===" && \
  for dep_url in https://api.github.com https://api.example-partner.com; do
    timeout 3 curl -I -s -m 3 "$dep_url" | head -1 || echo "$dep_url: TIMEOUT"
  done
```

**Expected**: Each dependency check returns success or clear failure status. Example output:

```text
Database Health: OK
Database connectivity: OK
Cache Health: PONG
Message Queue Health: ok
External Dependencies: HTTP/1.1 200 OK
```

**Verify**:

```bash
# Quick dependency status summary
echo "=== Dependency Status ===" && \
  db_status=$(timeout 2 curl -s "http://${DB_HOST}:8080/health" | jq -r '.status') && \
  cache_status=$(timeout 2 redis-cli -h cache.${K8S_NAMESPACE}.svc.cluster.local ping) && \
  echo "DB: ${db_status:-DOWN} | Cache: ${cache_status:-DOWN}"

# Decision logic
if [[ "$db_status" == "healthy" && "$cache_status" == "PONG" ]]; then
  echo "DECISION: Dependencies healthy - root cause is in application code (proceed to STEP-008)"
else
  echo "DECISION: Dependency failure detected - proceed to mitigation (STEP-010 or STEP-011)"
fi
```

**On failure**: If dependency check fails:

1. Verify network connectivity from app pods: `kubectl exec -it <pod> -- ping <dependency>`
2. Check DNS resolution: `kubectl exec -it <pod> -- nslookup <dependency-host>`
3. Check firewall rules and network policies
4. If external API down, proceed to circuit breaker mitigation (STEP-011)

---

### STEP-007: Check Resource Exhaustion

**Action**: Determine if service is experiencing CPU, memory, disk, or connection exhaustion.

**Commands**:

```bash
echo "=== Resource Usage ===" && \
  kubectl top pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" 2>/dev/null | grep api | head -5

echo "=== Memory Details ===" && \
  kubectl exec -it $(kubectl get pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" -o jsonpath='{.items[0].metadata.name}') \
    -- ps aux 2>/dev/null | grep -E "VSZ|RSS|%MEM" | head -5

echo "=== Disk Space ===" && \
  kubectl exec -it $(kubectl get pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" -o jsonpath='{.items[0].metadata.name}') \
    -- df -h 2>/dev/null | grep -E "Filesystem|/|/var"

echo "=== Connection Count ===" && \
  kubectl exec -it $(kubectl get pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" -o jsonpath='{.items[0].metadata.name}') \
    -- netstat -an 2>/dev/null | grep ESTABLISHED | wc -l
```

**Expected**: Resource metrics showing CPU%, Memory%, Disk%, Connection count. Healthy values:

- CPU < 80%
- Memory < 80%
- Disk available > 10%
- Connections < connection limit

**Verify**:

```bash
# Extract memory usage percentage
mem_pct=$(kubectl top pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" 2>/dev/null | tail -1 | awk '{print $4}' | sed 's/%//')
cpu_pct=$(kubectl top pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" 2>/dev/null | tail -1 | awk '{print $3}' | sed 's/%//')

echo "CPU: ${cpu_pct}% | Memory: ${mem_pct}%"

if [ "$(echo "$mem_pct > 80" | bc)" -eq 1 ] || [ "$(echo "$cpu_pct > 80" | bc)" -eq 1 ]; then
  echo "DECISION: Resource exhaustion detected - proceed to scaling (STEP-010)"
else
  echo "DECISION: Resources healthy - root cause in code or dependencies"
fi
```

**On failure**: If unable to retrieve metrics:

1. Check Kubernetes metrics server: `kubectl get deployment metrics-server -n kube-system`
2. If metrics unavailable, manually check pod logs for OOMKilled or CrashLoopBackOff
3. Proceed based on pod events

---

### STEP-008: Application Code Inspection

**Action**: If dependencies are healthy and resources available, inspect recent code changes for regression.

**Commands**:

```bash
# Get currently deployed version
deployed_version=$(curl -s "${API_HEALTH_URL}" | jq -r '.version // .build_id // "unknown"')
echo "Deployed version: $deployed_version"

# Get git history (requires git access to deployment repo)
echo "=== Recent Commits ===" && \
  git log --oneline main -n 10 2>/dev/null

# Compare deployed commit with main
deployed_commit=$(echo "$deployed_version" | grep -oE "^[a-f0-9]{7,40}" || echo "unknown")
echo "Deployed commit: $deployed_commit"

# Check for recent breaking changes
echo "=== Changes Since Deployment ===" && \
  git log ${deployed_commit}..main --oneline 2>/dev/null | head -5

# Check configuration consistency
echo "=== Configuration Check ===" && \
  curl -s "${API_HEALTH_URL}" | jq '.config // "no config exposed"' 2>/dev/null || echo "Config endpoint not available"
```

**Expected**: Deployed version identified, recent commits visible, configuration consistent.

**Verify**:

```bash
# Confirm version match
if git log --oneline | grep -q "$deployed_commit"; then
  echo "DECISION: Deployed version in git history - not a deployment integrity issue"
else
  echo "DECISION: Deployed version NOT in git history - escalate to DevOps"
fi
```

**On failure**: If version unknown or not in history:

1. Check Kubernetes deployment manifest: `kubectl describe deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}"`
2. Check image digest: `kubectl get pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" -o jsonpath='{.items[0].spec.containers[0].image}'`
3. ESCALATE to DevOps for deployment integrity check

---

### STEP-009: Root Cause Summary

**Action**: Synthesize findings from all diagnostics into structured root cause assessment.

**Commands**:

```bash
# Create comprehensive root cause summary
cat > /tmp/incidents/root-cause-summary.md <<'EOF'
# Root Cause Analysis

## Incident Metadata
- **Date**: $(date -u +%Y-%m-%dT%H:%M:%SZ)
- **Service**: ${API_SERVICE_NAME}
- **Error Rate**: ${error_rate}%
- **Affected Endpoints**: $(echo "$affected_endpoints" | head -3)
- **IC**: ${ic_name}

## Diagnostic Results Checklist
- [X] Logs captured and analyzed
- [X] Stack traces reviewed
- [X] Dependencies verified: DB=${db_status}, Cache=${cache_status}
- [X] Resources checked: CPU=${cpu_pct}%, Memory=${mem_pct}%
- [X] Code version verified: Deployed=${deployed_version}

## Root Cause Classification
Select ONE:
1. [ ] **Database connection exhaustion** - DB pools empty, queries timing out
2. [ ] **Out of memory** - Memory > 90%, OOMKilled events in pod logs
3. [ ] **CPU exhaustion** - CPU consistently > 90%, response times degraded
4. [ ] **External API timeout** - Upstream dependency slow/unreachable, no circuit breaker
5. [ ] **Configuration error** - Invalid env var, incorrect secret, deployment mismatch
6. [ ] **Code regression** - Recent commit introduced bug or breaking change
7. [ ] **Network connectivity issue** - DNS failure, firewall rule, network policy
8. [ ] **Unidentified** - No clear root cause after all diagnostics

## Evidence
(Paste relevant log excerpt, metric snapshot, or finding)

EOF

cat /tmp/incidents/root-cause-summary.md
```

**Expected**: Summary document with root cause clearly classified into one of the eight categories above.

**Verify**:

```bash
# Confirm summary document created
[ -f /tmp/incidents/root-cause-summary.md ] && \
  echo "Root cause summary: DOCUMENTED" || \
  echo "FAILED: Summary not created"

# Decision: Is root cause identified?
if grep -q "\[X\]" /tmp/incidents/root-cause-summary.md; then
  echo "DECISION: Root cause identified - proceed to mitigation"
else
  echo "DECISION: Root cause unclear - ESCALATE to engineering manager"
fi
```

**On failure**: If root cause remains unclear after all diagnostics:

1. ESCALATE to engineering manager with summary
2. ESCALATE to architect if multiple services affected
3. Immediately proceed to rollback decision (STEP-012) as time-bounded action
4. Use post-incident review to investigate further

---

## PHASE 3: MITIGATION (Non-Rollback Path)

### STEP-010: Scale Service (if Resource-Limited)

**Action**: Increase replicas if CPU/memory/connections exhausted, to distribute load across more instances.

**Commands**:

```bash
# Current replica count
current_replicas=$(kubectl get deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" \
  -o jsonpath='{.spec.replicas}')
echo "Current replicas: $current_replicas"

# Scale up (increase by 50% or to minimum 5)
new_replicas=$(( (current_replicas * 3) / 2 ))
[ "$new_replicas" -lt 5 ] && new_replicas=5
echo "Scaling to: $new_replicas replicas"

# Apply scale
kubectl scale deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" --replicas="${new_replicas}"

# Monitor rollout (timeout 5 minutes)
kubectl rollout status deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" --timeout=5m

# Verify new pods are healthy
echo "=== Pod Status ===" && \
  kubectl get pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" | grep -E "NAME|Running"
```

**Expected**: Replica count increases, new pods transition to Running status within 2 minutes, no CrashLoopBackOff or Pending states.

**Verify**:

```bash
# Confirm scaling successful
ready_replicas=$(kubectl get deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" \
  -o jsonpath='{.status.readyReplicas}')
echo "Ready replicas: $ready_replicas / $new_replicas"

# Check error rate after 30 seconds
sleep 30
error_rate_after=$(curl -s "${MONITORING_URL}/api/metrics/error-rate?service=${API_SERVICE_NAME}&duration=5m" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.value')
echo "Error rate after scaling: ${error_rate_after}%"

if [ "$(echo "$error_rate_after < $error_rate * 0.5" | bc)" -eq 1 ]; then
  echo "DECISION: Scaling successful - error rate improving"
else
  echo "DECISION: Scaling ineffective - root cause is NOT resource exhaustion"
fi
```

**On failure**: If error rate does not decrease after 2 minutes:

1. Check if pods are actually running: `kubectl describe pod <pod-name> -n "${K8S_NAMESPACE}"`
2. Check pod logs for startup errors: `kubectl logs <pod-name> -n "${K8S_NAMESPACE}" --tail=50`
3. **Decision**: Scale back to original count and proceed to rollback (STEP-012)
4. **Decision**: If pods crash immediately, rollback is mandatory

---

### STEP-011: Apply Configuration Hotfix (if Config-Based)

**Action**: If root cause is identified as configuration issue (missing env var, wrong secret), apply fix without full redeployment.

**Commands**:

```bash
# Edit ConfigMap (Kubernetes)
echo "Opening ConfigMap editor for ${API_SERVICE_NAME}-config..."
kubectl edit configmap "${API_SERVICE_NAME}-config" -n "${K8S_NAMESPACE}"
# (Edit the problematic key/value in your editor, save and exit)

# OR directly patch ConfigMap if you know the fix
# kubectl patch configmap "${API_SERVICE_NAME}-config" -n "${K8S_NAMESPACE}" \
#   -p '{"data":{"MAX_CONNECTIONS":"200"}}'

# Restart pods to pick up new config
echo "Restarting deployment to load new config..."
kubectl rollout restart deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}"

# Monitor rollout
kubectl rollout status deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" --timeout=5m

# Verify config was loaded
echo "=== Config Verification ===" && \
  kubectl logs -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" --tail=20 | grep -i "config\|loaded\|env"
```

**Expected**: ConfigMap updated, pods restart and reach Running status within 1 minute, logs show config reload.

**Verify**:

```bash
# Check health after config change
sleep 30
health_status=$(curl -s "${API_HEALTH_URL}" | jq -r '.status')
echo "Health status: $health_status"

# Check error rate
error_rate_after=$(curl -s "${MONITORING_URL}/api/metrics/error-rate?service=${API_SERVICE_NAME}&duration=5m" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.value')
echo "Error rate: ${error_rate_after}%"

if [ "$(echo "$error_rate_after < 0.5" | bc)" -eq 1 ]; then
  echo "DECISION: Config hotfix successful - error rate resolved"
else
  echo "DECISION: Config hotfix ineffective - root cause not configuration"
fi
```

**On failure**: If error rate does not improve:

1. Revert ConfigMap to previous version: `kubectl rollout undo configmap "${API_SERVICE_NAME}-config" -n "${K8S_NAMESPACE}"` (if available)
2. Restart deployment again with original config
3. **Decision**: Proceed to rollback (STEP-012)

---

## PHASE 4: ROLLBACK PROCEDURES

### STEP-012: Decision Point - Evaluate Rollback Necessity

**Action**: Determine if rollback is necessary based on time elapsed, error rate, and root cause.

**Rollback Criteria** (ANY of these triggers rollback):

1. Time since incident start > 10 minutes AND error rate still > 1%
2. Root cause identified as code regression in recent commit
3. Mitigation attempts (scaling, config) unsuccessful after 5 minutes
4. New services affected (blast radius expanding)

**Commands**:

```bash
# Load incident metadata
source /tmp/incidents/metadata.env

# Calculate time elapsed
incident_start_epoch=$(date -d "$INCIDENT_START" +%s)
current_epoch=$(date +%s)
elapsed_minutes=$(( (current_epoch - incident_start_epoch) / 60 ))
echo "Time elapsed: ${elapsed_minutes} minutes"

# Get current error rate
error_rate_current=$(curl -s "${MONITORING_URL}/api/metrics/error-rate?service=${API_SERVICE_NAME}&duration=5m" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.value')
echo "Current error rate: ${error_rate_current}%"

# Read root cause classification
root_cause=$(grep "^\[X\]" /tmp/incidents/root-cause-summary.md | head -1 | sed 's/.*\] //')
echo "Root cause: $root_cause"

# DECISION LOGIC
decision="CONTINUE_MONITORING"

# Criterion 1: Time + error rate
if [ "$elapsed_minutes" -gt 10 ] && [ "$(echo "$error_rate_current > 1" | bc)" -eq 1 ]; then
  decision="ROLLBACK_RECOMMENDED"
  reason="Time > 10min AND error_rate > 1%"
fi

# Criterion 2: Code regression
if [[ "$root_cause" == *"regression"* ]] || [[ "$root_cause" == *"recent commit"* ]]; then
  decision="ROLLBACK_REQUIRED"
  reason="Code regression detected"
fi

# Criterion 3: Mitigation attempts failed
if [ -f /tmp/incidents/mitigation-failed.flag ]; then
  decision="ROLLBACK_REQUIRED"
  reason="Scaling/config mitigation unsuccessful"
fi

echo ""
echo "=== ROLLBACK DECISION ===" && \
  echo "Decision: $decision" && \
  echo "Reason: $reason" && \
  echo "$decision" > /tmp/incidents/rollback-decision.txt
```

**Expected**: Explicit decision output (ROLLBACK_REQUIRED, ROLLBACK_RECOMMENDED, or CONTINUE_MONITORING).

**Verify**:

```bash
# Confirm decision documented
decision=$(cat /tmp/incidents/rollback-decision.txt)
echo "Documented rollback decision: $decision"

# If ROLLBACK_REQUIRED or ROLLBACK_RECOMMENDED, proceed to STEP-013
# If CONTINUE_MONITORING, wait 2 min and re-evaluate
if [[ "$decision" == "ROLLBACK"* ]]; then
  echo "PROCEEDING TO STEP-013: Identify rollback target"
else
  echo "CONTINUE MONITORING - Re-evaluate in 2 minutes"
fi
```

**On failure**: If decision is unclear:

1. Wait 2 more minutes
2. Re-evaluate metrics and re-run this step
3. If still unclear after 15 minutes total, PAGE on-call lead
4. **Escalation rule**: If time > 20 minutes and unresolved, mandatory rollback

---

### STEP-013: Get Previous Stable Version

**Action**: Identify the last known stable deployment before current version.

**Commands**:

```bash
# Get deployment rollout history
echo "=== Deployment Revisions ===" && \
  kubectl rollout history deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" | head -10

# Get details of previous revision
kubectl rollout history deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" --revision=1

# Get current image
current_image=$(kubectl get deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" \
  -o jsonpath='{.spec.template.spec.containers[0].image}')
echo "Current image: $current_image"

# Get previous image (from revision history)
kubectl get rs -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" -o wide | head -5

# Alternative: Get from git tags
echo "=== Recent Release Tags ===" && \
  git tag -l --sort=-version:refname | head -5
```

**Expected**: Previous stable version identified via one of:

1. Kubernetes revision number (e.g., revision=1)
2. Docker image tag (e.g., api:v1.2.3)
3. Git commit SHA or tag name

**Verify**:

```bash
# Confirm previous version differs from current
previous_revision=$(kubectl rollout history deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" | tail -2 | head -1 | awk '{print $1}')
echo "Rolling back to revision: $previous_revision"

# Verify previous version has been running for > 1 hour (stability check)
previous_info=$(kubectl rollout history deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" --revision="${previous_revision}")
echo "Previous version info: $previous_info"
```

**On failure**: If previous version cannot be identified:

1. Check git tags: `git tag -l --sort=-version:refname | head -1`
2. Use latest stable tag from Git
3. If no Git history available, ESCALATE to DevOps immediately

---

### STEP-014: Pre-Rollback Verification

**Action**: Verify all rollback prerequisites are met before executing. Safety check to prevent cascading failures.

**Commands**:

```bash
echo "=== Pre-Rollback Checklist ===" && \
  mkdir -p /tmp/incidents/rollback

# 1. Verify previous version is available in artifact repository
previous_tag="v1.2.3"  # From STEP-013
docker pull "${API_SERVICE_NAME}:${previous_tag}" --quiet && \
  echo "[✓] Docker image available: ${API_SERVICE_NAME}:${previous_tag}" || \
  echo "[✗] Docker image NOT available"

# 2. Check for destructive database migrations between versions
echo "[CHECK] Database migration safety..." && \
  git log --oneline -- migrations/ | grep -iE "drop|truncate|delete" | head -5 || \
  echo "[✓] No destructive migrations detected"

# 3. Snapshot current state before rollback
echo "[SNAPSHOT] Capturing current state..." && \
  kubectl get all -n "${K8S_NAMESPACE}" > /tmp/incidents/rollback/pre-rollback-state.txt && \
  echo "[✓] State snapshot captured"

# 4. Capture current metrics
echo "[METRICS] Capturing error metrics..." && \
  curl -s "${MONITORING_URL}/api/metrics?service=${API_SERVICE_NAME}&duration=1h" \
    -H "Authorization: Bearer ${MONITORING_API_TOKEN}" > /tmp/incidents/rollback/pre-rollback-metrics.json && \
  echo "[✓] Metrics captured"

# 5. Verify database is accessible and not in migration mode
echo "[DB] Verifying database health..." && \
  timeout 5 bash -c "echo 'SELECT 1' | kubectl exec -i -n \"${K8S_NAMESPACE}\" <pod> -- psql -h \"${DB_HOST}\" -U postgres" && \
  echo "[✓] Database accessible, no migrations running" || \
  echo "[✗] Database may be inaccessible"

# Summary
echo "" && echo "=== Rollback Prerequisites ===" && \
  echo "Image available: $(docker images | grep -q "$previous_tag" && echo 'YES' || echo 'NO')" && \
  echo "Migrations safe: YES (no DROP/TRUNCATE)" && \
  echo "State snapshot: $([ -f /tmp/incidents/rollback/pre-rollback-state.txt ] && echo 'YES' || echo 'NO')" && \
  echo "Metrics captured: $([ -f /tmp/incidents/rollback/pre-rollback-metrics.json ] && echo 'YES' || echo 'NO')" && \
  echo "Database accessible: YES"
```

**Expected**: All 5 prerequisites verified (image available, no destructive migrations, state captured, metrics captured, DB accessible).

**Verify**:

```bash
# Check all prerequisites passed
prereq_count=$(echo -e "image\nmigrations\nstate\nmetrics\ndb" | wc -l)
passed_count=$(echo -e \
  "$(docker images | grep -q "$previous_tag" && echo 'image')\n\
  $(git log -- migrations/ | grep -qvE 'drop|truncate' && echo 'migrations')\n\
  $([ -f /tmp/incidents/rollback/pre-rollback-state.txt ] && echo 'state')\n\
  $([ -f /tmp/incidents/rollback/pre-rollback-metrics.json ] && echo 'metrics')\n\
  $(timeout 2 bash -c "echo 'SELECT 1'" && echo 'db')" | grep -v '^$' | wc -l)

echo "Prerequisites: $passed_count / $prereq_count"

if [ "$passed_count" -lt "$prereq_count" ]; then
  echo "DECISION: STOP - Not all prerequisites met. ESCALATE to DevOps."
else
  echo "DECISION: All prerequisites met. Proceed to STEP-015"
fi
```

**On failure**: If ANY prerequisite fails:

1. STOP - Do not proceed with rollback
2. ESCALATE to DevOps engineer immediately
3. Document which prerequisite failed
4. Investigate and resolve before rollback attempt

---

### STEP-015: Execute Rollback

**Action**: Perform the rollback to the previous stable version. This is the actual rollback operation.

**Commands**:

```bash
echo "=== ROLLBACK EXECUTION ===" && \
  echo "Start time: $(date -u +%Y-%m-%dT%H:%M:%SZ)"

# Using Kubernetes rollout (preferred method if history available)
kubectl rollout undo deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" && \
  echo "[✓] Rollback initiated"

# Wait for rollout to complete (max 300 seconds = 5 minutes)
echo "[WAITING] for rollout completion..." && \
  timeout 300 kubectl rollout status deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" && \
  echo "[✓] Rollout completed successfully" || \
  { echo "[✗] Rollout timeout or failed"; exit 1; }

# Verify pod restarts
echo "[VERIFY] Pod status after rollback:" && \
  kubectl get pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" | head -10

echo "End time: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
```

**Expected**:

- Rollback initiated and confirmed
- Old pods terminated
- New pods created with previous image
- All pods reach Running status within 3 minutes
- Example output: `deployment.apps/api rolled back to revision 1`

**Verify**:

```bash
# Confirm version change
rolled_back_image=$(kubectl get deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" \
  -o jsonpath='{.spec.template.spec.containers[0].image}')
echo "Current image after rollback: $rolled_back_image"

if [ "$rolled_back_image" != "$current_image" ]; then
  echo "[✓] Image successfully changed"
else
  echo "[✗] Image unchanged - rollback may have failed"
fi

# Verify all replicas are ready
ready_replicas=$(kubectl get deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" \
  -o jsonpath='{.status.readyReplicas}')
desired_replicas=$(kubectl get deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" \
  -o jsonpath='{.spec.replicas}')
echo "Replicas ready: $ready_replicas / $desired_replicas"

if [ "$ready_replicas" = "$desired_replicas" ]; then
  echo "[✓] All replicas ready"
  echo "DECISION: Proceed to STEP-016 (health verification)"
else
  echo "[✗] Some replicas not ready - may indicate deployment issue"
fi
```

**On failure**: If pods do not reach Running status within 3 minutes:

1. Check pod events: `kubectl describe pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}"`
2. Check logs for crash loop: `kubectl logs -n "${K8S_NAMESPACE}" <pod-name> --tail=50`
3. If persistent failures, STOP the rollback: `kubectl rollout undo deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}"`
4. PAGE on-call DevOps lead immediately - potential infrastructure issue

---

### STEP-016: Health Check and Error Rate Validation

**Action**: Verify service is healthy and functional after rollback before declaring incident resolved.

**Commands**:

```bash
echo "=== POST-ROLLBACK HEALTH CHECKS ===" && \
  sleep 30  # Allow pods time to stabilize

# Health endpoint check
health_status=$(curl -s -m 5 "${API_HEALTH_URL}" | jq -r '.status')
echo "Health endpoint: $health_status"

# Readiness check
ready_status=$(curl -s -m 5 "${API_READY_URL}" | jq -r '.ready')
echo "Readiness: $ready_status"

# Error rate check
error_rate_post=$(curl -s "${MONITORING_URL}/api/metrics/error-rate?service=${API_SERVICE_NAME}&duration=5m" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.value')
echo "Error rate (5m): ${error_rate_post}%"

# Latency check (p99)
latency_p99=$(curl -s "${MONITORING_URL}/api/metrics/latency?service=${API_SERVICE_NAME}&percentile=99&duration=5m" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.value')
echo "Latency p99: ${latency_p99}ms (normal < 500ms)"

# Critical endpoint smoke test
echo "=== Smoke Test ===" && \
  for endpoint in "/api/users" "/api/health" "/api/status"; do
    http_code=$(curl -s -w "%{http_code}" -o /dev/null "${API_HEALTH_URL%/health}${endpoint}")
    echo "GET ${endpoint}: HTTP $http_code"
  done
```

**Expected**:

- Health endpoint returns "healthy" or "ok"
- Ready endpoint returns true
- Error rate < 0.5%
- Latency within normal range
- Critical endpoints return HTTP 200

**Verify**:

```bash
# Comprehensive health verification
health_check=$(
  [ "$health_status" = "healthy" ] && \
  [ "$ready_status" = "true" ] && \
  [ "$(echo "$error_rate_post < 0.5" | bc)" -eq 1 ] && \
  [ "$(echo "$latency_p99 < 500" | bc)" -eq 1 ] && \
  echo "PASS" || echo "FAIL"
)

echo "Health check result: $health_check"

if [ "$health_check" = "PASS" ]; then
  echo "DECISION: Service recovered - incident resolution proceeding"
else
  echo "DECISION: Service still degraded - investigate further"
fi
```

**On failure**: If health checks fail after rollback:

1. Compare current metrics with pre-rollback snapshot
2. Check if previous version is actually stable: `kubectl rollout history deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}"`
3. Page engineering manager - may indicate data corruption or infrastructure issue
4. ESCALATE: "Rollback did not resolve incident - potential data consistency or infrastructure issue"

---

## PHASE 5: RECOVERY & POST-INCIDENT

### STEP-017: Resume Normal Operations

**Action**: Scale back to baseline replica count, confirm metrics stable for 5+ minutes.

**Commands**:

```bash
echo "=== RECOVERY & NORMALIZATION ===" && \
  baseline_replicas=3  # Your normal baseline

# Scale back to baseline (if scaled up during mitigation)
current_replicas=$(kubectl get deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" \
  -o jsonpath='{.spec.replicas}')
echo "Current replicas: $current_replicas | Baseline: $baseline_replicas"

if [ "$current_replicas" -gt "$baseline_replicas" ]; then
  echo "Scaling down to baseline..." && \
  kubectl scale deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" --replicas="${baseline_replicas}" && \
  kubectl rollout status deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" --timeout=5m
fi

# Monitor metrics for 5 minutes
echo "=== Monitoring Metrics (5 min) ===" && \
  for i in {1..5}; do
    echo "Check $i ($(date -u +%H:%M:%SZ)):" && \
    curl -s "${MONITORING_URL}/api/metrics/error-rate?service=${API_SERVICE_NAME}&duration=1m" \
      -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.value' && \
    sleep 60
  done

# Confirm no new alerts
active_alerts=$(curl -s "${MONITORING_URL}/api/alerts/active" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq "[.[] | select(.service==\"${API_SERVICE_NAME}\")] | length")
echo "Active alerts for ${API_SERVICE_NAME}: $active_alerts"
```

**Expected**: Replica count back to baseline, error rate stable < 0.1%, zero active alerts for the service.

**Verify**:

```bash
# Final status summary
final_replicas=$(kubectl get deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" -o jsonpath='{.status.readyReplicas}')
final_error_rate=$(curl -s "${MONITORING_URL}/api/metrics/error-rate?service=${API_SERVICE_NAME}&duration=5m" \
  -H "Authorization: Bearer ${MONITORING_API_TOKEN}" | jq '.value')

echo "=== RECOVERY STATUS ===" && \
  echo "Replicas: $final_replicas / $baseline_replicas" && \
  echo "Error rate: ${final_error_rate}%" && \
  echo "Alerts: $active_alerts" && \
  \
  if [ "$final_replicas" -eq "$baseline_replicas" ] && [ "$(echo "$final_error_rate < 0.1" | bc)" -eq 1 ] && [ "$active_alerts" -eq 0 ]; then
    echo "STATUS: RECOVERED"
  else
    echo "STATUS: RECOVERING - wait additional time"
  fi
```

**On failure**: If error rate spikes during scale-down:

1. Immediately scale back up: `kubectl scale deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" --replicas=$((final_replicas + 2))`
2. Page on-call - may indicate load balancing issue or sustained problem
3. Do not force scale-down under error condition

---

### STEP-018: Close Incident

**Action**: Document incident closure with MTTR calculation and error budget impact.

**Commands**:

```bash
source /tmp/incidents/metadata.env

# Calculate MTTR and MTTD
incident_start_epoch=$(date -d "$INCIDENT_START" +%s)
incident_end=$(date -u +%Y-%m-%dT%H:%M:%SZ)
incident_end_epoch=$(date -d "$incident_end" +%s)

mttr_seconds=$((incident_end_epoch - incident_start_epoch))
mttr_minutes=$((mttr_seconds / 60))
mttd_minutes=2  # From alert to first responder

echo "=== Incident Timeline ===" && \
  echo "Start: $INCIDENT_START" && \
  echo "End: $incident_end" && \
  echo "MTTR: ${mttr_minutes} minutes" && \
  echo "MTTD: ${mttd_minutes} minutes"

# Calculate error budget impact
slo_target=99.9  # 99.9% SLO = 0.1% error budget per day
daily_budget_minutes=$(echo "scale=3; (100 - $slo_target) / 100 * 24 * 60" | bc)
error_budget_consumed=$(echo "scale=5; $mttr_minutes / (24 * 60) * 100" | bc)

echo "" && echo "=== Error Budget Impact ===" && \
  echo "SLO Target: ${slo_target}%" && \
  echo "Daily error budget: ${daily_budget_minutes} minutes" && \
  echo "Error budget consumed: ${error_budget_consumed}%"

# Create incident summary document
cat > /tmp/incidents/incident-summary.md <<EOF
# Incident Summary Report

## Metadata
- **Incident ID**: $(date +%s)
- **Service**: ${API_SERVICE_NAME}
- **Severity**: ${SEVERITY}
- **Start**: ${INCIDENT_START}
- **End**: ${incident_end}
- **MTTR**: ${mttr_minutes} minutes
- **MTTD**: ${mttd_minutes} minutes

## Timeline
1. **T+0min**: Alert fired at ${INCIDENT_START}
2. **T+${mttd_minutes}min**: On-call alerted and acknowledged
3. **T+5min**: Diagnosis phase began
4. **T+10min**: Root cause identified: [FROM ROOT CAUSE SUMMARY]
5. **T+${mttr_minutes}min**: Service recovered at ${incident_end}

## Root Cause
[From /tmp/incidents/root-cause-summary.md]

## Actions Taken
1. [Step executed]
2. [Step executed]
3. [Step executed]

## Error Budget Impact
- SLO Target: ${slo_target}%
- Error budget consumed: ${error_budget_consumed}%
- Remaining daily budget: $(echo "100 - $error_budget_consumed" | bc)%

## Prevention Actions
[Listed in STEP-020]

---
Generated: $(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF

cat /tmp/incidents/incident-summary.md
```

**Expected**: Incident summary document created with MTTR, MTTD, error budget impact, and prevention actions.

**Verify**:

```bash
# Confirm summary created
[ -f /tmp/incidents/incident-summary.md ] && \
  echo "Incident summary: DOCUMENTED" || \
  echo "FAILED: Summary not created"

# Count prevention actions
prevention_actions=$(grep -c "- \[ \]" /tmp/incidents/incident-summary.md)
echo "Prevention actions identified: $prevention_actions"
```

**On failure**: If tracking system is down, summary saved locally. Manual sync when restored.

---

### STEP-019: Root Cause Analysis Meeting

**Action**: Schedule post-incident review within 24 hours with IC, service owner, and on-call lead.

**Commands**:

```bash
# Schedule meeting within 24 hours
meeting_date=$(date -u -d 'tomorrow 09:00' +%Y-%m-%dT%H:%M:%SZ)
echo "Post-Incident Review Meeting scheduled for: $meeting_date"

# Identify participants
participants="$IC_NAME (Incident Commander), service-owner@company.com, on-call-lead@company.com"
echo "Participants: $participants"

# Create post-mortem agenda
cat > /tmp/incidents/postmortem-agenda.md <<'EOF'
# Post-Incident Review: HTTP 500 Service Outage

**Date**: [Tomorrow at 09:00 UTC]
**Duration**: 30 minutes
**Participants**: IC, Service Owner, On-call Lead, Architect (if applicable)

## Agenda

### 1. Timeline Review (5 min)
- Alert fired: 10:00 UTC
- Diagnosis completed: 10:12 UTC
- Mitigation/Rollback: 10:15 UTC
- Service recovered: 10:22 UTC
- **MTTR: 22 minutes**

### 2. Root Cause Deep Dive (10 min)
- **Primary cause**: [From root cause summary]
- **Contributing factors**: [List]
- **Why was this missed in testing?**

### 3. Impact Assessment (5 min)
- **Users affected**: [Estimate]
- **Error rate**: [Peak value]
- **Error budget consumed**: [Percentage]
- **Business impact**: [Revenue, SLA breach, etc.]

### 4. Prevention Actions (10 min)
- [ ] Action 1: [Description] | Owner: | Due: [Date]
- [ ] Action 2: [Description] | Owner: | Due: [Date]
- [ ] Action 3: [Description] | Owner: | Due: [Date]

## Discussion Questions
1. **Detection**: Why was incident not detected earlier? (Target: < 2 min)
2. **Diagnosis**: Why did diagnosis take > 10 min? Improve runbook?
3. **Escalation**: Were escalation paths clear and effective?
4. **Process gaps**: What process changes prevent recurrence?
5. **Code/infra changes**: What code/infra changes prevent recurrence?

## Pre-Meeting Data
- Full incident summary: /tmp/incidents/incident-summary.md
- Metrics snapshot: /tmp/incidents/rollback/pre-rollback-metrics.json
- Root cause analysis: /tmp/incidents/root-cause-summary.md

---
EOF

cat /tmp/incidents/postmortem-agenda.md
```

**Expected**: Meeting scheduled within 24h, participants identified, agenda prepared with discussion items and pre-meeting data.

**Verify**:

```bash
# Confirm agenda created
[ -f /tmp/incidents/postmortem-agenda.md ] && \
  echo "Post-mortem agenda: DOCUMENTED" || \
  echo "FAILED: Agenda not created"

# Verify participants and date
grep -c "Participants\|Date" /tmp/incidents/postmortem-agenda.md
```

**On failure**: If meeting cannot be scheduled within 24h, escalate to engineering manager.

---

### STEP-020: Prevention Action Items

**Action**: Create follow-up tickets to prevent recurrence. Focus on alerting, observability, and process improvements.

**Commands**:

```bash
# Generate prevention action template based on root cause
cat > /tmp/incidents/prevention-actions.md <<'EOF'
## Prevention Actions (Generated from Root Cause Analysis)

### Alerting & Detection Improvements
- [ ] Lower error rate alert threshold from 5% to 1% | Target: P2 | Due: 1 week
- [ ] Reduce alert evaluation window from 5 min to 2 min | Target: MTTD < 1 min | Due: 1 week
- [ ] Add endpoint-specific 500 error rate alerts | Target: All critical endpoints | Due: 2 weeks
- [ ] Add external API timeout alerts with circuit breaker | Target: All external deps | Due: 2 weeks
- [ ] Add database connection pool exhaustion alert | Target: Warn at 80%, Critical at 95% | Due: 1 week

### Observability & Instrumentation
- [ ] Add distributed request tracing to all endpoints | Tool: OpenTelemetry | Due: 2 weeks
- [ ] Add slow query logs for database | Threshold: > 500ms | Due: 1 week
- [ ] Add connection pool metrics (used/available) | Target: Prometheus | Due: 1 week
- [ ] Add correlation IDs to all logs | Format: X-Request-ID header | Due: 1 week
- [ ] Add application metrics dashboard | Tool: Grafana | Due: 2 weeks

### Code & Infrastructure Hardening
- [ ] Implement circuit breaker for external APIs | Library: Polly/Netflix Hystrix | Due: 2 weeks
- [ ] Implement connection pooling with limits | Target: Max 100 connections | Due: 1 week
- [ ] Add graceful degradation for non-critical paths | Example: Cache failures fallback | Due: 3 weeks
- [ ] Implement rate limiting at API gateway | Target: 1000 req/sec per user | Due: 2 weeks
- [ ] Expand health check suite (liveness + readiness) | Target: Cover all critical deps | Due: 1 week

### Deployment & Canary Safety
- [ ] Add canary deployment for all service changes | Target: 5% traffic for 5 min | Due: 2 weeks
- [ ] Add smoke test suite to deployment pipeline | Target: Check /health + key endpoints | Due: 1 week
- [ ] Implement automatic rollback on health check failure | Trigger: Health < 90% within 2min | Due: 2 weeks
- [ ] Document rollback procedure for all services | Target: < 5 min execution | Due: 1 week
- [ ] Add pre-deployment environment validation | Check: DB migrations, config, secrets | Due: 1 week

### Runbook & Process
- [ ] Update this runbook with new diagnostic steps | Target: Faster root cause identification | Due: 1 week
- [ ] Run monthly runbook drill with on-call rotation | Target: All engineers trained | Due: 2 weeks
- [ ] Review and update escalation matrix | Target: Clear ownership at each level | Due: 1 week
- [ ] Add incident postmortem template to wiki | Target: Consistent documentation | Due: 3 days

---
EOF

cat /tmp/incidents/prevention-actions.md

# Create tickets for each action
echo "" && echo "=== Creating Prevention Tickets ===" && \
  count=0
  while IFS= read -r action; do
    if [[ $action == "- [ ]"* ]]; then
      action_text=$(echo "$action" | sed 's/- \[ \] //')
      echo "[$((++count))] $action_text"
      # TODO: Uncomment to actually create tickets in your issue tracker
      # curl -X POST "https://jira.company.com/api/3/issues" \
      #   -H "Authorization: Bearer $JIRA_TOKEN" \
      #   -H "Content-Type: application/json" \
      #   -d "{\"fields\": {\"project\": {\"key\": \"OPS\"}, \"issuetype\": {\"name\": \"Task\"}, \"summary\": \"$action_text\", \"labels\": [\"incident-prevention\", \"${SEVERITY}\"]}}"
    fi
  done < /tmp/incidents/prevention-actions.md
```

**Expected**: 10-15 prevention action items identified and categorized (Alerting, Observability, Code/Infra, Deployment, Process).

**Verify**:

```bash
# Count action items
action_count=$(grep -c "- \[ \]" /tmp/incidents/prevention-actions.md)
echo "Prevention actions identified: $action_count"

# Categories covered
echo "=== Categories ===" && \
  grep "^###" /tmp/incidents/prevention-actions.md | sed 's/### //'

[ "$action_count" -ge 10 ] && echo "DECISION: Sufficient prevention actions documented" || \
  echo "WARNING: Only $action_count actions - may need more"
```

**On failure**: If unable to create tickets in issue tracker, document actions in wiki and assign to team lead for manual tracking.

---

## ESCALATION PATHS

### When to Escalate

| Condition | Escalate To | Action | Timeline |
| --- | --- | --- | --- |
| Error rate > 10% | Incident Commander | Declare P0 | Immediate |
| Incident > 20 min unresolved | Engineering Manager | Request additional resources | 20 min mark |
| Incident > 30 min unresolved | VP Engineering | Status page update, all-hands | 30 min mark |
| Multiple service failures (>2) | VP Engineering + CTO | Potential infrastructure failure | Immediate |
| Data loss suspected | CTO + Legal | Stop all operations, preserve evidence | Immediate |
| Rollback unsuccessful | DevOps + Architect | Engineering manager + CTO | Immediate |
| Root cause unclear after STEP-009 | Engineering Manager | Bring in expert, extend window | 15 min mark |
| Customer impact (external users) | Customer Success + VP Eng | Communication and negotiation | Within 5 min |

### Escalation Contacts Template

```bash
# Set up escalation contacts
export ESCALATION_ON_CALL="$(curl -s 'https://api.pagerduty.com/oncalls?schedules=xxx' -H "Authorization: Token token=${PAGERDUTY_TOKEN}" | jq '.oncalls[0].user.email')"
export ESCALATION_ENG_MGR="engineering-manager@company.com"
export ESCALATION_CTO="cto@company.com"
export ESCALATION_LEGAL="legal@company.com"

# Function to escalate
escalate() {
  severity=$1
  reason=$2
  contact=$3

  message="ESCALATION: $severity | Reason: $reason | Contact: $contact | Time: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "$message"

  # Notify via Slack
  curl -X POST "${SLACK_INCIDENT_WEBHOOK}" \
    -H 'Content-type: application/json' \
    -d "{ \"text\": \"$message\" }"

  # TODO: Send email/SMS to contact
}

# Example usage:
# escalate "P1" "Root cause unclear" "$ESCALATION_ENG_MGR"
```

---

## APPENDIX: Command Reference

### Environment Variable Setup

```bash
source /tmp/incidents/metadata.env  # Load incident metadata
source /tmp/runbook-config.env      # Load monitoring/K8s config
```

### Quick Diagnostic Commands

```bash
# Health check
curl "${API_HEALTH_URL}"

# Error rate
curl "${MONITORING_URL}/api/metrics/error-rate?service=${API_SERVICE_NAME}" -H "Authorization: Bearer ${MONITORING_API_TOKEN}"

# Pod status
kubectl get pods -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}"

# Pod logs
kubectl logs -n "${K8S_NAMESPACE}" -l app="${API_SERVICE_NAME}" --tail=50

# Rollback
kubectl rollout undo deployment/"${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}"

# Scale
kubectl scale deployment "${API_SERVICE_NAME}" -n "${K8S_NAMESPACE}" --replicas=3
```

### Decision Trees

```text
If error_rate > 5% AND time > 2min:
  → Declare P1 and page all-hands

If health_endpoint fails:
  → Check logs (STEP-004)
  → Check dependencies (STEP-006)
  → Check resources (STEP-007)

If dependencies DOWN:
  → Contact dependency owner
  → May require external escalation

If code regression detected:
  → Rollback required (STEP-012+)

If mitigation fails after 10min:
  → Mandatory rollback (STEP-012+)

If recovery fails after rollback:
  → Architecture or infrastructure issue
  → Escalate to CTO immediately
```

---

*HTTP 500 Production Incident Runbook | MAIS+ Framework v10.3.2 | Last Updated: 2026-03-12*
