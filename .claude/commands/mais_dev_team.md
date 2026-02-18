---
name: mais_dev_team
description: "End-to-end development pipeline: PRD -> Plan -> Executor -> Analyst -> Fixer. Never-interrupt execution with automatic retry and state persistence. Supports resume."
agent: mais_master_orchestrator
context: fork
---

# MAIS+ Dev Team Pipeline v1.0

End-to-end autonomous development pipeline. Chains all MAIS+ commands in sequence with state persistence, error recovery, and resume capability.

## TOON Reading (Token Optimization)

```
TOON_PATTERN: When reading JSON files, prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json

APPLIES TO:
  - pipeline_context.json -> pipeline_context.toon
  - All PRD, plan, analysis, and fix report files
  - All evidence and checkpoint files
```

## IA-First Contract

### Inputs
```
USER PROMPT: Natural language description of what to build
OPTIONS:
  --scope=PoC|MVP|MVP+|produccion|enterprise  (default: MVP)
  --resume                : Resume most recent paused/incomplete pipeline
  --resume=PIPE-ID        : Resume specific pipeline
  --list                  : List resumable pipelines
  --new                   : Force new pipeline (ignore existing)
  --skip_steps=prd,plan   : Skip specific steps (comma-separated)
  --max_retries=N         : Max retries per step (default: 3)
  --timeout=N             : Timeout per step in minutes (default: 30)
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
```

---

## External Templates

| Template | Path | Purpose |
|----------|------|---------|
| Pipeline Context Schema | `.claude/core/templates/pipeline/pipeline_context.json` | State schema |
| Pipeline Context Example | `.claude/core/templates/pipeline/pipeline_context_template.json` | Example populated |
| Trigger Mechanism | `.claude/Framework/docs/research/RESEARCH-05-GAP002-trigger-mechanism.md` | D0-D9 protocol |
| Executor-Analyst Bridge | `.claude/Framework/docs/research/RESEARCH-05-GAP003-executor-analyst-bridge.md` | Output resolution |
| Resume Design | `.claude/Framework/docs/research/RESEARCH-05-GAP004-005-namespace-resume.md` | Resume logic |

---

## Pipeline Protocol (D0-D9)

### D0: Pre-Flight & Context Init
```
READ: rules.md, CLAUDE.md, agents.json, pipeline_context.json (if exists)

# OPTION HANDLING
IF --list:
  SCAN: .claude/Framework/commands/mais_dev_team/PIPE-*/pipeline_context.json
  FILTER: state.can_resume == true OR state.current_step NOT IN [IDLE, PIPELINE_COMPLETE, PIPELINE_FAILED, ABORTED]
  PRINT: List of resumable pipelines with status
  EXIT

# RESUME DETECTION
resume_mode = false
IF --resume OR --resume=PIPE-ID:
  IF --resume=PIPE-ID:
    LOAD: .claude/Framework/commands/mais_dev_team/{PIPE-ID}/pipeline_context.json
  ELSE:
    FIND most recent resumable pipeline (sorted by metadata.updated)
  IF found:
    VERIFY: state.can_resume OR state.current_step NOT terminal
    IF valid: resume_mode = true, LOAD context
    ELSE: ERROR PIPELINE-NOT-RESUMABLE

# INIT NEW PIPELINE (if not resume)
IF NOT resume_mode:
  CREATE pipeline_id: PIPE-{PROJECT_4CHARS}-{SEQUENCE}
  WHERE:
    PROJECT_4CHARS = first 4 alphanumeric chars of derived project name
    SEQUENCE = next from .sequence file

  INIT pipeline_context.json from template:
    pipeline_id: generated
    metadata.created: now()
    metadata.scope: from --scope or default MVP
    metadata.user_prompt_original: user input
    metadata.project_root: detected or cwd
    state.current_step: IDLE
    state.current_status: pending

  CREATE output directory: .claude/Framework/commands/mais_dev_team/{pipeline_id}/

# VALIDATE OPTIONS
IF --skip_steps includes [prd, plan, exec]:
  ERROR PIPELINE-CORE-SKIP-NOT-ALLOWED

PRINT: "{BOLD}=== MAIS+ Dev Team Pipeline ==={RESET}"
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
  PRINT: "{CYAN}[STEP 1/5]{RESET} Generating PRD/Specs..."
  INVOKE: /mais_prd_gen with user_requirements

  # Extract user requirements
  prompt = metadata.user_prompt_original
  scope = metadata.scope

  # The agent executes the PRD generation
  # This creates: .claude/Framework/commands/mais_prd_gen/{project_id}.json

AFTER:
  DETECT output: SCAN .claude/Framework/commands/mais_prd_gen/*.json (most recent)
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
  PRINT: "{CYAN}[STEP 2/5]{RESET} Creating Implementation Plan..."
  INVOKE: /mais_plan_creator with artifacts.prd_path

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
  PRINT: "{CYAN}[STEP 3/5]{RESET} Executing Implementation..."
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
    2. ELSE: USE metadata.project_root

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
IF "analyst" IN skip_steps: SKIP to D6

BEFORE:
  VERIFY: context.target_path exists (directory to analyze)
  IF not: ERROR PIPELINE-TARGET-MISSING

  UPDATE: state.current_step = ANALYST_RUNNING, state.current_status = running
  UPDATE: steps.analyst.status = running, steps.analyst.started_at = now()
  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "started", step: "analyst"}

EXECUTE:
  PRINT: "{CYAN}[STEP 4/5]{RESET} Analyzing Code Quality..."
  INVOKE: /mais_analyst_debug --target={context.target_path}

  # The agent analyzes the generated/modified code
  # This creates: .claude/Framework/commands/mais_analyst_debug/{ANALYSIS_ID}/analysis_report.json

AFTER:
  DETECT output: SCAN .claude/Framework/commands/mais_analyst_debug/*/analysis_report.json (most recent)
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
    PRINT: "{GREEN}No critical findings. Skipping fixer step.{RESET}"
    SKIP to D6 (Pipeline Complete)

ERROR HANDLING:
  ON error (same pattern as D1):
    retry -> fail -> PIPELINE-ANALYST-FAILED
```

