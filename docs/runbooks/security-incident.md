# Security Incident Runbook

**Service**: All MAIS+ services (webos, agent-lab, framework)
**Severity**: P1 High (CRITICAL/HIGH CVE) | P2 Medium (MEDIUM CVE)
**MTTR Target**: < 4 hours for CRITICAL, < 24 hours for HIGH
**Owner**: mais_sec_one (security domain)
**Status**: VERIFIED (2026-03-12)
**Last Verified**: 2026-03-12

---

## Trigger

- npm audit fails with HIGH/CRITICAL
- Trivy scan finds vulnerabilities
- Suspicious activity in logs

---

## Steps

### STEP-001: Triage

**Action**: List all HIGH and CRITICAL vulnerabilities from audit.

```bash
npm audit --json | jq '.vulnerabilities | to_entries[] | select(.value.severity == "critical" or .value.severity == "high")'
```

**Expected**: List of HIGH/CRITICAL vulnerabilities with package names.

**On Failure**: If jq not installed, use `npm audit` directly. If npm audit fails to run, check Node version compatibility: `node --version`.

---

### STEP-002: Assess Impact

**Action**: Determine if vulnerable code path is exercised in production.

**Commands**:

```bash
# Check if package is in production dependencies
npm list <package> --depth=0

# Check usage in codebase
grep -r "require.*<package>" webos/src/ || grep -r "import.*<package>" webos/src/
```

**Expected**: Clear indication whether vulnerable package is imported in production code paths.

**On Failure**: If grep returns no results, package may be a transitive dependency. Check `npm ls <package>` to see dependency chain. If code path is production-critical, escalate to mais_sec_one immediately.

---

### STEP-003: Remediate

**Action**: Update vulnerable package to patched version.

```bash
npm update <package>
# OR for major version bump:
npm install <package>@latest
```

**Expected**: Package updated to patched version.

**On Failure**: If no patch available, consider alternative package or add to `overrides` in package.json. If no alternative exists, declare RUNNABILITY_GAP and escalate to mais_security_master.

---

### STEP-004: Verify

**Action**: Confirm audit is clean and tests pass after remediation.

```bash
npm audit --audit-level=high
npm run test:run
```

**Expected**: Clean audit, all tests passing.

**On Failure**: Rollback via `git checkout package*.json && npm install`. If test failures introduced by upgrade, file fix ticket tagged [SECURITY-UPGRADE] and escalate.

---

### STEP-005: Document

**Action**: Record the security fix in CHANGELOG with vulnerability ID.

```bash
node .claude/core/scripts/changelog/generate.js
git add CHANGELOG.md package.json package-lock.json
git commit -m "fix(security): patch <vulnerability-id> in <package>"
```

**Expected**: CHANGELOG updated with fix entry. Commit message references vulnerability ID.

**On Failure**: If changelog generation fails, manually add entry to CHANGELOG.md following Conventional Commits format. If commit fails due to hook, investigate hook output and resolve before committing.

---

## Escalation

If no patch available: notify security master via Slack #security-alerts.

| Severity | ERT | Escalation Path |
|----------|-----|-----------------|
| CRITICAL | < 4h | mais_sec_one -> mais_security_master |
| HIGH | < 24h | mais_sec_one |
| MEDIUM | < 1 week | Scheduled sprint item |

---

MAIS+ Framework | Runbook: Security Incident | Status: VERIFIED | 2026-03-12
