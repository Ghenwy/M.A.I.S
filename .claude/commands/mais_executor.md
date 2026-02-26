---
name: mais_executor
description: "Plan executor with deterministic execution, agent dispatch, checkpoint validation, hard completion rules. Mandatory subphase marking."
agent: mais_master_orchestrator
context: fork
---

## MAIS+ Executor v2.1

> **CRITICAL EXECUTION DIRECTIVE (READ BEFORE ANYTHING ELSE)**
>
> YOU are executing this command as `mais_master_orchestrator`. This is NOT a delegation task.
> DO NOT re-route execution to a different agent. YOU are the orchestrator.
> YOU MUST read the implementation plan, execute subphases sequentially, dispatch to sub-agents as needed,
> and write progress to `.claude/Framework/commands/mais_executor/`.
> If you cannot execute, declare `RUNNABILITY_GAP` and HALT. Do NOT delegate the executor role.

Deterministic plan executor. Zero-early-exit guarantee. Mandatory subphase marking.

---

## CRITICAL: COMPLETE EXECUTION RULE
- FULL_EXECUTION_MANDATORY: Este comando DEBE ejecutarse COMPLETO sin interrupciones.
- STOP_CONDITIONS (UNICO): E7 Final Validation completada EXITOSAMENTE.
- NO_STOP: Errores recuperables -> AUTO-RETRY (E11 Self-Healing) -> CONTINUAR.
- ABORT_ONLY: Critical blocker insolucionable tras 3 reintentos + E11 agotado.

---

## TOON Reading (Token Optimization)
- See Shared Toon pattern and DoD base references for details:
- .claude/templates/shared/toon-pattern.md
- .claude/templates/shared/dod-base.md

---

## IA-First Contract

### Inputs/Outputs
- INPUT: implementation_plan.json | implementation_plan_atdd.json
- OUTPUT: .claude/Framework/commands/mais_executor/ (progress_executor.json | execution.log | snapshots/ | executor_memory.json)
- MANDATORY: UPDATE plan after EACH subphase (E9)

### Hard Rules (NON-NEGOTIABLE)
- MINIMUM_SUBPHASES: CALCULATED = MAX(plan.total_subphases * 0.80, 5) (capped at total)
- Write mandatory logs after each subphase
- Ensure dependencies are satisfied before progressing

---

## External Templates (reference only)
- Output Formatting: .claude/templates/executor/output_formatting.md
- Memory Bank: .claude/templates/executor/memory_bank.md
- Self-Healing: .claude/templates/executor/self_healing.md
- Predictive: .claude/templates/executor/predictive.md
- TUI Dashboard: .claude/templates/executor/tui_dashboard.md
- Post-Execution Hook: .claude/templates/executor/post_execution_hook.md
- Hook Script: .claude/hooks/post-execution.js
- Error Codes: See error_codes.md reference
- Verify: .claude/templates/executor/verify.md

---

## Execution Protocol (E0-E9)
### E0: Pre-Flight, Reentry & Agent Preview (Gem 9)
EXECUTE: Preflight to verify command, memory, agents, and templates
OUTPUT: context, errors, warnings
IF errors.length > 0: ERROR EXEC-PREFLIGHT-FAILED
PLAN RESOLUTION: Resolve plan path and type
→ result: { plan_path, plan_type, project_id, valid }
IF result.error === 'PLAN-NOT-FOUND': ERROR EXEC-NO-PLAN
PLAN VALIDATION: Validate plan with spec validator
VALIDATE: valid === true
IF valid === false: ERROR EXEC-INVALID-PLAN {errors}
COMPATIBILITY CHECK: Check plan-executor compatibility
VALIDATE: score >= 0.70
IF score < 0.70: WARN "Plan may not be fully compatible with Executor"
AGENT ASSIGNMENT PREVIEW: Show mapping of subphases to agents

---

## E1: Progress Init
EXECUTE: node .claude/core/scripts/script_executor/progress-init.js --init --plan-path {plan_path} --output json
-> result: { executor_id, progress_path, plan_type, project_id, subphases_count }

