# Plan: MAIS Audit App -- Full Remediation (ATDD + Hexagonal)

## Context

Exhaustive audit of `webos/src/apps/mais-audit/` revealed 28 features evaluated, 31 remediation items.
App uses Hexagonal Architecture (Ports + Adapters) with Svelte 5 runes. All fixes MUST maintain hexagonal boundaries.

**Methodology**: ATDD (Acceptance Test-Driven Development) -- Red-Green-Refactor for every fix.
**Architecture**: Hexagonal (Ports + Adapters) -- domain logic isolated from infrastructure.
**Branch**: feature/MaiStack | **Target**: master

---

## Dependency Graph

```
Phase 1 (P0) -----> Phase 2 (P1) [P0 must pass before P1 starts]
Phase 2 (P1) -----> Phase 3 (P2) [P1 must pass before P2 starts]
Phase 3 (P2) -----> Phase 4 (P3) [P2 must pass before P3 starts]
```

Cross-phase: CSRF fixes (P1) depend on P0 backend fix (activeRuns). Design tokens (P2) independent.

---

## ATDD Protocol (applies to ALL items)

```
1. RED:    Write acceptance test capturing expected behavior. Test MUST FAIL.
2. GREEN:  Implement minimum fix to make test pass. No over-engineering.
3. REFACTOR: Clean up while keeping tests green. Apply hexagonal boundaries.
4. VERIFY: Run full test suite. Evidence: command + output + pass/fail.
```

Test location: `webos/src/apps/mais-audit/__tests__/acceptance/`
Unit tests: `webos/src/apps/mais-audit/__tests__/unit/`

---

## PHASE 1: P0 Critical (3 items) -- Parallel Masters

### P0-1: process.cwd() crashes in browser

**Files**: `domain/AuditOrchestrator.ts:256`, `adapters/LLMAdapter.ts:78`
**Bug**: `process.cwd()` is Node.js API. Crashes in browser context.
**Hexagonal**: Domain layer (AuditOrchestrator) must NOT depend on Node.js APIs.

**ATDD Cycle**:
- RED: Test that runAudit() with scope { paths: ['webos/src'] } does NOT throw ReferenceError
- RED: Test that LLMAdapter.analyzeGaps() uses scope.paths[0] as projectRoot, never process.cwd()
- GREEN: Replace process.cwd() with scope-derived path or configurable default
- REFACTOR: Extract path resolution to a pure function in domain/

**Acceptance Criteria**:
- [ ] No process.cwd() in any file under mais-audit/domain/ or mais-audit/adapters/
- [ ] AuditOrchestrator.runAudit() works with browser-safe path resolution
- [ ] LLMAdapter uses injected projectRoot, not process.cwd()
- [ ] Tests pass (RED confirmed, then GREEN)

**Owner**: mais_front_master (domain + adapter layer, browser context)

---

### P0-2: activeRuns undeclared in vite-audit-plugin.ts

**File**: `webos/src/server/vite-audit-plugin.ts:174`
**Bug**: `activeRuns.get(message.runId)` -- activeRuns is NEVER declared. Runtime crash on WS message.

**ATDD Cycle**:
- RED: Test that WS subscribe message with runId does NOT throw ReferenceError
- RED: Test that activeRuns stores and retrieves run progress correctly
- GREEN: Declare `const activeRuns = new Map<string, { progress: any }>()` at module scope
- REFACTOR: Type the Map properly, wire with POST /api/audit/run to populate runs

**Acceptance Criteria**:
- [ ] activeRuns declared as typed Map at module scope
- [ ] WS subscribe handler retrieves run progress without error
- [ ] POST /api/audit/run populates activeRuns entry
- [ ] Tests pass

**Owner**: mais_back_master (server-side Vite plugin)

---

### P0-3: RemediationPanel buttons without handlers

**File**: `components/RemediationPanel.svelte:155-160`
**Bug**: "Apply Fix" and "Defer" buttons have NO onclick handlers. Dead UI.

**ATDD Cycle**:
- RED: Test that clicking "Apply Fix" dispatches a remediation action event
- RED: Test that clicking "Defer" marks recommendation as deferred in state
- GREEN: Add onclick handlers that dispatch through orchestrator or emit bus events
- REFACTOR: Wire handlers through proper hexagonal port (StoragePort for persistence)

**Acceptance Criteria**:
- [ ] "Apply Fix" button has onclick that triggers fix application flow
- [ ] "Defer" button has onclick that marks item as deferred + persists via StoragePort
- [ ] Visual feedback on click (loading state or status change)
- [ ] Tests pass

**Owner**: mais_front_master (Svelte component + domain interaction)

---

## PHASE 2: P1 High (8 items) -- After P0 validated

### P1-1 through P1-4: CSRF bypass fixes

**Files**:
- components/ScheduleConfig.svelte:46,68 -- raw fetch() for GET and PATCH
- components/TokenPanel.svelte:46-48,79 -- raw fetch() for GET and POST
- components/CleanCodePanel.svelte:61-63 -- raw fetch() for GET
- adapters/StorageAdapter.ts:155 -- raw fetch() mixed with fetchWithCsrf

**Bug**: CLAUDE.md mandates fetchWithCsrf for ALL outbound calls. 4 locations bypass CSRF protection.

**ATDD Cycle** (per file):
- RED: Test that all fetch calls use fetchWithCsrf import
- GREEN: Replace fetch() with fetchWithCsrf() + add import
- REFACTOR: Verify CSRF token header present in request

