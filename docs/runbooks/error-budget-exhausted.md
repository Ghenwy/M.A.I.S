# Error Budget Exhausted Runbook

**Service**: All MAIS+ Services
**Severity**: P1 Critical (SLO Breached - Error Budget at 0%)
**SLO Impact**: Monthly SLO target has been missed
**MTTR Target**: Immediate postmortem initiation
**Response**: Freezing non-critical changes, reliability-first operations
**Change Management**: Deployment freeze until reliability improves
**Owner**: mais_ops_docs_master (SLO breach policy - director level decision)
**Status**: VERIFIED (2026-03-12)
**Last Verified**: 2026-03-12

---

## Quick Reference

| Phase | Duration | Owner | Action |
|-------|----------|-------|--------|
| **Detection** | Immediate | Monitoring | Auto-alert when budget reaches 0% |
| **Notification** | 0-5 min | On-call | All-hands notification |
| **Response Team Gather** | 5-15 min | Manager | Assign incident commander |
| **Stabilization** | 15-60 min | Team | Mitigate any ongoing issues |
| **Postmortem** | < 24 hours | Lead | Schedule blame-free review |
| **Change Freeze Policy** | Duration TBD | Director | Announce freeze to org |

---

## Prerequisites

```bash
# Configuration (required)
export AFFECTED_SERVICE="${SERVICE_NAME}"
export PROMETHEUS_URL="http://prometheus.internal:9090"
export SLACK_CRITICAL_CHANNEL="#critical"
export PagerDuty_CRITICAL_ESCALATION="high-urgency"

# Verification
if [ -z "$AFFECTED_SERVICE" ]; then
  echo "ERROR: AFFECTED_SERVICE not set"
  exit 1
fi
```

---

## What This Means

**Error Budget Exhausted** = Actual error rate has consumed 100% or more of the monthly error budget.

### Example

```text
Service: API Gateway
SLO Target: 99.5% availability
Monthly Error Budget: 216 minutes of downtime

Month Progress: 20 days
Days Remaining: 10

Errors Consumed: 216 minutes already (100% of budget)
Days Remaining: 10 days
Implication: ANY further errors will breach the SLO

Status: CRITICAL - In SLO breach
```

### Business Impact

- **Customer Commitment Broken**: Service reliability is below promised level
- **Credibility Risk**: Trust with customers is affected
- **Compliance**: If SLOs are contractual, this is a breach
- **Revenue**: May trigger SLA credits or contract penalties
- **Team Health**: High-pressure incident, morale impact

---

## PHASE 1: IMMEDIATE ALERT & NOTIFICATION

### STEP-001: Verify Budget Exhaustion in Prometheus

**Command**:

```bash
# Calculate actual error rate over 30 days
MONTHLY_ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=sum%28increase%28http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B30d%5D%29%29%2Fsum%28increase%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B30d%5D%29%29" | jq -r '.data.result[0].value[1] // "0"')

# Get SLO target for service
echo "=== SERVICE: ${AFFECTED_SERVICE} ==="
echo "30-Day Error Rate: ${MONTHLY_ERROR_RATE}%"

# Fetch expected error budget from configuration
SLO_TARGET=$(grep -A 5 "${AFFECTED_SERVICE}" .claude/core/docs/slo-framework.md | grep -i "slo" | head -1 | grep -oP '\d+\.\d+' | head -1)
echo "SLO Target: ${SLO_TARGET}%"

# Calculate error budget
ERROR_BUDGET=$(echo "scale=4; (1 - ${SLO_TARGET}/100) * 30 * 24 * 60" | bc)
echo "Monthly Error Budget: ${ERROR_BUDGET} minutes"

# Compare
if (( $(echo "${MONTHLY_ERROR_RATE} >= ${SLO_TARGET}" | bc -l) )); then
  echo "✗ SLO BREACHED - Error rate exceeds target"
  echo "Budget Consumed: 100%+ ($(echo "scale=2; ${MONTHLY_ERROR_RATE}/${SLO_TARGET} * 100" | bc)%)"
else
  echo "✓ SLO on track - Error rate below target"
  echo "Budget Consumed: $(echo "scale=2; ${MONTHLY_ERROR_RATE}/${SLO_TARGET} * 100" | bc)%"
fi
```

