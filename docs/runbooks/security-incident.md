# Security Incident Runbook

## Trigger
- npm audit fails with HIGH/CRITICAL
- Trivy scan finds vulnerabilities
- Suspicious activity in logs

## Steps

### STEP-001: Triage
```bash
npm audit --json | jq '.vulnerabilities | to_entries[] | select(.value.severity == "critical" or .value.severity == "high")'
```

**Expected**: List of HIGH/CRITICAL vulnerabilities with package names.

**On Failure**: If jq not installed, use `npm audit` directly.

### STEP-002: Assess Impact
- Is the vulnerable code path used?
- Is there a known exploit?

**Commands**:
```bash
# Check if package is in production dependencies
npm list <package> --depth=0

# Check usage in codebase
grep -r "require.*<package>" webos/src/ || grep -r "import.*<package>" webos/src/
```

### STEP-003: Remediate
```bash
npm update <package>
# OR
npm install <package>@latest
```

**Expected**: Package updated to patched version.

**On Failure**: If no patch available, consider alternative package or add to overrides.

### STEP-004: Verify
```bash
npm audit --audit-level=high
npm run test:run
```

**Expected**: Clean audit, all tests passing.

**On Failure**: Rollback via `git checkout package*.json && npm install`.

### STEP-005: Document
Update CHANGELOG.md with security fix entry.

```bash
git add . && git commit -m "fix(security): patch <vulnerability-id> in <package>"
```

## Escalation
If no patch available: notify security master via Slack #security-alerts

---
*MAIS+ Framework | Runbook: Security Incident | 2026-03-09*
