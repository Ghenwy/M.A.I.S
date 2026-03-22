# Quality Audit -- webos/ (MAIS+ WebOS Subproject)

**Date**: 2026-03-20
**Skill**: mais-quality-tools v2.1
**Tools executed**: Tool 5 (Pyramid Analyzer), Tool 6 (Bug Pattern Detector), Tool 7 (Coverage Reporter), Tool 9 (Quality Score)
**Tools not executed**: Tool 1 (Test Generator -- not requested), Tool 2 (Flaky Detector -- no CI run history JSON), Tool 3 (Mutation -- no Stryker output), Tool 4 (Coverage Trend -- no historical data), Tool 8 (Duplicate Finder -- requires runtime execution)

---

## Overall Quality Score

| Metric | Value | Gate |
|--------|-------|------|
| **Score** | **69 / 100** | **WARN** |
| **Grade** | **D** | -- |
| **Status** | WARN | Score >= 60, < 80 |

---

## 1. Coverage Report (Tool 7)

**Source**: `webos/coverage/index.html` (v8 provider, vitest)

| Metric | Value | Threshold | Status |
|--------|-------|-----------|--------|
| Statements | 60.16% (4320/7180) | 80% | FAIL |
| Branches | 51.36% (2217/4316) | 50% | PASS |
| Functions | 57.57% (825/1433) | 75% | FAIL |
| Lines | 61.28% (4074/6648) | 80% | FAIL |
| **Overall** | **57%** | -- | -- |

**Gate**: FAIL -- 3 of 4 thresholds missed. Only branches passes (51.36% >= 50%).

**Note**: QT-NO-COVERAGE-DATA partially applies -- `coverage-summary.json` is missing, data extracted from HTML report. `coverage-final.json` (1.7 MB) exists.

---

## 2. Test Pyramid Analysis (Tool 5)

| Category | Count | Actual % | Target % | Delta |
|----------|-------|----------|----------|-------|
| Unit | 130 | 79% | 70% | +9 |
| Integration | 2 | 1% | 20% | -19 |
| E2E | 33 | 20% | 10% | +10 |
| **Total** | **165** | -- | -- | -- |

Additional test categories detected:
- Acceptance tests: 6 files (counted as unit for pyramid)
- Chaos tests: 2 files (counted as unit for pyramid)

| Metric | Value |
|--------|-------|
| Pyramid Health | 62 / 100 |
| Status | **ICE_CREAM** |
| Deviation | 38 (>30 threshold) |

**Gate**: WARN -- ICE_CREAM anti-pattern. Integration tests are critically underrepresented (1% vs 20% target). E2E layer is double the target.

---

## 3. Bug Pattern Detection (Tool 6)

### Findings Summary

| Pattern | Count | Severity | In Production Code? |
|---------|-------|----------|---------------------|
| EMPTY_CATCH | 0 | HIGH | -- |
| HARDCODED_CRED | 5 | CRITICAL | NO (all in test files) |
| SQL_INJECTION | 0 | CRITICAL | -- |
| SHELL_INJECTION | 0 | CRITICAL | -- |
| UNBOUND_LOOP | 8 | MEDIUM | YES (but all properly bounded) |
| CONSOLE_SECRET | 0 | HIGH | -- |

**Total findings**: 13 raw | **Critical**: 5 (false positives)

### Detailed Analysis

**HARDCODED_CRED (5 findings)**: All in test fixture files:
- `src/server/middleware/__tests__/jwt-auth.test.ts` (2): test JWT secrets
- `src/__tests__/e2e/example-dashboard-workflow.test.ts` (1): test password
- `src/server/__tests__/vite-fs-plugin.test.ts` (1): test CSRF token
- `src/middleware/__tests__/auth-middleware.test.ts` (1): test secret

These are test constants, not production credentials. **Not a real security risk.**

**UNBOUND_LOOP (8 findings)**: All are standard ReadableStream consumption patterns:
- `while (true) { const { done, value } = await reader.read(); if (done) break; ... }`
- Files: zai-proxy/router.ts, LLMAdapter.ts, RunLauncher.ts, ClaudeCLIAdapter.ts, OpenAICompatAdapter.ts, AnthropicAdapter.ts, GLMAdapter.ts, OpenRouterAdapter.ts

All properly bounded by stream exhaustion. **Not a bug.**

**Gate**: PASS -- zero genuine critical findings in production code.

### Additional Security Checks

| Check | Result |
|-------|--------|
| innerHTML= in production code | 3 uses, all via `sanitizeSvg()` or `sanitizeHtml()` wrappers |
| innerHTML= in test code | 10 uses, all `document.body.innerHTML = ''` (cleanup) |
| eval() usage | 1 in redis-client.ts (Redis EVAL command, not JS eval) |
| @ts-ignore | 1 occurrence (redis-client.ts) |
| any type usage (source) | 14 occurrences across source files |
| DOMPurify dependency | Present (dompurify ^3.3.2 + @types/dompurify) |
| Helmet dependency | Present (helmet ^8.1.0) |
| Zod validation | Present (zod ^4.3.6) |

---

## 4. Code Quality Metrics

### Codebase Size

| Metric | Value |
|--------|-------|
| Source files (TS/JS/Svelte, non-test) | 424 |
| TS source files (non-test, non-type) | 237 |
| Svelte components | 187 |
| CSS files | 18 |
| Source LOC | 64,164 |
| Test LOC | 32,083 |
| CSS LOC | 5,186 |
| Test-to-source ratio | 0.50 |

### CleanCode Gate Violations

**Module size (>650 LOC for TS)**:
- 0 files exceed 650 LOC (largest: jwt-auth.ts at 639)

