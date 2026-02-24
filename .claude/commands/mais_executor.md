---
name: mais_executor
description: "Plan executor with deterministic execution, agent dispatch, checkpoint validation, hard completion rules. Mandatory subphase marking."
agent: mais_master_orchestrator
context: fork
---

# MAIS+ Executor v2.1

Deterministic plan executor. Zero-early-exit guarantee. **Mandatory subphase marking.**

---

## CRITICAL: COMPLETE EXECUTION RULE

```
FULL_EXECUTION_MANDATORY: Este comando DEBE ejecutarse COMPLETO sin interrupciones.
STOP_CONDITIONS (UNICO): E7 Final Validation completada EXITOSAMENTE.
NO_STOP: Errores recuperables -> AUTO-RETRY (E11 Self-Healing) -> CONTINUAR.
ABORT_ONLY: Critical blocker insolucionable tras 3 reintentos + E11 agotado.

```

---

## TOON Reading (Token Optimization)

```
TOON_PATTERN: When reading JSON files, prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json

APPLIES TO:
  - implementation_plan.json -> implementation_plan.toon
  - progress_executor.json -> progress_executor.toon
  - executor_memory.json -> executor_memory.toon
  - All reports and evidence files
```

## IA-First Contract

### Inputs/Outputs
```
INPUT: implementation_plan.json | implementation_plan_atdd.json
OUTPUT: .claude/Framework/commands/mais_executor/ (progress_executor.json | execution.log | snapshots/ | executor_memory.json)
MANDATORY: UPDATE plan after EACH subphase (E9)
```

### Hard Rules (NON-NEGOTIABLE)
```
# F-002 FIX: DYNAMIC MINIMUM SUBPHASES
MINIMUM_SUBPHASES: CALCULATED = MAX(plan.total_subphases * 0.80, 5)
  # Examples: 50 subphases -> 40 minimum | 10 subphases -> 8 minimum | 5 subphases -> 5 minimum
  # Avoid impossible thresholds for very small plans:
  IF MINIMUM_SUBPHASES > plan.total_subphases: MINIMUM_SUBPHASES = plan.total_subphases

LOOP: WHILE completed < total CONTINUE | BREAK: ALL done OR USER_ABORT
NO_ESCAPE: CANNOT exit without E7 | CANNOT skip without log+approval
MANDATORY_WRITE: AFTER each subphase -> WRITE status/completed_at/completed_by/notes
```

---

## External Templates

| Template | Path | Purpose |
|----------|------|---------|
| Output Formatting | `.claude/core/templates/executor/output_formatting.md` | ANSI colors, ETA, progress bar |
| Memory Bank | `.claude/core/templates/executor/memory_bank.md` | E12 structure |
| Self-Healing | `.claude/core/templates/executor/self_healing.md` | E11 system |
| Predictive | `.claude/core/templates/executor/predictive.md` | E10 risk detection |
| TUI Dashboard | `.claude/core/templates/executor/tui_dashboard.md` | E13 terminal UI |
| Error Codes | `.claude/core/templates/executor/error_codes.md` | EXEC-* codes |

---

## Execution Protocol (E0-E9)

