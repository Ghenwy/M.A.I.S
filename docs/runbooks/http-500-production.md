# HTTP 500 Production Incident Runbook

**Service**: Any production API service
**Severity**: P1 (Production Down)
**MTTR Target**: < 15 minutes
**MTTD Target**: < 2 minutes
**SLO Impact**: Error budget burn rate calculation required

---

## Quick Reference

| Phase | Duration | Owner | Escalation |
|-------|----------|-------|-----------|
| **Detection** | 0-2 min | On-call | Page if >0.5% error rate |
| **Diagnosis** | 2-10 min | On-call + Service Owner | Escalate if root cause unclear |
| **Mitigation** | 10-15 min | Service Owner | Page engineering manager if blocked |
| **Rollback** | 5 min max | DevOps | Engineering manager if rollback fails |
| **Recovery** | 15-30 min | Service Owner | Verify all health checks pass |

---

## INCIDENT CLASSIFICATION

### Severity Matrix
| Severity | Criteria | ERT | Communication | Decision |
|----------|----------|-----|----------------|----------|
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
curl -s "https://your-monitoring.com/api/alerts/active" | jq '.[] | select(.status=="firing")'
```
**Expected**: JSON array with firing alert rule name, severity, and affected service.

**Verify**:
```bash
curl -I https://api.production.example.com/health
# Should return 500 and include X-Request-Id header for tracing
```

**On failure**: Check monitoring platform connectivity. If unreachable, assume incident is real and proceed to STEP-002.

---

### STEP-002: Severity Classification
**Action**: Determine incident severity based on:
1. Error rate (% of requests returning 5xx)
2. Affected service tier (critical vs. non-critical)
3. User-facing impact (external users vs. internal)

**Commands**:
```bash
# Get error rate from monitoring
curl -s "https://your-monitoring.com/api/metrics/error-rate?service=API&duration=5m" | jq '.value'

# Get affected service list
curl -s "https://api.production.example.com/status" | jq '.services[] | select(.status != "healthy")'

# Check dependent services
curl -s "https://api.production.example.com/dependencies" | jq '.[] | select(.status != "healthy")'
```

**Expected**:
- Error rate percentage
- List of unhealthy services
- Dependency impact assessment

**Verify**:
```bash
# Confirm severity classification matches error rate
[ "$(error_rate)" -gt 5 ] && echo "P1" || echo "P2/P3/P4"
```

**On failure**: If monitoring data unavailable, use alert severity level and user reports. Assume P1 until proven otherwise.

---

### STEP-003: Incident Commander Assignment
**Action**: Assign incident commander (escalation authority). First responder becomes IC unless explicitly reassigned.

**Commands**:
```bash
# Get on-call schedule
curl -s "https://api.pagerduty.com/schedules/on_call" \
  -H "Authorization: Token token=$(cat ~/.pagerduty-token)"

# Document incident start
echo "INCIDENT START: $(date -u +%Y-%m-%dT%H:%M:%SZ) | Service: API | Severity: P1 | IC: $(whoami)" >> /tmp/incident.log
```

**Expected**: IC identified and communication channel established (Slack #incidents or equivalent).

**Verify**:
```bash
# Confirm IC is acknowledged in communication channel
grep -i "incident commander" /tmp/incident.log
```

**On failure**: Use escalation matrix from `.claude/core/playBooks/github.md`. Page current on-call immediately.

---

## PHASE 2: DIAGNOSIS

### STEP-004: Retrieve Service Logs
**Action**: Collect logs from all instances of the affected service within the last 5 minutes.

**Commands**:
```bash
# If using Kubernetes
kubectl logs -n production -l app=api --tail=100 --since=5m --all-containers=true > /tmp/api-logs.txt

# If using Docker Compose
docker-compose -f docker-compose.prod.yml logs --tail=100 api > /tmp/api-logs.txt

# If using cloud provider (AWS ECS example)
aws logs filter-log-events \
  --log-group-name "/ecs/api-production" \
  --start-time $(($(date +%s)*1000 - 5*60*1000)) \
  --filter-pattern "ERROR|Exception|500" \
  --query 'events[].message' --output text > /tmp/api-logs.txt
