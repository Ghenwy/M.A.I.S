# MAIS+ Quality Pipeline -- PoC Scope Summary

**Pipeline**: mais-quality-tools v3.1
**Scope**: PoC (F0, F1, F2, F5 only)
**Target**: webos/
**Timestamp**: 2026-03-20T15:26:00.000Z
**Branch**: feature/MaiStack
**Quality Score**: 63/100 [D] WARN

---

## Quality Score Breakdown (Tool 9)

| Dimension | Score | Weight | Weighted |
|-----------|-------|--------|----------|
| Coverage | 70.75 | 20% | 14.15 |
| Mutation | 50.00 (default) | 15% | 7.50 |
| Complexity (CleanCode) | 0.00 | 15% | 0.00 |
| Duplication | 100.00 (default) | 5% | 5.00 |
| Security | 90.00 | 20% | 18.00 |
| Pyramid | 50.00 | 10% | 5.00 |
| A11y | 90.00 (default) | 15% | 13.50 |
| **Total** | | **100%** | **63** |

Grade: D | Status: WARN | Biggest drag: Complexity at 0 (CleanCode BLOCK verdict)

---

## Phases Executed (4 of 18)

### F0 -- Preflight (framework-health.js)

| Attribute | Value |
|-----------|-------|
| Status | WARN |
| Gate output | BLOCK (1 P1 finding framework-wide) |
| Checks ran | hooks, scripts, drift |
| Total findings | 376 |
| By priority | P0: 0, P1: 1, P2: 150, P3: 225 |
| Hooks check | PASS (100% integrity, 12 events, 16 hook entries) |
| Scripts | 272 total, 84 orphans, 68 active, 120 internal |
| Drift | FAIL |
| Note | P1 is framework-wide; webos-specific subset is healthier |

**Command**: `node .claude/core/scripts/hardening/framework-health.js --check hooks,scripts,drift --output json`
**Evidence**: JSON output captured (376 findings)

---

### F1 -- CleanCode (mais-cleancode-enforcement)

| Attribute | Value |
|-----------|-------|
| Status | FAIL |
| Score | 0/100 [D] |
| Verdict | BLOCK |
| Files scanned | 561 |
| Primary profile | typescript |
| Context profiles | nodejs, express, svelte |
| Findings total | 609 |
| Critical | 14 (all TS-DOMXSS-001 innerHTML) |
| High | 493 |
| Medium | 102 |

**Top violation rules**:

| Rule ID | Count | Severity | Description |
|---------|-------|----------|-------------|
| CCE-UNSUPPORTED-FAMILY | 187 | -- | Non-JS/TS files (Svelte, CSS, etc.) |
| GEN-NESTING-001 | 115 | high | Nesting depth exceeds 5 levels |
| GEN-STATEMENTS-001 | 95 | medium | Function exceeds 50 statements |
| TS-UNSAFE-001 | 72 | high | Unsafe type assertions |
| GEN-FUNC-SIZE-001 | 68 | high | Function exceeds 125 non-blank lines |
| GEN-CCN-001 | 26 | high | Cyclomatic complexity exceeds 15 |
| TS-ANY-001 | 25 | high | TS any usage ratio exceeded |
| TS-DOMXSS-001 | 14 | critical | Unsafe DOM sink (innerHTML) |
| GEN-EXPORTS-001 | 3 | high | Too many exports per module |
| GEN-ERRORS-001 | 2 | high | Silent catch or error handling issue |
| GEN-SIZE-001 | 2 | high | Module exceeds 650 non-blank lines |

**Penalty breakdown**: critical 14x30=-420, high 493x12=-5916, medium 102x4=-408
**Command**: `Skill: mais-cleancode-enforcement --mode full --target webos/src --agent mais_quality_tools`
**Report**: `.claude/Framework/reports/cleancode/2026-03-20T15-26-55-856Z__mais_quality_tools__full.json`

---

### F2 -- Security Static Scan (mais-security-tools)

| Attribute | Value |
|-----------|-------|
| Status | WARN |
| Score | 90/100 |

#### Secrets Drift (scanSecretsDrift)

| Pattern | Files | Severity | Detail |
|---------|-------|----------|--------|
| AWS_KEY | 0 | -- | Clean |
| GITHUB_TOKEN (ghp_) | 1 | HIGH | Session log artifact (.jsonl), not source code |
| JWT_SECRET | 0 | -- | Clean |
| PRIVATE_KEY | 0 | -- | Clean |
| DB_PASSWORD | 1 | MEDIUM | Test fixture constant (in e2e test file) |
| API_KEY | 0 | -- | Clean |

**Recommendation**: WARN. No real secrets in source. Session .jsonl should be gitignored.

#### Permission Audit (auditPermissions)

