---
name: mais_dev_team
description: "End-to-end development pipeline: PRD -> Plan -> Executor -> Analyst -> Fixer. Never-interrupt execution with automatic retry and state persistence. Supports resume."
agent: mais_master_orchestrator
context: fork
---

# MAIS+ Dev Team Pipeline v2.2 - Until It Works Edition

End-to-end autonomous development pipeline with **auto-correction loop**. Generates code, verifies build/tests, and iterates automatically until success or stagnation.

<!-- Version changelog removed; keeping only latest version content. -->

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
    READ: .claude/core/templates/pipeline/mais_dev_team_reference.md#error-codes
    APPLY: Recovery action for specific error code

ON_COMPLETE:
  BEFORE marking PIPELINE_COMPLETE:
    READ: .claude/core/templates/pipeline/mais_dev_team_reference.md#dod-checklist
    VERIFY: ALL DoD checkboxes satisfied
    IF NOT: DO NOT complete pipeline

ON_LOOP:
  IF entering loop (VERIFY_FAILED -> D4):
    READ: .claude/core/templates/pipeline/mais_dev_team_reference.md#loop-progress-format
    READ: .claude/core/templates/pipeline/mais_dev_team_reference.md#convergence-criteria
    USE: Progress format for output
```

---

## External Templates
Reference: Shared Dod-base templates at `.claude/core/templates/shared/dod-base.md`

| Template | Path | Purpose |
|----------|------|---------|
| **Reference (v2.0)** | `.claude/core/templates/pipeline/mais_dev_team_reference.md` | States, errors, loop format, DoD |
| Pipeline Context Schema | `.claude/core/templates/pipeline/pipeline_context.json` | State schema |
| Pipeline Context Example | `.claude/core/templates/pipeline/pipeline_context_template.json` | Example populated |
| **Verify Protocol** | `.claude/core/templates/executor/verify.md` | V0-V5 build/test verification |
| **Convergence Config** | `.claude/core/templates/shared/convergence_config.json` | Stop conditions, RATE_LIMIT=10 |

---

## External Scripts (v2.1)
Reference: Shared Dod-base templates at `.claude/core/templates/shared/dod-base.md`

| Script | Phase | Purpose |
|--------|-------|---------|
| `pipeline-init.js` | D0 | Pipeline ID generation + sequence management + template init |
| `pipeline-state.js` | All | Atomic state persistence (load/save/update-step/add-history) |
| `pipeline-verify.js` | D5.5 | **CRITICAL** - V0-V5 verify protocol (stack, build, test, lint) |
| `pipeline-convergence.js` | D5.5 | Stagnation detection + rollback triggers |
| `pipeline-resume.js` | D0, D8 | Resume point detection + orphan finding |
| `pipeline-artifacts.js` | D1-D5 | Artifact path detection + state-bridge apply (`--apply-state-bridge`) |
| `pipeline-finalize.js` | D6 | DoD check + summary generation |

**Script Directory**: `.claude/core/scripts/script_dev_team/`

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
EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command mais_dev_team --memory --agents --templates pipeline/pipeline_context.json --output json
OUTPUT: { context, errors, warnings }
IF errors.length > 0: ERROR DEV-TEAM-PREFLIGHT-FAILED

# OPTION HANDLING
IF --list:
  EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-init.js --list --output json
  SCRIPT OUTPUT: { success, pipelines, count }
  PRINT: List of resumable pipelines
  EXIT

# RESUME DETECTION (v2.1: Script-based)
resume_mode = false
IF --resume OR --resume=PIPE-ID:
  IF --resume=PIPE-ID:
    EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-resume.js --validate-resumable --state-path ".claude/Framework/commands/mais_dev_team/{PIPE-ID}/pipeline_context.json" --output json
    SCRIPT OUTPUT: { success, is_resumable, pipeline_id, current_state, issues }
  ELSE:
    EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-resume.js --find-latest --output json
    SCRIPT OUTPUT: { success, latest, resumable_count }

  IF found AND is_resumable:
    resume_mode = true
    EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-resume.js --get-context --state-path "{state_path}" --output json
    SCRIPT OUTPUT: { success, context: { resume_step, action, loop, artifacts } }
    LOAD context -> resume_step = context.resume_step
  ELSE IF issues:
    ERROR PIPELINE-NOT-RESUMABLE: {issues}

# AUTO-RESUME for orphaned pipelines (v2.1: Script-based)
IF NOT resume_mode AND NOT --new:
  EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-init.js --detect-orphans --output json
  SCRIPT OUTPUT: { success, orphans, has_orphans }

  IF has_orphans:
    orphan = orphans[0]  # Take most recent
    PRINT: "{YELLOW}[AUTO-RESUME] Found orphaned pipeline: {orphan.pipeline_id}{RESET}"
    PRINT: "  State: {orphan.current_step}, Loop iteration: {orphan.iteration}"
    LOAD context -> resume_mode = true

# INIT NEW PIPELINE (v2.1: Script-based)
IF NOT resume_mode:
  EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-init.js --init --project-name "{derived_name}" --scope "{scope}" --user-prompt "{user_input}" --output json
  SCRIPT OUTPUT: { success, pipeline_id, state_path, is_resume, scope, created_at }

  IF NOT success:
    ERROR PIPELINE-INIT-FAILED: {message}

  pipeline_id = SCRIPT OUTPUT pipeline_id
  state_path = SCRIPT OUTPUT state_path

# VALIDATE OPTIONS
IF --skip_steps includes [prd, plan, exec]:
  ERROR PIPELINE-CORE-SKIP-NOT-ALLOWED

PRINT: "{BOLD}=== MAIS+ Dev Team Pipeline v2.1 ==={RESET}"
PRINT: "  Pipeline ID: {pipeline_id}"
PRINT: "  Scope: {scope}"
PRINT: "  Mode: {resume_mode ? 'RESUME from ' + resume_step : 'NEW'}"
```