```

**Expected**: Text file containing 50-200 lines of recent logs, with timestamps and ERROR/Exception keywords visible.

**Verify**:
```bash
# Count errors in logs
grep -c "ERROR\|Exception\|500" /tmp/api-logs.txt
# Should be non-zero
```

**On failure**: If logs unavailable, check:
1. Log aggregation service connectivity
2. Log retention policy (logs may have aged out if incident is >24h old)
3. Service is actually running: `kubectl get pods -n production` or equivalent

---

### STEP-005: Check Error Stack Traces
**Action**: Extract and analyze stack traces from logs to identify root cause category.

**Commands**:
```bash
# Extract stack traces
grep -A 20 "Exception\|Traceback\|at " /tmp/api-logs.txt | head -100 > /tmp/stack-traces.txt

# Look for common patterns
grep -i "database\|connection\|timeout\|out of memory\|permission denied" /tmp/api-logs.txt > /tmp/error-patterns.txt

# Count by error type
grep -o "Error: [^:]*" /tmp/api-logs.txt | sort | uniq -c | sort -rn
```

**Expected**: 1-5 stack traces with identifiable root cause patterns (DB connection, memory, timeout, permission, config).

**Verify**:
```bash
# Confirm error patterns file is non-empty
[ -s /tmp/error-patterns.txt ] && echo "Error patterns found" || echo "Generic 500 - proceed to STEP-006"
```

**On failure**: If no specific error pattern found, escalate to STEP-006 (dependency check).

---

### STEP-006: Verify Service Dependencies
**Action**: Confirm all upstream dependencies (DB, cache, message queue, external APIs) are healthy.

**Commands**:
```bash
# Database health check
curl -s http://api.production.example.com/health/db -I | head -1
# Expected: HTTP/1.1 200 OK

# Cache health check (Redis/Memcached)
redis-cli -h cache.production.internal ping
# Expected: PONG

# Message queue health (RabbitMQ/Kafka)
curl -s http://rabbitmq.production.internal:15672/api/aliveness-test \
  -u guest:guest | jq '.status'
# Expected: ok

# External API dependencies
curl -s https://external-service.com/health -I | head -1
# Expected: HTTP/1.1 200 OK

# DNS resolution check
nslookup api.production.example.com
# Expected: Resolves to correct IP(s)
```

**Expected**: All dependency health checks return success (200 or equivalent).

**Verify**:
```bash
# Verify connectivity to all critical dependencies
for service in db cache queue; do
  curl -s http://${service}.production.internal:8080/health && echo "${service}: UP" || echo "${service}: DOWN"
done
```

**On failure**: If any dependency is DOWN, proceed to STEP-007 (dependency mitigation). If all dependencies are UP, root cause is in application code (STEP-008).

---

### STEP-007: Check Resource Exhaustion
**Action**: Determine if service is experiencing CPU, memory, or disk pressure.

**Commands**:
```bash
# Check CPU usage (Kubernetes)
kubectl top pods -n production | grep api

# Check memory usage
kubectl exec -it -n production <api-pod-name> -- ps aux | grep -E "VSZ|RSS|PID"

# Check disk space
kubectl exec -it -n production <api-pod-name> -- df -h

# Check connection count (if applicable)
kubectl exec -it -n production <api-pod-name> -- netstat -an | grep ESTABLISHED | wc -l

# Check file descriptors (ulimit)
kubectl exec -it -n production <api-pod-name> -- ulimit -n
```

**Expected**:
- CPU < 80%
- Memory < 80%
- Disk > 10% available
- Connection count < limit
- File descriptors < ulimit

**Verify**:
```bash
# Parse metrics and determine if exhausted
cpu_pct=$(kubectl top pods -n production | grep api | awk '{print $3}' | sed 's/%//')
[ "$cpu_pct" -gt 80 ] && echo "CPU EXHAUSTED" || echo "CPU OK"
```

**On failure**: If resource exhausted, trigger auto-scaling or manual pod scaling (STEP-010).

---

### STEP-008: Application Code Inspection
**Action**: If dependencies are healthy and resources are available, inspect recent application changes.

**Commands**:
```bash
# Get current deployed version
curl -s http://api.production.example.com/version | jq '.build_id, .commit_sha, .deployed_at'

