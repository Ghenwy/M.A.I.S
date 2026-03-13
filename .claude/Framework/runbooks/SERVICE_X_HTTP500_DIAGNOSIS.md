# Service X HTTP 500 Error Diagnosis Runbook

**Service**: Service X (production API)
**Severity**: P1 Critical
**MTTR Target**: < 15 minutes
**MTTD Target**: < 2 minutes
**Owner**: On-call SRE (escalate to Service X owner after 30 min)
**Status**: DRAFT (commands reference service-x.prod hostname - verify before production use)
**Last Verified**: 2026-03-12

---

## Overview

This runbook provides deterministic steps to diagnose and resolve HTTP 500 errors from Service X in production. Follow each STEP-NNN in sequence. Do not skip verification steps.

**Scope**:

- Service X in production environment
- HTTP 500 errors (Internal Server Errors) on any endpoint
- Response time > 2 seconds or connection timeouts
- Multiple clients unable to access service

**Escalation Path**:

1. Primary: On-call SRE (this runbook)
2. Secondary: Service X owner (if on-call unavailable)
3. Tertiary: Principal Engineer (if RCA required)

---

## STEP-001: Verify Incident Scope

**Action**: Confirm the incident scope and client impact before declaring SEV1.

**Command**:

```bash
curl -s -o /dev/null -w "HTTP %{http_code} | Time: %{time_total}s\n" http://service-x.prod/health
```

**Expected Output**:

```bash
HTTP 500 | Time: 1.234s
```

or

```bash
HTTP 200 | Time: 0.456s
```

**Verify**:

```bash
kubectl get pods -n prod -l app=service-x --field-selector=status.phase=Running
```

Expected: All pods in Running state, or > 50% of replicas available.

**On Failure**:

- If health endpoint returns 500: **CONTINUE to STEP-002 (Logs Inspection)**
- If connection refused: **SKIP to STEP-003 (Pod Status Check)**
- If > 30s timeout: Likely network issue, **SKIP to STEP-009 (Network Diagnostics)**

---

## STEP-002: Inspect Recent Application Logs

**Action**: Query application logs for errors in the last 15 minutes.

**Command**:

```bash
kubectl logs -n prod -l app=service-x --tail=500 --timestamps=true | grep -i "error\|exception\|500" | tail -20
```

**Expected Output**:

```bash
2026-03-12T10:15:34.567Z ERROR [http-handler] NullPointerException in getUserProfile
2026-03-12T10:15:45.891Z ERROR [database] Connection pool exhausted, max 50 reached
2026-03-12T10:16:02.234Z ERROR [cache] Redis timeout after 5000ms
```

**Verify**: Extract error type from logs:

```bash
kubectl logs -n prod -l app=service-x --tail=200 | grep "ERROR\|WARN" | wc -l
```

Expected: > 10 errors in last 100 lines indicates active incident.

**On Failure**:

- If no recent errors: Check logging level, **CONTINUE to STEP-003**
- If logs unavailable: Check pod status, **SKIP to STEP-003 (Pod Status Check)**
- If OOM errors: **SKIP to STEP-004 (Memory Pressure Check)**

---

## STEP-003: Check Pod Status and Restart Count

**Action**: Verify pod health, restart count, and crash events.

**Command**:

```bash
kubectl describe pods -n prod -l app=service-x | grep -A 5 "State:\|Last State:\|Restart Count:"
```

**Expected Output**:

```bash
State:          Running
  Started:      2026-03-12T10:00:00Z
Last State:     Terminated
  Reason:       OOMKilled
  Exit Code:    137
Restart Count:  3
```

**Verify**:

```bash
kubectl get pods -n prod -l app=service-x -o json | jq '.items[] | {name: .metadata.name, restarts: .status.containerStatuses[0].restartCount, ready: .status.conditions[] | select(.type=="Ready") | .status}'
```

Expected: restarts=0 and ready=True for all pods.

**On Failure**:

- If Restart Count > 2: Pod is crashing, **SKIP to STEP-005 (Dependency Check)**
- If State != Running: Pod not ready, **SKIP to STEP-008 (Pod Deployment Check)**
- If all pods ready but 500 errors persist: **CONTINUE to STEP-004**

---

## STEP-004: Check Memory and CPU Pressure

**Action**: Verify if resource constraints are causing 500 errors (OOM, CPU throttling).

**Command**:

```bash
kubectl top pods -n prod -l app=service-x --containers
```

**Expected Output**:

```bash
NAME                CONTAINER       CPU(cores)  MEMORY(Mi)
service-x-abc123    service-x       245m        512Mi
service-x-def456    service-x       1200m       1024Mi
```

**Verify**:

```bash
kubectl get pods -n prod -l app=service-x -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.containers[0].resources.limits.memory}{"\n"}{end}'
```

Expected: Memory limits >= 1Gi per pod.

**On Failure**:

- If memory > 90% of limit: **DECLARE SEV1, SKIP to STEP-006 (Emergency Scaleup)**
- If CPU throttled (CPU requested < actual usage): **CONTINUE to STEP-005**
- If metrics unavailable: Check metrics-server, **CONTINUE to STEP-005**

---

## STEP-005: Check Upstream Dependencies

**Action**: Verify health of database, cache, and external services that Service X depends on.

**Command**:

```bash
# Check database connectivity
kubectl exec -it -n prod service-x-abc123 -- curl -s http://postgres-db.prod:5432/health | head -20

# Check cache (Redis)
kubectl exec -it -n prod service-x-abc123 -- redis-cli -h redis-cache.prod PING

# Check external API (example: payment service)
curl -s -w "HTTP %{http_code}\n" https://api.external-service.com/status
```

**Expected Output**:

```bash
HTTP 200
PONG
HTTP 200
```

**Verify**:

```bash
kubectl describe service postgres-db -n prod
kubectl describe service redis-cache -n prod
```

Expected: Endpoints section shows >= 1 ready endpoint for each dependency.

**On Failure**:

- If database down: **DECLARE SEV1, CREATE INCIDENT, SKIP to STEP-010 (Dependency Recovery)**
- If cache down: Service can operate degraded, **CONTINUE to STEP-006 (Cache Fallback)**
- If external API down: Check circuit breaker, **CONTINUE to STEP-007**

---

## STEP-006: Check Service Configuration and Secrets

**Action**: Verify environment variables and secrets are correctly mounted and valid.

**Command**:

```bash
kubectl get secrets -n prod -l app=service-x -o json | jq '.items[] | {name: .metadata.name, keys: .data | keys}'
```

**Expected Output**:

```json
[
  {
    "name": "service-x-db-secret",
    "keys": ["username", "password", "host", "port"]
  },
  {
    "name": "service-x-api-keys",
    "keys": ["api_key", "api_secret"]
  }
]
```

**Verify**: Check environment variables in running pods:

```bash
kubectl exec -it -n prod service-x-abc123 -- env | grep SERVICE_X | grep -v "^SERVICE_X_INTERNAL"
```

Expected: All required env vars present and non-empty.

**On Failure**:

- If secrets missing: **DECLARE SEV1, ESCALATE to DevOps**
- If env vars incomplete: Check ConfigMap, **CONTINUE to STEP-007**
- If API keys expired: **SKIP to STEP-010 (Config Recovery)**

---

## STEP-007: Check Application Error Logs in Detail

**Action**: Extract specific error types and stack traces from application logs.

**Command**:

```bash
kubectl logs -n prod -l app=service-x --timestamps=true --tail=1000 | grep -B 2 -A 5 "Exception\|Error\|FATAL" | tail -50
```

**Expected Output**:

```bash
2026-03-12T10:15:34.567Z ERROR database.Connection NullPointerException: Cannot read property 'id' of undefined
    at getUserProfile (/app/services/user.js:42:15)
    at Layer.handle [as handle_request] (/app/node_modules/express/lib/router/layer.js:95:5)
    at next (/app/node_modules/express/lib/router/route.js:137:5)
```

**Verify**: Extract error type from logs:

```bash
kubectl logs -n prod -l app=service-x --tail=200 | grep -o "Error[^:]*:" | sort | uniq -c | sort -rn
```

Expected: Identify root cause error type (NullPointerException, TimeoutException, OutOfMemoryError, etc).

**On Failure**:

- If NullPointerException: Bug in application, **SKIP to STEP-011 (Application Fix)**
- If TimeoutException: Dependency slow, **CONTINUE to STEP-008**
- If OutOfMemoryError: Memory leak, **SKIP to STEP-006 (Emergency Scaleup)**

---

## STEP-008: Test Specific Endpoints with Debug Headers

**Action**: Test individual Service X endpoints to isolate which are failing.

**Command**:

```bash
# Test /health endpoint (should always work)
curl -v http://service-x.prod/health

# Test user API endpoint
curl -v -H "Authorization: Bearer $(kubectl get secret -n prod user-token -o jsonpath='{.data.token}' | base64 -d)" \
  http://service-x.prod/api/v1/users/12345

# Test with verbose error output
curl -v -H "Content-Type: application/json" \
  -d '{"test": true}' \
  http://service-x.prod/api/v1/endpoint
```

