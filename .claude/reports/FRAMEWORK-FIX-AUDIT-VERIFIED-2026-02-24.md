# MAIS+ Framework - Fix Audit Report (Reality-Based)

**Date**: 2026-02-24  
**Auditor**: Codex (GPT-5) + direct runtime checks  
**Scope**: Re-validation of 22 planned fixes + integration health  
**Method**: File inspection + script execution + test runner evidence

---

## 1) Executive Summary

This document replaces prior optimistic conclusions with an evidence-first status.

| Status | Count | IDs |
|---|---:|---|
| COMPLETED | 8 | F-001, F-004, F-005, F-006, F-008, F-013, F-014, F-015 |
| PARTIAL | 9 | F-002, F-003, F-007, F-009, F-016, F-018, F-019, F-021, F-022 |
| NOT DONE | 5 | F-010, F-011, F-012, F-017, F-020 |
| TOTAL | 22 | F-001..F-022 |

**Overall compliance (real)**: 36% completed / 41% partial / 23% not done.

---

## 2) Critical Reality Checks (runtime evidence)

### 2.1 Global health
- `node .claude/core/scripts/setup/mais-start.js` -> `Status: READY` (initializer works).
- `node .claude/core/test/runner.js --all` -> **25 suites: 24 pass, 1 fail (critical)**.
- Failing critical suite: **Preflight Scripts** (2 failing tests).

### 2.2 Pipeline execution reality
- Existing pipeline contexts are still idle with no progress:
  - `.claude/Framework/commands/mais_dev_team/PIPE-TEST-*/pipeline_context.json`
  - `completed_steps: 0`
  - `current_step: IDLE`
- `pipeline_output_path` remains template-like in contexts instead of real generated path.

### 2.3 Contract mismatches detected
- `phase-checkpoint.js` CLI requires `--pipeline-id`, but plan creator docs call with `--project-id`.
- `progress-init.js` advertises auto/ensure detection logic but CLI switch does not execute these branches.

### 2.4 Filesystem safety bug (cross-cutting)
- Multiple scripts resolve `PROJECT_ROOT` one level above repo (`C:\Proyectos`), not repo root (`C:\Proyectos\Mais+Framework`).
- This causes writes outside repository boundaries under `C:\Proyectos\.claude\...`.

---

## 3) Verified Status by Finding

| ID | Current State | Why |
|---|---|---|
| F-001 | COMPLETED | Dependencies in `package.json` and `ensureNpmDependencies()` wired in `mais-start.js`. |
| F-002 | PARTIAL | Spec says dynamic minimum, but hardcoded `35` still appears in executor contract text and behavior assumptions. |
| F-003 | PARTIAL | `FIXER-*` codes are in command spec, not fully centralized in shared errors catalog. |
| F-004 | COMPLETED | ATDD includes output compatibility bridge check (executor compatibility). |
| F-005 | COMPLETED | ATDD F0 includes `spec-validator` + PRD->Plan compatibility check. |
| F-006 | COMPLETED | Version consistency (`v1.3`) fixed in plan creator doc header/footer. |
| F-007 | PARTIAL | `--plan_mode` documented but not consistently propagated to invocation flow. |
| F-008 | COMPLETED | Template path resolver in preflight is corrected (`core/templates/...`). |
| F-009 | PARTIAL | HR-002/HR-003 present; HR-001 missing/inconsistent across sources. |
| F-010 | NOT DONE | Checkpoint loop not integrated as real end-to-end orchestrated execution path. |
| F-011 | NOT DONE | ES modules/file:// contradiction remains unresolved at generated-output enforcement level. |
| F-012 | NOT DONE | `state-bridge.js` exists, but execution path integration is incomplete. |
| F-013 | COMPLETED | Hook now degrades gracefully; dependency chain works when deps installed. |
| F-014 | COMPLETED | `constraint-validator.js` implemented and integrated in PRD flow. |
| F-015 | COMPLETED | PRD auto-detect + `PLAN-NO-INPUT` guard implemented in plan creator contract. |
| F-016 | PARTIAL | TOON optimization documented; still not consistently enforced by executable flow. |
| F-017 | NOT DONE | Plan performance issue remains unresolved at runtime architecture level. |
| F-018 | PARTIAL | Progress artifact path exists; evidence artifact generation/integration is incomplete. |
| F-019 | PARTIAL | RUNNABILITY_GAP is documented; not fully guaranteed by executable verification flow. |
| F-020 | NOT DONE | CSP correctness is documented in spec; not enforced robustly in generated-output pipeline. |
| F-021 | PARTIAL | Analyst spec has ES module CORS rule; script-level analyzer integration is incomplete. |
| F-022 | PARTIAL | Auto-reentry decision exists; autonomous loop closure across full fixer lifecycle not fully closed. |

