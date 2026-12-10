---
name: mais_dev_team
description: "End-to-end development pipeline: PRD -> Plan -> Executor -> Analyst -> Fixer. Never-interrupt execution with automatic retry and state persistence. Supports resume."
agent: mais_cto
context: fork
---

# MAIS+ Dev Team Pipeline v2.2 - Until It Works Edition

End-to-end autonomous development pipeline with **auto-correction loop**. Generates code, verifies build/tests, and iterates automatically until success or stagnation.

> See `.claude/templates/shared/toon-pattern.md` for TOON format details

---

## CRITICAL: COMPLETE EXECUTION RULE

```
FULL_EXECUTION_MANDATORY: Este pipeline DEBE ejecutarse COMPLETO (D0->D1->D2->D3->D4->D5->D5.5->D6).
STOP_CONDITIONS (UNICOS):
  - D6 PIPELINE_COMPLETE con status=success
  - CONVERGENCE_LIMIT alcanzado (stagnation tras max_iterations)
  - CRITICAL_BLOCKER sin workaround posible (requiere ESCALATE con evidencia)

NO_STOP: Fallos en subfases -> AUTO-RECOVERY (RETRY/SKIP/SIMPLIFY/ROLLBACK) -> CONTINUAR.
ABORT_ONLY: 3+ reintentos fallidos + todas las estrategias agotadas + ESCALATE sin respuesta.
```

---

## IA-First Contract

### Inputs
```
USER PROMPT: Natural language description of what to build
OPTIONS: `--scope=PoC|MVP|MVP+|produccion|enterprise` `--resume` `--resume=PIPE-ID` `--list` `--new` `--skip_steps=prd,plan` `--max_iterations=5` `--max_retries=3` `--timeout=30`
  `--plan_mode=traditional|atdd` (default: traditional) - F-007: Choose plan creator methodology
```

### Outputs
```
STATE:    .claude/Framework/commands/mais_dev_team/{PIPELINE_ID}/pipeline_context.json
OUTPUT:   .claude/Framework/commands/mais_dev_team/{PIPELINE_ID}/pipeline_output.json
LOGS:     .claude/Framework/commands/mais_dev_team/{PIPELINE_ID}/pipeline.log
CHECKPOINTS: .claude/Framework/commands/mais_dev_team/{PIPELINE_ID}/checkpoints/
```

### Hard Rules (NON-NEGOTIABLE)
```
STATE_PERSISTENCE: WRITE pipeline_context.json AFTER EACH STEP
ATOMIC_WRITES: temp file + rename for all state updates
RETRY_LIMIT: max_retries per step (default: 3)
NO_SKIP_CORE: CANNOT skip prd, plan, or exec steps
MANDATORY_CONTEXT_UPDATE: AFTER each step -> UPDATE artifacts, context, steps, history
FORK_PERSISTENCE_BRIDGE:
  AFTER each forked command invocation (/mais_prd_gen, /mais_plan_creator, /mais_executor, /mais_analyst_debug, /mais_fixer):
    EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-artifacts.js --apply-state-bridge --output json
    IF output.success == false: ERROR PIPELINE-STATE-BRIDGE-FAILED
    IF output.applied == false: CONTINUE (no pending manifest)

# v2.0 MANDATORY SEQUENCE & RECOVERY
MANDATORY_SEQUENCE: D0->D1->D2->D3->D4->D5->D5.5->D6 EXECUTE ALL in order, NO skip, WRITE state after EACH step
MANDATORY_LOOP_ORDER: D4->D5->D5.5->(D4|D6) EXECUTE ALL phases per iteration, NO shortcut, LOG iteration#
MANDATORY_RECOVERY: ON ANY failure -> EXECUTE auto-fix strategy (memory lookup -> backtrace -> simplify), RETRY (max 3), LOG error+fix to context.history, CONTINUE pipeline

# v2.0 MANDATORY_REFERENCE_READ
ON_ERROR:
  IF ANY error occurs:
    READ: .claude/templates/pipeline/mais_dev_team_reference.md#error-codes
    APPLY: Recovery action for specific error code

ON_COMPLETE:
  BEFORE marking PIPELINE_COMPLETE:
    READ: .claude/templates/pipeline/mais_dev_team_reference.md#dod-checklist
    VERIFY: ALL DoD checkboxes satisfied
    IF NOT: DO NOT complete pipeline

ON_LOOP:
  IF entering loop (VERIFY_FAILED -> D4):
    READ: .claude/templates/pipeline/mais_dev_team_reference.md#loop-progress-format
    READ: .claude/templates/pipeline/mais_dev_team_reference.md#convergence-criteria
    USE: Progress format for output
```

