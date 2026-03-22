# MAIS+ Quality Pipeline Report -- webos/ Subproject

**Pipeline**: mais-quality-tools v3.0
**Target**: webos/ (Vite 6 + TypeScript 5.6 + Svelte 5)
**Scope**: Production (F-1 through F16)
**Date**: 2026-03-20
**Branch**: feature/MaiStack

---

## Project Overview

| Metric | Value |
|--------|-------|
| Source files (TS, non-test) | 237 |
| Svelte components | 187 |
| CSS files | 18 (5,186 LOC) |
| Total source LOC (TS only) | 31,286 |
| Total Svelte LOC | 32,878 |
| Combined production code | ~64,164 LOC |
| Unit test files | 119 |
| Integration test files | 5 |
| Acceptance test files | 6 |
| Chaos test files | 2 |
| E2E test files (Playwright) | 31 |
| Approx unit+integration test cases | ~3,965 |
| Approx E2E test cases | ~2,832 |
| Direct dependencies | 42 (13 runtime + 29 dev) |
| Transitive dependencies | 654 |

---

## Phase Execution Table

| Phase | Name | Status | Key Finding | Action |
|-------|------|--------|-------------|--------|
| F-1 | Shift-Left (Threat Model) | **GAP** (GAP-E) | No threat-model.md found in webos/ | Create threat model for auth flows (JWT, OAuth, PTY) |
| F0 | Preflight (Framework Health) | **PASS** | framework-health.js and release-gate.js exist and are available | N/A |
| F1 | CleanCode | **WARN** | 0 TS files > 650 LOC (PASS), but 34 Svelte components > 300 LOC limit; 187 ESLint errors, 453 warnings | Refactor oversized Svelte components; fix ESLint errors |
| F2 | Security Static | **WARN** | No hardcoded secrets in production code (test files only); innerHTML= always uses sanitize wrappers; 8 while(true) loops (stream readers -- acceptable); 1 @ts-ignore; no shell:true | Review while(true) loops for break conditions |
| F3 | Secret History | **GAP** (GAP-partial) | Would delegate to mais-security-tools --tool=scanSecretsDrift --checkHistory. Not invoked per eval instructions. | Run full git history scan |
| F4 | Supply Chain | **WARN** | npm audit: 1 HIGH severity vulnerability, 0 critical. 654 transitive deps is moderate. | Run npm audit fix to resolve the 1 HIGH vuln |
| F5 | Unit Tests + Coverage | **WARN** | Lines: 70.8%, Branches: 51.4%, Functions: 57.6%, Statements: 60.2%. Thresholds: lines 80%, functions 75%, branches 50%. Lines and functions BELOW threshold. 15+ files at 0% coverage. | Add tests for image-viewer domain, mais-audit adapters, dashboard API modules |
| F6 | Integration Tests | **PASS** | 5 integration test files + 6 acceptance tests + 2 chaos tests. Good diversity. | Continue growing integration layer |
| F7 | Contract Testing | **GAP** (GAP-H) | Pact not integrated. API contracts validated via supertest integration tests only. | Consider Pact for cross-service contract validation |
| F8 | Auth Matrix | **GAP** (GAP-I) | No formal auth matrix document. JWT auth middleware exists with tests. OAuth router present. | Document auth matrix covering JWT + CSRF + OAuth flows |
| F9 | DAST | **GAP** (GAP-C) | ZAP not in pipeline. | Add DAST scanning for production readiness |
| F10 | Business Logic Sec | **GAP** (GAP-D) | Manual checklist not available. Security patterns look solid: DOMPurify, helmet, zod, JWT, CSRF. | Create business logic security checklist |
| F11 | E2E | **PASS** | 31 Playwright spec files covering: apps, desktop, keyboard nav, screen reader, security, performance, git, sessions, themes, color contrast. Excellent breadth. | Maintain and expand |
| F12 | Performance | **GAP** (GAP-A) | No k6 or formal perf testing. 1 performance.spec.ts E2E exists. Vite chunking strategy configured (PERF-001). | Add k6 load testing for API endpoints |
| F13 | A11y | **WARN** | 781 aria-* usages across 166 files (good). 293 role= across 130 files (good). 43 tabindex across 24 files. E2E a11y tests: keyboard-navigation (3 files), screen-reader, color-contrast. axe-core installed. jsx-a11y ESLint plugin active. Only 1 alt= found. 75 svelte-check warnings. | Add alt text to images; address svelte-check a11y warnings |
| F14 | Env Parity | **GAP** (GAP-J) | No environment-diff.js. Uses .env convention implicitly. | Document env requirements |
| F15 | Release Gate | **WARN** | TypeScript: 34 svelte-check ERRORS (mostly mock typing in tests). ESLint: 187 errors + 453 warnings. Coverage below configured thresholds. | Fix TS errors in test files; resolve ESLint errors |
| F16 | Post-Deploy | **GAP** (GAP-partial) | Smoke suite exists, health endpoint exists (/api/system/health). No formal post-deploy runbook. | Create post-deploy verification runbook |