# Get recent commits to main branch
git log --oneline main -n 10

# Compare deployed version with main branch
git show <deployed-commit-sha> --stat | head -20

# Get application config (if exposed)
curl -s http://api.production.example.com/config | jq '.' | head -50
```

**Expected**:
- Deployed version matches a recent commit
- Recent commits visible in application logs
- Config valid and accessible

**Verify**:
```bash
# Confirm deployed version is in git history
git log --oneline | grep $(curl -s http://api.production.example.com/version | jq -r '.commit_sha')
# Should return the commit
```

**On failure**: If deployed version missing from git history or config invalid, this indicates deployment integrity issue (escalate to DevOps).

---

### STEP-009: Root Cause Summary
**Action**: Document findings from diagnostics in structured format.

**Commands**:
```bash
# Create root cause summary
cat > /tmp/root-cause-summary.txt <<'EOF'
Root Cause Analysis
===================
Date: $(date -u +%Y-%m-%dT%H:%M:%SZ)
Service: API
Error Rate: $(error-rate)%
Affected Endpoints: $(grep "path=" /tmp/api-logs.txt | cut -d= -f2 | sort -u)

Diagnosis Results:
- [X] Logs captured and analyzed
- [X] Stack traces identified
- [X] Dependencies verified
- [X] Resources checked
- [X] Code version confirmed

Root Cause: [SELECT ONE]
  [ ] Database connection exhaustion
  [ ] Out of memory
  [ ] CPU exhaustion
  [ ] External API timeout
  [ ] Configuration error
  [ ] Code bug / regression
  [ ] Network connectivity issue

Evidence:
[Paste relevant log excerpt, metric, or finding]

Immediate Action: [Mitigation or Rollback]
EOF
cat /tmp/root-cause-summary.txt
```

**Expected**: Summary document with root cause clearly identified.

**Verify**:
```bash
# Confirm summary is complete
grep -c "Root Cause:" /tmp/root-cause-summary.txt
```

**On failure**: If root cause remains unclear after all diagnostics, escalate to engineering manager and architect (RUNNABILITY_GAP condition).

---

## PHASE 3: MITIGATION (Non-Rollback Path)

### STEP-010: Scale Service (if Resource-Limited)
**Action**: Increase replicas if CPU/memory/connections are exhausted.

**Commands**:
```bash
# Current replica count
kubectl get deployment -n production api -o jsonpath='{.spec.replicas}'

# Scale up (example: from 3 to 6 replicas)
kubectl scale deployment api -n production --replicas=6

# Monitor rollout
kubectl rollout status deployment/api -n production

# Verify health of new pods
kubectl get pods -n production | grep api
```

**Expected**: Replica count increases, new pods transition to RUNNING status within 2 minutes, error rate decreases.

**Verify**:
```bash
# Confirm error rate decreases after scaling
sleep 30
curl -s "https://your-monitoring.com/api/metrics/error-rate?service=API&duration=5m" | jq '.value'
# Should be lower than before scaling
```

**On failure**: If error rate does not decrease after scaling, scale back to original and proceed to STEP-011 (rollback).

---

### STEP-011: Apply Configuration Hotfix (if Config-Based)
**Action**: If root cause is identified as configuration issue, apply fix without redeployment.

**Commands**:
```bash
# Update ConfigMap (Kubernetes example)
kubectl edit configmap api-config -n production
# Edit the problematic key/value, save and exit

# Restart affected pods to pick up new config
kubectl rollout restart deployment/api -n production

# Monitor for config reload
kubectl logs -n production -l app=api --tail=20 | grep -i "config\|reload"

# Verify service recovery
curl -s http://api.production.example.com/health | jq '.status'
```

**Expected**: ConfigMap updated, pods restart, health check returns "healthy" within 1 minute.

**Verify**:
```bash
# Confirm error rate decreases
sleep 30
curl -s "https://your-monitoring.com/api/metrics/error-rate?service=API&duration=5m" | jq '.value'
# Should approach <0.1%
```

**On failure**: If error rate does not improve, revert ConfigMap to previous version and proceed to rollback (STEP-015).

---

## PHASE 4: ROLLBACK PROCEDURES

### STEP-012: Decision Point - Rollback Trigger
**Action**: Evaluate if rollback is necessary based on time elapsed and error rate.

**Criteria for Rollback**:
- Time since incident start > 10 minutes AND error rate still > 1%, OR
- Root cause identified in recent code change, OR
- Mitigation attempts (scaling, config) unsuccessful

**Command**:
```bash
# Calculate time elapsed since incident start
incident_start="2026-03-12T10:00:00Z"  # Replace with actual incident start time
current_time=$(date -u +%Y-%m-%dT%H:%M:%SZ)
elapsed=$(( ($(date -d "$current_time" +%s) - $(date -d "$incident_start" +%s)) / 60 ))
echo "Time elapsed (minutes): $elapsed"

# Get current error rate
error_rate=$(curl -s "https://your-monitoring.com/api/metrics/error-rate?service=API&duration=5m" | jq '.value')
echo "Current error rate: ${error_rate}%"

# Decision logic
if [ "$elapsed" -gt 10 ] && [ "$(echo "$error_rate > 1" | bc)" -eq 1 ]; then
  echo "DECISION: ROLLBACK RECOMMENDED"
elif grep -i "regression\|revert" /tmp/root-cause-summary.txt; then
  echo "DECISION: ROLLBACK RECOMMENDED"
else
  echo "DECISION: CONTINUE MONITORING"
fi
```

**Expected**: Explicit DECISION output (ROLLBACK RECOMMENDED or CONTINUE MONITORING).

**Verify**:
```bash
# Confirm decision is documented
echo "Rollback decision: $([ $? -eq 0 ] && echo 'CONFIRMED' || echo 'PENDING')"
```

**On failure**: If decision is PENDING, wait 2 more minutes and re-evaluate. Page on-call lead if still unclear.

---

### STEP-013: Get Previous Stable Version
**Action**: Identify the last known stable deployment before current version.

**Commands**:
```bash
# Get deployment history with timestamps
kubectl rollout history deployment/api -n production

# Get details of previous revision (if using Kubernetes)
kubectl rollout history deployment/api -n production --revision=1

# Alternative: Query deployment registry/artifact store
# Example with Docker Registry API
curl -s https://registry.example.com/v2/api/tags/list | jq '.tags | reverse | .[0:3]'

# Get previous git tag/release
git tag -l --sort=-version:refname | head -5

# Confirm previous version was stable (check deploy logs)
kubectl logs -n production deployment/api --previous --tail=50 | grep -i "started\|healthy\|ready"
```

**Expected**: Previous stable version identified (revision number, Docker tag, git commit SHA, or git tag name).

**Verify**:
```bash
# Confirm previous version differs from current
current_version=$(kubectl get deployment api -n production -o jsonpath='{.spec.template.spec.containers[0].image}')
echo "Current: $current_version"
echo "Previous: [from step output above]"
```

**On failure**: If previous stable version cannot be determined, check Git tags or ask DevOps. Use the last release tag in Git if no K8s history available.

---

### STEP-014: Pre-Rollback Verification
**Action**: Verify rollback prerequisites are met before executing.

**Commands**:
```bash
# 1. Verify previous version is available in artifact repository
docker pull api:previous-stable-tag
# Expected: Image pulls successfully

# 2. Check for database migrations that must be compatible
git log <current-version>..<previous-version> -- migrations/ | head -20
# Expected: No destructive migrations (DROP, TRUNCATE) between versions

# 3. Verify rollback procedure documentation exists
[ -f /tmp/rollback-procedure.md ] && echo "Rollback docs available" || echo "Creating rollback procedure..."

# 4. Get current state snapshot (for post-incident investigation)
kubectl get all -n production > /tmp/pre-rollback-state.txt
curl -s "https://your-monitoring.com/api/metrics?service=API&duration=1h" > /tmp/pre-rollback-metrics.json

# 5. Confirm database is accessible (no migrations running)
kubectl exec -it -n production <api-pod-name> -- echo "SELECT 1" | mysql -u $DB_USER -p$DB_PASS
# Expected: Query succeeds
```

**Expected**: All 5 prerequisites pass (image available, no destructive migrations, docs exist, metrics captured, DB accessible).

**Verify**:
```bash
# Confirmation checklist
echo "Prerequisites met:"
[ -n "$(docker images | grep previous-stable-tag)" ] && echo "[X] Image available" || echo "[ ] Image available"
[ -f /tmp/pre-rollback-state.txt ] && echo "[X] State snapshot taken" || echo "[ ] State snapshot missing"
[ -f /tmp/pre-rollback-metrics.json ] && echo "[X] Metrics captured" || echo "[ ] Metrics missing"
```

**On failure**: If ANY prerequisite fails, ESCALATE to DevOps engineer. Do not proceed with rollback until all prerequisites pass.

---

### STEP-015: Execute Rollback
**Action**: Perform the rollback to the previous stable version.

**Commands**:
```bash
# Using Kubernetes rollout (preferred if history available)
kubectl rollout undo deployment/api -n production

# Wait for rollout to complete (max 5 minutes)
timeout 300 kubectl rollout status deployment/api -n production || {
  echo "Rollback timeout - manual intervention required"
  exit 1
}

# Alternative: Direct image update (if history not available)
kubectl set image deployment/api -n production \
  api=api:previous-stable-tag \
  --record

# Verify pod restarts
kubectl get pods -n production | grep api | head -10
```

**Expected**:
- Pod images updated to previous version
- Old pods terminated
- New pods created and reach Running/Ready status within 3 minutes
- Example output: "deployment.apps/api rolled back to revision 1"

**Verify**:
```bash
# Confirm version change
kubectl get deployment api -n production -o jsonpath='{.spec.template.spec.containers[0].image}'
# Should match previous-stable-tag

# Verify all replicas are ready
kubectl get deployment api -n production -o jsonpath='{.status.readyReplicas}/{.spec.replicas}'
# Expected: Same count for both (e.g., "3/3")
```

**On failure**: If pods do not reach Running status within 3 minutes:
1. Check pod events: `kubectl describe pod -n production <failed-pod>`
2. If persistent failures, stop the rollout: `kubectl rollout undo deployment/api -n production`
3. Page on-call DevOps lead immediately

---

### STEP-016: Health Check and Error Rate Validation
**Action**: Verify service is healthy after rollback.

**Commands**:
```bash
# Health check endpoint
curl -s http://api.production.example.com/health | jq '.status'
# Expected: "healthy" or "ok"

# Application readiness probe
curl -s http://api.production.example.com/ready | jq '.ready'
# Expected: true

# Check error rate in last 5 minutes
curl -s "https://your-monitoring.com/api/metrics/error-rate?service=API&duration=5m" | jq '.value'
# Expected: < 0.5%

# Check latency (p99)
curl -s "https://your-monitoring.com/api/metrics/latency?service=API&percentile=99&duration=5m" | jq '.value'
# Expected: Within normal range (< 500ms for typical APIs)

# Smoke test critical endpoints
for endpoint in "/api/users" "/api/products" "/api/health"; do
  curl -s -w "\n%{http_code}" http://api.production.example.com${endpoint} | tail -1
done
# Expected: All return 200
```

**Expected**:
- Health check returns "healthy"
- Error rate < 0.5%
- Latency within normal range
- All critical endpoints return 200

**Verify**:
```bash
# Comprehensive verification
bash_result=$(
  curl -s http://api.production.example.com/health | jq '.status' &&
  error_rate=$(curl -s "https://your-monitoring.com/api/metrics/error-rate?service=API&duration=5m" | jq '.value') &&
  [ "$(echo "$error_rate < 0.5" | bc)" -eq 1 ]
)
[ $? -eq 0 ] && echo "Health check PASSED" || echo "Health check FAILED"
```

**On failure**: If health checks fail after rollback:
1. Re-evaluate if previous version is actually stable (check metrics history)
2. Check for data corruption or state inconsistency
3. Page engineering manager and architect
4. Escalate: "Rollback did not resolve incident - architectural issue"

---

## PHASE 5: RECOVERY & POST-INCIDENT

### STEP-017: Resume Normal Operations
**Action**: Scale back to baseline, confirm metrics stable.

**Commands**:
```bash
# Scale back to baseline replica count (if scaled up in STEP-010)
kubectl scale deployment api -n production --replicas=3

# Verify scale-down (drain connections gracefully)
kubectl rollout status deployment/api -n production

# Monitor metrics for 5 minutes
for i in {1..5}; do
  echo "=== Check $i ($(date -u +%H:%M:%SZ)) ==="
  curl -s "https://your-monitoring.com/api/metrics/error-rate?service=API&duration=1m" | jq '.value'
  sleep 60
done

# Confirm no alerts firing
curl -s "https://your-monitoring.com/api/alerts/active" | jq '.[] | select(.service=="API")' | wc -l
# Expected: 0 alerts
```

**Expected**: Replica count back to baseline, error rate stable at <0.1%, no active alerts for API service.

**Verify**:
```bash
# Final confirmation
replica_count=$(kubectl get deployment api -n production -o jsonpath='{.status.readyReplicas}')
error_rate=$(curl -s "https://your-monitoring.com/api/metrics/error-rate?service=API&duration=5m" | jq '.value')
echo "Replicas: $replica_count | Error Rate: ${error_rate}%"
[ "$replica_count" -eq 3 ] && [ "$(echo "$error_rate < 0.1" | bc)" -eq 1 ] && echo "RECOVERED" || echo "INCOMPLETE"
```

**On failure**: If error rate spikes during scale-down, scale back up immediately and page on-call. Do not force scale-down.

---

### STEP-018: Close Incident
**Action**: Document final state and close incident in tracking system.

**Commands**:
```bash
# Calculate MTTR (Mean Time To Recovery)
incident_start="2026-03-12T10:00:00Z"  # Incident start from STEP-003
incident_end=$(date -u +%Y-%m-%dT%H:%M:%SZ)
mttr_seconds=$(($(date -d "$incident_end" +%s) - $(date -d "$incident_start" +%s)))
mttr_minutes=$((mttr_seconds / 60))
echo "MTTR: ${mttr_minutes} minutes"

# Calculate error budget impact
slo_target=99.9  # 99.9% = 0.1% error budget per day
error_budget=$(echo "scale=3; (100 - $slo_target) / 100" | bc)
incidents_minutes=$mttr_minutes
error_impact=$(echo "scale=5; $incidents_minutes / (24 * 60) * 100" | bc)
echo "Error budget consumed: ${error_impact}% of daily budget"

# Document incident summary
cat > /tmp/incident-summary.md <<EOF
# Incident Summary
- **Start**: $incident_start
- **End**: $incident_end
- **MTTR**: ${mttr_minutes} minutes
- **MTTD**: 2 minutes (from alert)
- **Severity**: P1
- **Root Cause**: [From STEP-009]
- **Impact**: [From STEP-002]
- **Error Budget Consumed**: ${error_impact}%
- **Status**: RESOLVED
- **Next Review**: $(date -u -d '+7 days' +%Y-%m-%d)

## Actions Taken
[Summarize all steps executed]

## Prevention
[List changes to prevent recurrence]
EOF

# Update incident tracking system
# Example with Jira or GitHub
curl -X POST https://jira.example.com/api/3/issues \
  -H "Authorization: Bearer $(cat ~/.jira-token)" \
  -H "Content-Type: application/json" \
  -d '{
    "fields": {
      "project": {"key": "OPS"},
      "issuetype": {"name": "Incident"},
      "summary": "HTTP 500 Production Incident - API Service",
      "description": "'$(cat /tmp/incident-summary.md)'",
      "labels": ["incident", "production", "resolved"],
      "priority": {"name": "Critical"}
    }
  }'

