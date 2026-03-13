# Flaky Test Remediation Playbook

> Zero-tolerance policy: detect, quarantine, diagnose, fix, re-enable. No flaky tests in merge.

## Trigger Conditions

A test is **FLAKY** when:
- Pass rate < 80% in 5 consecutive runs
- Intermittent failures without clear root cause
- Timeout variations > 2x expected duration
- Order-dependent behavior (passes alone, fails in suite)

---

## STEP-001: Automated Detection

**Owner**: CI Pipeline (GitHub Actions)

**Precondition**: Test runs every commit.

**Action**:
```bash
npm run test:detect-flaky -- --runs=5 --threshold=0.8
```

**Script**: `.claude/core/scripts/detect-flaky.js`

```javascript
async function detectFlaky(testFile, runs = 5) {
  const results = [];
  for (let i = 0; i < runs; i++) {
    const { passed, duration } = await runTest(testFile);
    results.push({ passed, duration });
  }

  const passCount = results.filter(r => r.passed).length;
  const passRate = passCount / runs;
  const avgDuration = results.reduce((s, r) => s + r.duration, 0) / runs;
  const maxDuration = Math.max(...results.map(r => r.duration));
  const durationVariance = maxDuration / avgDuration;

  return {
    testFile,
    passRate,
    isFlaky: passRate < 0.8,
    durationVariance,
    hasDurationIssue: durationVariance > 2,
    results
  };
}
```

**Expected Output**:
```json
{
  "testFile": "src/api/users.integration.test.ts",
  "passRate": 0.6,
  "isFlaky": true,
  "durationVariance": 2.5,
  "hasDurationIssue": true,
  "results": [...]
}
```

**On Failure**: Proceed to STEP-002 (Quarantine).

---

## STEP-002: Automated Quarantine

**Owner**: CI Pipeline

**Precondition**: STEP-001 detected flaky test.

**Action**:
1. Rename test file: `*.test.ts` → `*.flaky.test.ts`
2. Record in quarantine ledger: `.claude/Framework/quarantine/flaky-tests.json`
3. Create issue with label `flaky-test`
4. Skip in CI (vitest exclude pattern updated)

**Script**: `.claude/core/scripts/quarantine-flaky.js`

```javascript
async function quarantineFlaky(testFile, detection) {
  // Rename file
  const newName = testFile.replace('.test.ts', '.flaky.test.ts');
  fs.renameSync(testFile, newName);

  // Record
  const ledger = JSON.parse(fs.readFileSync('.claude/Framework/quarantine/flaky-tests.json'));
  ledger.quarantined.push({
    originalFile: testFile,
    quarantinedFile: newName,
    detectionDate: new Date().toISOString(),
    passRate: detection.passRate,
    durationVariance: detection.durationVariance,
    status: 'pending_diagnosis',
    diagnosis: null,
    fixAttempts: []
  });
  fs.writeFileSync('.claude/Framework/quarantine/flaky-tests.json', JSON.stringify(ledger, null, 2));

  // Create GitHub issue
  await createGitHubIssue({
    title: `Flaky test: ${testFile}`,
    body: `Pass rate: ${detection.passRate * 100}%\nDuration variance: ${detection.durationVariance.toFixed(2)}x\n\nQuarantined: ${newName}`,
    labels: ['flaky-test', 'qa']
  });
}
```

**Quarantine Ledger**: `.claude/Framework/quarantine/flaky-tests.json`

```json
{
  "version": "1.0",
  "quarantine_date": "2026-03-12",
  "total_quarantined": 2,
  "quarantined": [
    {
      "originalFile": "src/api/users.integration.test.ts",
      "quarantinedFile": "src/api/users.flaky.test.ts",
      "detectionDate": "2026-03-12T10:30:00Z",
      "passRate": 0.6,
      "durationVariance": 2.5,
      "status": "pending_diagnosis",
      "diagnosis": null,
      "fixAttempts": []
    }
  ]
}
```

**Vitest Exclude Pattern**:
```typescript
test: {
  include: ['src/**/*.test.ts'],
  exclude: ['src/**/*.flaky.test.ts', 'node_modules/**'],
}
```

**On Success**: Issue created + test skipped. Proceed to STEP-003 (Diagnosis).

---

## STEP-003: Root Cause Diagnosis

**Owner**: QA Agent (mais_qa_worker_three if < 30 min, else mais_qa_one)

**Precondition**: Test quarantined.

**Diagnosis Checklist** (max 30 min):

