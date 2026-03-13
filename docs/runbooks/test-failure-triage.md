# Test Failure Triage Runbook

**Service**: All MAIS+ services (webos, agent-lab, framework)
**Severity**: P2 Medium (CI pipeline blocked)
**MTTR Target**: < 2 hours
**Owner**: mais_qa_one (QA domain)
**Status**: VERIFIED (2026-03-12)
**Last Verified**: 2026-03-12

---

## Trigger

CI/CD pipeline shows test failures.

---

## Steps

### STEP-001: Identify Failures

**Action**: Collect failing test files and assertion messages from CI output.

```bash
cd webos && npm run test:run 2>&1 | grep -A 5 "FAIL"
```

**Expected**: List of failing test files and assertions.

**On Failure**: If no FAIL output, check for timeout errors: `cd webos && npm run test:run 2>&1 | grep -A 3 "timeout\|timed out"`. If CI output unavailable, run tests locally with `--reporter=verbose`.

---

### STEP-002: Categorize

**Action**: Determine failure category to route to correct fix path.

| Category | Action |
|----------|--------|
| Flaky | Run 3x to confirm, file bug |
| Regression | Find breaking commit via git bisect |
| New feature | Add missing tests |
| Environment | Check Node version, deps |

**Commands**:

```bash
# Check Node version (must match .nvmrc or engines field in package.json)
node --version

# Check deps for version drift
npm ls <package>

# Run single failing test file in isolation
npm run test -- <failing-file>
```

**Expected**: Failure category identified. Single test run confirms failure is reproducible in isolation.

**On Failure**: If test only fails in CI but not locally, check environment variables and Node version in CI logs. Run `cat .github/workflows/test.yml | grep -A5 "node-version"` to verify CI Node version matches local.

---

### STEP-003: Fix Locally

**Action**: Apply fix and verify test passes in isolation before full suite.

```bash
npm run test -- <failing-file>
```

**Expected**: Test passes locally after fix.

**On Failure**: Revert changes and reassess root cause. If test failure cascades across multiple files, check for shared mutable state or global mock leaks.

---

### STEP-004: Verify Fix

**Action**: Run full test suite to confirm fix does not introduce new failures.

```bash
npm run test:run
```

**Expected**: All tests pass.

**On Failure**: If new failures introduced, check for test isolation issues. Use `--reporter=verbose` to see which tests now fail. Check if shared fixtures or mocks were modified.

---

### STEP-005: Commit

**Action**: Commit fix following Conventional Commits format and trigger CI.

```bash
node .claude/core/scripts/changelog/generate.js
git add <fixed-files>
git commit -m "fix(tests): <description>"
```

**Expected**: Clean commit. CI re-run passes all tests.

**On Failure**: If pre-commit hook fails, investigate hook output. If changelog generation fails, check `node .claude/core/scripts/changelog/generate.js --help`. If CI still fails after fix, check for environment-specific differences in CI config.

---

## Flaky Test Protocol

1. Mark with `.skip()` temporarily
2. File issue with [FLAKY] tag
3. Schedule fix within 24h

```typescript
// Temporarily skip flaky test (must have issue number in description)
it.skip('[FLAKY] issue#NNN: should handle edge case', () => {
  // ...
});
```

---

## Common Causes

| Symptom | Likely Cause |
|---------|--------------|
| Random failures | Race condition / timing |
| Only fails in CI | Environment difference |
| Fails after refactor | Broken contract |
| Timeout errors | Async not awaited |

---

MAIS+ Framework | Runbook: Test Failure Triage | Status: VERIFIED | 2026-03-12