**Expected**:

- 30-day error rate is >= SLO target
- Calculation confirms budget exhaustion
- Service is in SLO breach state

**Verify**: All metrics align showing definitive breach.

**On Failure**:

- If calculation shows budget remaining: False alarm, escalate to monitoring team
- If Prometheus unavailable: Use backup metrics from Grafana or billing system
- If ambiguous: ESCALATE to VP Engineering

---

### STEP-002: Trigger All-Hands Notification

**Command**:

```bash
# Send critical alert to Slack
curl -X POST "${SLACK_CRITICAL_CHANNEL}" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \":rotating_light: CRITICAL - SLO Breach (Error Budget Exhausted)\",
    \"attachments\": [
      {
        \"color\": \"danger\",
        \"title\": \"Service: ${AFFECTED_SERVICE}\",
        \"fields\": [
          {\"title\": \"Status\", \"value\": \"ERROR BUDGET EXHAUSTED - SLO BREACHED\", \"short\": false},
          {\"title\": \"Service\", \"value\": \"${AFFECTED_SERVICE}\", \"short\": true},
          {\"title\": \"Severity\", \"value\": \"P1 Critical\", \"short\": true},
          {\"title\": \"Time Detected\", \"value\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ) UTC\", \"short\": true},
          {\"title\": \"Action\", \"value\": \"All-hands meeting initiated. Incident commander assigned.\", \"short\": true}
        ]
      }
    ]
  }"

# Send email alert to engineering leadership
echo "Email notification: error-budget-exhausted@company.com"
echo "To: VP Engineering, Engineering Director, Tech Lead"
echo "Subject: CRITICAL - SLO Breach - Error Budget Exhausted - ${AFFECTED_SERVICE}"
echo "Body: See #critical Slack channel for details and join immediate incident war room"
```

**Expected**: Alert reaches all engineering leadership and on-call team.

**Verify**: Slack message posted and executives are notified.

**On Failure**:

- If Slack fails: Use phone tree to notify executives
- If email unavailable: Manual call to VP Engineering

---

### STEP-003: Establish Incident War Room

**Command**:

```bash
# Create dedicated Slack channel for incident
echo "Creating dedicated incident channel: #slo-breach-${AFFECTED_SERVICE}"

# Post war room details
curl -X POST "${SLACK_CRITICAL_CHANNEL}" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \":speech_balloon: SLO Breach War Room\",
    \"attachments\": [
      {
        \"color\": \"warning\",
        \"fields\": [
          {\"title\": \"Incident Commander\", \"value\": \"TBD - Manager assigned\", \"short\": true},
          {\"title\": \"Service Owner\", \"value\": \"${AFFECTED_SERVICE} team lead\", \"short\": true},
          {\"title\": \"War Room\", \"value\": \"#slo-breach-${AFFECTED_SERVICE}\", \"short\": true},
          {\"title\": \"Duration\", \"value\": \"Ongoing until stabilized\", \"short\": true},
          {\"title\": \"Requirements\", \"value\": \"All team leads attend. Status updates every 15 min.\", \"short\": false}
        ]
      }
    ]
  }"

# Set agenda
echo "=== INCIDENT WAR ROOM AGENDA ==="
echo "1. Current state assessment (5 min)"
echo "2. Stabilization plan (10 min)"
echo "3. Change freeze decision (5 min)"
echo "4. Mitigation execution (ongoing)"
echo "5. Postmortem scheduling (2 min)"
```

**Expected**: War room channel created and team assembled.

**Verify**: Key stakeholders join incident channel.

**On Failure**: Continue with individual Slack threads if channel creation fails.

---

### STEP-004: Assign Incident Commander

**Command**:

```bash
# Identify available manager (rotate if needed)
echo "Assigning incident commander for ${AFFECTED_SERVICE}"

# Command structure:
cat > /tmp/incident-commander-assignment.txt << 'EOF'
Role: Incident Commander
Responsibility: Overall incident coordination
Authority: Make decisions to stabilize service
Duration: Until handoff or incident resolution
Handoff: Explicit transfer to next commander required

Assigned to: [Manager Name - On-call rotation]
Backup: [Secondary Manager]
Contact: PagerDuty escalation policy
EOF

echo "Incident commander assigned. See PagerDuty for current on-call."

# Post to Slack
curl -X POST "${SLACK_CRITICAL_CHANNEL}" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \"Incident Commander: [Assigned from on-call rotation]\",
    \"attachments\": [
      {
        \"color\": \"warning\",
        \"fields\": [
          {\"title\": \"Role\", \"value\": \"Incident Commander\", \"short\": true},
          {\"title\": \"Authority\", \"value\": \"Full decision-making power until handoff\", \"short\": true},
          {\"title\": \"Responsibilities\", \"value\": \"1) Stabilization plan\\n2) Change freeze decision\\n3) Postmortem scheduling\", \"short\": false}
        ]
      }
    ]
  }"
```

**Expected**: Manager assigned as incident commander in PagerDuty.

**Verify**: IC acknowledges role in Slack.

**On Failure**: VP Engineering becomes default IC if manager unavailable.

---

## PHASE 2: STABILIZATION & ASSESSMENT

### STEP-005: Assess Current Service State

**Command**:

```bash
# Get real-time metrics
echo "=== CURRENT SERVICE STATE ==="

# Error rate (last 5 minutes)
ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq -r '.data.result[0].value[1] // "0"')
echo "Current Error Rate: ${ERROR_RATE}%"

# Availability (last 5 minutes)
AVAILABILITY=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=100*%28sum%28rate%28http_requests_total%7Bstatus%3D~%222%5B0-9%5D%7B2%7D%7C3%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%2Fsum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%29" | jq -r '.data.result[0].value[1] // "0"')
echo "Current Availability: ${AVAILABILITY}%"

# Service health
curl -s -m 5 "http://${AFFECTED_SERVICE}.production:8080/health" | jq '.status' || echo "Health: UNREACHABLE"

# Active incidents/alerts
ALERTS=$(curl -s "${PROMETHEUS_URL}/api/v1/alerts" | jq "[.data.alerts[] | select(.labels.service == \"${AFFECTED_SERVICE}\" and .state == \"firing\")] | length")
echo "Active Alerts: ${ALERTS}"

# Recent deployments
echo -e "\n=== RECENT ACTIVITY ==="
kubectl rollout history deployment/${AFFECTED_SERVICE} -n production 2>/dev/null | tail -3 || echo "Deployment history unavailable"
```

**Expected**: Clear picture of service health and stability.

**Verify**: State assessment is accurate and documented.

**On Failure**: Use alternative sources for metrics if Prometheus fails.

---

### STEP-006: Review Incidents Contributing to Budget Exhaustion

**Command**:

```bash
# Get list of incidents in past 30 days
echo "=== INCIDENTS CONTRIBUTING TO SLO BREACH ==="

# This would query your incident tracking system
# Example structure:
cat > /tmp/incident-summary.txt << 'EOF'
Recent Incidents for ${AFFECTED_SERVICE} (Last 30 days):

1. Incident #1: [Date] [Duration] [Severity] [RCA Status]
2. Incident #2: [Date] [Duration] [Severity] [RCA Status]
3. Incident #3: [Date] [Duration] [Severity] [RCA Status]

Total Downtime: X minutes
Budget Exhausted: X minutes
Excess: Y minutes

Pattern Analysis:
- Multiple incidents from same root cause? [YES/NO]
- Cascading failures observed? [YES/NO]
- Recent deployments precede incidents? [YES/NO]
EOF

echo "See /tmp/incident-summary.txt for incident review"

# Calculate cumulative impact
echo -e "\n=== ERROR BUDGET BREAKDOWN ==="
echo "Budget allocated: [X] minutes"
echo "Consumed by incidents: [X] minutes"
echo "Remaining: 0 minutes (EXHAUSTED)"
```

**Expected**: Clear list of incidents and their contribution to budget.

**Verify**: All incidents are documented and analyzed.

**On Failure**: Reconstruct incident timeline from logs if records unavailable.

---

## PHASE 3: CHANGE FREEZE DECISION

### STEP-007: Declare Change Freeze (If Appropriate)

**Precondition**: Error budget exhausted AND instability ongoing

**Command**:

