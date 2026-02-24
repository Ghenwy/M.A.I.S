# MASTER FIX PLAN - MAIS+ Framework v10.1.0

**Date**: 2026-02-24
**Status**: ACTIVE
**Scope**: Complete fix of all 22 original findings + 4 systemic issues
**Total Items**: 26 (8 completed / 18 pending)
**Estimated Effort**: 15-24h

---

## Executive Summary

| Category | Count | Items |
|----------|-------|-------|
| COMPLETED | 8 | F-001, F-004, F-005, F-006, F-008, F-013, F-014, F-015 |
| PARTIAL (need completion) | 9 | F-002, F-003, F-007, F-009, F-016, F-018, F-019, F-021, F-022 |
| NOT DONE | 5 | F-010, F-011, F-012, F-017, F-020 |
| NEW CRITICAL | 4 | S-001, S-002, S-003, S-004 |

**Current Compliance**: 36% completed / 41% partial / 23% not done
**Target**: 100% completed with runtime verification

---

## PHASE P0 - STABILIZE RUNTIME FOUNDATIONS (CRITICAL)

**Priority**: NOW | **Effort**: 3-5h | **Blocker**: YES

**Goal**: Stop unsafe writes, align CLI contracts, fix failing tests

---

### P0.1 - S-001: Fix Project Root Resolution (CRITICAL)

**Problem**: Multiple scripts resolve `PROJECT_ROOT` incorrectly, causing writes outside repo boundaries (`C:\Proyectos\.claude\...` instead of `C:\Proyectos\Mais+Framework\.claude\...`)

**Solution**: Create centralized `project-root.js` utility

**Actions**:

1. **CREATE** `.claude/core/scripts/shared/project-root.js`
```javascript
// project-root.js - Canonical project root resolver
// Finds repo root by marker files (.claude/CLAUDE.md or .git)
// Usage: const { getProjectRoot, getFrameworkRoot } = require('./project-root');

const fs = require('fs');
const path = require('path');

let cachedRoot = null;
let cachedFramework = null;

function findRoot(startDir) {
  let current = startDir || process.cwd();
  const markers = ['.claude/CLAUDE.md', '.git'];

  while (current !== path.parse(current).root) {
    for (const marker of markers) {
      if (fs.existsSync(path.join(current, marker))) {
        return current;
      }
    }
    current = path.dirname(current);
  }
  throw new Error('PROJECT_ROOT_NOT_FOUND: Could not locate repository root');
}

function getProjectRoot() {
  if (!cachedRoot) {
    cachedRoot = findRoot(__dirname);
  }
  return cachedRoot;
}

function getFrameworkRoot() {
  if (!cachedFramework) {
    cachedFramework = path.join(getProjectRoot(), '.claude', 'Framework');
  }
  return cachedFramework;
}

module.exports = { getProjectRoot, getFrameworkRoot, findRoot };
```

2. **UPDATE** scripts to use new utility (8 files):

| File | Current Code | New Code |
|------|-------------|----------|
| `script_executor/progress-init.js` | `path.resolve(__dirname, '../../../../..')` | `const { getProjectRoot } = require('../../shared/project-root');` |
| `script_executor/plan-marker.js` | Same pattern | Same fix |
| `script_executor/plan-resolver.js` | Same pattern | Same fix |
| `script_executor/snapshot-creator.js` | Same pattern | Same fix |
| `script_fixer/fix-metrics.js` | Same pattern | Same fix |
| `script_fixer/analysis-resolver.js` | Same pattern | Same fix |
| `script_fixer/fix-id-generator.js` | Same pattern | Same fix |
| `script_fixer/findings-filter.js` | Same pattern | Same fix |

3. **CREATE** test for root-path safety: `.claude/core/test/suites/project-root-safety.js`

**Validation**:
```bash
node -e "const {getProjectRoot} = require('./.claude/core/scripts/shared/project-root'); console.log(getProjectRoot());"
# MUST output: C:\Proyectos\Mais+Framework
```