**Acceptance Criteria**:
- [ ] Zero raw fetch() calls in mais-audit components (grep verification)
- [ ] All write endpoints (POST, PATCH) use fetchWithCsrf
- [ ] GET endpoints through adapters use fetchWithCsrf
- [ ] Tests pass

**Owner**: mais_security_master (CSRF audit) + mais_front_master (implementation)

---

### P1-5: POST /api/audit/scheduler/run-now endpoint

**File**: webos/src/server/vite-audit-plugin.ts
**Bug**: SchedulerAdapter.runNow() calls POST /api/audit/scheduler/run-now but endpoint does NOT exist.

**ATDD Cycle**:
- RED: Test POST /api/audit/scheduler/run-now returns 200 and triggers audit run
- GREEN: Implement endpoint in vite-audit-plugin.ts that creates audit run in activeRuns
- REFACTOR: Wire with orchestrator to actually execute audit phases

**Acceptance Criteria**:
- [ ] POST /api/audit/scheduler/run-now exists and returns audit runId
- [ ] Endpoint triggers real audit run (or staged stub with clear TODO)
- [ ] SchedulerAdapter.runNow() connects to working endpoint
- [ ] Tests pass

**Owner**: mais_back_master

---

### P1-6: Quality Tools stub replacement

**File**: components/QualityPanel.svelte:39
**Bug**: Quality tool invocation sends echo [tool] instead of real command.

**ATDD Cycle**:
- RED: Test that invokeQualityTool('vitest') sends real vitest command
- GREEN: Replace echo stub with actual tool commands via QualityAdapter port
- REFACTOR: Route through QualityPort for hexagonal compliance

**Owner**: mais_front_master

---

### P1-7: TokenAdapter division-by-zero guard

**File**: adapters/TokenAdapter.ts
**Bug**: cascadeScore = (recent/total) * 100. When total=0, NaN propagates.

**ATDD Cycle**:
- RED: Test that TokenAdapter returns valid score when total=0
- GREEN: Add guard: cascadeScore = total > 0 ? (recent/total) * 100 : 0
- REFACTOR: Add similar guards for all division operations

**Owner**: mais_front_master

---

### P1-8: Zod schema tightening

**File**: domain/types.ts -- GapAnalysisSchema
**Bug**: ALL fields optional with .default(). Empty LLM response passes validation.

**ATDD Cycle**:
- RED: Test that empty LLM response fails Zod validation
- GREEN: Make critical fields required (findings, recommendations, overallAssessment)
- REFACTOR: Add .min(1) for arrays, meaningful defaults only where justified

**Owner**: mais_front_master

---

## PHASE 3: P2 Medium (9 items) -- After P1 validated

### P2-1: Scheduling mechanism (nextRun/lastRun always null) -- mais_back_master
### P2-2: Dead code removal -- SkillPort interface (~25 LOC) -- mais_front_master + mais_tech_excell
### P2-3: Dead code removal -- WebSocketAdapter orphan (~312 LOC) -- mais_front_master + mais_tech_excell
### P2-4: Adapter bypass refactor (CleanCodePanel, TokenPanel direct endpoint calls) -- mais_front_master
### P2-5: LLM error surfacing to UI -- mais_front_master
### P2-6: Design tokens -- hardcoded colors to CSS variables -- mais_styles_master + mais_front_master
### P2-7: Orphaned endpoints wiring (POST /api/audit/run, GET /api/audit/report/:runId) -- mais_back_master
### P2-8: ScheduleConfig setTimeout memory leak -- mais_front_master
### P2-9: WebSocketAdapter injection or removal decision (depends on P2-3) -- mais_front_master

---

## PHASE 4: P3 Low (11 items) -- After P2 validated

### P3-1: Comprehensive acceptance test suite -- mais_qa_master
### P3-2: A11y audit (keyboard, ARIA, contrast) -- mais_front_master
### P3-3: Memory leak audit (intervals, listeners, subscriptions) -- mais_front_master
### P3-4: Error boundary per panel -- mais_front_master
### P3-5: Loading states audit -- mais_front_master
### P3-6: Empty state handling -- mais_front_master
### P3-7: TokenAdapter hardcoded zeros -- mais_front_master
### P3-8: Test false confidence audit -- mais_qa_master
### P3-9: Bundle size verification -- mais_front_master
### P3-10: Responsive design validation -- mais_front_master
### P3-11: Documentation update (CLAUDE.md sync) -- mais_ops_docs_master

---

## Master Routing Summary

| Master | Phase 1 (P0) | Phase 2 (P1) | Phase 3 (P2) | Phase 4 (P3) |
|--------|-------------|-------------|-------------|-------------|
| mais_back_master | P0-2 | P1-5 | P2-1, P2-7 | -- |
| mais_front_master | P0-1, P0-3 | P1-6, P1-7, P1-8 | P2-2 to P2-5, P2-8, P2-9 | P3-2 to P3-7, P3-9-10 |
| mais_security_master | -- | P1-1 to P1-4 | -- | -- |
| mais_qa_master | Review | Review | Review | P3-1, P3-8 |
| mais_tech_excell | -- | -- | P2-2, P2-3 | -- |
| mais_styles_master | -- | -- | P2-6 | -- |
| mais_ops_docs_master | -- | -- | -- | P3-11 |

---

## CDIS = 7.2 (all affected Masters review)

## Rollback: each phase is a commit group. git revert per phase or per fix.

## Constraints: Hexagonal, ATDD, Svelte 5 runes, fetchWithCsrf, TS strict, ASCII 7-bit, Conventional Commits.

---
*MAIS+ Framework v10.3.2 | Plan: MAIS Audit Remediation | Created: 2026-03-23*