```bash
# Decision: Implement change freeze
echo "=== CHANGE FREEZE DECISION ==="
echo "Service: ${AFFECTED_SERVICE}"
echo "Status: SLO BREACHED - Error Budget Exhausted"
echo "Decision: CHANGE FREEZE - In Effect Immediately"

# Define freeze scope
cat > /tmp/change-freeze-policy.txt << 'EOF'
CHANGE FREEZE POLICY
====================

Duration: Effective immediately until lifted by VP Engineering

Scope:
- Production deployments: FROZEN
- Database migrations: FROZEN
- Configuration changes: FROZEN (except emergencies)
- New features: PAUSED
- Performance optimizations: QUEUED

Exceptions:
- Emergency bug fixes (P1 bugs only)
- Security patches (critical CVEs only)
- Infrastructure changes (incident mitigation)
- Requires: Change freeze exception form + approval

Communication:
- All team leads notified via Slack
- Exception process documented
- Daily status updates posted
- Freeze lifted when: SLO restored + stabilized for 24 hours

Rationale:
- Service exceeded error budget (SLO breach)
- Protecting remaining reputation
- Focusing on reliability first
- Preventing cascading failures from new changes
EOF

# Post freeze to Slack
curl -X POST "${SLACK_CRITICAL_CHANNEL}" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \":stop_button: CHANGE FREEZE - ${AFFECTED_SERVICE}\",
    \"attachments\": [
      {
        \"color\": \"danger\",
        \"fields\": [
          {\"title\": \"Status\", \"value\": \"ACTIVE IMMEDIATELY\", \"short\": true},
          {\"title\": \"Duration\", \"value\": \"Until VP Engineering approval\", \"short\": true},
          {\"title\": \"Scope\", \"value\": \"Deployments | DB migrations | Config changes\", \"short\": false},
          {\"title\": \"Exceptions\", \"value\": \"P1 bugs only (requires approval form)\", \"short\": false},
          {\"title\": \"Lifted When\", \"value\": \"SLO restored + stable for 24 hours\", \"short\": false}
        ]
      }
    ]
  }"

echo "Change freeze declared and posted to Slack"
```

**Expected**: Change freeze declared and team is notified.

**Verify**: All non-emergency deployments are halted.

**On Failure**: VP Engineering announces freeze manually via email.

---

### STEP-008: Notify Stakeholders of Change Freeze

**Command**:

```bash
# Email to all team leads
echo "=== STAKEHOLDER NOTIFICATION ==="
cat > /tmp/freeze-notification-email.txt << 'EOF'
To: All Team Leads
Subject: URGENT - Change Freeze - ${AFFECTED_SERVICE}

A change freeze has been declared for the ${AFFECTED_SERVICE} service
due to SLO breach (error budget exhausted).

Effective: Immediately
Duration: Until further notice (minimum 24-48 hours)

WHAT IS FROZEN:
- Production deployments
- Database migrations
- Configuration changes to production

EXCEPTIONS:
Only the following are allowed during freeze:
1. Critical bug fixes (P1 severity)
2. Security patches (critical CVEs)
3. Incident mitigation

To request exception:
1. Fill out: Change Freeze Exception Form
2. Send to: VP Engineering
3. Approval time: < 30 minutes

Any deployments during freeze without approval will be automatically reverted.

Incident Commander: [Name]
War Room: #slo-breach-${AFFECTED_SERVICE}
Status Updates: Every 15 minutes

Questions? Escalate immediately.
EOF

echo "Notification drafted. Send manually or via email system."

# Post summary to all-hands channel
curl -X POST "#all-hands" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \":warning: Change Freeze Declared - ${AFFECTED_SERVICE}\",
    \"attachments\": [
      {
        \"color\": \"warning\",
        \"fields\": [
          {\"title\": \"Service\", \"value\": \"${AFFECTED_SERVICE}\", \"short\": true},
          {\"title\": \"Reason\", \"value\": \"SLO Breach - Error Budget Exhausted\", \"short\": true},
          {\"title\": \"Duration\", \"value\": \"Until stabilized (minimum 24-48h)\", \"short\": false},
          {\"title\": \"Details\", \"value\": \"See #critical channel for war room\", \"short\": false}
        ]
      }
    ]
  }"
```