**DoD**:
- [ ] `project-root.js` created and exports `getProjectRoot()`
- [ ] All 8 scripts updated to use new utility
- [ ] Test file created with safety assertions
- [ ] No writes outside repo verified

---

### P0.2 - S-002: Fix CLI Contract Mismatch (HIGH)

**Problem**: `phase-checkpoint.js` CLI requires `--pipeline-id`, but docs call with `--project-id`

**Solution**: Standardize on `--pipeline-id` and update documentation

**Actions**:

1. **AUDIT** all CLI usages:
```bash
grep -r "phase-checkpoint" .claude/commands/ --include="*.md"
grep -r "project-id\|pipeline-id" .claude/core/scripts/script_executor/
```

2. **UPDATE** documentation in:
- `.claude/commands/mais_plan_creator.md` - Fix checkpoint call examples
- `.claude/commands/mais_plan_creator_atdd.md` - Fix checkpoint call examples
- `.claude/commands/mais_executor.md` - Align references

3. **OPTIONAL**: Add `--project-id` as alias in `phase-checkpoint.js` for backwards compatibility

**DoD**:
- [ ] All checkpoint calls use `--pipeline-id`
- [ ] Documentation matches CLI reality
- [ ] Test with both args works (if alias added)

---

### P0.3 - S-003: Fix Failing Test Suite (HIGH)

**Problem**: Preflight Scripts test suite has 2 failing tests

**Actions**:

1. **RUN** tests to identify specific failures:
```bash
node .claude/core/test/runner.js --suite=preflight --verbose
```

2. **FIX** each failing test:
- Analyze test expectations vs actual behavior
- Update test or fix underlying code
- Document any legitimate behavior changes

3. **VERIFY** all tests pass:
```bash
node .claude/core/test/runner.js --all
# MUST show: 0 failed
```

**DoD**:
- [ ] Specific failure causes identified
- [ ] Tests or code fixed
- [ ] `node .claude/core/test/runner.js --all` shows 0 failures

---

### P0.4 - S-004: Resolve Dual-Orchestrator Ambiguity (HIGH)

**Problem**: Two orchestrators exist (`script_dev_team/*` vs `phase-checkpoint`) causing confusion

**Solution**: Establish `script_dev_team` as canonical orchestrator, `phase-checkpoint` as helper only

**Actions**:

1. **DOCUMENT** canonical runtime path in `.claude/commands/mais_dev_team.md`:
```markdown
## Canonical Runtime

The pipeline execution uses `script_dev_team/` scripts as the authoritative orchestrator:
- `pipeline-init.js` -> `pipeline-prd.js` -> `pipeline-plan.js` -> `pipeline-exec.js` -> `pipeline-analyst.js` -> `pipeline-fixer.js`

`phase-checkpoint.js` is a helper utility for state transitions, not an orchestrator.
```

2. **UPDATE** any docs that suggest `phase-checkpoint` as orchestrator

3. **VERIFY** single path ownership for each state mutation

**DoD**:
- [ ] Clear documentation of canonical path
- [ ] No ambiguity in command specs
- [ ] State mutation ownership documented

---

### P0 GATE (MUST PASS BEFORE P1)

```bash
# Validation commands
node .claude/core/scripts/setup/mais-start.js
node .claude/core/test/runner.js --all
node -e "const {getProjectRoot} = require('./.claude/core/scripts/shared/project-root'); const p=getProjectRoot(); if(!p.includes('Mais+Framework')) throw new Error('FAIL'); console.log('OK:',p);"
```

**P0 DoD Checklist**:
- [ ] All writes happen under `C:\Proyectos\Mais+Framework\...`
- [ ] `phase-checkpoint` calls use consistent args
- [ ] CI includes root-path safety tests
- [ ] Test runner: 0 failed critical suites
- [ ] Canonical orchestrator documented

---

## PHASE P1 - MAKE PIPELINE EXECUTION REAL

**Priority**: NOW | **Effort**: 5-8h | **Blocker**: YES