---

## 4) Additional Systemic Findings (not covered cleanly by the 22)

These are root blockers and must be treated as P0:

| New ID | Severity | Description |
|---|---|---|
| S-001 | CRITICAL | Project root resolution drift causes writes outside repo. |
| S-002 | HIGH | CLI contract mismatch between docs and scripts (`--project-id` vs `--pipeline-id`). |
| S-003 | HIGH | Critical test suite still failing (`Preflight Scripts`). |
| S-004 | HIGH | Dual-orchestrator ambiguity (`script_dev_team/*` vs `phase-checkpoint`) without one canonical runtime path. |

---

## 5) Best Correction Strategy for THIS Project

### Recommended option: **Single deterministic script-first runtime**

Use Node scripts as the only execution authority for pipeline state transitions and artifact writes.  
Keep command markdown as contract docs, but do not rely on narrative-only execution semantics.

Why this is best here:
- The repo already has robust script ecosystem (`script_dev_team`, `script_executor`, `script_fixer`).
- It directly addresses fork/simulation drift and artifact non-persistence.
- It is testable in CI, unlike ambiguous text-only command behavior.

---

## 6) Perfect Roadmap to Close All Remaining Work

## Phase P0 - Stabilize Runtime Foundations (must pass before anything else)

**Goal**: stop unsafe writes and align CLI contracts.

### P0.1 Fix project root resolution everywhere
- Create shared utility: `.claude/core/scripts/shared/project-root.js`.
- Resolve root by marker (`.claude/CLAUDE.md` or `.git`) from `process.cwd()` upward.
- Replace custom `PROJECT_ROOT = path.resolve(__dirname, ...)` in:
  - `script_executor/progress-init.js`
  - `script_executor/plan-marker.js`
  - `script_executor/plan-resolver.js`
  - `script_executor/snapshot-creator.js`
  - `script_fixer/fix-metrics.js`
  - `script_fixer/analysis-resolver.js`
  - `script_fixer/fix-id-generator.js`
  - `script_fixer/findings-filter.js`

### P0.2 Fix CLI contract mismatch
- Decide canonical arg style for checkpoint utility.
- Option A (recommended): keep `--pipeline-id` and update docs.
- Option B: add `--project-id` alias for backwards compatibility.
- Update `mais_plan_creator.md` checkpoint calls to match actual CLI.

### P0.3 Gate
- No script may write outside repo root.
- Add test asserting output paths start with repo root.

**DoD P0**:
- All writes happen under `C:\Proyectos\Mais+Framework\...`
- `phase-checkpoint` calls in docs and runtime use same args.
- CI includes root-path safety tests.

---

## Phase P1 - Make Pipeline Execution Real (F-010, F-012, F-017, F-018)

**Goal**: D0->D6 runs for real with persistent artifacts.

### P1.1 Choose one orchestrator (mandatory)
- Canonical runtime: `script_dev_team` pipeline scripts.
- `phase-checkpoint.js` used as helper only, not second orchestrator.
- Remove ambiguity from docs: explicit ownership of each state mutation.