**Expected Output**:

```bash
HTTP/1.1 200 OK
Content-Type: application/json
{"status":"ok","uptime":123456}
```

**Verify**: Check response time for each endpoint:

```bash
# Check response time for each endpoint
for endpoint in /health /api/v1/users /api/v1/orders /api/v1/products; do
  curl -o /dev/null -s -w "Endpoint: $endpoint - HTTP %{http_code}, Time: %{time_total}s\n" http://service-x.prod$endpoint
done
```

Expected: /health returns 200 in < 500ms. Other endpoints return 200 or 5xx with < 5s response time.

**On Failure**:

- If only specific endpoints return 500: Isolated bug, **SKIP to STEP-011 (Application Fix)**
- If all endpoints timeout: Service overloaded, **SKIP to STEP-006 (Emergency Scaleup)**
- If /health returns 500: Service fundamentally broken, **ESCALATE to STEP-012**

---

## STEP-009: Check Network and Load Balancer

**Action**: Verify network connectivity and load balancer health checks are passing.

**Command**:

```bash
# Check load balancer status
kubectl get svc service-x -n prod -o wide

# Check endpoints behind service
kubectl get endpoints service-x -n prod

# Test from another pod in the cluster
kubectl run -it --rm debug --image=curlimages/curl --restart=Never -- \
  curl -v http://service-x.prod:8080/health
```

**Expected Output**:

```bash
NAME       TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
service-x  ClusterIP   10.0.123.45     <none>        8080/TCP   30d

NAME       ENDPOINTS                   AGE
service-x  10.1.2.3:8080,10.1.2.4:8080 30d

HTTP/1.1 200 OK
```

**Verify**:

```bash
kubectl describe service service-x -n prod | grep -A 20 "Endpoints:"
```

Expected: Multiple endpoints listed with port 8080.

**On Failure**:

- If no endpoints: Pods not registering, **SKIP to STEP-008 (Pod Deployment Check)**
- If endpoints incorrect: Service selector mismatch, **ESCALATE to DevOps**
- If LB health check failing: Configuration error, **CONTINUE to STEP-010**

---

## STEP-010: Check Recent Deployments and Rollback Candidate

**Action**: Identify if recent deployment is causing 500 errors. Prepare rollback if needed.

**Command**:

```bash
# Check recent deployments
kubectl rollout history deployment/service-x -n prod

# View last 2 revisions
kubectl rollout history deployment/service-x -n prod --revision=1
kubectl rollout history deployment/service-x -n prod --revision=2

# Check current image and deployment time
kubectl get deployment service-x -n prod -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}{.metadata.managedFields[0].time}'
```

**Expected Output**:

```bash
deployment.apps/service-x
REVISION  CHANGE-CAUSE
2         Image update: v2.1.0
1         Image update: v2.0.9

Name:           service-x
Namespace:      prod
Labels:         app=service-x
Annotations:    deployment.kubernetes.io/revision: 2

Image: service-x:v2.1.0
Time: 2026-03-12T09:50:00Z
```

**Verify**: Deployment age:

```bash
kubectl get deployment service-x -n prod -o jsonpath='{.metadata.creationTimestamp}'
```

Expected: If deployed in last 30 minutes and 500 errors started then, likely cause.

**On Failure**:

- If recent deployment (< 30 min): **DECLARE SEV1, INITIATE ROLLBACK (see Rollback Section below)**
- If older deployment: 500 errors not caused by recent change, **CONTINUE to STEP-011**

---

## DECISION GATE: Incident Cause Classification

At this point, you should have identified the root cause. Classify and proceed:

| Root Cause | Decision | Action |
| --- | --- | --- |
| Recent deployment (< 30 min) | ROLLBACK | Jump to Rollback Section |
| Database connection failure | ESCALATE | Call database team immediately |
| Memory exhaustion (> 90%) | SCALE UP | Execute Emergency Scaleup |
| Dependency timeout (Redis/API) | RESTART PODS | Restart Service X pods |
| Application bug (NullPtr, etc) | FIX or ROLLBACK | If fix < 10 min: apply patch; else rollback |
| Unknown cause (logs empty) | INVESTIGATE | Increase log level, check metrics |

---

## ROLLBACK SECTION

**Objective**: Revert Service X to previous stable version if diagnosis indicates recent deployment is cause.

**Prerequisites**:

- STEP-010 identified recent deployment (< 30 min)
- 500 errors started after deployment
- Rollout history shows stable previous revision

---

## STEP-101: Pre-Rollback Validation

**Action**: Confirm rollback is safe and previous version is healthy.

**Command**:

```bash
# Identify previous stable revision
PREV_REV=$(kubectl rollout history deployment/service-x -n prod | tail -2 | head -1 | awk '{print $1}')
echo "Rolling back to revision: $PREV_REV"

# Check previous image and change-cause
kubectl rollout history deployment/service-x -n prod --revision=$PREV_REV
```

**Expected Output**:

```bash
Rolling back to revision: 1
Name:           service-x
Namespace:      prod
Image:          service-x:v2.0.9
Time:           2026-03-11T14:20:00Z
```

**Verify**: Image is known-good version:

```bash
# Check if v2.0.9 was running successfully before
kubectl get events -n prod --field-selector involvedObject.name=service-x --sort-by='.lastTimestamp' | tail -10
```

Expected: No errors reported during v2.0.9 runtime.

**On Failure**:

- If previous version also has errors: Do not rollback, **ESCALATE to STEP-012**
- If revision history empty: Cannot safely rollback, **ESCALATE to Principal Engineer**

---

## STEP-102: Execute Rollback

**Action**: Initiate rollback to previous stable revision.

**Command**:

```bash
# Trigger rollback (undo to revision 1)
kubectl rollout undo deployment/service-x -n prod --to-revision=1

# Monitor rollback progress
kubectl rollout status deployment/service-x -n prod --timeout=5m
```

**Expected Output**:

```bash
deployment.apps/service-x rolled back to revision 1
Waiting for deployment "service-x" to rollout...
deployment "service-x" successfully rolled out
```

**Verify**: All pods restarted with previous image:

```bash
kubectl get pods -n prod -l app=service-x -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.containers[0].image}{"\n"}{end}'
```

Expected: All pods show previous image (e.g., service-x:v2.0.9).

**On Failure**:

- If rollback timeout: **ESCALATE to Kubernetes admin, do not force restart**
- If pods not updating: Check image pull status, **CONTINUE to STEP-103**

---

## STEP-103: Verify Rollback Health

**Action**: Confirm HTTP 500 errors resolved after rollback.

**Command**:

```bash
# Test health endpoint after rollback
for i in {1..10}; do
  curl -s -o /dev/null -w "Attempt $i - HTTP %{http_code}, Time: %{time_total}s\n" http://service-x.prod/health
  sleep 1
done
```

**Expected Output**:

```bash
Attempt 1 - HTTP 200, Time: 0.456s
Attempt 2 - HTTP 200, Time: 0.389s
Attempt 3 - HTTP 200, Time: 0.412s
```

All responses should be HTTP 200 with consistent < 500ms response time.

**Verify**: No new error logs:

```bash
kubectl logs -n prod -l app=service-x --tail=100 | grep -i "error\|500" | wc -l
```

Expected: 0 or very few errors (< 5 in 100 lines).

**On Failure**:

- If still returning 500: Rollback did not fix issue, **ESCALATE to STEP-112 (Investigation)**
- If slow response (> 2s): Different issue, **CONTINUE to STEP-104**

---

## STEP-104: Post-Rollback Actions

**Action**: Document rollback decision and notify stakeholders.

**Command**:

```bash
# Create incident summary
cat > /tmp/rollback-summary.txt << 'EOF'
INCIDENT SUMMARY
================
Service: Service X
Severity: P1
Duration: {MINUTES_TO_RESOLUTION}
Impact: All endpoints returning HTTP 500

Root Cause: Deployment v2.1.0 introduced regression (NullPointerException in getUserProfile)

Actions Taken:
1. Identified root cause via STEP-010 (Recent Deployment Check)
2. Executed rollback to v2.0.9 via STEP-102
3. Verified health via STEP-103

Current Status: RESOLVED
Service X now responding HTTP 200 on all endpoints.

Next Steps:
1. Post-mortem review of v2.1.0 deployment
2. Root cause analysis on failing endpoint
3. Deployment verification process review
EOF

cat /tmp/rollback-summary.txt
```

**Expected Output**: Summary file created with incident details.

**Verify**: Notify incident channel:

```bash
# Post to incident Slack channel (example)
curl -X POST -H 'Content-type: application/json' \
  --data "{\"text\":\"Service X rollback completed. HTTP 500s resolved. Rolled back to v2.0.9 from v2.1.0.\"}" \
  $SLACK_WEBHOOK_INCIDENT_CHANNEL
```