# Post to incident channel
# Example with Slack
curl -X POST https://hooks.slack.com/services/YOUR/WEBHOOK/URL \
  -H 'Content-type: application/json' \
  -d '{
    "text": "Incident Resolved",
    "blocks": [
      {"type": "header", "text": {"type": "plain_text", "text": "HTTP 500 Incident - RESOLVED"}},
      {"type": "section", "text": {"type": "mrkdwn", "text": "**MTTR**: '${mttr_minutes}' min\n**Root Cause**: [See summary]\n**Status**: All systems healthy"}},
      {"type": "divider"}
    ]
  }'
```

**Expected**:
- MTTR and MTTD calculated
- Error budget impact assessed
- Incident summary documented
- Incident ticket created in tracking system
- Team notified via Slack/email

**Verify**:
```bash
# Confirm summary created and ticket linked
[ -f /tmp/incident-summary.md ] && echo "Summary: OK" || echo "Summary: MISSING"
```

**On failure**: If tracking system is down, save summary locally and sync manually when restored.

---

### STEP-019: Root Cause Analysis Meeting
**Action**: Schedule and conduct post-incident review within 24 hours.

**Commands**:
```bash
# Schedule meeting (example with Google Calendar API)
current_date=$(date -u +%Y-%m-%d)
meeting_date=$(date -u -d 'tomorrow' +%Y-%m-%dT09:00:00Z)

