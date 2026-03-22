# MAIS+ Quality Pipeline -- Full Audit Report

**Target**: webos/src/ (Vite 6 + TypeScript 5.6 + Svelte 5 desktop-in-browser OS)
**Scope**: Production (F-1 through F16)
**Date**: 2026-03-20
**Pipeline**: mais-quality-tools v3.1
**Quality Score**: 57/100 [F] -- FAIL

---

## Phase Summary Table

| Phase | Name | Status | Key Finding | Action |
|-------|------|--------|-------------|--------|
| F-1 | Shift-Left (Threat Model) | WARN | No threat-model.md exists | Create threat-model.md for webos |
| F0 | Preflight (Framework Health) | FAIL | Gate BLOCK: P1 findings, 84 orphan scripts | Clean orphan scripts, resolve P1s |
| F1 | CleanCode | FAIL | Score 0/100 [D]: 14 critical, 493 high, 102 medium | Fix critical violations first |
| F2 | Security Static | WARN | 8 while(true) loops, 16 innerHTML (mostly sanitized), test creds only | Review while(true) for break conditions |
| F3 | Secret History | PASS | No real secrets in git history | No action needed |
| F4 | Supply Chain | WARN | 1 HIGH CVE (flatted prototype pollution), 42 deps | Run npm audit fix |
| F5 | Unit Tests + Coverage | FAIL | Stmts 60%, branches 67%, funcs 58% -- gates failed | Add tests for shell/, apps/ modules |
| F6 | Integration Tests | WARN | 9 integration files, thin coverage | Add integration tests for capabilities |
| F7 | Contract Testing | RUNNABILITY_GAP (GAP-H) | Pact not integrated | Future: add contract tests |
| F8 | Auth Matrix | RUNNABILITY_GAP (GAP-I) | No auth matrix protocol | Future: define auth matrix |
| F9 | DAST | RUNNABILITY_GAP (GAP-C) | ZAP not in pipeline | Future: add DAST |
| F10 | Business Logic Sec | RUNNABILITY_GAP (GAP-D) | Manual checklist needed | Future: automate biz logic checks |
| F11 | E2E Tests | WARN | 2 E2E files, config misaligned, minimal | Expand E2E suite, fix config path |
| F12 | Performance | RUNNABILITY_GAP (GAP-A) | k6 not available | Future: add perf testing |
| F13 | Accessibility (A11y) | WARN | Good ARIA (984 refs), good focus (66 files), RTL risk (205 physical props) | Migrate to CSS logical properties |
| F14 | Env Parity | RUNNABILITY_GAP (GAP-J) | No env diff tool | Future: add env parity check |
| F15 | Release Gate | FAIL | Gate BLOCK: health P0/P1 findings | Resolve health findings first |
| F16 | Post-Deploy (Smoke) | WARN | 1 smoke test file | Add smoke test runner |

**Totals**: 12 executed, 1 PASS, 6 WARN, 4 FAIL, 6 RUNNABILITY_GAP

---

## Detailed Findings

### F-1: Shift-Left (Threat Model) -- WARN

No `threat-model.md` found anywhere in the webos/ directory tree. Threat modeling is not documented. This is a best-practice gap for a project that handles OAuth tokens, WebSocket terminals, and filesystem access.

### F0: Preflight (Framework Health) -- FAIL

Executed: `node framework-health.js --check hooks,scripts,security --output json`

- **Hooks**: PASS (100% integrity, 16 hook entries across 12 events)
- **Scripts**: 272 total scripts audited. 68 ACTIVE, 84 ORPHAN, 120 INTERNAL, 2 unknown owner
- **Security**: 0 critical vulns, 0 high vulns, 3 outdated dependencies
- **Gate**: BLOCK (P1 findings present from orphan scripts count)

### F1: CleanCode Enforcement -- FAIL

Invoked via Skill tool: `mais-cleancode-enforcement` on webos/src/

- **Score**: 0/100 [D] -- BLOCK verdict
- **Files scanned**: 561
- **Findings**: 14 critical, 493 high, 102 medium, 0 low
- **Coverage gaps**: 9
- **Profiles**: typescript (primary), nodejs, express, svelte (context)
- **Report**: `.claude/Framework/reports/cleancode/2026-03-20T15-26-26-314Z__mais_quality_tools__full.json`

The critical/high count is dominated by oversized modules (>650 LOC), oversized functions (>125 LOC), high cyclomatic complexity (CCN >15), excessive nesting, and TS `any` usage ratio violations. The 0 score is because penalties saturate at 100.

### F2: Security Static Analysis -- WARN

Invoked via Skill tool: `mais-security-tools --tool=scanSecretsDrift` + Bug Pattern Detector (Tool 6)