**Goal**: D0->D6 runs for real with persistent artifacts

---

### P1.1 - F-010: Integrate Checkpoint Loop (NOT DONE)

**Problem**: Checkpoint loop not integrated as real end-to-end orchestrated execution path

**Actions**:

1. **CREATE** checkpoint integration in `pipeline-exec.js`:
```javascript
// After each subphase completion:
const checkpointResult = require('../script_executor/phase-checkpoint')({
  pipelineId: context.pipeline_id,
  phase: currentPhase,
  status: 'checkpoint',
  artifacts: generatedArtifacts
});
```

2. **ENSURE** state persistence after each phase transition

3. **ADD** resume capability from checkpoint state

**DoD**:
- [ ] Checkpoint called after each phase
- [ ] State persisted to `pipeline_context.json`
- [ ] Resume from checkpoint works

---

### P1.2 - F-012: Complete State Bridge Integration (NOT DONE)

**Problem**: `state-bridge.js` exists but execution path integration is incomplete

**Actions**:

1. **AUDIT** `state-bridge.js` current implementation

2. **INTEGRATE** into forked subagent scenarios:
```javascript
// In commands that spawn subagents:
const stateBridge = require('../core/scripts/shared/state-bridge');
stateBridge.registerState({
  command: 'mais_executor',
  phase: currentPhase,
  artifacts: artifactPaths,
  pendingOperations: queuedOps
});
```

3. **ENSURE** file operations persist across subagent boundaries

**DoD**:
- [ ] State bridge integrated in all subagent-spawning commands
- [ ] File operations persist correctly
- [ ] Test with parallel agent dispatch

---

### P1.3 - F-017: Fix Plan Performance (NOT DONE)

**Problem**: Plan performance issue unresolved at runtime level

**Actions**:

1. **PROFILE** plan creation to identify bottlenecks:
```bash
node --prof .claude/core/scripts/script_dev_team/pipeline-plan.js --pipeline-id=TEST
node --prof-process isolate-*.log > profile.txt
```

2. **OPTIMIZE** identified bottlenecks (likely I/O or redundant processing)

3. **ADD** caching where appropriate

**DoD**:
- [ ] Bottlenecks identified and documented
- [ ] Optimizations implemented
- [ ] Performance improved measurably

---

### P1.4 - F-018: Complete Evidence Artifact Generation (PARTIAL)

**Problem**: Progress artifact path exists; evidence artifact generation incomplete

**Actions**:

1. **CREATE** `evidence-collector.js` integration in executor:
```javascript
// After each verification step:
const evidence = require('../core/scripts/scope-matrix/evidence-collector');
evidence.collect({
  step: stepId,
  type: 'verification',
  artifacts: verifiedFiles,
  timestamp: new Date().toISOString()
});
```

2. **ENSURE** executor emits required artifacts:
- `progress_executor.json`
- `execution.log`
- `evidence.json`
- snapshot files at checkpoints

**DoD**:
- [ ] All required artifacts generated
- [ ] Evidence JSON populated correctly
- [ ] Artifacts path under `.claude/Framework/commands/`

---

### P1.5 - Fix progress-init CLI Behavior

**Problem**: `progress-init.js` advertises auto/ensure detection but CLI switch doesn't execute these branches

**Actions**:

1. **IMPLEMENT** explicit switch cases:
```javascript
// In progress-init.js:
switch (mode) {
  case 'auto':
    // Auto-detect existing progress or create new
    break;
  case 'ensure':
    // Ensure progress exists, create if not
    break;
  case 'new':
    // Always create new progress
    break;
}
```

2. **ALIGN** help text with actual behavior

**DoD**:
- [ ] All switch cases implemented
- [ ] Help text accurate
- [ ] Tests for each mode

---

### P1 GATE

```bash
# Run pipeline smoke test
node .claude/core/scripts/script_dev_team/pipeline-init.js --init --project-name "audit-e2e" --scope MVP --user-prompt "test prompt" --output json

# Verify artifacts exist
ls .claude/Framework/commands/mais_dev_team/audit-e2e*/
```