**Expected**: Stakeholders aware of freeze and understand scope.

**Verify**: Team leads acknowledge receipt of notification.

**On Failure**: VP Engineering sends manual announcement.

---

## PHASE 4: ONGOING STABILIZATION

### STEP-009: Monitor Continuously During Freeze Period

**Command**:

```bash
# Set up continuous monitoring loop during freeze
echo "Starting continuous monitoring during change freeze..."

MONITORING_DURATION_HOURS=24  # Monitor for at least 24 hours

for hour in $(seq 1 $MONITORING_DURATION_HOURS); do
  echo "=== Hour $hour of $MONITORING_DURATION_HOURS - $(date -u +%Y-%m-%d\ %H:%M:%SZ) ==="

  # Core metrics
  ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=rate(http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D)" | jq -r '.data.result[0].value[1] // "0"')
  AVAILABILITY=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=100*%28sum%28rate%28http_requests_total%7Bstatus%3D~%222%5B0-9%5D%7B2%7D%7C3%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%2Fsum%28rate%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B5m%5D%29%29%29" | jq -r '.data.result[0].value[1] // "0"')

  echo "Error Rate: ${ERROR_RATE}% | Availability: ${AVAILABILITY}%"

  # Check for new incidents
  INCIDENTS=$(curl -s "${PROMETHEUS_URL}/api/v1/alerts" | jq "[.data.alerts[] | select(.labels.service == \"${AFFECTED_SERVICE}\" and .state == \"firing\")] | length")
  echo "Firing Alerts: ${INCIDENTS}"

  # Check for unauthorized deployments
  RECENT_DEPLOYMENTS=$(kubectl rollout history deployment/${AFFECTED_SERVICE} -n production 2>/dev/null | tail -1)
  echo "Last Deployment: ${RECENT_DEPLOYMENTS}"

  # Status check
  if (( $(echo "${ERROR_RATE} < 0.5" | bc -l) )) && [ ${INCIDENTS} -eq 0 ]; then
    echo "✓ Status: STABILIZING - Trend is positive"
  elif (( $(echo "${ERROR_RATE} < 1" | bc -l) )); then
    echo "⚠ Status: RECOVERING - Continue monitoring"
  else
    echo "✗ Status: UNSTABLE - Immediate action required"
  fi

  if [ $hour -lt $MONITORING_DURATION_HOURS ]; then
    sleep 3600  # Wait 1 hour before next check
  fi
done

echo "Monitoring period complete. Ready for postmortem."
```

**Expected**:

- Metrics improve continuously over 24+ hours
- No new incidents during freeze
- No unauthorized deployments

**Verify**: Service is stabilizing and approaching normal state.

**On Failure**:

- If error rate remains high: Additional stabilization needed
- If new incidents occur: Resume PHASE 2 diagnostics
- If instability continues: Extend freeze period

---

## PHASE 5: POSTMORTEM & PREVENTION

### STEP-010: Schedule Blameless Postmortem

**Command**:

```bash
# Schedule postmortem meeting within 24 hours of breach detection
POSTMORTEM_TIME=$(date -d 'tomorrow 14:00 UTC' -u +%Y-%m-%dT%H:%M:%SZ)

echo "=== POSTMORTEM SCHEDULING ==="
echo "Date: $POSTMORTEM_TIME"
echo "Duration: 90 minutes"
echo "Attendees: Engineering leads + service owners + VP Engineering"

cat > /tmp/postmortem-meeting-invite.txt << 'EOF'
MEETING: Postmortem - SLO Breach (Error Budget Exhausted) - ${AFFECTED_SERVICE}

Date/Time: [POSTMORTEM_TIME] UTC
Duration: 90 minutes
Location: Zoom (link sent via calendar)
Recording: Required for those who cannot attend

REQUIRED ATTENDEES:
- VP Engineering (sponsor)
- Incident Commander
- Service owner (${AFFECTED_SERVICE})
- On-call engineer
- Engineering leads (at least 3)

AGENDA:
1. Timeline Reconstruction (10 min)
   - When was SLO breach first detected?
   - What events led to budget exhaustion?
   - Any warning signs missed?

2. Contributing Factors Analysis (30 min)
   - Each incident contributing to breach
   - Root cause of each incident
   - Were RCAs followed up on?
   - Common patterns identified?

3. Impact Assessment (10 min)
   - Customer impact
   - Reputation impact
   - Financial impact (SLA credits if applicable)

4. Prevention Plan (30 min)
   - What will prevent recurrence?
   - Ownership of each action item
   - Deadlines for completion
   - Verification method for each item

5. Process Improvements (10 min)
   - Were alerting rules sufficient?
   - Were runbooks effective?
   - Any tooling gaps?

GROUND RULES:
- Blameless: Focus on systems, not individuals
- Questions encouraged
- Action items assigned with clear owners and dates
- Follow-up meeting scheduled if not resolved

POST-MEETING:
- Document in shared postmortem template
- Publish to all-hands (high-level summary)
- Track action items in backlog
- Assign owner for follow-up verification
EOF

echo "Postmortem meeting invite drafted. Send via calendar system."
```