### 3.1 Timeout Issues
```
SYMPTOM: Test passes sometimes, times out other times
FIX: Use waitFor() + increase timeout, add explicit waits
VERIFY: Re-run 5 times, check duration stability
```

### 3.2 Network/Async Race Conditions
```
SYMPTOM: Fails when external service is slow
FIX: Mock HTTP calls, add nock.isDone() assertion, explicit await
VERIFY: Mock all external calls, re-run 5 times
```

### 3.3 Timing/Clock Dependencies
```
SYMPTOM: Fails based on system load or clock time
FIX: Avoid Date.now(), use fake timers (vitest.useFakeTimers)
VERIFY: Advance timers explicitly, no wall-clock dependencies
```

### 3.4 Order Dependencies
```
SYMPTOM: Passes alone, fails in suite
FIX: Add beforeEach setup, verify test isolation
VERIFY: Run test alone, then with suite, both must pass
```

### 3.5 Database State Issues (Integration Tests)
```
SYMPTOM: Fails intermittently in CI but not local
FIX: Verify transaction isolation, rollback in afterEach
VERIFY: Check SELECT COUNT post-afterEach = 0
```

**Diagnosis Output**:
```json
{
  "testFile": "src/api/users.integration.test.ts",
  "rootCause": "TIMEOUT: waitFor() missing on async operation",
  "evidence": [
    "test duration varies 500ms-2500ms",
    "passes when server is idle",
    "fails when CPU > 80%"
  ],
  "proposedFix": "Add explicit waitFor() on db.query()",
  "fixDifficulty": "low",
  "estimatedMinutes": 5
}
```

**On Success**: Proceed to STEP-004 (Fix Implementation).

**On Timeout (> 30 min)**: Escalate to mais_qa_one with diagnostic summary.

---

## STEP-004: Fix Implementation

**Owner**: QA Agent or assigned engineer

**Precondition**: Root cause diagnosed.

**Allowed Fixes**:
- Add `waitFor()` instead of `sleep()`
- Explicit navigation waits: `page.waitForURL()`
- Event-driven assertions
- Mock setup/teardown
- Transaction isolation verification
- Database rollback confirmation

**Forbidden Fixes**:
- Arbitrary `setTimeout()` / `sleep()`
- Retry without diagnosis
- Increase timeout without root cause
- Skip test (disable != fix)

**Fix Template**:

```typescript
// BEFORE (flaky)
describe('user creation', () => {
  it('should create user', async () => {
    const response = await request(app).post('/users').send({ email: 'test@example.com' });
    expect(response.status).toBe(201);
    // Race: DB insert might not be committed yet
    const user = await db('users').where({ id: response.body.id });
    expect(user[0].email).toBe('test@example.com');
  });
});

// AFTER (fixed)
describe('user creation', () => {
  let transaction;

  beforeEach(async () => {
    transaction = await db.transaction();
  });

  afterEach(async () => {
    await transaction.rollback();
  });

  it('should create user', async () => {
    const response = await request(app)
      .post('/users')
      .set('Authorization', 'Bearer token')
      .send({ email: 'test@example.com' });

    expect(response.status).toBe(201);
    expect(response.body.id).toBeDefined();

    // Explicit wait for DB state (if async)
    await waitFor(() =>
      transaction('users').where({ id: response.body.id }),
      { timeout: 5000 }
    );

    const user = await transaction('users').where({ id: response.body.id });
    expect(user[0].email).toBe('test@example.com');

    // Verify teardown will work
    const preCount = await transaction('users').count('* as cnt').first();
    expect(preCount.cnt).toBeGreaterThan(0);
  });
});
```

**Fix Verification**:
```bash
npm run test:verify-fix -- src/api/users.flaky.test.ts --runs=5 --threshold=0.95
```

**On Success** (pass rate >= 95%): Proceed to STEP-005 (Re-enable).

**On Failure**: Document findings, loop back to STEP-003.

---

## STEP-005: Re-enable Test

**Owner**: QA Agent (confirmed fix)

**Precondition**: Fix verified (5 runs, 95%+ pass rate).

**Action**:
1. Rename: `*.flaky.test.ts` → `*.test.ts`
2. Update quarantine ledger (status = `fixed`)
3. Document fix in commit message
4. Update GitHub issue: close with fix reference

**Script**: `.claude/core/scripts/re-enable-flaky.js`