### D5: Fixer
```
IF steps.fixer.status == complete AND resume_mode: SKIP to D6
IF "fixer" IN skip_steps: SKIP to D6

BEFORE:
  VERIFY: artifacts.analysis_path exists AND readable
  IF not: ERROR PIPELINE-ANALYSIS-MISSING

  UPDATE: state.current_step = FIXER_RUNNING, state.current_status = running
  UPDATE: steps.fixer.status = running, steps.fixer.started_at = now()
  WRITE: pipeline_context.json
  ADD history: {timestamp, event: "started", step: "fixer"}

EXECUTE:
  PRINT: "{CYAN}[STEP 5/5]{RESET} Fixing Issues..."
  INVOKE: /mais_fixer --auto --priority=P1

  # The agent fixes issues from the analysis
  # This creates: .claude/Framework/commands/mais_fixer/{FIX_ID}/fix_report.json

AFTER:
  DETECT output: SCAN .claude/Framework/commands/mais_fixer/*/fix_report.json (most recent)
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

### D6: Pipeline Complete
```
FINALIZE:
  UPDATE:
    state.current_step = PIPELINE_COMPLETE
    state.current_status = complete
    state.completed_at = now()
    state.can_resume = false

  CALCULATE:
    total_duration = completed_at - started_at

  GENERATE pipeline_output.json:
    {
      "pipeline_id": pipeline_id,
      "status": "COMPLETE",
      "project_id": context.project_id,
      "scope": metadata.scope,
      "duration_seconds": total_duration,
      "artifacts": {
        "prd": artifacts.prd_path,
        "plan": artifacts.plan_path,
        "exec_progress": artifacts.exec_progress_path,
        "exec_output_dir": artifacts.exec_output_dir,
        "analysis": artifacts.analysis_path,
        "fixes": artifacts.fix_report_path
      },
      "summary": {
        "prd_confidence": steps.prd.confidence_score,
        "critical_findings": context.critical_findings_count,
        "fixes_applied": context.fixes_applied_count
      },
      "completed_at": now()
    }

  WRITE: pipeline_context.json
  WRITE: pipeline_output.json

  ADD history: {timestamp, event: "completed", step: "pipeline"}

  PRINT: "{GREEN}=== PIPELINE COMPLETED ==={RESET}"
  PRINT: "  Pipeline ID: {pipeline_id}"
  PRINT: "  Project ID: {project_id}"
  PRINT: "  Duration: {total_duration}s"
  PRINT: "  Steps: {completed_steps}/5"
  PRINT: "  Artifacts: pipeline_output.json"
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