**On Failure**:

- Notification delivery issues do not block rollback success
- Continue to document in incident tracking system

---

## STEP-105: Rollback Success Criteria

**Checklist**: Confirm all conditions before declaring RESOLVED.

- All Service X pods running with previous image (v2.0.9)
- Health endpoint returns HTTP 200 consistently
- No HTTP 500 errors in recent logs (last 50 lines)
- Response time < 1 second for all endpoints
- Customer-facing dashboards show green status
- Incident channel notified of resolution
- Escalation called off

**On Success**: Rollback complete. Service X returned to stable state.

**On Failure**:

- If checklist items are not all met: Do not declare RESOLVED. Identify outstanding item and escalate.
- If dashboards show degraded (not green): Continue monitoring. Notify incident channel of partial recovery.
- If escalation not called off: Contact incident commander to formally close the incident.

**Next**: Proceed to Post-Incident Review section below.

---

## POST-INCIDENT REVIEW

**Objective**: Document findings and prevent recurrence.

## STEP-201: Root Cause Analysis

**Action**: Identify why v2.1.0 caused 500 errors.

**Command**:

```bash
# Compare differences between v2.0.9 and v2.1.0
git diff v2.0.9..v2.1.0 -- src/services/user.js | head -100

# Check change log
git log v2.0.9..v2.1.0 --oneline
```

**Expected Output**:

```bash
abc1234 feat: add user profile caching
def5678 fix: improve error handling
ghi9012 refactor: extract utility functions
```

**Document findings** in incident ticket with specific file/line changes.

**On Failure**:

- If git diff unavailable: Use GitHub PR diff or CI artifact for comparison.
- If version tags not found: Use commit hashes from deployment manifests.
- If root cause remains unclear after analysis: Declare RUNNABILITY_GAP, schedule 60-min deep-dive with service owner.

---

## STEP-202: Create Follow-Up Items

**Action**: File tickets for investigation and prevention.

**Tickets**:

1. **Code Review**: Review all changes in v2.1.0, identify missing null checks
2. **Testing**: Add integration test for getUserProfile edge cases
3. **Deployment**: Add health check validation before marking deployment complete
4. **Monitoring**: Set alert for > 100 HTTP 500/min

**On Failure**:

- If ticket tracker unavailable: Document follow-up items in incident channel thread and email team lead.
- If no owner assigned within 24h: Escalate to engineering manager.
- If action items exceed 10: Prioritize by severity (P0-P3), address top 3 first.

---

## STEP-203: Update Runbook

**Action**: Update this runbook if new patterns discovered.

Example updates:

- Add specific error signatures if seen again
- Update dependency health check steps if dependencies were problematic
- Add new verification steps based on investigation findings

**On Failure**:

- If runbook update cannot be completed before incident closure: File a chore ticket with [RUNBOOK-UPDATE] tag and assign to on-call rotation.
- If update conflicts with existing steps: Escalate to mais_ops_docs_one for review before merging.

---

## ESCALATION PATH

**Level 1 (On-Call SRE)**: Execute STEP-001 through STEP-010, attempt diagnosis and rollback.

**Level 2 (Service X Owner)**: If on-call SRE unavailable or unable to diagnose within 30 minutes.

- Continue from STEP-007 (detailed error analysis)
- Execute rollback if confident in fix

**Level 3 (Principal Engineer)**: If root cause unclear after STEP-010, or multi-service blast radius.

**Escalation Command**:

```bash
# Page Level 2
pagerduty trigger -service "Service X Owner" -body "Service X returning HTTP 500. See incident ticket #123"

# Page Level 3 (if needed)
pagerduty trigger -service "Principal Engineer On-Call" -body "Service X P1 incident. Multi-service investigation required."
```

---

## APPENDIX: Related Commands Reference

**Health Checks**:

```bash
curl -s http://service-x.prod/health | jq
kubectl get pods -n prod -l app=service-x -o wide
```

**Log Streaming** (real-time):

```bash
kubectl logs -n prod -l app=service-x -f --timestamps=true
```

**Performance Metrics**:

```bash
kubectl top nodes
kubectl top pods -n prod
```

**Configuration Review**:

```bash
kubectl get configmap -n prod -l app=service-x -o yaml
kubectl get secrets -n prod -l app=service-x
```

---

*Service X HTTP 500 Runbook | MAIS+ Framework v10.3.2*
*STEP-001 through STEP-010 for diagnosis | STEP-101 through STEP-105 for rollback*
*Last Verified: 2026-03-12 | SLA: 15 minutes to resolution*