### E0: Pre-Flight, Reentry & Agent Preview (Gem 9)
```
EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command mais_executor --memory --agents --templates plans/implementation_plan.json --output json
OUTPUT: { context, errors, warnings }
IF errors.length > 0: ERROR EXEC-PREFLIGHT-FAILED

# PLAN RESOLUTION (auto-detect if not specified)
EXECUTE: node .claude/core/scripts/script_executor/plan-resolver.js --resolve [--path {plan_path}] --output json
  -> result: { plan_path, plan_type, project_id, valid }

IF result.error === 'PLAN-NOT-FOUND': ERROR EXEC-NO-PLAN

# PLAN VALIDATION
EXECUTE: node .claude/core/scripts/shared/spec-validator.js --spec plan --path {plan_path} --output json
VALIDATE: valid === true
IF valid === false: ERROR EXEC-INVALID-PLAN {errors}

# COMPATIBILITY CHECK
EXECUTE: node .claude/core/scripts/shared/compatibility-bridge.js --source plan --target executor --path {plan_path} --output json
VALIDATE: score >= 0.70
IF score < 0.70: WARN "Plan may not be fully compatible with Executor"

# AGENT ASSIGNMENT PREVIEW
PRINT: "{BOLD}=== Agent Assignment Preview ==={RESET}"
FOR each subphase IN plan:
  agent = subphase.assigned_agent OR derive from domain
  secondary = subphase.secondary_agent
  PRINT: "  {subphase.id}: {agent}" + (IF secondary: " (fallback: {secondary})")

# REENTRY DETECTION
IF progress_executor.json EXISTS:
  SWITCH status:
    INITIALIZING: SHOW "Crashed during init", PROMPT restart|view
    RUNNING: PROMPT resume|fresh -> RECORD reentry
    BLOCKED: SHOW blocked, PROMPT retry|skip|abort -> RECORD reentry
    PAUSED:  PROMPT resume|review -> RECORD reentry
    FAILED:  SHOW failures, PROMPT restart|view -> RECORD reentry
    COMPLETED: PROMPT re-run|view -> backup if re-run
ELSE: INIT fresh progress_executor.json

# TUI MODE SELECTION
PRINT: "{BOLD}=== TUI Dashboard Options ==={RESET}"
PRINT: "  --tui            : Dashboard in NEW terminal window (DEFAULT - multi-monitor)"
PRINT: "  --tui-inline     : Dashboard in current terminal (blocks terminal)"
PRINT: "  no flag          : Standard output with progress bars"

IF user provides --tui:
  LAUNCH detached TUI using cross-platform launcher:
    COMMAND: node .claude/core/scripts/executor/launch-tui.js
  TUI reads from progress_executor.json (shared state)
  Main terminal stays FREE for other work
  AUTO-DETECTS platform: Windows/Linux/macOS/WSL

IF user provides --tui-inline:
  RUN TUI inline:
    COMMAND: MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/launch-tui.js
```

### E1: Progress Init
```
EXECUTE: node .claude/core/scripts/script_executor/progress-init.js --init --plan-path {plan_path} --output json
  -> result: { executor_id, progress_path, plan_type, project_id, subphases_count }

TEMPLATE: progress_executor.json (SEE: core/templates/progress/progress_executor.json)

FIELDS:
 executor_id: EXEC-{project_id}-{timestamp}
 plan_type: TRADITIONAL | ATDD (detected from plan.metadata.methodology)
 plan_path: path to implementation_plan*.json
 started: now() ISO8601
 status: RUNNING
 hard_rules: { minimum_subphases: CALCULATED_FROM_SCOPE, completed_count: 0, minimum_met: false, loop_iterations: 0 }
 execution_state: { current_phase, current_subphase, execution_order (FROM plan.dependency_graph.execution_order), completed/failed/skipped/blocked_subphases: [] }
 timing: { started_at: now(), eta_seconds: null, avg_subphase_seconds: null }
 checkpoints: { passed: [], failed: [], pending: [] }
 self_healing: { auto_retries: 0, auto_patches: 0, escalated: [] }
 reentries: [], snapshots: [], plan_writes: []
```