# Gather participants
incident_commander="$USER"
service_owner="[from PagerDuty rotation]"
on_call_lead="[from PagerDuty rotation]"

# Send meeting invitation
# (Use your calendar system: Google, Outlook, Calendly, etc.)
echo "Post-Incident Review Meeting scheduled for $meeting_date"
echo "Participants: $incident_commander, $service_owner, $on_call_lead"

# Prepare agenda
cat > /tmp/postmortem-agenda.md <<EOF
# Post-Incident Review: HTTP 500 - $current_date

## Agenda (30 min)
1. Timeline (5 min)
2. Root cause deep dive (10 min)
3. Impact assessment (5 min)
4. Prevention actions (10 min)

## Pre-Meeting Data
- MTTR: [from STEP-018]
- Root Cause: [from STEP-009]
- Error Budget Impact: [from STEP-018]
- Metrics: [link to dashboard snapshot]

## Discussion Items
1. Why was detection delayed > 2 min?
2. Why was diagnosis delayed > 10 min?
3. What alerting gaps exist?
4. What process gaps exist?
5. What code/infra changes prevent recurrence?

## Action Items
[ ] Owner | Action | Due Date
EOF

cat /tmp/postmortem-agenda.md
```

**Expected**: Meeting scheduled within 24 hours, participants identified, agenda prepared with discussion items.

**Verify**:
```bash
# Confirm meeting is on calendar
[ -f /tmp/postmortem-agenda.md ] && grep -c "Post-Incident Review" /tmp/postmortem-agenda.md
# Should return 1
```

**On failure**: If meeting cannot be scheduled within 24h, escalate to engineering manager.

---

### STEP-020: Prevention Action Items
**Action**: Create follow-up tickets to prevent recurrence.

**Commands**:
```bash
# Template prevention actions (select applicable)
cat > /tmp/prevention-actions.md <<'EOF'
## Prevention Actions