---

## External Templates

> See `.claude/templates/pipeline/mais_dev_team_reference.md` for templates reference
---

## External Scripts

> See `.claude/templates/pipeline/mais_dev_team_reference.md` for scripts reference

---

## Canonical Runtime Architecture (S-004 Fix)

```
ORCHESTRATOR MODEL:
  CANONICAL: script_dev_team/*.js scripts are the authoritative orchestrators
  HELPER:    phase-checkpoint.js is a STATE UTILITY, not an orchestrator

EXECUTION AUTHORITY:
  pipeline-init.js      -> D0 (Initialization)
  pipeline-prd.js       -> D1 (PRD Generation)
  pipeline-plan.js      -> D2 (Plan Creation)
  pipeline-exec.js      -> D3-D5 (Execution Loop)
  pipeline-analyst.js   -> D5 (Analysis)
  pipeline-fixer.js     -> D5 (Fix Application)
  pipeline-verify.js    -> D5.5 (Verification)
  pipeline-finalize.js  -> D6 (Completion)

STATE MANAGEMENT:
  phase-checkpoint.js   -> Helper for checkpoint persistence (CALLED BY orchestrators)
  pipeline-state.js     -> Atomic state reads/writes

CLARITY: phase-checkpoint.js does NOT drive execution. It is called BY the pipeline
scripts to persist state. The scripts in script_dev_team/ own the execution flow.
```

---
## Pipeline Protocol (D0-D9)

### D0: Pre-Flight & Context Init
```
EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command mais_dev_team --output json
IF errors: ERROR DEV-TEAM-PREFLIGHT-FAILED
OPTION HANDLING:
  --list: List resumable pipelines then EXIT
  --resume: Resume from latest or specific PIPE-ID
  --new: Force new pipeline

AUTO-RESUME: Detect orphaned pipelines, auto-resume most recent
INIT NEW: Generate pipeline_id, create context, print banner
VALIDATE: Cannot skip prd, plan, or exec steps
```

### D1: PRD Generation
```
IF steps.prd.status == complete AND resume_mode: SKIP to D2

EXECUTE:
  INVOKE: /mais_prd_gen with user_requirements
  DETECT output: .claude/Framework/commands/mais_prd_gen/{project_id}.json
  UPDATE: artifacts.prd_path, context.project_id, steps.prd.status = complete
  WRITE: pipeline_context.json

ERROR HANDLING:
  ON error: retry (max 3) -> fail -> ERROR PIPELINE-PRD-FAILED
```

### D2: Plan Creation
```
IF steps.plan.status == complete AND resume_mode: SKIP to D3

BEFORE:
  VERIFY: artifacts.prd_path exists AND readable
  IF not: ERROR PIPELINE-PRD-MISSING

  UPDATE: state.current_step = PLAN_RUNNING, state.current_status = running
  UPDATE: steps.plan.status = running, steps.plan.started_at = now()
  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "started", step: "plan"}

EXECUTE:
  PRINT: "{CYAN}[STEP 2/6]{RESET} Creating Implementation Plan..."
  VERIFY command_exists: /mais_plan_creator ELSE ERROR PIPELINE-COMMAND-NOT-FOUND
  INVOKE: /mais_plan_creator with artifacts.prd_path --plan_mode={options.plan_mode|traditional}

  # The agent executes plan creation
  # This creates: .claude/Framework/commands/mais_plan_creator/{project_id}/implementation_plan.json

AFTER:
  DETECT output: .claude/Framework/commands/mais_plan_creator/{project_id}/implementation_plan.json
  IF not found: ERROR PIPELINE-PLAN-NO-OUTPUT

  UPDATE:
    artifacts.plan_path = detected path
    steps.plan.status = complete
    steps.plan.completed_at = now()
    steps.plan.duration_seconds = calculated
    steps.plan.output_path = artifacts.plan_path
    state.current_step = PLAN_COMPLETE
    state.completed_steps = 2

  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "completed", step: "plan"}
  SAVE checkpoint: checkpoints/plan_checkpoint.json

ERROR HANDLING:
  ON error (same pattern as D1):
    retry -> fail -> PIPELINE-PLAN-FAILED
```