### P1.2 Integrate missing artifact contract
- Ensure executor always emits:
  - `progress_executor.json`
  - `execution.log`
  - `evidence.json` (or explicitly deprecate and replace contract)
  - snapshot files when checkpoints run

### P1.3 Fix `progress-init` CLI behavior
- Implement explicit `ensure` and `detect` switch cases.
- Align help text with actual command behavior.

### P1.4 Gate
- Run pipeline smoke:
  - init -> prd -> plan -> exec -> analyst -> fixer -> verify
- Verify each step writes required files under `.claude/Framework/commands/...`

**DoD P1**:
- At least one real pipeline run with `completed_steps > 0` and valid step transitions.
- No IDLE-only pipeline contexts after run.

---

## Phase P2 - Correct output quality and honesty (F-011, F-019, F-020, F-021, F-022)

**Goal**: avoid false positives and enforce verifiable constraints.

### P2.1 Enforce web constraint checks in executable layer
- Add runtime validator script (not doc-only) for:
  - `type="module"` + `file://` incompatibility
  - CSP/font source mismatch
- Integrate validator into executor verification and analyst pipeline.

### P2.2 RUNNABILITY_GAP as hard contract
- If browser-based verification cannot run, must emit GAP status and block PASS state.
- Wire this in script layer, not only markdown spec.

### P2.3 Fixer loop closure
- `fix-metrics --auto-reentry` decision must trigger actual next-run orchestration when blockers remain.
- Add bounded loop + safety cap with clear terminal conditions.

### P2.4 Gate
- Regression scenario with known ES module/file:// conflict must be detected and reported as blocker.

**DoD P2**:
- No command can report full success while required checks are unverifiable.
- Analyst/executor/fixer outputs agree on blocker state.

---

## Phase P3 - Contract cleanup and consistency (F-002, F-003, F-007, F-009, F-016)

**Goal**: remove drift between docs, scripts, templates, and errors.

### P3.1 Dynamic minimum subphases end-to-end
- Replace hardcoded `35` with scope-aware computed threshold consistently.

### P3.2 Centralize error codes
- Move/align `FIXER-*` into shared errors template.
- Ensure command specs reference shared source, not local divergent lists.

### P3.3 Plan mode propagation
- Ensure `--plan_mode` is parsed and passed in runtime invocation path.

### P3.4 HR rule completeness
- Add/align missing HR-001 definition and references in authoritative docs.

### P3.5 TOON enforcement
- Ensure TOON flow is executable and not doc-only.
- Add tests for `.json` + `.toon` output freshness and fallback.

**DoD P3**:
- One source of truth for errors.
- One source of truth for thresholds.
- Plan mode behavior validated by tests.

---

## 7) Validation Plan (must be executed after each phase)

### Mandatory commands
```bash
node .claude/core/scripts/setup/mais-start.js
node .claude/core/test/runner.js --all
node .claude/core/scripts/script_dev_team/pipeline-init.js --init --project-name "audit-e2e" --scope MVP --user-prompt "test prompt" --output json
```

### Mandatory checks
- All produced paths are inside repo.
- No missing required artifacts for each pipeline step.
- No critical suite failures.

### Release gate
- Do not mark fix program complete until:
  - all P0/P1 items pass
  - test runner reports 0 failed critical suites
  - one full D0->D6 run has verifiable artifacts

---

## 8) Proposed Execution Order and ETA

| Phase | Priority | Effort |
|---|---|---|
| P0 | NOW | 3-5h |
| P1 | NOW | 5-8h |
| P2 | SOON | 4-6h |
| P3 | SOON | 3-5h |
| Total |  | 15-24h |

---

## 9) Final Conclusion

The project has meaningful progress but is **not yet in a fully corrected state**.  
The fastest safe path is to finish P0 and P1 first using a script-first deterministic runtime, then close quality and governance drift in P2/P3.

This roadmap is designed to be directly executable, testable, and auditable.

---

*Audit version: reality-based correction plan*  
*File owner: framework maintenance*  
*Next update trigger: after P0 gate completion*