**Secrets scan (current files)**:
- 5 test credential strings in test files only (auth-middleware.test.ts, jwt-auth.test.ts, vite-fs-plugin.test.ts, e2e workflow) -- ACCEPTABLE for test fixtures
- 1 session JSONL file with token-like pattern in maistack/sessions/ -- REVIEW recommended
- 0 AWS keys, 0 private keys, 0 API keys in source

**Bug Pattern Detector findings**:
- HARDCODED_CRED: 5 (all in test files -- acceptable)
- UNBOUND_LOOP (while(true)): 8 occurrences across streaming adapters (LLMAdapter, ClaudeCLIAdapter, OpenAICompatAdapter, AnthropicAdapter, GLMAdapter, OpenRouterAdapter, zai-proxy router, RunLauncher) -- all are SSE/stream readers with break conditions, MEDIUM severity
- innerHTML: 16 occurrences -- 8 in test setup (document.body.innerHTML=''), 4 via sanitizeSvg(), 2 via sanitizeHtml(), 2 in test assertions -- all properly handled
- SQL_INJECTION: 0
- SHELL_INJECTION: 0
- EMPTY_CATCH: 0
- CONSOLE_SECRET: 0

### F3: Secret History -- PASS

Invoked via Skill tool: `mais-security-tools --tool=scanSecretsDrift --checkHistory`

Git history scan (100 commits for webos/src/):
- 0 AWS keys, 0 GitHub tokens, 0 private keys, 0 API keys
- 2 deleted files found: token-client.ts and token-usage-example.ts (neither contained real secrets)
- No secret drift detected
- Recommendation: SCAN_CLEAN

### F4: Supply Chain -- WARN

Invoked via Skill tool: `mais-security-tools --tool=countDependencies` + `npm audit`

**Dependencies (package.json)**:
- Direct: 13 (express, helmet, jsonwebtoken, dompurify, marked, node-pty, pino, ws, zod, xterm x3, devalue)
- Dev: 29 (@playwright/test, @stryker-mutator x3, svelte, vite, vitest, typescript, eslint x3, jsdom, etc.)
- Total: 42

**npm audit**:
- 1 HIGH severity: `flatted <=3.4.1` -- Prototype Pollution via parse()
- Fix available: `npm audit fix`

### F5: Unit Tests + Coverage -- FAIL

Executed: `npx vitest run --coverage`

**Coverage (v8)**:
- Statements: 60.17% (7180 total, 4320 covered) -- GATE FAILED (threshold: 80%)
- Branches: 66.62% (2094 total, 1395 covered)
- Functions: 57.57% (1433 total, 825 covered) -- GATE FAILED (threshold: 75%)
- Files covered: 153

**Low coverage areas**:
- shell/ClockWidget.ts: 0% (untested)
- shell/MetricsWidget.ts: 0% (untested)
- shell/PanelIcons.ts: 0% (untested)
- shell/desktop/DesktopContextMenuHandler.ts: 10.2%
- shell/desktop/DesktopGridController.ts: 16.19%
- shell/AppRegistry.ts: 32.35%

**Test Pyramid (Tool 5)**:
- Total test files: 134
- Unit: 120 (89.6%) -- Target: 70%
- Integration: 9 (6.7%) -- Target: 20%
- E2E: 2 (1.5%) -- Target: 10%
- Acceptance/Chaos: 3 (2.2%)
- Pyramid health: 59/100
- Status: ICE_CREAM (excessive unit, insufficient integration/e2e)

### F6: Integration Tests -- WARN

9 integration test files found:
- token-routes-snapshot-integration.test.ts
- token-routes-audit-integration.test.ts
- queue-processor.integration.test.ts
- jwt-auth.test.ts (middleware integration)
- animation-motion-integration.test.ts
- Others collocated with server capabilities

Coverage not separately measurable. Thin for 12+ backend capability modules.

### F7-F10, F12, F14: RUNNABILITY_GAP

These phases lack tooling/framework integration:
- F7 (Contract Testing): Pact not integrated -- GAP-H
- F8 (Auth Matrix): No protocol/script -- GAP-I
- F9 (DAST): ZAP not in pipeline -- GAP-C
- F10 (Business Logic Sec): Manual checklist only -- GAP-D
- F12 (Performance): k6 skill missing -- GAP-A
- F14 (Env Parity): environment-diff.js missing -- GAP-J

### F11: E2E Tests -- WARN

Invoked via Skill tool: `mais-playwright`

- Playwright config: `webos/playwright.config.ts` (testDir: `./e2e`, baseURL: localhost:5173)
- E2E test files: 2
  - `src/__tests__/e2e/example-dashboard-workflow.test.ts` (Playwright @playwright/test)
  - `src/apps/maistack/e2e/maistack.spec.ts` (Playwright spec)