**Expected**: Meeting scheduled and invites sent.

**Verify**: All required attendees accept meeting.

**On Failure**: VP Engineering schedules manually.

---

### STEP-011: Implement Prevention Plan

**Command**:

```bash
# Create action items to prevent recurrence
echo "=== PREVENTION PLAN TEMPLATE ==="

cat > /tmp/slo-breach-prevention-plan.md << 'EOF'
# Prevention Plan: SLO Breach - ${AFFECTED_SERVICE}

## Immediate Actions (Before Freeze Lifted)

### Action 1: [Description]
- Owner: [Name]
- Target Date: [Date]
- Verification: [How will we know this is done?]
- Status: [ ] Not Started [ ] In Progress [ ] Complete

### Action 2: [Description]
- Owner: [Name]
- Target Date: [Date]
- Verification: [How will we know this is done?]
- Status: [ ] Not Started [ ] In Progress [ ] Complete

## Short-term Actions (2-4 weeks)

### Action 3: [Description]
- Owner: [Name]
- Target Date: [Date]
- Verification: [How will we know this is done?]
- Status: [ ] Not Started [ ] In Progress [ ] Complete

## Medium-term Actions (1-3 months)

### Action 4: [Description]
- Owner: [Name]
- Target Date: [Date]
- Verification: [How will we know this is done?]
- Status: [ ] Not Started [ ] In Progress [ ] Complete

## Lessons Learned

What went well?
- [Point 1]
- [Point 2]

What could be improved?
- [Point 1]
- [Point 2]

What surprised us?
- [Point 1]
EOF

echo "Prevention plan template created. To be filled during postmortem."
```

**Expected**: Action items identified and assigned.

**Verify**: Each action has owner, deadline, and success criteria.

**On Failure**: VP Engineering assigns items if team cannot.

---

### STEP-012: Plan Lift of Change Freeze

**Command**:

```bash
# Decision criteria for lifting freeze
echo "=== CHANGE FREEZE LIFT CRITERIA ==="

cat > /tmp/freeze-lift-checklist.md << 'EOF'
# Change Freeze Lift Criteria

Freeze can be lifted when ALL of the following are met:

## Stability Criteria
- [ ] Error rate < SLO target for 24 consecutive hours
- [ ] Availability > 99.9% for 24 consecutive hours
- [ ] No firing alerts for 24 consecutive hours
- [ ] Service health endpoint returns "healthy" continuously

## Incident Criteria
- [ ] No new P1 incidents in past 24 hours
- [ ] No P2 incidents in past 12 hours
- [ ] All recent incidents have RCAs completed
- [ ] RCA action items assigned and tracking

## Postmortem Criteria
- [ ] Postmortem meeting completed
- [ ] Prevention plan documented
- [ ] Action items assigned with owners and dates
- [ ] Team acknowledges prevention plan

## Leadership Approval
- [ ] VP Engineering approves lift
- [ ] Service owner certifies readiness
- [ ] Incident commander signs off

## Announcement
- [ ] Freeze lift announced to all-hands
- [ ] Exceptional deployment process activated
- [ ] Normal deployment review resumes
EOF

echo "Freeze lift criteria documented."

# Announce criteria to team
curl -X POST "${SLACK_CRITICAL_CHANNEL}" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \"Change Freeze Lift Criteria\",
    \"attachments\": [
      {
        \"color\": \"warning\",
        \"fields\": [
          {\"title\": \"Freeze Lifted When\", \"value\": \"1) Error rate < SLO for 24h\\n2) All criteria in freeze-lift-checklist.md met\\n3) VP Engineering approval\", \"short\": false},
          {\"title\": \"Monitoring\", \"value\": \"Continuous - Hour 1-24 critical\", \"short\": true},
          {\"title\": \"Status Updates\", \"value\": \"Every 4 hours to #critical\", \"short\": true}
        ]
      }
    ]
  }"
```