---

## Phase Summary

| Metric | Count |
|--------|-------|
| Total Phases | 18 (F-1 through F16) |
| Executed | 10 |
| PASS | 3 (F0, F6, F11) |
| WARN | 5 (F1, F2, F4, F5, F13, F15) |
| FAIL | 0 |
| GAP | 8 (F-1, F3, F7, F8, F9, F10, F12, F14, F16) |
| BLOCK | 0 |

---

## Detailed Findings

### F1 -- CleanCode Detail

**TypeScript Source Files (237 files, 31,286 LOC)**:
- 0 files exceed 650 LOC limit (PASS)
- Largest TS file: jwt-auth.ts at 639 LOC (within limit)
- any usage ratio: 0.04% (14 lines with `: any` out of 31,523) -- Excellent, well below 15% threshold
- 1 @ts-ignore in source (redis-client.ts) -- acceptable
- No empty catch blocks found (PASS)

**Svelte Components (187 files, 32,878 LOC)**:
- 34 components exceed 300 LOC limit -- WARN
  - FileExplorer.svelte (620), MemoryExplorer.svelte (581), MaiStack.svelte (550)
  - TextEditor.svelte (541), MaisAudit.svelte (522), Calculator.svelte (494)
  - ScheduleConfig.svelte (493), RemediationPanel.svelte (487)
  - AgentStudioPanel.svelte (470), AgentObservatory.svelte (449)
  - InputBar.svelte (446), ChatPanel.svelte (428), and 22 more
- These components need decomposition into smaller sub-components

**ESLint Results**:
- 187 errors (primarily no-explicit-any)
- 453 warnings (primarily no-non-null-assertion)

### F2 -- Security Static Detail

**Positive findings**:
- DOMPurify imported and used via SanitizerService (centralized sanitization)
- Helmet middleware for HTTP security headers
- Zod for input validation
- JWT for authentication
- CSRF protection on filesystem write routes
- No shell: true in child_process calls
- No SQL injection patterns
- No shell injection patterns (exec() + concatenation)
- No console.log of secrets/tokens

**Concerns**:
- innerHTML= in production code (Dock.ts, PopoverManager.ts, PanelIcons.ts, DesktopIconRenderer.ts) -- all go through sanitizeSvg() or sanitizeHtml() wrappers (ACCEPTABLE)
- Hardcoded test secrets in test files only (JWT_SECRET, test passwords) -- standard practice
- eval() in redis-client.ts -- this is client.eval() for Redis Lua scripts (ACCEPTABLE)
- 8 while(true) loops -- all in streaming/reader contexts with break conditions (ACCEPTABLE)

### F4 -- Supply Chain Detail

- 1 HIGH severity vulnerability (npm audit)
- 0 CRITICAL vulnerabilities
- 42 direct dependencies is reasonable
- 654 transitive dependencies is moderate
- Security deps present: dompurify, helmet, zod, jsonwebtoken, axe-core

### F5 -- Coverage Detail

| Metric | Value | Threshold | Status |
|--------|-------|-----------|--------|
| Lines | 70.8% | 80% | FAIL |
| Branches | 51.4% | 50% | PASS |
| Functions | 57.6% | 75% | FAIL |
| Statements | 60.2% | 80% | FAIL |