---

## E2: Execution Loop with ETA
# Pseudo-loop overview (condensed):
- execution_order comes from plan.dependency_graph.execution_order
- LOOP over execution_order: execute subphases in order
- AGENT PREDICTION: Evaluate risk using E10
- CHECKPOINT BEFORE: locate checkpoint after previous step
- DISPATCH: call E3 for subphase; on success update state and E4, E9; on failure trigger E11 or continue
- Termination: when completed_count >= MINIMUM_SUBPHASES and total reached

---

## E3: Execute Subphase
- INPUT: SP-{PHASE}-{NN}
- DEPENDENCY CHECK: ensure dependencies completed; otherwise BLOCKED
- MEMORY BANK LOOKUP (MR2): memory = READ .claude/Framework/commands/mais_executor/executor_memory.json
- DISPATCH: agent dispatch with PROMPT; if primary fails, retry with secondary
- DoD VERIFY: verify evidence and DOD alignment
- If critical issue found: LOG, escalate, and may block
- After success: write snapshot, update plan, and log progress

---

## E4: Snapshot (MANDATORY)
EXECUTE: node .claude/core/scripts/script_executor/snapshot-creator.js --create
--project-id {project_id} --subphase-id {subphase_id} --agent {agent}
--duration {seconds} --result {SUCCESS|FAILED}
  [--dod-verified item1,item2] [--dod-missing item1]
  [--evidence "path1,path2"] [--files "file1,file2"]
-> result: { snapshot_path, subphase_id, timestamp, dod_complete }

---

## E5: Checkpoint Validation
- INPUT: checkpoint_id
- FOR criterion IN criteria: RUN corresponding checks
- If all criteria met: PASSED; else: FAILED

---

## E5.5: Verify Loop (F-019 Fix)
- RUNNABILITY_GAP RULE: If verification cannot be performed in current context, declare RUNNABILITY_GAP
- If RUNNABILITY_GAP detected:
  - PRINT: "[RUNNABILITY-GAP] Cannot verify {criterion} in current execution context"
  - SET checkpoint_status = GAP
  - CONTINUE to next checkpoint

---

## E6: Handle Blocker
```
UPDATE: status=BLOCKED, ADD blocked_subphases
PRINT: "[BLOCKED] subphase: reason"
PROMPT: WAIT|RETRY|SKIP|ABORT
```

---

## E7: Final Validation
- SUBPHASES: IF any NOT IN [COMPLETED, SKIPPED]: EXEC-INCOMPLETE
- CHECKPOINTS: IF any NOT passed: EXEC-CHECKPOINT-FAILED
- MINIMUM: IF completed < MINIMUM_SUBPHASES AND NOT override: EXEC-MINIMUM-NOT-MET
- PLAN_INTEGRITY: IF any missing fields: EXEC-PLAN-INCOMPLETE
- ATDD: IF tests RED: WARNING
- ALL PASS: status=COMPLETED; print summary; write memory; post-exec hooks
- If not: status=FAILED

---

## E8: Reentry Recovery
- On start, if progress_executor.json exists, detect status and resume or fresh init

---

## E9: Mark Plan Subphase (MANDATORY)
- INPUT: subphase_id, result_status
- EXECUTE: plan-marker.js --mark
- UPDATE: progress_executor.json plan_writes[]
- OUTPUT: { success, subphase_id, status, fields_updated, completed_at, plan_path }

---

## E14: Post-Execution Learning Hook
- Goal: persist execution learnings in non-blocking mode after E7.
- EXECUTE: node .claude/hooks/post-execution.js --session-id {executor_id}
- TEMPLATE: .claude/templates/executor/post_execution_hook.md
- RULE: if hook fails, register warning and continue finalization (do not rollback completed execution).

---

## Output & Chunking
- Large outputs are chunked to respect token limits; see chunking docs

---

## Error Codes
- See: .claude/templates/errors/errors.md

---

*MAIS+ Framework - Executor v2.1*