### Alerting Improvements
- [ ] Lower error rate alert threshold from 5% to 1%
- [ ] Reduce alert evaluation window from 5min to 2min
- [ ] Add endpoint-specific 500 error alerts
- [ ] Add database connectivity health check
- [ ] Add external API timeout alerts

### Observability Improvements
- [ ] Add distributed tracing to all endpoints
- [ ] Add database query profiling
- [ ] Add connection pool exhaustion metrics
- [ ] Add request context logging (correlation IDs)

### Code/Infrastructure Improvements
- [ ] Add circuit breaker for external APIs
- [ ] Implement connection pooling with limits
- [ ] Add graceful degradation for non-critical paths
- [ ] Implement rate limiting to prevent cascade
- [ ] Add comprehensive health check suite

### Process Improvements
- [ ] Update runbook with new diagnostic steps
- [ ] Create automated runbook execution (if applicable)
- [ ] Schedule monthly runbook drill
- [ ] Add escalation criteria to alert rules
- [ ] Update on-call schedule to ensure coverage

### Deployment Safety
- [ ] Add smoke test suite to deployment pipeline
- [ ] Implement canary deployment for all services
- [ ] Add pre-deployment health check
- [ ] Implement automatic rollback on health check failure
- [ ] Document rollback procedure for all services
EOF