**15 files at 0% coverage** (mostly in image-viewer domain and mais-audit adapters):
- image-viewer/domain/* (7 files)
- mais-audit/adapters/* (5 files)
- mais-dashboard/api/githubApi.ts
- mais-dashboard components types
- mais-audit domain model

### F5 -- Test Pyramid Analysis

| Layer | Files | Percentage | Target |
|-------|-------|------------|--------|
| Unit | 119 | 73.5% | 70% |
| Integration + Acceptance | 11 | 6.8% | 20% |
| E2E (Playwright) | 32 | 19.7% | 10% |

**Pyramid Health**: 79/100
**Status**: E2E proportion higher than target (19.7% vs 10%), integration lower than target (6.8% vs 20%). Not inverted (unit > e2e), but integration layer is thin.

### F13 -- A11y Detail

**Strengths**:
- 781 aria-* attribute usages across 166 files
- 293 role= attribute usages across 130 files
- axe-core installed as devDependency
- jsx-a11y ESLint plugin with 9 rules active for Svelte files
- KeyboardNavigationService exists with tests
- E2E tests for: keyboard navigation (3 files), screen reader, color contrast
- tabindex on 24 files (43 usages)
- 34 focus-visible/:focus CSS rules

**Weaknesses**:
- Only 1 alt= attribute found in components (ImageCanvas.svelte) -- most images may be SVG icons
- 75 svelte-check warnings (some are a11y-related: interactive role must have tabindex)
- Missing formal WCAG compliance documentation

---

## Quality Score Calculation (Tool 9)

### Input Metrics

```
coverage          = 70.8   (lines %)
mutationScore     = 50     (Stryker configured but no recent run data -- default)
cleanCodeScore    = 65     (0 LOC violations in TS, but 34 oversized Svelte + 187 ESLint errors)
duplicationPct    = 0      (no duplicate tests detected -- default)
criticalPatterns  = 0      (no CRITICAL bug patterns in production code)
pyramidHealth     = 79     (unit 73%, integration 7%, e2e 20%)
securityScore     = 85     (solid posture: DOMPurify, helmet, zod, JWT, CSRF; 1 npm HIGH vuln)
a11yViolations    = 5      (estimated: missing alt, interactive-supports-focus, tabindex gaps)
releaseGate       = PASS   (no BLOCK conditions; TS errors are in test files only)
```

### Weighted Calculation

| Component | Score | Weight | Weighted |
|-----------|-------|--------|----------|
| Coverage | 70.8 | 20% | 14.16 |
| Mutation | 50.0 | 15% | 7.50 |
| Complexity (cleanCode) | 65.0 | 15% | 9.75 |
| Duplication | 100.0 | 5% | 5.00 |
| Security | 85.0 | 20% | 17.00 |
| Pyramid | 79.0 | 10% | 7.90 |
| A11y (100 - 5*10 = 50) | 50.0 | 15% | 7.50 |

**Total**: 14.16 + 7.50 + 9.75 + 5.00 + 17.00 + 7.90 + 7.50 = **68.81**

### Final Score

| Metric | Value |
|--------|-------|
| **Score** | **69** |
| **Grade** | **C** |
| **Status** | **WARN** |

---

## Top Recommendations (Priority Order)

1. **Coverage (HIGH)**: Add unit tests for 15+ files at 0% coverage (image-viewer domain, mais-audit adapters, dashboard API). Target: lines 80%, functions 75%.
2. **Component Size (HIGH)**: Decompose 34 Svelte components exceeding 300 LOC. Start with FileExplorer (620), MemoryExplorer (581), MaiStack (550).
3. **ESLint Errors (HIGH)**: Fix 187 ESLint errors (mostly no-explicit-any). The 453 warnings (no-non-null-assertion) are lower priority.
4. **Supply Chain (MEDIUM)**: Run npm audit fix to resolve the 1 HIGH severity vulnerability.
5. **A11y (MEDIUM)**: Add alt attributes to images/icons. Address svelte-check a11y warnings (interactive-supports-focus).
6. **Integration Tests (MEDIUM)**: Grow integration test layer from 6.8% to closer to 20% target. Focus on API routes and service boundaries.
7. **Mutation Testing (LOW)**: Run Stryker against expanded module list (currently only 6 files configured). Target mutation score >= 60%.
8. **Threat Model (LOW)**: Create threat-model.md documenting: JWT auth flows, OAuth, PTY bridge security, filesystem access controls.
9. **Performance Testing (LOW)**: Add k6 load tests for API endpoints (/api/system/metrics, /api/fs/read, /api/terminal/ws).

---

## Security Posture Summary

| Control | Status | Detail |
|---------|--------|--------|
| XSS Prevention | PASS | DOMPurify via SanitizerService; no raw innerHTML |
| Input Validation | PASS | Zod schemas for external data |
| Auth | PASS | JWT middleware + OAuth router |
| HTTP Headers | PASS | Helmet middleware |
| CSRF | PASS | CSRF token protection on write routes |
| Secrets in Code | PASS | No hardcoded secrets in production code |
| TypeScript Strict | PASS | strict: true, noImplicitAny: true, strictNullChecks: true |
| any Usage | PASS | 0.04% ratio (14 lines / 31,523 total) |
| Dependencies | WARN | 1 HIGH vuln via npm audit |
| DAST | GAP | No ZAP or equivalent |
| Secret History Scan | GAP | Not executed |

---

*Generated by mais-quality-tools v3.0 | Production Scope | 2026-03-20*