**Expected**: Lift criteria documented and shared with team.

**Verify**: Team understands requirements for freeze lift.

**On Failure**: VP Engineering announces criteria manually.

---

### STEP-013: Monitor Post-Freeze Period (Next 2 Weeks)

**Command**:

```bash
# Continue monitoring for recurrence
echo "=== POST-FREEZE MONITORING (2 WEEKS) ==="

for day in {1..14}; do
  echo "Day $day of 14 - $(date -u +%Y-%m-%d)"

  # Daily SLO report
  ERROR_RATE=$(curl -s "${PROMETHEUS_URL}/api/v1/query?query=sum%28increase%28http_requests_total%7Bstatus%3D~%225%5B0-9%5D%7B2%7D%22%2Cservice%3D%22${AFFECTED_SERVICE}%22%7D%5B1d%5D%29%29%2Fsum%28increase%28http_requests_total%7Bservice%3D%22${AFFECTED_SERVICE}%22%7D%5B1d%5D%29%29" | jq -r '.data.result[0].value[1] // "0"')

  echo "Daily Error Rate: ${ERROR_RATE}%"

  # Check incident frequency
  INCIDENTS=$(curl -s "${PROMETHEUS_URL}/api/v1/alerts" | jq "[.data.alerts[] | select(.labels.service == \"${AFFECTED_SERVICE}\")] | length")
  echo "Total Alerts: ${INCIDENTS}"

  # Alert if regression
  if (( $(echo "${ERROR_RATE} > 1.0" | bc -l) )); then
    echo "⚠ WARNING: Error rate elevated, investigate immediately"
  fi

  sleep 86400  # Wait 1 day
done

echo "Post-freeze monitoring complete. Escalate if any regressions detected."
```

**Expected**: Continuous monitoring for 2 weeks post-freeze to ensure stability.

**Verify**: No regression back to SLO breach.

**On Failure**:

- If error rate rises: Declare new incident
- If new issues emerge: Re-freeze may be required
- ESCALATE to VP Engineering if regression occurs

---

## Appendix A: Change Freeze Exception Process

To request a deployment during change freeze:

1. **Fill Exception Form**:
   - Service name
   - Reason (must be: P1 bug, security patch, or incident mitigation)
   - Expected impact (positive only)
   - Rollback plan
   - Estimated deployment time

2. **Submit to**: VP Engineering + Incident Commander

3. **Approval Time**: < 30 minutes

4. **Execution**:
   - Deploy with explicit supervisor approval
   - Immediate monitoring post-deployment
   - Automatic rollback if error rate spikes
   - Report exception to incident channel

5. **Documentation**: Log exception in incident postmortem

---

## Appendix B: DORA Metrics for SLO Breach

| Metric | Value | Notes |
|--------|-------|-------|
| **MTTR (until stabilization)** | 24-72 hours | From breach to stable state |
| **Change Failure Rate** | 1 (count as incident) | SLO breach = production failure |
| **Lead Time for Change** | N/A during freeze | All deployments stopped |
| **Error Budget Consumed** | 100%+ | Breach is the worst outcome |

---

## Appendix C: Escalation Path

If any step cannot be completed:

1. **First**: Service owner escalates to engineering lead
2. **Second**: Engineering lead escalates to VP Engineering
3. **Final**: VP Engineering makes executive decision

Do not skip steps or try to work around escalation path.

---

End of Error Budget Exhausted Runbook

**Last Updated**: 2026-03-12
**Owner**: mais_ops_docs_worker_one
**Status**: Active