### D1: PRD Generation
```
IF steps.prd.status == complete AND resume_mode: SKIP to D2

BEFORE:
  UPDATE: state.current_step = PRD_RUNNING, state.current_status = running
  UPDATE: steps.prd.status = running, steps.prd.started_at = now()
  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "started", step: "prd"}

EXECUTE:
  PRINT: "{CYAN}[STEP 1/6]{RESET} Generating PRD/Specs..."
  VERIFY command_exists: /mais_prd_gen ELSE ERROR PIPELINE-COMMAND-NOT-FOUND
  INVOKE: /mais_prd_gen with user_requirements

  # Extract user requirements
  prompt = metadata.user_prompt_original
  scope = metadata.scope

  # The agent executes the PRD generation
  # This creates: .claude/Framework/commands/mais_prd_gen/{project_id}.json

AFTER:
  DETECT output: context.last_prd_path OR SCAN .claude/Framework/commands/mais_prd_gen/{project_id}*.json (OR most recent)
  IF not found: ERROR PIPELINE-PRD-NO-OUTPUT

  EXTRACT from output:
    project_id = output.metadata.project_id
    confidence_score = output.metadata.confidence_score
    quality_score = output.metadata.quality_score

  UPDATE:
    artifacts.prd_path = detected path
    context.project_id = project_id
    steps.prd.status = complete
    steps.prd.completed_at = now()
    steps.prd.duration_seconds = calculated
    steps.prd.confidence_score = confidence_score
    steps.prd.quality_score = quality_score
    steps.prd.output_path = artifacts.prd_path
    state.current_step = PRD_COMPLETE
    state.completed_steps = 1

  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "completed", step: "prd", message: "project_id: {project_id}"}

  SAVE checkpoint: checkpoints/prd_checkpoint.json

ERROR HANDLING:
  ON error:
    retry_count++
    IF retry_count < max_retries:
      ADD history: {timestamp, event: "retrying", step: "prd", retry_attempt: retry_count}
      WAIT: exponential backoff (1s, 2s, 4s...)
      RETRY D1
    ELSE:
      UPDATE: steps.prd.status = failed, steps.prd.error_code = error.code
      UPDATE: state.current_step = PIPELINE_FAILED
      ADD errors: {timestamp, step: "prd", error_code, message, fatal: true}
      ADD history: {timestamp, event: "failed", step: "prd"}
      WRITE: pipeline_context.json
      ERROR PIPELINE-PRD-FAILED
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

  # V0-V5: Full verify protocol via script
  EXECUTE: node .claude/core/scripts/script_dev_team/pipeline-verify.js --verify --target-path "{context.target_path}" --project-root "{project_root}" --output json
  SCRIPT OUTPUT: { success, status, next_step, metrics: { build_passed, tests_passed, tests_total, tests_failed, lint_passed, stack }, loop_update: { stagnation_count, error_signature } }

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
  CLASSIFY error:
    | Error Type | Retryable | Max Retries |
    |------------|-----------|-------------|
    | Rate Limit | YES | Unlimited |
    | Network | YES | 3 |
    | Timeout | YES | 2 |
    | Invalid Spec | NO | 0 |
    | User Abort | NO | 0 |
    | Agent Fail | YES | 3 |
    | Missing Output | YES | 2 |

  IF retryable AND retry_count < max_retries:
    INCREMENT retry_count
    CALCULATE backoff: base_delay * (2 ^ retry_count) * jitter
    ADD history: {timestamp, event: "retrying", step: current, retry_attempt: retry_count}
    WAIT: backoff
    RETRY current step

  IF NOT retryable OR retries exhausted:
    UPDATE:
      state.current_step = PIPELINE_FAILED
      state.current_status = failed
    ADD errors: {timestamp, step, error_code, message, fatal: true}
    ADD history: {timestamp, event: "failed", step, error_code}
    WRITE: pipeline_context.json
    PRINT: "{RED}=== PIPELINE FAILED ==={RESET}"
    PRINT: "  Step: {step}"
    PRINT: "  Error: {error_code} - {message}"
    PRINT: "  Resume with: /mais_dev_team --resume={pipeline_id}"
    ERROR PIPELINE-FAILED
```