**P1 DoD Checklist**:
- [ ] At least one real pipeline run with `completed_steps > 0`
- [ ] Valid step transitions (not stuck at IDLE)
- [ ] All required artifacts generated
- [ ] No IDLE-only pipeline contexts after run

---

## PHASE P2 - CORRECT OUTPUT QUALITY AND HONESTY

**Priority**: SOON | **Effort**: 4-6h | **Dependencies**: P0, P1

**Goal**: Avoid false positives, enforce verifiable constraints

---

### P2.1 - F-011: Fix ES Modules/file:// Contradiction (NOT DONE)

**Problem**: ES modules/file:// incompatibility remains unresolved at generated-output enforcement level

**Actions**:

1. **CREATE** runtime validator: `.claude/core/scripts/shared/web-constraints-validator.js`
```javascript
// web-constraints-validator.js
// Detects: type="module" + file:// protocol incompatibility

function validateWebConstraints(html, protocol = 'file:') {
  const issues = [];

  if (protocol === 'file:' && html.includes('type="module"')) {
    issues.push({
      code: 'ESM_FILE_PROTOCOL',
      severity: 'CRITICAL',
      message: 'ES modules cannot load from file:// protocol'
    });
  }

  return { valid: issues.length === 0, issues };
}

module.exports = { validateWebConstraints };
```

2. **INTEGRATE** into executor verification and analyst pipeline

**DoD**:
- [ ] Validator created and tested
- [ ] Integrated in executor verification
- [ ] Integrated in analyst pipeline

---

### P2.2 - F-019: Enforce RUNNABILITY_GAP Contract (PARTIAL)

**Problem**: RUNNABILITY_GAP documented but not guaranteed by executable verification

**Actions**:

1. **CREATE** gap detector in verification scripts:
```javascript
// If browser verification cannot run:
if (!canVerifyInBrowser) {
  return {
    status: 'RUNNABILITY_GAP',
    message: 'Browser verification unavailable',
    requiredAction: 'Manual verification required'
  };
}
```

2. **BLOCK** PASS state when GAP detected

**DoD**:
- [ ] GAP detection implemented
- [ ] PASS blocked when unverifiable
- [ ] Clear documentation of GAP scenarios

---

### P2.3 - F-020: Enforce CSP Correctness (NOT DONE)

**Problem**: CSP correctness documented in spec but not enforced in generated-output pipeline

**Actions**:

1. **ADD** CSP validation to `web-constraints-validator.js`:
```javascript
function validateCSP(html, requiredDirectives = ['font-src', 'default-src']) {
  const issues = [];
  const cspMatch = html.match(/Content-Security-Policy[^>]*content="([^"]*)"/i);

  if (!cspMatch && requiredDirectives.length > 0) {
    issues.push({
      code: 'CSP_MISSING',
      severity: 'HIGH',
      message: 'No CSP header found'
    });
  }

  return { valid: issues.length === 0, issues };
}
```

2. **INTEGRATE** into output verification

**DoD**:
- [ ] CSP validator implemented
- [ ] Integrated in output pipeline
- [ ] Tests for CSP scenarios

---

### P2.4 - F-021: Complete Analyst ES Module CORS Integration (PARTIAL)

**Problem**: Analyst spec has ES module CORS rule; script-level analyzer integration incomplete

**Actions**:

1. **INTEGRATE** `web-constraints-validator.js` into analyst scripts

2. **ADD** CORS detection to analysis output

**DoD**:
- [ ] Analyst uses web-constraints-validator
- [ ] CORS issues detected and reported
- [ ] Test coverage for CORS scenarios

---

### P2.5 - F-022: Complete Fixer Loop Closure (PARTIAL)

**Problem**: Auto-reentry decision exists; autonomous loop closure not fully closed

**Actions**:

1. **IMPLEMENT** bounded loop in `fix-metrics.js`:
```javascript
const MAX_AUTO_REENTRY = 5;
let reentryCount = 0;

function handleAutoReentry(blockers) {
  if (blockers.length > 0 && reentryCount < MAX_AUTO_REENTRY) {
    reentryCount++;
    console.log(`Auto-reentry ${reentryCount}/${MAX_AUTO_REENTRY}`);
    return triggerFixerLoop(blockers);
  }
  return { status: 'MAX_REENTRY_REACHED', blockers };
}
```

2. **ADD** safety cap with clear terminal conditions

**DoD**:
- [ ] Bounded loop implemented
- [ ] Safety cap (max 5 iterations)
- [ ] Clear terminal conditions documented

---

### P2 GATE

```bash
# Test regression scenario
node .claude/core/scripts/shared/web-constraints-validator.js --test-esm-file

# Verify RUNNABILITY_GAP detection
node .claude/core/scripts/script_executor/verify-step.js --force-gap
```

**P2 DoD Checklist**:
- [ ] ES module/file:// conflict detected
- [ ] RUNNABILITY_GAP blocks PASS
- [ ] CSP validation works
- [ ] Fixer loop bounded with safety cap

---

## PHASE P3 - CONTRACT CLEANUP AND CONSISTENCY

**Priority**: SOON | **Effort**: 3-5h | **Dependencies**: P0, P1, P2

**Goal**: Remove drift between docs, scripts, templates, and errors

---

### P3.1 - F-002: Dynamic Minimum Subphases End-to-End (PARTIAL)

**Problem**: Spec says dynamic minimum but hardcoded `35` still appears

**Actions**:

1. **REPLACE** hardcoded values with scope-aware computation:
```javascript
// In executor and plan creator:
const SCOPE_THRESHOLDS = {
  PoC: 5,
  MVP: 15,
  'MVP+': 25,
  Production: 35,
  Enterprise: 35
};

const minSubphases = SCOPE_THRESHOLDS[scope] || 35;
```

2. **UPDATE** all references in specs and scripts

**DoD**:
- [ ] No hardcoded `35` in executor/plan
- [ ] Scope-aware computation used
- [ ] Tests for each scope threshold

---

### P3.2 - F-003: Centralize Error Codes (PARTIAL)

**Problem**: `FIXER-*` codes in command spec, not centralized in shared errors catalog

**Actions**:

1. **CONSOLIDATE** error codes in `.claude/core/templates/errors/errors.md`:
```markdown
## FIXER Errors

| Code | Message | Resolution |
|------|---------|------------|
| FIXER-001 | Fix failed to apply | Check file permissions |
| FIXER-002 | Invalid fix format | Validate fix schema |
| FIXER-003 | Fix timeout | Increase timeout or simplify fix |
```

2. **UPDATE** command specs to reference shared source

**DoD**:
- [ ] All FIXER-* codes in errors.md
- [ ] Command specs reference errors.md
- [ ] No duplicate error definitions

---

### P3.3 - F-007: Plan Mode Propagation (PARTIAL)

**Problem**: `--plan_mode` documented but not consistently propagated

**Actions**:

1. **AUDIT** all command invocations for plan_mode handling

2. **FIX** propagation in runtime invocation path:
```javascript
// In command invocation:
if (args.plan_mode) {
  context.planMode = true;
  // Pass to all subcommands
}
```

**DoD**:
- [ ] `--plan_mode` parsed in all relevant commands
- [ ] Passed to subcommands consistently
- [ ] Test validates plan mode behavior

---

### P3.4 - F-009: HR Rule Completeness (PARTIAL)

**Problem**: HR-002/HR-003 present; HR-001 missing/inconsistent

**Actions**:

1. **DEFINE** HR-001 in `.claude/rules/rules.md`:
```markdown
## HR-001: Command Recognition Priority

When a slash command is detected:
1. CHECK: Is command in user-invocable skills list?
2. IF YES: Invoke via Skill tool
3. IF NO: Treat as built-in CLI command
```

2. **ALIGN** across all documentation sources