### D3: Executor
```
IF steps.exec.status == complete AND resume_mode: SKIP to D4
IF "exec" IN skip_steps: SKIP to D4

BEFORE:
  VERIFY: artifacts.plan_path exists AND readable
  IF not: ERROR PIPELINE-PLAN-MISSING

  UPDATE: state.current_step = EXEC_RUNNING, state.current_status = running
  UPDATE: steps.exec.status = running, steps.exec.started_at = now()
  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "started", step: "exec"}

EXECUTE:
  PRINT: "{CYAN}[STEP 3/6]{RESET} Executing Implementation..."
  VERIFY command_exists: /mais_executor ELSE ERROR PIPELINE-COMMAND-NOT-FOUND
  INVOKE: /mais_executor

  # The agent executes the implementation plan
  # This creates/modifies code in the project
  # Progress tracked in: .claude/Framework/commands/mais_executor/progress_executor.json

AFTER:
  DETECT output: .claude/Framework/commands/mais_executor/progress_executor.json
  IF not found: ERROR PIPELINE-EXEC-NO-OUTPUT

  # BRIDGE: Executor -> Analyst (GAP-003)
  RESOLVE exec_output_dir:
    1. IF progress.execution_state.output_directory exists: USE it
    2. ELIF metadata.project_root exists: USE it
    3. ELSE: USE cwd (fallback)
  VERIFY exec_output_dir exists, ELSE ERROR PIPELINE-EXEC-NO-OUTPUT-DIR

  UPDATE:
    artifacts.exec_progress_path = detected path
    artifacts.exec_output_dir = resolved output directory
    context.target_path = exec_output_dir
    steps.exec.status = complete
    steps.exec.completed_at = now()
    steps.exec.duration_seconds = calculated
    steps.exec.output_path = artifacts.exec_progress_path
    state.current_step = EXEC_COMPLETE
    state.completed_steps = 3

  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "completed", step: "exec", message: "output_dir: {exec_output_dir}"}
  SAVE checkpoint: checkpoints/exec_checkpoint.json

ERROR HANDLING:
  ON error (same pattern as D1):
    retry -> fail -> PIPELINE-EXEC-FAILED
```

### D4: Analyst
```
IF steps.analyst.status == complete AND resume_mode: SKIP to D5
IF "analyst" IN skip_steps: SKIP to D5.5

# v2.0: Loop iteration increment
current_iter = INCREMENT context.pipeline_loop_control.current_iteration

BEFORE:
  VERIFY: context.target_path exists (directory to analyze)
  IF not: ERROR PIPELINE-TARGET-MISSING

  UPDATE: state.current_step = ANALYST_RUNNING, state.current_status = running
  UPDATE: steps.analyst.status = running, steps.analyst.started_at = now()
  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "started", step: "analyst"}

EXECUTE:
  iteration = context.pipeline_loop_control.current_iteration
  max_iter = context.pipeline_loop_control.max_iterations
  PRINT: "{CYAN}[STEP 4/6]{RESET} Analyzing Code Quality... {YELLOW}[LOOP {iteration}/{max_iter}]{RESET}"
  VERIFY command_exists: /mais_analyst_debug ELSE ERROR PIPELINE-COMMAND-NOT-FOUND
  INVOKE: /mais_analyst_debug --target={context.target_path}

  # The agent analyzes the generated/modified code
  # This creates: .claude/Framework/commands/mais_analyst_debug/{ANALYSIS_ID}/analysis_report.json

AFTER:
  DETECT output: context.last_analysis_path OR SCAN .claude/Framework/commands/mais_analyst_debug/*-{project_id}-*/analysis_report.json (OR most recent)
  IF not found: ERROR PIPELINE-ANALYST-NO-OUTPUT

  EXTRACT from output:
    analysis_id = output.analysis_id
    critical_findings = count where severity == "critical"
    high_findings = count where severity == "high"

  UPDATE:
    artifacts.analysis_path = detected path
    context.analysis_id = analysis_id
    context.critical_findings_count = critical_findings
    steps.analyst.status = complete
    steps.analyst.completed_at = now()
    steps.analyst.duration_seconds = calculated
    steps.analyst.output_path = artifacts.analysis_path
    state.current_step = ANALYST_COMPLETE
    state.completed_steps = 4

  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "completed", step: "analyst", message: "critical: {critical_findings}, high: {high_findings}"}
  SAVE checkpoint: checkpoints/analyst_checkpoint.json

BRANCH:
  IF critical_findings == 0 AND high_findings == 0:
    PRINT: "{GREEN}No findings. D5 skipped, proceeding to D5.5...{RESET}"
    steps.fixer.status = skipped
    state.completed_steps = 5
    WRITE: pipeline_context.json
    GOTO D5.5

ERROR HANDLING:
  ON error (same pattern as D1):
    retry -> fail -> PIPELINE-ANALYST-FAILED
```