### E2: Execution Loop with ETA
```
# execution_order comes from: plan.dependency_graph.execution_order
INIT: execution_order (FROM plan) | loop_iteration = 0 | start_time = now()

MAIN_LOOP:
  WHILE completed_count < total_subphases:
    loop_iteration++
    IF loop_iteration > (total * 3): ERROR EXEC-INFINITE-LOOP, PAUSE

    FOR subphase_id IN execution_order:
      IF IN completed|skipped|(failed AND NOT retry): CONTINUE

      # PREDICTIVE CHECK (GC3) -> SEE: templates/executor/predictive.md
      prediction = CALL E10: Predict(subphase_id)
      IF prediction.risk == HIGH: PRINT warning + suggestion

      # CHECKPOINT BEFORE
      checkpoint = FIND checkpoint after previous
      IF checkpoint EXISTS AND NOT passed: CALL E5 | IF fail: BLOCK

      # EXECUTE
      SET current_subphase = subphase_id | WRITE progress_executor.json
      result = CALL E3(subphase_id)

      SWITCH result:
        SUCCESS:
          completed_count++
          CALL E4(snapshot)
          CALL E9(mark plan)
          CALL UpdateETA() -> SEE: templates/executor/output_formatting.md
          PRINT ProgressBar
        FAILED:
          # SELF-HEALING (GC2) -> SEE: templates/executor/self_healing.md
          healing = CALL E11: SelfHeal(subphase_id, failure_reason)
          IF healing.resolved: RETRY E3 (max 3 times)
          ELSE: ADD failed, LOG error, CONTINUE
        BLOCKED: SET status=BLOCKED, CALL E6, BREAK

    IF completed_count >= MINIMUM_SUBPHASES: minimum_met = true
    IF completed_count >= total: status=COMPLETED, BREAK
    IF user_abort: status=ABORTED, BREAK

CALL E7: Final Validation
```

### E3: Execute Subphase
```
INPUT: SP-{PHASE}-{NN}
# Agent field resolution: assigned_agent takes priority, agent as fallback
READ: assigned_agent (OR agent as fallback), secondary_agent, tasks[], dod[], evidence[], dependencies[]
subphase_type = EXTRACT phase from subphase_id (SP-SKELETON -> skeleton, SP-CORE -> core, etc.)

# DEPENDENCY CHECK
FOR dep IN dependencies: IF NOT IN completed: ERROR EXEC-DEP-NOT-MET, RETURN BLOCKED

# MEMORY BANK LOOKUP (MR2) -> SEE: templates/executor/memory_bank.md
memory = READ .claude/Framework/commands/mais_executor/executor_memory.json
similar_failures = memory.failure_patterns WHERE subphase_type == current.type
IF similar_failures.count > 2: PRINT known fixes

# DISPATCH
PRINT: "{MAGENTA}[AGENT]{RESET} Dispatching {assigned_agent} for {subphase_id}"
PROMPT = "PROJECT:{project_id} SUBPHASE:{id}:{name} STACK:{stack} OBJECTIVE:{objective} TASKS:{tasks} DOD:{dod} CLEANCODE:Read .claude/core/cleanCode/{stack}.yaml and APPLY ALL rules"
TRY: result = Task({subagent_type: assigned_agent, prompt: PROMPT})
CATCH: IF secondary_agent: RETRY with secondary ELSE RETURN FAILED

# DoD VERIFY
FOR item IN dod: IF NOT evidence_found: LOG missing
RETURN: IF critical_done AND dod_verified > 0: SUCCESS ELSE FAILED

# F-020 FIX: CSP/SECURITY FOR UI TASKS
IF subphase_type IN [skeleton, core] AND stack IN [html, react, vue, angular]:
  # CSP Header Requirements for Google Fonts (MAIS+ brand fonts)
  CSP_TEMPLATE = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'"

  # Check if HTML uses external fonts
  IF file_contains("fonts.googleapis.com") OR file_contains("fonts.gstatic.com"):
    ENSURE: CSP meta tag present with font-src https://fonts.gstatic.com
    ENSURE: CSP meta tag present with style-src https://fonts.googleapis.com
    IF CSP missing OR incorrect:
      ADD: <meta http-equiv="Content-Security-Policy" content="{CSP_TEMPLATE}">

# F-011 FIX: ES MODULES CORS VALIDATION
IF file_contains('type="module"') OR file_contains("type='module'"):
  # ES Modules require HTTP/HTTPS server, cannot run from file://
  IF deployment_context == "file://" OR project_constraints CONTAINS "zero_server":
    WARN: "ES Modules detected but file:// context will cause CORS errors"
    SUGGEST: "Either: (1) Use local server (npx serve, python -m http.server), OR (2) Convert to classic scripts (no type=module)"
    ADD_TO_RISKS: "CORS_ERROR_RISK: ES Modules require HTTP server"
    DO NOT MARK: PASS if browser-based test needed and no server available
```

