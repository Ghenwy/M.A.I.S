---
name: mais_dev_team_reference
description: "Reference metadata for /mais_dev_team pipeline command"
type: reference
command: mais_dev_team
---

# MAIS+ Dev Team Pipeline Reference v2.0

> **NAVIGATION**: [Quick Reference](#quick-reference) | [State Transitions](#state-transitions) | [Loop Flow](#loop-flow) | [Error Codes](#error-codes) | [Loop Progress](#loop-progress-format) | [Convergence](#convergence-criteria) | [DoD](#dod-checklist) | [Usage](#usage-examples)

---

## Quick Reference

| Item | Value |
|------|-------|
| Command | `/mais_dev_team` |
| Version | v2.0 - Until It Works Edition |
| Steps | 7 (D0-D6) + 3 transversal (D7-D9) |
| States | 18 |
| Max Iterations | 5 |
| Stagnation Threshold | 3 |
| Default Scope | MVP |

---

## State Transitions

### State Diagram

```
IDLE -> PRD_RUNNING -> PRD_COMPLETE -> PLAN_RUNNING -> PLAN_COMPLETE
                                                           |
                                                           v
                                                     EXEC_RUNNING
                                                           |
                                                           v
                                                    EXEC_COMPLETE
                                                           |
                                                           v
                                                  ANALYST_RUNNING
                                                           |
                                     +---------------------+---------------------+
                                     |                                           |
                              [no findings]                                [has findings]
                                     |                                           |
                                     v                                           v
                             PIPELINE_COMPLETE                           ANALYST_COMPLETE
                                                                                 |
                                                                                 v
                                                                          FIXER_RUNNING
                                                                                 |
                                                                                 v
                                                                          FIXER_COMPLETE
                                                                                 |
                                                                                 v
                                                                          VERIFY_RUNNING
                                                                                 |
                                                           +---------------------+---------------------+
                                                           |                                           |
                                                    [all pass]                                   [checks fail]
                                                           |                                           |
                                                           v                                           v
                                                   VERIFY_COMPLETE ----(loop)----> ANALYST_RUNNING
                                                           |                  (if iterations < max)
                                                           v
                                                  PIPELINE_COMPLETE

OnError -> PIPELINE_FAILED | OnPause -> PAUSED | OnAbort -> ABORTED
```

### State Table

| State | Previous | Next (success) | Next (fail) |
|-------|----------|----------------|-------------|
| IDLE | - | PRD_RUNNING | - |
| PRD_RUNNING | IDLE | PRD_COMPLETE | PIPELINE_FAILED |
| PRD_COMPLETE | PRD_RUNNING | PLAN_RUNNING | - |
| PLAN_RUNNING | PRD_COMPLETE | PLAN_COMPLETE | PIPELINE_FAILED |
| PLAN_COMPLETE | PLAN_RUNNING | EXEC_RUNNING | - |
| EXEC_RUNNING | PLAN_COMPLETE | EXEC_COMPLETE | PIPELINE_FAILED |
| EXEC_COMPLETE | EXEC_RUNNING | ANALYST_RUNNING | - |
| ANALYST_RUNNING | EXEC_COMPLETE | ANALYST_COMPLETE or PIPELINE_COMPLETE | PIPELINE_FAILED |
| ANALYST_COMPLETE | ANALYST_RUNNING | FIXER_RUNNING or SKIP to D6 | - |
| FIXER_RUNNING | ANALYST_COMPLETE | FIXER_COMPLETE | PIPELINE_FAILED |
| FIXER_COMPLETE | FIXER_RUNNING | VERIFY_RUNNING | - |
| VERIFY_RUNNING | FIXER_COMPLETE | VERIFY_COMPLETE or VERIFY_FAILED | PIPELINE_FAILED |
| VERIFY_COMPLETE | VERIFY_RUNNING | PIPELINE_COMPLETE | - |
| VERIFY_FAILED | VERIFY_RUNNING | ANALYST_RUNNING (loop) or PIPELINE_FAILED | - |
| PIPELINE_COMPLETE | VERIFY_COMPLETE or ANALYST_COMPLETE | - | - |
| PIPELINE_FAILED | Any | - | - |
| PAUSED | Any | (resume to previous) | - |
| ABORTED | Any | - | - |

---

## Loop Flow

```
D4 (Analyst) -> D5 (Fixer) -> D5.5 (Verify) -> D4 (loop on failure)
                                      |
                           +----------+----------+
                           |                     |
                     [build+test PASS]    [build/test FAIL]
                           |                     |
                           v                     v
                    VERIFY_COMPLETE        VERIFY_FAILED
                           |                     |
                           v                     v
                  PIPELINE_COMPLETE      current_iteration++
                                                 |
                                                 v
                                          GOTO D4 (Analyst)
```

---

## Error Codes

### Pipeline Error Codes

| Code | Description | Recovery |
|------|-------------|----------|
| PIPELINE-CORE-SKIP-NOT-ALLOWED | Cannot skip prd, plan, or exec | Remove from skip_steps |
| PIPELINE-NOT-RESUMABLE | Pipeline cannot be resumed | Start new pipeline |
| PIPELINE-PRD-NO-OUTPUT | PRD generation produced no output | Check mais_prd_gen logs |
| PIPELINE-PRD-MISSING | PRD file not found | Re-run PRD step |
| PIPELINE-PLAN-NO-OUTPUT | Plan produced no output | Check mais_plan_creator logs |
| PIPELINE-PLAN-MISSING | Plan file not found | Re-run plan step |
| PIPELINE-EXEC-NO-OUTPUT | Executor produced no output | Check mais_executor logs |
| PIPELINE-TARGET-MISSING | Target path not found | Check exec output |
| PIPELINE-ANALYST-NO-OUTPUT | Analyst produced no output | Check mais_analyst_debug logs |
| PIPELINE-FIXER-NO-OUTPUT | Fixer produced no output | Check mais_fixer logs |

### Verify Error Codes

| Code | Description | Recovery |
|------|-------------|----------|
| PIPELINE-VERIFY-NO-TARGET | No target path configured | Check exec output dir |
| PIPELINE-VERIFY-TARGET-NOT-FOUND | Target directory missing | Verify executor created files |
| PIPELINE-VERIFY-UNKNOWN-STACK | Cannot detect stack | Specify stack manually |
| PIPELINE-VERIFY-CHECKS-FAILED | Build or tests failed | Loop to D4 for auto-fix |
| PIPELINE-VERIFY-STAGNATION | No progress after recovery | All 5 strategies exhausted |
| PIPELINE-VERIFY-MAX-ITERATIONS | Loop limit reached | Increase max_iterations or manual fix |

---

## Loop Progress Format

### Output Format

```
[LOOP {iteration}/{max}] Analyst -> Fixer -> Verify
  Build: {PASS|FAIL} | Tests: {passed}/{total} ({failed} failed) | Lint: {PASS|WARN|SKIP}
  Stagnation: {count}/{threshold}
  Convergence: {Progressing|Estancado|Regressing}
  Recovery: {None|Memory|Backtrace|AgentSwitch|Simplify|Decompose}
  Next: {next_action}...
```

### Example Output

```
[LOOP 2/5] Analyst -> Fixer -> Verify
  Build: FAIL | Tests: 8/15 (7 failed) | Lint: PASS
  Stagnation: 1/3
  Convergence: Progressing
  Recovery: Backtrace
  Next: Re-analyzing with error context from causal node...
```

### Convergence Statuses

| Status | Description | Action |
|--------|-------------|--------|
| Progressing | Error signature changed | Continue loop |
| Estancado | Same error signature | Trigger recovery strategy |
| Regressing | More errors than before | Rollback + recovery |

---

## Convergence Criteria

### Stop Conditions

| Condition | Action | Priority |
|-----------|--------|----------|
| All checks pass | SUCCESS | 1 |
| same_error_twice | Trigger recovery | 2 |
| error_gets_worse | ROLLBACK | 3 |
| new_errors_introduced | ROLLBACK | 3 |
| max_iterations (5) | ESCALATE (last resort) | 6 |
| max_time_ms | ESCALATE | 7 |

---

## Auto-Recovery Strategies (SC0-SC5)

> **STATUS**: EN DESARROLLO hasta v2.1 - Protocolos definidos arquitectonicamente pero no implementados.

| SC# | Strategy | Trigger | Description |
|-----|----------|---------|-------------|
| SC0 | Memory Lookup | stagnation >= 1 | Search frameworkMemory for known solutions |
| SC1 | Backtracing | stagnation >= 1 | Rollback to last known good state |
| SC2 | Agent Switch | stagnation >= 2 | Dispatch different agent |
| SC3 | Simplification | stagnation >= 2 | Delete and regenerate problematic code |
| SC4 | Decomposition | stagnation >= threshold-1 | Break into smaller sub-issues |
| SC5 | Escalate | stagnation >= threshold | ERROR PIPELINE-VERIFY-STAGNATION |

*Implementation tracked in: convergence_config.json*

---

## DoD Checklist

### Pre-Flight (D0)

- [ ] `rules.md` leido
- [ ] `CLAUDE.md` leido
- [ ] `agents.json` accesible
- [ ] Pipeline ID generado O resumido
- [ ] `pipeline_context.json` creado/cargado
- [ ] Options validadas

### Each Step (D1-D5.5)

- [ ] State actualizado ANTES de ejecutar
- [ ] `pipeline_context.json` escrito DESPUES de completar
- [ ] History entry anadida
- [ ] Checkpoint guardado
- [ ] Artifacts actualizados con paths correctos

### Verify Step (D5.5)

- [ ] Stack detectado correctamente
- [ ] Build ejecutado (si aplica)
- [ ] Tests ejecutados (si aplica)
- [ ] Resultados capturados en `context.verify_results`
- [ ] Loop logic evaluado (iteration < max AND not stagnated)

### Finalization (D6)

- [ ] `state.current_step = PIPELINE_COMPLETE`
- [ ] `pipeline_output.json` generado
- [ ] Summary impreso
- [ ] All artifacts populados

### Output Verification

```bash
jq '.state.current_step' .claude/Framework/commands/mais_dev_team/PIPE-*/pipeline_context.json
# Expected: "PIPELINE_COMPLETE"

jq '.state.completed_steps' .claude/Framework/commands/mais_dev_team/PIPE-*/pipeline_context.json
# Expected: 6

jq '.context.verify_results.build_passed' .claude/Framework/commands/mais_dev_team/PIPE-*/pipeline_context.json
# Expected: true

jq '.context.verify_results.tests_passed' .claude/Framework/commands/mais_dev_team/PIPE-*/pipeline_context.json
# Expected: true
```

---

## Usage Examples

### Basic Usage

```bash
/mais_dev_team "Build a REST API for task management with JWT auth"
/mais_dev_team "Build a dashboard" --scope=MVP+
/mais_dev_team "Build microservice" --timeout=60
```

### Resume Operations

```bash
/mais_dev_team --resume                    # Resume most recent
/mais_dev_team --resume=PIPE-API0-0002     # Resume specific
/mais_dev_team --list                      # List resumable
/mais_dev_team "New project" --new         # Force new
```

### Loop Configuration

```bash
/mais_dev_team "..." --max_iterations=3    # Reduce max loops
/mais_dev_team "..." --scope=MVP+          # Higher scope = more time
```

### Skip Steps

```bash
/mais_dev_team "..." --skip_steps=analyst,fixer,verify  # Quick iteration (no auto-fix)
```

### Options Reference

| Option | Description | Default |
|--------|-------------|---------|
| `--scope=PoC\|MVP\|MVP+\|produccion\|enterprise` | Project scope | MVP |
| `--resume` | Resume most recent pipeline | - |
| `--resume=PIPE-ID` | Resume specific pipeline | - |
| `--list` | List resumable pipelines | - |
| `--new` | Force new pipeline | - |
| `--skip_steps=analyst,fixer` | Skip specific steps | - |
| `--max_iterations=N` | Max loop iterations | 5 |
| `--timeout=N` | Timeout per step (minutes) | 30 |

---

*MAIS+ Framework - Dev Team Pipeline Reference v2.0 - Until It Works Edition*