### D5: Fixer
```
IF steps.fixer.status == complete AND resume_mode: SKIP to D5.5
IF "fixer" IN skip_steps: SKIP to D5.5

BEFORE:
  VERIFY: artifacts.analysis_path exists AND readable
  IF not: ERROR PIPELINE-ANALYSIS-MISSING

  UPDATE: state.current_step = FIXER_RUNNING, state.current_status = running
  UPDATE: steps.fixer.status = running, steps.fixer.started_at = now()
  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "started", step: "fixer"}

EXECUTE:
  PRINT: "{CYAN}[STEP 5/6]{RESET} Fixing Issues..."
  # Mapping: analyst severity->fixer priority: critical->P0, high->P1, medium->P2, low->P3
  VERIFY command_exists: /mais_fixer ELSE ERROR PIPELINE-COMMAND-NOT-FOUND
  INVOKE: /mais_fixer --auto --priority=P1

  # The agent fixes issues from the analysis
  # This creates: .claude/Framework/commands/mais_fixer/{FIX_ID}/fix_report.json

AFTER:
  DETECT output: context.last_fix_path OR SCAN .claude/Framework/commands/mais_fixer/*-{project_id}-*/fix_report.json (OR most recent)
  IF not found: ERROR PIPELINE-FIXER-NO-OUTPUT

  EXTRACT from output:
    fix_id = output.fix_id
    fixes_applied = count where status == "applied"
    fixes_blocked = count where status == "blocked"

  UPDATE:
    artifacts.fix_report_path = detected path
    context.fix_id = fix_id
    context.fixes_applied_count = fixes_applied
    steps.fixer.status = complete
    steps.fixer.completed_at = now()
    steps.fixer.duration_seconds = calculated
    steps.fixer.output_path = artifacts.fix_report_path
    state.current_step = FIXER_COMPLETE
    state.completed_steps = 5

  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "completed", step: "fixer", message: "applied: {fixes_applied}, blocked: {fixes_blocked}"}
  SAVE checkpoint: checkpoints/fixer_checkpoint.json

ERROR HANDLING:
  ON error (same pattern as D1):
    retry -> fail -> PIPELINE-FIXER-FAILED
```