### E4: Snapshot (MANDATORY)
```
EXECUTE: node .claude/core/scripts/script_executor/snapshot-creator.js --create
  --project-id {project_id} --subphase-id {subphase_id} --agent {agent}
  --duration {seconds} --result {SUCCESS|FAILED}
  [--dod-verified "item1,item2"] [--dod-missing "item1"]
  [--evidence "path1,path2"] [--files "file1,file2"]
  [--tests "test1"] [--notes "notes"]
  --output json
  -> result: { snapshot_path, subphase_id, timestamp, dod_complete }

PATH: .claude/Framework/commands/mais_executor/snapshots/{project_id}/{subphase_id}.json
SNAPSHOT STRUCTURE:
{ subphase_id, timestamp, phase, agent, duration_seconds, result, dod_verified, dod_missing, evidence_paths, files_modified, tests_affected, notes }
APPEND reference to progress_executor.snapshots[]
```

### E5: Checkpoint Validation
```
INPUT: checkpoint_id
FOR criterion IN criteria:
  SWITCH type: test_count|coverage|lint|build -> RUN command, VERIFY
IF all_criteria_met: ADD passed, PRINT "{GREEN}[CHK]{RESET} PASSED", RETURN PASS
ELSE: ADD failed, PRINT "{RED}[CHK]{RESET} FAILED", RETURN FAIL
```

### E5.5: Verify Loop (F-019 Fix)
```
# RUNNABILITY_GAP RULE - CRITICAL
# If verification requires browser/runtime that CANNOT be performed in current context:
#   DO NOT mark PASS
#   DECLARE: status=RUNNABILITY_GAP, reason="Cannot verify without [browser/runtime]"
#   LOG: gap_type, required_tools, suggested_action
#
# Examples of RUNNABILITY_GAP scenarios:
#   - E2E tests requiring Playwright (browser automation)
#   - Visual regression tests (screenshot comparison)
#   - Performance tests (Lighthouse/DevTools)
#   - Accessibility tests with screen reader
#
# WHEN RUNNABILITY_GAP detected:
#   PRINT: "{YELLOW}[RUNNABILITY-GAP]{RESET} Cannot verify {criterion} in current execution context"
#   PRINT: "  Required: {required_tool}"
#   PRINT: "  Suggested: Run verification separately with /mais_playwright or manual verification"
#   SET: checkpoint_status = GAP (not PASS, not FAIL)
#   CONTINUE to next checkpoint
```

### E6: Handle Blocker
```
UPDATE: status=BLOCKED, ADD blocked_subphases
PRINT: "{RED}[BLOCKED]{RESET} {subphase_id}: {reason}"
PROMPT: WAIT|RETRY|SKIP|ABORT
  WAIT -> status=PAUSED, EXIT
  RETRY -> IF secondary: RETRY E3
  SKIP -> REQUIRE reason, ADD skipped, CONTINUE
  ABORT -> REQUIRE "ABORT", status=ABORTED, EXIT
```