```
IDLE ─────────> PRD_RUNNING ──────> PRD_COMPLETE ──────> PLAN_RUNNING
                     │                    │                    │
                     │ [fail]             │                    │
                     v                    v                    v
               PIPELINE_FAILED      (continue)          PLAN_COMPLETE
                                                              │
                                                              v
                                                        EXEC_RUNNING
                                                              │
                                                              v
                                                       EXEC_COMPLETE
                                                              │
                                                              v
                                                      ANALYST_RUNNING
                                                              │
                                            ┌─────────────────┴─────────────────┐
                                            │                                   │
                                   [no findings]                          [has findings]
                                            │                                   │
                                            v                                   v
                                    PIPELINE_COMPLETE                ANALYST_COMPLETE
                                                                              │
                                                                              v
                                                                       FIXER_RUNNING
                                                                              │
                                                                              v
                                                                       FIXER_COMPLETE
                                                                              │
                                                                              v
                                                                      PIPELINE_COMPLETE
```

---

## Error Codes

| Code | Description | Recovery |
|------|-------------|----------|
| PIPELINE-CORE-SKIP-NOT-ALLOWED | Cannot skip prd, plan, or exec | Remove from skip_steps |
| PIPELINE-NOT-RESUMABLE | Specified pipeline cannot be resumed | Start new pipeline |
| PIPELINE-PRD-NO-OUTPUT | PRD generation produced no output | Check mais_prd_gen logs |
| PIPELINE-PRD-MISSING | PRD file not found for plan step | Re-run PRD step |
| PIPELINE-PRD-FAILED | PRD generation failed after retries | Check error details |
| PIPELINE-PLAN-NO-OUTPUT | Plan creation produced no output | Check mais_plan_creator logs |
| PIPELINE-PLAN-MISSING | Plan file not found for exec step | Re-run plan step |
| PIPELINE-PLAN-FAILED | Plan creation failed after retries | Check error details |
| PIPELINE-EXEC-NO-OUTPUT | Executor produced no output | Check mais_executor logs |
| PIPELINE-EXEC-FAILED | Execution failed after retries | Check error details |
| PIPELINE-TARGET-MISSING | Target path for analyst not found | Check exec output |
| PIPELINE-ANALYST-NO-OUTPUT | Analyst produced no output | Check mais_analyst_debug logs |
| PIPELINE-ANALYST-FAILED | Analysis failed after retries | Check error details |
| PIPELINE-ANALYSIS-MISSING | Analysis file not found for fixer | Re-run analyst step |
| PIPELINE-FIXER-NO-OUTPUT | Fixer produced no output | Check mais_fixer logs |
| PIPELINE-FIXER-FAILED | Fixing failed after retries | Check error details |
| PIPELINE-FAILED | Pipeline failed (generic) | Check errors array |

---

## DoD (Hard)

### Pre-Flight (D0)
- [ ] `rules.md` leído
- [ ] `CLAUDE.md` leído
- [ ] `agents.json` accesible
- [ ] Pipeline ID generado O resumido
- [ ] `pipeline_context.json` creado/cargado
- [ ] Options validadas

### Each Step (D1-D5)
- [ ] State actualizado ANTES de ejecutar
- [ ] `pipeline_context.json` escrito DESPUÉS de completar
- [ ] History entry añadida
- [ ] Checkpoint guardado
- [ ] Artifacts actualizados con paths correctos

### Finalization (D6)
- [ ] `state.current_step = PIPELINE_COMPLETE`
- [ ] `pipeline_output.json` generado
- [ ] Summary impreso
- [ ] All artifacts populados

### Output Verification
```bash
jq '.state.current_step' .claude/Framework/commands/mais_dev_team/PIPE-*/pipeline_context.json  # debe ser PIPELINE_COMPLETE
jq '.state.completed_steps' .claude/Framework/commands/mais_dev_team/PIPE-*/pipeline_context.json  # debe ser 5
ls .claude/Framework/commands/mais_dev_team/PIPE-*/checkpoints/  # debe tener 5 archivos
cat .claude/Framework/commands/mais_dev_team/PIPE-*/pipeline_output.json  # debe tener summary completo
```

---

## Usage Examples

```bash
# Start new pipeline
/mais_dev_team "Build a REST API for task management with JWT auth"

# Start with scope
/mais_dev_team "Build a dashboard" --scope=MVP+

# Resume most recent
/mais_dev_team --resume

# Resume specific
/mais_dev_team --resume=PIPE-API0-0002

# List resumable
/mais_dev_team --list

# Skip analyst and fixer (for quick iterations)
/mais_dev_team "..." --skip_steps=analyst,fixer
```

---

*MAIS+ Framework - Dev Team Pipeline v1.0*