**DoD**:
- [ ] HR-001 defined in rules.md
- [ ] Consistent with HR-002/HR-003
- [ ] References updated

---

### P3.5 - F-016: TOON Enforcement (PARTIAL)

**Problem**: TOON optimization documented; not consistently enforced by executable flow

**Actions**:

1. **INTEGRATE** TOON generation in output flow:
```javascript
// After generating JSON output:
const toon = require('../shared/toon-helper');
await toon.toonWrite(jsonOutputPath, data);
console.log(`TOON generated: ${jsonOutputPath.replace('.json', '.toon')}`);
```

2. **ADD** fallback tests for .json + .toon freshness

**DoD**:
- [ ] TOON generation integrated in all output paths
- [ ] Tests for TOON freshness
- [ ] 30-60% token savings verified

---

### P3 GATE

```bash
# Verify no hardcoded thresholds
grep -r "35" .claude/commands/mais_executor.md | grep -v "scope" && echo "FAIL" || echo "OK"

# Verify error centralization
grep -c "FIXER-" .claude/core/templates/errors/errors.md
```

**P3 DoD Checklist**:
- [ ] One source of truth for errors
- [ ] One source of truth for thresholds
- [ ] Plan mode behavior validated
- [ ] TOON generation enforced

---

## FINAL VALIDATION GATE

```bash
# Full validation suite
echo "=== P0 VALIDATION ==="
node .claude/core/scripts/setup/mais-start.js
node .claude/core/test/runner.js --all
node -e "const {getProjectRoot} = require('./.claude/core/scripts/shared/project-root'); console.log(getProjectRoot());"

echo "=== P1 VALIDATION ==="
node .claude/core/scripts/script_dev_team/pipeline-init.js --init --project-name "final-e2e" --scope MVP --user-prompt "final test" --output json
cat .claude/Framework/commands/mais_dev_team/final-e2e*/pipeline_context.json | grep "completed_steps"

echo "=== P2 VALIDATION ==="
node .claude/core/scripts/shared/web-constraints-validator.js --test-all

echo "=== P3 VALIDATION ==="
node .claude/core/scripts/shared/toon-helper.js --verify-all
```

---

## SUMMARY TABLE

| Phase | Items | Priority | Effort | Status |
|-------|-------|----------|--------|--------|
| P0 | S-001, S-002, S-003, S-004 | NOW | 3-5h | PENDING |
| P1 | F-010, F-012, F-017, F-018 | NOW | 5-8h | PENDING |
| P2 | F-011, F-019, F-020, F-021, F-022 | SOON | 4-6h | PENDING |
| P3 | F-002, F-003, F-007, F-009, F-016 | SOON | 3-5h | PENDING |
| **TOTAL** | **18 items** | | **15-24h** | |

---

## EXECUTION ORDER

```
START
  |
  v
[P0.1] Create project-root.js --> [P0.2] Fix CLI contracts --> [P0.3] Fix tests --> [P0.4] Resolve ambiguity
  |
  v
[P0 GATE] - ALL MUST PASS
  |
  v
[P1.1] Checkpoint loop --> [P1.2] State bridge --> [P1.3] Performance --> [P1.4] Evidence --> [P1.5] progress-init
  |
  v
[P1 GATE] - PIPELINE MUST RUN
  |
  v
[P2.1] ES modules --> [P2.2] RUNNABILITY_GAP --> [P2.3] CSP --> [P2.4] CORS --> [P2.5] Fixer loop
  |
  v
[P2 GATE] - CONSTRAINTS ENFORCED
  |
  v
[P3.1] Dynamic thresholds --> [P3.2] Error codes --> [P3.3] Plan mode --> [P3.4] HR-001 --> [P3.5] TOON
  |
  v
[FINAL GATE] - ALL VALIDATIONS PASS
  |
  v
COMPLETED
```

---

*Master Fix Plan v1.0 - MAIS+ Framework*
*Generated: 2026-02-24*
*Last Updated: 2026-02-24*