cat /tmp/prevention-actions.md

# Create ticket for each action
while IFS= read -r action; do
  if [[ $action == "- [ ]"* ]]; then
    action_text=$(echo "$action" | sed 's/- \[ \] //')
    echo "Creating ticket: $action_text"
    # Use your issue tracker API to create tickets
    # Example with curl to Jira
    # curl -X POST https://jira.example.com/api/3/issues ...
  fi
done < /tmp/prevention-actions.md
```

**Expected**: 5-10 prevention action items identified and tickets created in tracking system.

**Verify**:
```bash
# Confirm tickets created
grep "Creating ticket:" /tmp/prevention-actions.md | wc -l
# Should be >= 5
```

**On failure**: If unable to create tickets, document actions in wiki/confluence and assign to team lead for manual tracking.

---

## ESCALATION PATHS

### When to Escalate
| Condition | Escalate To | Communication |
|-----------|-------------|---------------|
| Error rate > 10% | Incident Commander | Immediate |
| Incident > 30 min unresolved | Engineering Manager | 15 min |
| Multiple service failures | VP Engineering | Immediate |
| Data loss suspected | CTO + Legal | Immediate |
| Rollback unsuccessful | DevOps + Architect | Immediate |
| Root cause unclear after STEP-009 | Engineering Manager | 10 min |
| SLO breach imminent (< 5% budget remaining) | Product Manager | 5 min |

### Escalation Contact List

Update with actual contact info:

```text
On-Call Rotation: https://pagerduty.company.com/schedules
Incident Commander: [Phone/Slack]
Service Owner (API): [Phone/Slack]
DevOps Lead: [Phone/Slack]
Engineering Manager: [Phone/Slack]
VP Engineering: [Phone/Slack]
```

---

## APPENDIX: Verification Checklist

Use this checklist after completing all steps:

```text
DETECTION & DIAGNOSIS
[ ] STEP-001: Alerts verified with curl health check
[ ] STEP-002: Severity classified (P1/P2/P3/P4)
[ ] STEP-003: Incident commander assigned
[ ] STEP-004: Service logs collected (100+ lines)
[ ] STEP-005: Stack traces extracted and analyzed
[ ] STEP-006: All dependencies verified healthy
[ ] STEP-007: Resource availability confirmed
[ ] STEP-008: Code version and config confirmed
[ ] STEP-009: Root cause documented

