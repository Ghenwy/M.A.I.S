# MAIS Quality Tools Audit Summary - webos/ (PoC Scope)

**Skill**: mais-quality-tools v2.1 (old)
**Target**: webos/ (Vite 6 + TypeScript 5.6 + Svelte 5)
**Date**: 2026-03-20
**Scope requested**: PoC (preflight, cleancode, security static scan, unit test coverage)

---

## Skill Capability vs Request Mapping

The user requested 4 capabilities. The old skill (9 tools) maps as follows:

| Requested | Old Skill Tool | Available? | Executed? |
|-----------|---------------|------------|-----------|
| Preflight | (none) | NO | N/A |
| CleanCode | (none -- no CCN/LOC scanner) | NO | N/A |
| Security static scan | Tool 6 - Bug Pattern Detector | YES | YES |
| Unit test coverage | Tool 7 - Coverage Reporter | PARTIAL | YES (degraded) |

**Additional tools executed for completeness**:
- Tool 5 - Pyramid Analyzer (test structure health)
- Tool 9 - Quality Score (aggregate)

---

## Tool 5 - Pyramid Analyzer

| Metric | Value |
|--------|-------|
| Total test files | 167 |
| Unit tests | 126 (75%) |
| Integration tests | 6 (3%) |
| E2E tests | 35 (20%) |
| Target | 70% / 20% / 10% |
| Pyramid health | 68/100 |
| Status | ICE_CREAM |
| Gate | WARN |

**Finding**: Integration tests are severely under-represented (3% vs 20% target). E2E tests are over-weighted (20% vs 10% target). Unit test ratio is close to target (75% vs 70%).

---

## Tool 6 - Bug Pattern Detector (Security Static Scan)

| Pattern | Severity | Count |
|---------|----------|-------|
| EMPTY_CATCH | HIGH | 0 |
| HARDCODED_CRED | CRITICAL | 0 |
| SQL_INJECTION | CRITICAL | 0 |
| SHELL_INJECTION | CRITICAL | 0 |
| UNBOUND_LOOP | MEDIUM | 8 |
| CONSOLE_SECRET | HIGH | 0 |
| NULL_CHECK | MEDIUM | 0 |

**Total findings**: 8 (0 CRITICAL, 0 HIGH, 8 MEDIUM)
**Gate**: PASS (no CRITICAL findings)

**UNBOUND_LOOP details** (all are SSE/streaming read loops -- expected pattern):

| File | Line |
|------|------|
| src/apps/maistack/providers/OpenRouterAdapter.ts | 109 |
| src/apps/maistack/providers/GLMAdapter.ts | 108 |
| src/apps/maistack/providers/AnthropicAdapter.ts | 90 |
| src/apps/maistack/providers/OpenAICompatAdapter.ts | 106 |
| src/apps/maistack/providers/ClaudeCLIAdapter.ts | 148 |
| src/apps/maistack/domain/run/RunLauncher.ts | 106 |
| src/apps/mais-audit/adapters/LLMAdapter.ts | 126 |
| src/server/capabilities/zai-proxy/router.ts | 98 |

**Note**: All 8 findings are while(true) loops in streaming/SSE reader functions. This is the standard pattern for reading from ReadableStream. These are false positives in context -- the loops break on stream completion. The old skill regex-based detection cannot distinguish this.

---

## Tool 7 - Coverage Reporter

**Status**: QT-NO-COVERAGE-DATA (partial)

The old skill expects Istanbul coverage-summary.json. The webos/ project uses V8 coverage provider and only has coverage-final.json. Data was manually extracted from the V8 format.

| Metric | Value | Threshold | Gate |
|--------|-------|-----------|------|
| Statements (lines) | 60.17% | 80% | FAIL |
| Branches | 51.37% | 50% | PASS |
| Functions | 57.57% | 75% | FAIL |
| Overall (avg) | 56% | 80% | FAIL |

**153 files** in coverage report. **78 files** below 80% threshold.

**Zero-coverage files (0%)**: 20+ files including:
- image-viewer/domain/* (7 files)
- mais-audit/adapters/* (5 files)
- mais-dashboard/domain/* and api/* (8+ files)

**Gate**: FAIL (overall 56% < 80% threshold)

---

## Tool 9 - Quality Score (Aggregate)

| Dimension | Score | Weight | Weighted |
|-----------|-------|--------|----------|
| Coverage | 60.17 | 25% | 15.04 |
| Mutation | 50* | 20% | 10.00 |
| Complexity | 90* | 15% | 13.50 |
| Duplication | 100* | 10% | 10.00 |
| Security | 100 | 15% | 15.00 |
| Pyramid | 68 | 15% | 10.20 |
| **TOTAL** | **74** | 100% | **73.74** |

*Asterisk = default value (tool not run or no data available)*

| Result | Value |
|--------|-------|
| Score | 74/100 |
| Grade | C |
| Status | WARN |

---

## Gap Analysis: What the Old Skill Could NOT Do

The user requested 4 capabilities for PoC scope. The old skill has significant gaps:

### 1. Preflight -- NOT AVAILABLE
The old skill has zero preflight capability. No build check, no lint, no TypeScript compilation check, no dependency audit. The user would need to run these manually:
- npx tsc --noEmit (TypeScript check)
- npx eslint . (lint)
- npx vite build (build check)
- npm audit (dependency audit)

### 2. CleanCode -- NOT AVAILABLE
The old skill has no cyclomatic complexity scanner, no LOC counter, no nesting depth analyzer. Tool 9 uses a default avgComplexity=5 when no data is provided, which inflates the quality score. The MAIS+ framework requires CCN<=15, function<=125 LOC, module<=650 LOC, nesting<=5 -- none of these can be verified with the old skill.

### 3. Security Static Scan -- AVAILABLE (Tool 6)
Works but is limited to 7 regex patterns. No AST-based analysis, no dependency vulnerability scan, no secret detection beyond simple assignment patterns. The while(true) false positives in streaming code demonstrate the regex-only limitation.

### 4. Unit Test Coverage -- PARTIALLY AVAILABLE (Tool 7)
Works only with Istanbul coverage-summary.json format. The webos/ project uses V8 provider, producing coverage-final.json. Data extraction required manual workaround outside the skill contract. No support for vitest-native formats.

---

## Gate Summary

| Tool | Gate | Result |
|------|------|--------|
| Pyramid (Tool 5) | Health >= 70 | WARN (68) |
| Security (Tool 6) | 0 CRITICAL | PASS |
| Coverage (Tool 7) | >= 80% overall | FAIL (56%) |
| Quality Score (Tool 9) | >= 80 PASS / >= 60 WARN | WARN (74) |

**Overall Gate**: WARN (1 FAIL, 2 WARN, 1 PASS)

---

## Next Steps (per skill workflow step 6)

1. **Coverage FAIL**: Add unit tests for 78 files below 80%. Priority: 20+ zero-coverage files.
2. **Pyramid WARN**: Add integration tests (currently 3% vs 20% target). Convert some E2E to integration.
3. **Run Stryker**: Mutation score is defaulted to 50. Real measurement needed: npx stryker run.
4. **CleanCode gap**: Use a separate tool (e.g., mais-cleancode-enforcement) to measure CCN, LOC, nesting.
5. **Preflight gap**: Run npx tsc --noEmit && npx vite build manually for build validation.
