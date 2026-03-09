# Test Failure Triage Runbook

## Trigger
CI/CD pipeline shows test failures.

## Steps

### STEP-001: Identify Failures
```bash
cd webos && npm run test:run 2>&1 | grep -A 5 "FAIL"
```

**Expected**: List of failing test files and assertions.

**On Failure**: If no FAIL output, check for timeout errors.

### STEP-002: Categorize
| Category | Action |
|----------|--------|
| Flaky | Run 3x to confirm, file bug |
| Regression | Find breaking commit via git bisect |
| New feature | Add missing tests |
| Environment | Check Node version, deps |

**Commands**:
```bash
# Check Node version
node --version

# Check deps
npm ls <package>

# Run single test file
npm run test -- <failing-file>
```

### STEP-003: Fix Locally
```bash
npm run test -- <failing-file>
```

**Expected**: Test passes locally after fix.

**On Failure**: Revert changes and reassess root cause.

### STEP-004: Verify Fix
```bash
npm run test:run
```

**Expected**: All tests pass.

**On Failure**: If new failures introduced, check for test isolation issues.

### STEP-005: Commit
```bash
git add . && git commit -m "fix(tests): <description>"
```

## Flaky Test Protocol
1. Mark with `.skip()` temporarily
2. File issue with [FLAKY] tag
3. Schedule fix within 24h

```typescript
// Temporarily skip flaky test
it.skip('[FLAKY] should handle edge case', () => {
  // ...
});
```

## Common Causes
| Symptom | Likely Cause |
|---------|--------------|
| Random failures | Race condition / timing |
| Only fails in CI | Environment difference |
| Fails after refactor | Broken contract |
| Timeout errors | Async not awaited |

---
*MAIS+ Framework | Runbook: Test Failure Triage | 2026-03-09*