MITIGATION OR ROLLBACK
[ ] STEP-010: (if applicable) Service scaled successfully
[ ] STEP-011: (if applicable) Config fix applied and validated
OR
[ ] STEP-012: Rollback decision made (documented reasoning)
[ ] STEP-013: Previous stable version identified
[ ] STEP-014: Rollback prerequisites verified (all 5)
[ ] STEP-015: Rollback executed successfully
[ ] STEP-016: Health checks passing after rollback

RECOVERY & CLOSEOUT
[ ] STEP-017: Operations returned to baseline
[ ] STEP-018: MTTR/MTTD calculated, ticket created
[ ] STEP-019: Post-incident review scheduled within 24h
[ ] STEP-020: Prevention actions created (5+ tickets)

FINAL VERIFICATION
[ ] All logs and metrics captured in /tmp/incident-*.* files
[ ] Incident summary documented and shared
[ ] Team notified of resolution status
[ ] No P0/P1 alerts still firing
[ ] Baseline metrics (error rate, latency) restored
```

---

## DORA METRICS

**Incident Telemetry** (update per incident):
```json
{
  "incident": {
    "id": "INC-2026-001",
    "service": "API",
    "severity": "P1",
    "start_time": "2026-03-12T10:00:00Z",
    "end_time": "2026-03-12T10:15:00Z",
    "mttr_minutes": 15,
    "mttd_minutes": 2,
    "root_cause_category": "deployment",
    "change_failure_rate_pct": 2.5,
    "rollback_required": true,
    "rollback_time_minutes": 5,
    "error_budget_consumed_pct": 0.15
  },
  "slo": {
    "target": 99.9,
    "window": "calendar_month",
    "error_budget_daily_pct": 0.1,
    "burn_rate_1h": 90.0,
    "burn_rate_5m": 100.0
  }
}
```

---

## Metadata

MAIS+ Framework | Runbook: HTTP 500 Production Incident | v2.1 | Verified: 2026-03-12