### D5.5: Verify (Until It Works) - v2.1 Script Integration
```
IF steps.verify.status == complete AND resume_mode: SKIP to D6
IF "verify" IN skip_steps: SKIP to D6

# v2.1: Script-based Verify Protocol (V0-V5)

BEFORE:
  VERIFY: context.target_path exists
  IF not: ERROR PIPELINE-VERIFY-NO-TARGET

  UPDATE: state.current_step = VERIFY_RUNNING
  EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-state.js --update-step --path "{state_path}" --step verify --status running --output json

EXECUTE:
  PRINT: "{CYAN}[STEP 5.5/6] Verifying Build and Tests...{RESET}"

  # The script does NOT run the build or the tests: run them first and pass the real results.
  RUN: the project's build and test commands in "{context.target_path}"; capture build_ok and tests_ok (true|false)
  IF either cannot be run: DECLARE RUNNABILITY_GAP and do NOT pass a value (the script answers NOT_VERIFIED)
  EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-verify.js --verify --target-path "{context.target_path}" --build {build_ok} --tests {tests_ok} --output json
  SCRIPT OUTPUT: { success, status: PASS|FAIL|NOT_VERIFIED, stack, metrics: { measured, build_passed, tests_passed, stack } }

  IF SCRIPT OUTPUT success == false:
    ERROR PIPELINE-VERIFY-FAILED: {message}

AFTER:
  metrics = SCRIPT OUTPUT metrics
  overall_pass = metrics.build_passed AND metrics.tests_passed

  PRINT: "[VERIFY] Build: {metrics.build_passed ? 'PASS' : 'FAIL'} | Tests: {metrics.tests_passed ? 'PASS' : 'FAIL'} | Stack: {metrics.stack}"

  IF overall_pass:
    # SUCCESS - Update state and proceed to D6
    EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-state.js --update-step --path "{state_path}" --step verify --status complete --output json
    UPDATE context.verify_results = metrics
    WRITE: pipeline_context.json
    GOTO D6

  ELSE:
    # FAILURE - Check convergence before looping
    EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-convergence.js --check-convergence --state-path "{state_path}" --output json
    CONVERGENCE OUTPUT: { success, action, should_stop, current_iteration, max_iterations, stagnation_count, stop_reasons }

    IF CONVERGENCE OUTPUT action == "ESCALATE":
      IF stagnation >= threshold: ERROR PIPELINE-VERIFY-STAGNATION
      IF iteration >= max_iter: ERROR PIPELINE-VERIFY-MAX-ITERATIONS

    # Decide recovery strategy
    EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-convergence.js --decide-recovery --state-path "{state_path}" --step fixer --output json
    RECOVERY OUTPUT: { success, action, reason, strategies_tried, next_step }

    # Handle recovery action
    IF RECOVERY OUTPUT action == "RETRY":
      PRINT: "[RECOVERY] Retrying step: {RECOVERY OUTPUT reason}"
      # Continue to D4 for retry
    ELIF RECOVERY OUTPUT action == "SKIP":
      PRINT: "[RECOVERY] Skipping step: {RECOVERY OUTPUT reason}"
      # Skip to next step based on RECOVERY OUTPUT next_step
    ELIF RECOVERY OUTPUT action == "SIMPLIFY":
      PRINT: "[RECOVERY] Simplifying scope: {RECOVERY OUTPUT reason}"
      UPDATE metadata.scope = RECOVERY OUTPUT strategies_tried[new_scope]
    ELIF RECOVERY OUTPUT action == "ROLLBACK":
      PRINT: "[RECOVERY] Rolling back: {RECOVERY OUTPUT reason}"
      # Rollback handled by pipeline state
    ELIF RECOVERY OUTPUT action == "ESCALATE":
      ERROR PIPELINE-RECOVERY-ESCALATE: {RECOVERY OUTPUT reason}

    # Loop back to D4
    EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-state.js --update-step --path "{state_path}" --step verify --status failed --output json
    EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-state.js --update-loop --path "{state_path}" --increment --output json

    iteration = CONVERGENCE OUTPUT current_iteration
    max_iter = CONVERGENCE OUTPUT max_iterations
    stagnation = CONVERGENCE OUTPUT stagnation_count
    threshold = CONVERGENCE OUTPUT stagnation_threshold

    PRINT: "[LOOP {iteration}/{max_iter}] Stagnation: {stagnation}/{threshold} -> GOTO D4"
    GOTO D4
```

### D6: Pipeline Complete - v2.1 Script Integration
```
# v2.1: Script-based DoD Check and Finalization

# MANDATORY DoD CHECK via script
EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-finalize.js --check-dod --state-path "{state_path}" --output json
DOD OUTPUT: { success, dod_passed, checks, summary, failed_checks }

IF NOT DOD OUTPUT dod_passed:
  PRINT: "{RED}DoD Check Failed:{RESET}"
  FOR EACH failed IN failed_checks:
    PRINT: "  - {failed.name}"
  ERROR PIPELINE-DOD-NOT-MET

# GENERATE SUMMARY
EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-finalize.js --generate-summary --state-path "{state_path}" --output json
SUMMARY OUTPUT: { success, summary: { pipeline_id, scope, status, timing, iterations, quality, steps, artifacts, dod } }

# COMPLETE PIPELINE
EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-finalize.js --complete-pipeline --state-path "{state_path}" --output json
COMPLETE OUTPUT: { success, pipeline_id, status, completed_at, summary }

IF NOT COMPLETE OUTPUT success:
  ERROR PIPELINE-COMPLETE-FAILED: {message}

PRINT: "{GREEN}=== PIPELINE COMPLETED ==={RESET}"
PRINT: "  Pipeline ID: {summary.pipeline_id}"
PRINT: "  Project ID: {summary.artifacts.project_id || 'N/A'}"
PRINT: "  Duration: {summary.timing.duration_human}"
PRINT: "  Steps: {summary.steps.filter(s => s.status == 'complete').length}/6"
PRINT: "  Loop Iterations: {summary.iterations.total}"
PRINT: "  Build: {summary.quality.build_passed ? 'PASS' : 'SKIP'}"
PRINT: "  Tests: {summary.quality.tests_passed ? 'PASS' : 'SKIP'}"
PRINT: "  Final Health: {summary.quality.final_health}"
```