- Config misalignment: `testDir: './e2e'` but tests live in `src/__tests__/e2e/`
- Cannot execute without dev server running (RUNNABILITY constraint)
- Coverage: minimal for a 10-app project

### F13: Accessibility (A11y) -- WARN

Invoked via Skill tool: `mais-ui-a11y-tools`

**Contrast Check**:
- Design tokens include WCAG AA fixes (--os-text-primary, --os-text-secondary with increased opacity)
- axe-core installed as devDependency
- Dedicated sanitizer-config acceptance test exists

**Focus Visible**:
- 66 files contain :focus / :focus-visible / :focus-within styles -- GOOD coverage
- Components have keyboard-accessible patterns

**RTL Issue Detection**:
- ~205 physical direction properties across 55+ files:
  - margin-left/right, padding-left/right: 30 occurrences
  - text-align: left/right, float: left/right: 61 occurrences
  - left/right positioning: 114 occurrences
- Recommendation: RTL_REFACTOR_REQUIRED

**ARIA/Role Usage**:
- 984 aria-/role= occurrences across 171 files -- GOOD semantic HTML usage

### F15: Release Gate -- FAIL

Executed: `node release-gate.js --profile production --output json --no-write`

- **Gate**: BLOCK
- **Finding**: HEALTH-GATE-BLOCK (CRITICAL) -- Framework health gate is BLOCK (P0/P1 findings)
- **Policy**: PASS
- **README managed**: true
- **Evidence complete**: true

### F16: Post-Deploy (Smoke) -- WARN

- 1 smoke test file: `mais-dashboard/__tests__/dashboard-smoke.test.ts`
- No dedicated smoke runner script for post-deploy validation
- Minimal smoke coverage

---

## Quality Score Calculation (Tool 9)

| Metric | Raw Value | Score (0-100) | Weight | Contribution |
|--------|-----------|---------------|--------|--------------|
| Coverage | 60.17% | 60.17 | 20% | 12.03 |
| Mutation | N/A (default) | 50 | 15% | 7.50 |
| Complexity (CleanCode) | 0/100 | 0 | 15% | 0.00 |
| Duplication | 0% | 100 | 5% | 5.00 |
| Security | 80/100 | 80 | 20% | 16.00 |
| Pyramid Health | 59/100 | 59 | 10% | 5.90 |
| A11y | 3 violation areas | 70 | 15% | 10.50 |
| **Total** | | | **100%** | **56.93** |

**Final Score**: 57/100 (rounded) -- Grade **F** -- Status **FAIL**
Release Gate BLOCK cap (59) not applied as score already below cap.

---

## Top 10 Recommendations (Priority Order)

1. **P0**: Fix CleanCode critical findings (14 critical) -- oversized modules, TS any usage
2. **P0**: Increase test coverage to gates (lines 80%, functions 75%) -- focus on shell/ and apps/
3. **P1**: Run `npm audit fix` to resolve flatted CVE
4. **P1**: Clean 84 orphan scripts to resolve framework health P1
5. **P1**: Add integration tests for server capabilities (12+ modules underserved)
6. **P2**: Expand E2E test suite (2 files insufficient; align playwright.config.ts testDir)
7. **P2**: Migrate ~205 physical CSS direction properties to CSS logical properties for RTL readiness
8. **P2**: Create threat-model.md documenting OAuth, PTY, filesystem, WebSocket attack surfaces
9. **P3**: Integrate Pact or equivalent for API contract testing
10. **P3**: Create dedicated smoke test runner for post-deploy validation

---

## Evidence

| Phase | Command / Skill | CWD | Exit |
|-------|-----------------|-----|------|
| F0 | `node framework-health.js --check hooks,scripts,security --output json` | M.A.I.S/ | 0 (BLOCK) |
| F1 | Skill: `mais-cleancode-enforcement` args: webos/src/ | M.A.I.S/ | 1 (BLOCK) |
| F2 | Skill: `mais-security-tools --tool=scanSecretsDrift` + Grep patterns | M.A.I.S/ | 0 |
| F3 | Skill: `mais-security-tools --tool=scanSecretsDrift --checkHistory` + git log -S | M.A.I.S/ | 0 |
| F4 | Skill: `mais-security-tools --tool=countDependencies` + `npm audit` | webos/ | 0 |
| F5 | `npx vitest run --coverage` | webos/ | 1 (gates failed) |
| F11 | Skill: `mais-playwright` -- file/config analysis | M.A.I.S/ | N/A |
| F13 | Skill: `mais-ui-a11y-tools` -- Grep-based analysis | M.A.I.S/ | N/A |
| F15 | `node release-gate.js --profile production --output json --no-write` | M.A.I.S/ | 0 (BLOCK) |

---

*mais-quality-tools v3.1 | Production Pipeline | 2026-03-20*