**Component size (>300 LOC for Svelte)**:
- 35 components exceed 300 LOC threshold
- Top offenders:
  - FileExplorer.svelte: 620 LOC
  - MemoryExplorer.svelte: 581 LOC
  - MaiStack.svelte: 550 LOC
  - TextEditor.svelte: 541 LOC
  - MaisAudit.svelte: 522 LOC
  - Calculator.svelte: 494 LOC
  - ScheduleConfig.svelte: 493 LOC
  - RemediationPanel.svelte: 487 LOC
  - AgentStudioPanel.svelte: 470 LOC

**Gate**: WARN -- 35 Svelte components exceed the 300 LOC frontend rule.

### TypeScript Strictness

| Metric | Value | Threshold | Status |
|--------|-------|-----------|--------|
| strict mode | ON | Required | PASS |
| @ts-ignore | 1 | Minimize | PASS |
| any usage (source) | 14 in ~237 modules | <= 15% per module | PASS |
| any usage ratio | ~6% of modules have any | <= 15% | PASS |

---

## 5. Accessibility (A11y) Assessment

| Metric | Count |
|--------|-------|
| aria-* attributes | 781 occurrences across 166 files |
| role= attributes | 293 occurrences across 130 files |
| tabindex/tabIndex | 48 occurrences across 25 files |
| img alt= usage | 1 file (ImageCanvas.svelte) |
| ESLint jsx-a11y plugin | Configured with 9 rules (warn level) |
| axe-core dependency | Present (^4.11.1) |
| E2E a11y tests | keyboard-navigation.spec.ts, keyboard-navigation-simple.spec.ts, keyboard-minimal.spec.ts, screen-reader.spec.ts, color-contrast.spec.ts |
| Acceptance a11y tests | keyboard-navigation.test.ts, popover-focus-trap.test.ts |
| KeyboardNavigationService | Present (src/services/) |

**Assessment**: GOOD. Comprehensive a11y infrastructure:
- Extensive ARIA attributes across components
- Dedicated keyboard navigation service + tests
- Screen reader and color contrast E2E tests
- ESLint a11y plugin with 9 rules
- axe-core available for runtime testing

**Gate**: PASS

---

## 6. Testing Infrastructure

| Feature | Status |
|---------|--------|
| Test framework | Vitest 4.1.0 + jsdom |
| E2E framework | Playwright 1.58.2 |
| Mutation testing | Stryker configured (stryker.conf.cjs) but no results |
| Coverage provider | v8 |
| Coverage reporters | text, html, lcov, json |
| Setup files | vitest.setup.ts |
| A11y testing | axe-core + eslint-plugin-jsx-a11y |
| Skipped tests | 1 file (maistack.spec.ts has .skip) |
| Test directories | 42 __tests__/ directories |

---

## 7. Quality Score Breakdown (Tool 9)

| Dimension | Raw Score | Weight | Weighted |
|-----------|-----------|--------|----------|
| Coverage | 57 | 0.25 | 14.25 |
| Mutation | 50 (default) | 0.20 | 10.00 |
| Complexity | 80 | 0.15 | 12.00 |
| Duplication | 100 (default) | 0.10 | 10.00 |
| Security | 90 | 0.15 | 13.50 |
| Pyramid | 62 | 0.15 | 9.30 |
| **TOTAL** | -- | -- | **69.05 => 69** |

---

## 8. Gate Summary

| Tool | Gate | Status |
|------|------|--------|
| Coverage (Tool 7) | Lines 61.28% < 80% | **FAIL** |
| Pyramid (Tool 5) | ICE_CREAM (dev=38) | **WARN** |
| Bug Patterns (Tool 6) | 0 real critical findings | **PASS** |
| Quality Score (Tool 9) | 69 < 80 | **WARN** |
| Component Size | 35 Svelte >300 LOC | **WARN** |
| TS Strictness | strict ON, 1 ts-ignore, low any | **PASS** |
| A11y | Comprehensive infrastructure | **PASS** |
| Security | DOMPurify, Helmet, Zod, no real vulns | **PASS** |

**Overall gate**: **WARN** (QT-COVERAGE-LOW + QT-PYRAMID-INVERTED adjacent)

---

## 9. Recommended Next Steps (WARN/FAIL remediation)

### Priority 1 -- Coverage (FAIL)
1. Run `npm run test:coverage` to generate fresh coverage-summary.json
2. Add tests for uncovered modules -- focus on `src/services/`, `src/shell/`, `src/apps/` domains
3. Target: lines >= 80%, functions >= 75% (per vitest.config.ts thresholds)
4. Current gap: ~19% lines, ~17% functions

### Priority 2 -- Test Pyramid (WARN)
1. **Add integration tests**: Only 2 integration test files exist (1% of total). Target is 20%.
2. Focus areas for integration: VFS adapters with real IDB, service-to-API round-trips, backend Vite plugin integration
3. **Reduce E2E dependency**: 33 E2E files (20%) vs 10% target. Convert lower-value E2E tests to integration tests.
4. Estimated effort: 15-20 integration test files needed to reach healthy pyramid

### Priority 3 -- Component Size (WARN)
1. Refactor 35 Svelte components exceeding 300 LOC
2. Top candidates: FileExplorer (620), MemoryExplorer (581), MaiStack (550), TextEditor (541)
3. Strategy: extract sub-components, split by responsibility, use composition

### Priority 4 -- Mutation Testing
1. Run `npm run test:mutation` (stryker.conf.cjs already configured)
2. Capture results in `.claude/Framework/DocContratos/QA/mutation-plan.json`
3. Target: mutation score >= 50% (break threshold in Stryker config)

---

*mais-quality-tools v2.1 | Full audit of webos/ | 9 tools, 4 executed, 5 skipped (no input data)*