### D8: Pause/Resume
```
PAUSE (user interrupt):
  UPDATE:
    state.current_step = PAUSED
    state.paused_at = now()
    state.can_resume = true
  ADD history: {timestamp, event: "paused", step: current}
  WRITE: pipeline_context.json
  PRINT: "{YELLOW}Pipeline paused. Resume with: /mais_dev_team --resume={pipeline_id}{RESET}"

RESUME:
  READ: pipeline_context.json
  FIND: last incomplete step (steps.*.status != complete)
  DETERMINE resume_point:
    IF prd.status != complete: resume at D1
    IF plan.status != complete: resume at D2
    IF exec.status != complete: resume at D3
    IF analyst.status != complete: resume at D4
    IF fixer.status != complete: resume at D5
    IF verify.status == failed: resume at D4 (loop recovery)
    IF verify.status != complete: resume at D5.5
  ADD history: {timestamp, event: "resumed", step: resume_point}
  PRINT: "{CYAN}Resuming from step: {resume_point}{RESET}"
  GOTO resume_point
```

### D9: Abort
```
ABORT (user request):
  UPDATE:
    state.current_step = ABORTED
    state.current_status = aborted
    state.can_resume = false
  ADD history: {timestamp, event: "aborted", step: current}
  WRITE: pipeline_context.json
  PRINT: "{RED}Pipeline aborted. Cannot resume.{RESET}"
```

---

## State Transitions

> **Full reference**: `.claude/core/templates/pipeline/mais_dev_team_reference.md#state-transitions`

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

> **Full reference**: `.claude/core/templates/pipeline/mais_dev_team_reference.md#error-codes`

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

> **Full reference**: `.claude/core/templates/pipeline/mais_dev_team_reference.md#dod-checklist`

### Pre-Flight (D0)
- [ ] `rules.md` leído / `CLAUDE.md` leído / `agents.json` accesible
- [ ] Pipeline ID generado O resumido / `pipeline_context.json` creado/cargado

### Verify Step (D5.5) - v2.0
- [ ] Stack detectado correctamente / Build ejecutado (si aplica)
- [ ] Tests ejecutados (si aplica) / Resultados capturados en `context.verify_results`
- [ ] Loop logic evaluada (iteration < max AND not stagnated)

### Finalization (D6)
- [ ] `state.current_step = PIPELINE_COMPLETE` / `pipeline_output.json` generado
- [ ] `verify_results` populados / All 6 steps completed

---

## Usage Examples

> **Full reference**: `.claude/core/templates/pipeline/mais_dev_team_reference.md#usage-examples`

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

# Options reference: .claude/core/templates/pipeline/mais_dev_team_reference.md#usage-examples
```

---

*MAIS+ Framework - Dev Team Pipeline v2.1 - Until It Works Edition*