### D7: Error Recovery
```
ON ANY ERROR:
  CLASSIFY: Rate Limit (unlimited retry), Network (3), Timeout (2), Agent Fail (3), Missing Output (2)
  IF retryable AND retry_count < max_retries:
    INCREMENT retry_count
    CALCULATE backoff: base_delay * (2 ^ retry_count) * jitter
    WAIT: backoff
    RETRY current step
  ELSE:
    UPDATE: state.current_step = PIPELINE_FAILED, state.current_status = failed
    ADD errors: {timestamp, step, error_code, message, fatal: true}
    WRITE: pipeline_context.json
    ERROR PIPELINE-FAILED
```

### D8: Pause/Resume
```
PAUSE:
  UPDATE: state.current_step = PAUSED, state.paused_at = now(), state.can_resume = true
  WRITE: pipeline_context.json
  PRINT: "Pipeline paused. Resume with: /mais_dev_team --resume={pipeline_id}"

RESUME:
  READ: pipeline_context.json
  FIND: last incomplete step
  DETERMINE resume_point based on step status
  GOTO resume_point
```

### D9: Abort
```
ABORT:
  UPDATE: state.current_step = ABORTED, state.current_status = aborted, state.can_resume = false
  WRITE: pipeline_context.json
  PRINT: "Pipeline aborted. Cannot resume."
```

---

## State Transitions

> **Full reference**: `.claude/templates/pipeline/mais_dev_team_reference.md#state-transitions`

### v2.0 Flow with Loop

```
D4 (Analyst) -> D5 (Fixer) -> D5.5 (Verify) -> [pass] -> D6 (Complete)
                                    |
                           [fail] <-+
                               |
                               v
                        GOTO D4 (loop until max_iterations or stagnation)
```

### Key States

| State | Next (success) | Next (fail) |
|-------|----------------|-------------|
| VERIFY_RUNNING | VERIFY_COMPLETE or VERIFY_FAILED | PIPELINE_FAILED |
| VERIFY_COMPLETE | PIPELINE_COMPLETE | - |
| VERIFY_FAILED | GOTO D4 (loop) | PIPELINE_FAILED (if stagnation) |

---

## Error Codes

> **Full reference**: `.claude/templates/pipeline/mais_dev_team_reference.md#error-codes`

### v2.0 VERIFY Error Codes

| Code | Description | Recovery |
|------|-------------|----------|
| PIPELINE-VERIFY-NO-TARGET | No target path configured | Check exec output |
| PIPELINE-VERIFY-TARGET-NOT-FOUND | Target directory missing | Verify executor created files |
| PIPELINE-VERIFY-CHECKS-FAILED | Build or tests failed | Loop to D4 for auto-fix |
| PIPELINE-VERIFY-STAGNATION | No progress after recovery | All 5 strategies exhausted |
| PIPELINE-VERIFY-MAX-ITERATIONS | Loop limit reached | Increase max_iterations or manual fix |

---

## DoD (Hard)

> **Full reference**: `.claude/templates/pipeline/mais_dev_team_reference.md#dod-checklist`

- [ ] D0: rules.md, CLAUDE.md read / Pipeline ID generated / context.json loaded
- [ ] D5.5: Stack detected, Build & Tests executed, verify_results captured
- [ ] D6: state.current_step = PIPELINE_COMPLETE / All 6 steps completed

---

## Usage Examples

> **Full reference**: `.claude/templates/pipeline/mais_dev_team_reference.md#usage-examples`

```bash
/mais_dev_team "Build a REST API" --scope=MVP+
/mais_dev_team --resume                    # Resume most recent
/mais_dev_team --list                      # List resumable
/mais_dev_team "..." --max_iterations=3    # Reduce max loops
```

## Usage Examples

> **Full reference**: `.claude/templates/pipeline/mais_dev_team_reference.md#usage-examples`

```bash
# Basic usage
/mais_dev_team "Build a REST API for task management with JWT auth"
/mais_dev_team "Build a dashboard" --scope=MVP+

# Resume operations
/mais_dev_team --resume                    # Resume most recent
/mais_dev_team --resume=PIPE-API0-0002     # Resume specific
/mais_dev_team --list                      # List resumable

# Loop configuration (v2.0)
/mais_dev_team "..." --max_iterations=3    # Reduce max loops
/mais_dev_team "..." --skip_steps=analyst,fixer,verify  # Quick iteration

# Options reference: .claude/templates/pipeline/mais_dev_team_reference.md#usage-examples
```

---

*MAIS+ Framework - Dev Team Pipeline v2.1 - Until It Works Edition*