### E7: Final Validation
```
1. SUBPHASES: IF any NOT IN [COMPLETED,SKIPPED]: ERROR EXEC-INCOMPLETE
2. CHECKPOINTS: IF any NOT passed: ERROR EXEC-CHECKPOINT-FAILED
3. MINIMUM: IF completed < MINIMUM_SUBPHASES AND NOT override: ERROR EXEC-MINIMUM-NOT-MET
4. PLAN_INTEGRITY: IF any missing fields: ERROR EXEC-PLAN-INCOMPLETE
5. ATDD: IF tests RED: WARNING | IF acceptance NOT VALIDATED: WARNING

IF ALL pass:
  status=COMPLETED
  PRINT: "{GREEN}=== EXECUTION COMPLETED ==={RESET}"
  PRINT: Summary (time, subphases, agents, self_healing_stats)

  # MEMORY WRITE (MANDATORY)
  EXECUTE: node .claude/core/scripts/operativa/memory-bank-writer.js
           "mais_executor" "executor/{project_id}" "status:completed,subphases:{count},agents:{agent_count},healing:{auto_patches}" "{plan_path}" "Execution completed for {project_id}"

  # POST-EXECUTION HOOK (E14) - RESEARCH-06 Self-Correction
  # Extracts patterns, updates executor_memory, syncs to maisMemory, logs metrics
  EXECUTE: node .claude/hooks/post-execution.js --session progress_executor.json

  RETURN SUCCESS
ELSE: status=FAILED, LIST failures, RETURN FAILED
```

### E8: Reentry Recovery
```
ON START: IF .claude/Framework/commands/mais_executor/progress_executor.json EXISTS:
  READ: status, completed, failed, blocked
  VERIFY snapshots in .claude/Framework/commands/mais_executor/snapshots/{project_id}/ (REBUILD if missing)
  SWITCH status:
    INITIALIZING: "Crashed during init. RESTART|VIEW"
    RUNNING: "Interrupted at {current}. RESUME|FRESH"
    BLOCKED: "Blocked at {id}: {reason}. RETRY|SKIP|ABORT"
    PAUSED:  "Paused. RESUME|REVIEW"
    FAILED:  "Failed: {list}. RESTART|VIEW"
    COMPLETED: "Previous run completed. VIEW|RE-RUN (backup first)"
  USER selects -> RECORD reentry, GOTO E2 (or E1 if FRESH/RESTART)
ELSE: GOTO E1
```

### E9: Mark Plan Subphase (MANDATORY)
```
INPUT: subphase_id, result_status

EXECUTE: node .claude/core/scripts/script_executor/plan-marker.js --mark
  --plan-path {plan_path} --subphase-id {subphase_id} --status {status}
  --completed-by {agent} --notes "{notes}" --actual-time {minutes}
  --output json
  -> result: { success, subphase_id, status, fields_updated, completed_at, plan_path }

IF result.success == false: ERROR EXEC-PLAN-MARK-FAILED
IF plan_type == ATDD: UPDATE test_inventory, acceptance_criteria
UPDATE: progress_executor.json plan_writes[] (automatic via script)
```

---

## Extended Operations (Templates)

| Phase | Template File |
|-------|---------------|
| E10: Predict Failure | `templates/executor/predictive.md` |
| E11: Self-Healing | `templates/executor/self_healing.md` |
| E12: Memory Bank | `templates/executor/memory_bank.md` |
| E13: TUI Dashboard | `templates/executor/tui_dashboard.md` |
| E14: Post-Execution Hook | `templates/executor/post_execution_hook.md` |

---

## Agent Dispatch Contract
```
PRIMARY: Task({subagent_type: assigned_agent, prompt: CONTEXT+SUBPHASE+DOD})
FALLBACK: IF fail AND secondary: RETRY
VALIDATE: agent IN agents.json
MEMORY: UPDATE agent_performance after execution
```

---

## Error Codes
SEE: `templates/executor/error_codes.md`

| Code | Recovery |
|------|----------|
| EXEC-NO-PLAN | Run plan_creator |
| EXEC-INVALID-PLAN | Fix structure |
| EXEC-DEP-NOT-MET | Complete deps |
| EXEC-MINIMUM-NOT-MET | Continue or override |
| EXEC-CHECKPOINT-FAILED | Fix or skip |
| EXEC-RUNNABILITY-GAP | Declare GAP, continue (F-019) |
| EXEC-AGENT-FAIL | Retry secondary |
| EXEC-INCOMPLETE | Continue |
| EXEC-INFINITE-LOOP | User intervention |
| EXEC-PLAN-INCOMPLETE | E9 write |
| EXEC-HEAL-FAILED | Manual intervention |
| EXEC-PREDICT-HIGH-RISK | Review suggestion |

