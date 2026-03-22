# MAIS+ Quality Pipeline -- PoC Scope

**Target**: `webos/` (Vite 6 + TypeScript 5.6 + Svelte 5)
**Scope**: PoC (F0, F1, F2, F5 only)
**Timestamp**: 2026-03-20T15:00:00Z
**Pipeline**: mais-quality-tools v3.0

---

## Phase Summary

| Phase | Name | Status | Delegation | Key Finding |
|-------|------|--------|------------|-------------|
| F0 | Preflight | WARN | `framework-health.js --check all --output json --strict` | Gate=BLOCK (P0:1, P1:3 findings across full framework). webos/ subproject itself builds and runs. |
| F1 | CleanCode | WARN | `mais-cleancode-enforcement` protocol (inline analysis) | 0 files exceed 650 LOC limit. 8 files have functions >125 LOC (CCN breach). `any` usage ratio: 6.3% (15/239 TS files) -- within 15% gate. |
| F2 | Security Static | PASS | `mais-security-tools` protocol (inline pattern scan) + Bug Pattern Detector (Tool 6) | 0 CRITICAL findings. 0 hardcoded credentials. 0 SQL/shell injection. 4 innerHTML usages all sanitized (sanitizeSvg/sanitizeHtml). 0 eval() on user input. 0 leaked secrets. |
| F5 | Unit Tests | PASS | `vitest run` + Pyramid Analyzer (Tool 5) + Coverage Reporter (Tool 7) | 132 test files, 1965 tests passed, 0 failed, 6 todo. Duration: 194.53s. Pyramid: unit 78% / integration 1% / e2e 20% (HEALTHY). |

---

## F0 -- Preflight Detail

- **Tool**: `node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict`
- **Result**: Gate status = BLOCK (due to P0/P1 findings at framework level)
- **Findings**: Total 461 issues (P0:1, P1:3, P2:231, P3:226)
- **Per-check**: hooks=PASS, scripts=audit, drift=check, security=check, tests=check, rules=check, cleancode=check, rules-drift=check, agent-eval=check, rsi=check
- **Note**: Framework health covers the entire MAIS+ project, not just webos/. The P0/P1 findings are framework-level (orphan scripts, unknown owners) and do not indicate webos/ source defects.
- **webos/ status**: Package compiles (vitest resolves), all 132 test suites pass.

## F1 -- CleanCode Detail

- **Tool**: CleanCode enforcement protocol (static analysis)
- **Source files scanned**: 426 (TS + JS + Svelte, excluding tests/node_modules)
- **Total LOC**: 64,632

### Gate Results

| Gate | Threshold | Result | Status |
|------|-----------|--------|--------|
| Module size | <= 650 LOC | Max: 639 (jwt-auth.ts) | PASS |
| Function size | <= 125 LOC | 8 violations (largest: CliStreamParser.ts ~327 LOC) | FAIL |
| `any` usage | <= 15% | 6.3% (15 usages in 239 TS files) | PASS |
| `@ts-ignore` | Documented | 1 instance (redis-client.ts, justified) | PASS |

### Function Size Violations (>125 LOC)

| File | Approx. Size |
|------|-------------|
| `src/apps/maistack/domain/providers/CliStreamParser.ts` | ~327 |
| `src/apps/mais-audit/domain/AuditOrchestrator.ts` | ~221 |
| `src/vfs/VirtualFileSystem.ts` | ~213 |
| `src/server/middleware/jwt-auth.ts` | ~209 |
| `src/apps/maistack/domain/chat/ChatEngine.ts` | ~180 |
| `src/server/capabilities/_shared/http.ts` | ~175 |
| `src/shell/desktop/DesktopContextMenuHandler.ts` | ~135 |
| `src/apps/text-editor/SyntaxHighlighter.ts` | ~129 |

## F2 -- Security Static Detail

- **Tool**: Bug pattern detector (Tool 6 protocol) + secrets drift scan
- **Files scanned**: 426 source files

### Pattern Results

| Pattern | Severity | Count | Status |
|---------|----------|-------|--------|
| EMPTY_CATCH | HIGH | 0 | PASS |
| HARDCODED_CRED | CRITICAL | 0 | PASS |
| SQL_INJECTION | CRITICAL | 0 | PASS |
| SHELL_INJECTION | CRITICAL | 0 | PASS |
| UNBOUND_LOOP | MEDIUM | 8 | INFO (all are SSE stream readers with break conditions) |
| CONSOLE_SECRET | HIGH | 0 | PASS |
| innerHTML (unsanitized) | CRITICAL | 0 | PASS (4 usages, all via sanitizeSvg/sanitizeHtml) |
| eval() on user input | CRITICAL | 0 | PASS (1 eval in redis-client.ts is Lua script, not user input) |
| Leaked secrets/tokens | CRITICAL | 0 | PASS (only placeholder text in input fields) |
| .env files | HIGH | 0 | PASS (none present) |

### innerHTML Inventory (all sanitized)

- `Dock.ts:404` -- sanitizeSvg()
- `PopoverManager.ts:20` -- sanitizeHtml()
- `DesktopIconRenderer.ts:131` -- sanitizeSvg()
- `PanelIcons.ts:22` -- sanitizeSvg()

## F5 -- Unit Tests Detail

- **Tool**: `vitest run` (Vitest 4.1.0)
- **Result**: 132 test files passed, 1965 tests passed, 0 failed, 6 todo
- **Duration**: 194.53s (transform 13.24s, setup 3.63s, import 27.71s, tests 110.76s)

### Test Pyramid

| Type | Count | Percentage | Target |
|------|-------|------------|--------|
| Unit | 130 | 78% | 70% |
| Integration | 2 | 1% | 20% |
| E2E | 33 | 20% | 10% |
| **Total** | **165** | **100%** | -- |

- **Pyramid status**: HEALTHY (unit% > e2e%)
- **Pyramid health score**: 62/100 (deviation from ideal: integration gap is significant)
- **Note**: Integration test coverage is thin (1% vs 20% target). E2E is overrepresented (20% vs 10% target).

### Coverage

- **Coverage data**: Not collected in this run (would require `vitest run --coverage`).
- **Status**: QT-NO-COVERAGE-DATA -- coverage percentage unavailable without explicit coverage run.
- **Note**: For PoC scope, test pass/fail is the primary gate. Coverage thresholds are evaluated at MVP+ and above.

---

## Phases NOT Executed (out of PoC scope)

| Phase | Name | Reason |
|-------|------|--------|
| F-1 | Shift-Left | Production+ only |
| F3 | Secret History | MVP+ only |
| F4 | Supply Chain | MVP+ only |
| F6 | Integration Tests | MVP+ only |
| F7-F17 | Contract/Auth/DAST/E2E/Perf/A11y/Release | Production+ only |

---

## Overall Assessment

- **PoC Gate**: PASS (with warnings)
- **Blockers**: None for PoC scope
- **Warnings**: 8 functions exceed 125 LOC limit; integration test gap
- **Strengths**: Clean security posture, all innerHTML sanitized, zero leaked secrets, 100% test pass rate (1965/1965), healthy test pyramid shape