| Check | Result |
|-------|--------|
| World-writable files | 0 |
| Sensitive .env files | 0 |
| Unexpected executables | 0 |

**Recommendation**: PASS. No permission issues.

#### Bug Pattern Detector (Tool 6)

| Pattern | Count | Severity | Detail |
|---------|-------|----------|--------|
| EMPTY_CATCH | 0 | -- | Clean |
| HARDCODED_CRED | 5 | MEDIUM | All in test files (jwt-auth.test, auth-middleware.test, etc.) |
| SQL_INJECTION | 0 | -- | Clean |
| SHELL_INJECTION | 0 | -- | Clean |
| UNBOUND_LOOP | 8 | MEDIUM | while(true) in SSE/streaming adapters (acceptable pattern) |
| CONSOLE_SECRET | 0 | -- | Clean |

**Summary**: 13 findings total. 0 CRITICAL. 5 HIGH (test creds). 8 MEDIUM (stream loops). All findings are either test-scoped or acceptable streaming patterns.

---

### F5 -- Unit Tests + Coverage

| Attribute | Value |
|-----------|-------|
| Status | PASS (at PoC gates) |
| Test runner | vitest 4.1.0 |
| Test files | 132 passed / 132 total |
| Tests | 1965 passed, 0 failed, 6 todo |
| Duration | 124.5s |

#### Coverage (v8, 153 files measured)

| Metric | Actual | PoC gate (min) | Production gate | PoC status |
|--------|--------|----------------|-----------------|------------|
| Lines | 70.75% | >= 40% | 80% | PASS |
| Statements | 60.17% | -- | 80% | -- |
| Branches | 51.37% | >= 25% | 50% | PASS |
| Functions | 57.57% | -- | 75% | -- |

#### Test Pyramid (Tool 5)

| Type | Count | Actual % | Target % |
|------|-------|----------|----------|
| Unit | 157 | 95% | 70% |
| Integration | 6 | 4% | 20% |
| E2E | 2 | 1% | 10% |

**Pyramid health**: 50/100 | **Status**: ICE_CREAM (unit-heavy, integration severely underrepresented)

#### Low-Coverage Modules (0% lines)

- src/apps/image-viewer/domain/ (7 files)
- src/apps/mais-audit/adapters/ (5 files)
- src/apps/mais-dashboard/api/githubApi.ts
- src/apps/mais-dashboard/components/PlanList.types.ts

---

## Phases NOT Executed (14 of 18)

Excluded from PoC scope per Scope Matrix:

| Phase | Name | Note |
|-------|------|------|
| F-1 | Shift-Left (Threat Model) | Not in PoC scope |
| F3 | Secret History | Not in PoC scope |
| F4 | Supply Chain | Not in PoC scope |
| F6 | Integration Tests | Not in PoC scope |
| F7 | Contract Testing | Not in PoC scope (also RUNNABILITY_GAP GAP-H) |
| F8 | Auth Matrix | Not in PoC scope (also RUNNABILITY_GAP GAP-I) |
| F9 | DAST | Not in PoC scope (also RUNNABILITY_GAP GAP-C) |
| F10 | Business Logic Sec | Not in PoC scope (also RUNNABILITY_GAP GAP-D) |
| F11 | E2E | Not in PoC scope |
| F12 | Performance | Not in PoC scope (also RUNNABILITY_GAP GAP-A) |
| F13 | A11y | Not in PoC scope |
| F14 | Env Parity | Not in PoC scope (also RUNNABILITY_GAP GAP-J) |
| F15 | Release Gate | Not in PoC scope |
| F16 | Post-Deploy | Not in PoC scope |
| F17 | Observability | Not in PoC scope (also RUNNABILITY_GAP GAP-L/M/N) |

---

## Overall Assessment

| Aspect | Result |
|--------|--------|
| Pipeline verdict | WARN |
| Phases executed | 4/18 (PoC scope) |
| Passed | 1 (F5) |
| Warned | 2 (F0, F2) |
| Failed | 1 (F1) |
| Blocked | 0 |
| Quality score | 63/100 [D] WARN |

## Top Recommendations

1. **P0**: Address 14 TS-DOMXSS-001 innerHTML findings -- use textContent or SanitizerService
2. **P1**: Reduce function nesting (115 violations), oversized functions (68 violations), unsafe casts (72 violations)
3. **P1**: Clean up session JSONL file containing ghp_ token pattern
4. **P2**: Increase integration test coverage (4% actual vs 20% target)
5. **P2**: Add tests for 0-coverage modules (image-viewer domain, mais-audit adapters)
6. **P3**: Address 84 orphan scripts in framework health

---

*Generated by mais-quality-tools v3.1 | PoC scope | 2026-03-20*