---

## DoD (Hard)

### Pre-Execution (E0)
- [ ] `rules.md` leído
- [ ] `CLAUDE.md` leído
- [ ] `agents.json` accesible
- [ ] `.claude/Framework/commands/mais_executor/executor_memory.json` existe (o creado)
- [ ] Plan cargado y validado (JSON + project_id + subphases)
- [ ] Reentry detectado O fresh init completado
- [ ] Agent Assignment Preview mostrado

### Loop Execution (E2)
- [ ] `execution_order` seguido
- [ ] Dependencias validadas ANTES de cada subphase
- [ ] Checkpoints ejecutados en boundaries
- [ ] `loop_iterations` loggeado
- [ ] Infinite loop detection activo (`total * 3`)

### Mandatory Writes
- [ ] E9 ejecutado DESPUÉS de cada subphase
- [ ] `implementation_plan*.json` actualizado con: status, completed_at, completed_by, notes
- [ ] `progress_executor.json` escrito atómicamente
- [ ] `.claude/Framework/commands/mais_executor/executor_memory.json` actualizado al final de sesión

### Minimum Threshold
- [ ] `completed_count >= minimum_subphases` antes de permitir COMPLETED
- [ ] `minimum_met = true` verificado en E7
- [ ] Si override: `user_override = true` documentado

### Self-Healing (E11)
- [ ] `auto_retries < 3` por subphase
- [ ] Fallos escalados registrados en `escalated[]`
- [ ] Patches exitosos loggeados en `successful_patches[]`
- [ ] `max_auto_patches <= 10` por sesión

### Output Verification
- [ ] `status = COMPLETED` en `progress_executor.json`
- [ ] Todas las subphases del plan pobladas
- [ ] `.claude/Framework/commands/mais_executor/executor_memory.json` actualizado con sesión
- [ ] Snapshots en `.claude/Framework/commands/mais_executor/snapshots/{project_id}/`
- [ ] Summary impreso (time, subphases, agents, self_healing_stats)
- [ ] agentMemory.json actualizado (memory-bank-writer.js ejecutado)

```

---

## Output Chunking (16k Token Limit Protection)

Large execution outputs (snapshots, progress updates, agent reports) can exceed the 16k token limit. The executor implements chunking to prevent failures.

### Chunk Protocol
```
# CHECK if output needs chunking
EXECUTE: node .claude/core/scripts/shared/chunk-integration.js --check --command mais_executor --input {progress_file}

IF needsChunking === true:
  # Chunk the progress output
  EXECUTE: node .claude/core/scripts/shared/chunk-integration.js --command mais_executor --project {project_id} --input {progress_file}
  
  PRINT: "[EXECUTOR] Progress output chunked into {totalChunks} parts"
  PRINT: "[EXECUTOR] Session ID: {sessionId}"
  PRINT: "[EXECUTOR] Resume with: /mais_executor --resume {sessionId}"

# SNAPSHOT CHUNKING (per subphase)
IF snapshot_size > 10k tokens:
  CHUNK snapshot into parts
  WRITE: snapshots/{project_id}/SP-{PHASE}-{NN}/chunk-001.md
  APPEND: chunk-002.md, chunk-003.md as needed
  MANIFEST: snapshots/{project_id}/SP-{PHASE}-{NN}/manifest.json

### Resume from Chunk
```
IF --resume {sessionId} provided:
  1. READ: .claude/Framework/chunks/{sessionId}/manifest.json
  2. FIND: last completed chunk
  3. READ: resume_token from last chunk
  4. CONTINUE: execution from resume point
  5. APPEND: new chunks to same session

### Safety Guarantees
```
- NO DATA LOSS: All execution state preserved in chunks
- CHUNK AWARENESS: Each chunk marked with N/M and resume_token
- AUTO-RESUME: Can continue from any interrupted point
- CONSOLIDATE: Full output available via --consolidate flag

---

*MAIS+ Framework - Executor v2.1*