```javascript
async function reEnableFlaky(quarantinedFile, fix) {
  // Rename
  const original = quarantinedFile.replace('.flaky.test.ts', '.test.ts');
  fs.renameSync(quarantinedFile, original);

  // Update ledger
  const ledger = JSON.parse(fs.readFileSync('.claude/Framework/quarantine/flaky-tests.json'));
  const entry = ledger.quarantined.find(q => q.quarantinedFile === quarantinedFile);
  entry.status = 'fixed';
  entry.diagnosis = fix.rootCause;
  entry.fixApplied = fix.description;
  entry.reEnabledDate = new Date().toISOString();
  entry.finalPassRate = fix.passRate;
  fs.writeFileSync('.claude/Framework/quarantine/flaky-tests.json', JSON.stringify(ledger, null, 2));

  // Close issue
  await closeGitHubIssue({
    issue: fix.issueNumber,
    comment: `Fixed: ${fix.description}\nFinal pass rate: ${fix.passRate * 100}%\nCommit: ${fix.commitHash}`
  });
}
```

**Commit Message Format**:
```
fix(qa): resolve flaky test {testName}

Root cause: {reason}
Fix: {description}
Verification: 5 runs, {passRate * 100}% pass rate

Escalated from: #issue-number
Co-Authored-By: Claude <noreply@anthropic.com>
```

**On Success**: Test re-enabled, issue closed, quarantine updated.

---

## STEP-006: Escalation (If Needed)

**Trigger**: Diagnosis timeout (> 30 min) or affects > 3 tests.

**Escalation Path**:
```
mais_qa_worker_three (diagnosis start)
  ↓ (timeout 30 min)
mais_qa_one (specialist review, architecture fix?)
  ↓ (if critical path affected)
mais_qa_master (SLA violation risk)
```

**Escalation Format**:
```
ESCALATE mais_qa_one:
  [agent=mais_qa_worker_three]
  [file={testFile}]
  [reason={diagnosis-timeout|architecture-issue|critical-path}]
  [issue={github-issue-number}]
  [diagnostics={json-path}]
```

---

## Monitoring & Metrics

### Flaky Test Rate (Target: < 1%)
```
flaky_count = tests in quarantine
total_count = total tests
target = flaky_count / total_count < 0.01
```

### MTTR (Mean Time To Resolution)
```
target = 1 hour per flaky test
= detection (5 min) + diagnosis (20 min) + fix (30 min) + verification (5 min)
```

### Coverage of Flaky Test Fixes
```
All root causes must be documented in troubleshooting guide
Examples added to test patterns library
Prevention rules added to new test design
```

---

## Post-Fix Prevention

### Prevention Rule Library

Add to `.claude/core/docs/test-patterns.md`:

```markdown
## Pattern: Integration Test with Async DB Operation

### Flaky Pattern (antipattern)
- Missing transaction isolation
- No explicit wait for DB state
- Sleep() instead of waitFor()

### Correct Pattern
- Use transaction in beforeEach, rollback in afterEach
- Add waitFor() on async operations
- Assert field-level values post-Act
- Verify COUNT post-afterEach = 0

### Example
[code snippet]
```

### Prevention Checklist (Pre-Merge)

- [ ] Test runs serially in isolation test (not in suite)
- [ ] No `sleep()` / `setTimeout()` without explicit timeout override
- [ ] DB integration tests have transaction + rollback
- [ ] External HTTP calls mocked (nock.isDone() true)
- [ ] Pass/fail reasons documented
- [ ] Duration variance < 2x

---

## Audit Trail

### Quarantine Ledger
- File: `.claude/Framework/quarantine/flaky-tests.json`
- Updated: Every detection, diagnosis, fix, re-enable
- Retention: 90 days (archived after fix)

### Trend Tracking
- File: `.claude/Framework/metrics/flaky-trend.json`
- Updated: Weekly
- Chart: Quarantine rate over 30 days

---

## Decision Checklist

Before closing a flaky test issue:
- [ ] Root cause documented and specific
- [ ] Fix applied without forbidden patterns
- [ ] Verified 5 runs, >= 95% pass rate
- [ ] Duration variance < 2x
- [ ] Teardown confirmed (rollback, mock.isDone(), count = 0)
- [ ] Commit message includes root cause
- [ ] Prevention rule added to patterns library
- [ ] Quarantine ledger updated
- [ ] GitHub issue closed with fix reference

---

*MAIS+ Flaky Test Remediation | Zero-Tolerance Policy*
*Detection → Quarantine → Diagnosis → Fix → Re-Enable*
*Verified: 2026-03-12*
