# Executor Post-Execution Hook (E14)

## E14: Post-Execution Learning Hook

### Purpose
Automatically extract patterns, update memory, and log metrics after each execution session.

### Trigger
After E7 (Final Validation) completes, regardless of success or failure.

### Input
```
session = {
  session_id: EXEC-{project_id}-{timestamp},
  started_at: from E1,
  completed_at: now(),
  status: COMPLETED|FAILED|ABORTED,
  task: { subphase_id, type },
  context: { project_id, stack },
  errors_encountered: [...],
  corrections_applied: [...],
  iterations_count: number,
  total_time_ms: number,
  escalation_triggered: boolean,
  regression_occurred: boolean
}
```

### Protocol

```
E14: POST-EXECUTION HOOK

1. BUILD session object from progress_executor.json
   session = {
     session_id: progress.executor_id,
     started_at: progress.timing.started_at,
     completed_at: now(),
     status: progress.status,
     task: { subphase_id: current_subphase },
     context: { project_id: progress.project_id },
     errors_encountered: EXTRACT from self_healing.escalated,
     corrections_applied: EXTRACT from self_healing.successful_patches,
     iterations_count: progress.hard_rules.loop_iterations,
     total_time_ms: now() - progress.timing.started_at,
     errors_before: COUNT initial errors,
     errors_after: COUNT remaining errors,
     rollback_count: progress.convergence_stats?.rollback_count || 0
   }

2. EXECUTE post-execution hook
   EXECUTE: node .claude/hooks/post-execution.js --session <session_file>

   OR inline:
   const postExecution = require('.claude/hooks/post-execution');
   result = await postExecution(session);

3. HANDLE result
   IF result.success:
     LOG: "[E14] Learning complete: {patterns} patterns, {promoted} promoted"
   ELSE:
     LOG: "[E14] Hook failed: {reason}"

4. CONTINUE normal flow
   The hook is non-blocking - failures are logged but don't affect execution status.
```

### Integration in E7

Add after memory-bank-writer:

```
IF ALL pass:
  status=COMPLETED
  PRINT: "{GREEN}=== EXECUTION COMPLETED ==={RESET}"
  PRINT: Summary (time, subphases, agents, self_healing_stats)

  # MEMORY WRITE (MANDATORY)
  EXECUTE: node .claude/core/scripts/operativa/memory-bank-writer.js ...

  # POST-EXECUTION HOOK (E14) - NEW
  EXECUTE: node .claude/hooks/post-execution.js --session progress_executor.json
  OR:
    const postExecution = require('.claude/hooks/post-execution');
    postExecution(buildSessionFromProgress(progress));

  RETURN SUCCESS
```

### Session Builder Helper

```javascript
function buildSessionFromProgress(progress) {
  return {
    session_id: progress.executor_id,
    started_at: progress.timing.started_at,
    completed_at: new Date().toISOString(),
    status: progress.status,
    task: {
      subphase_id: progress.execution_state.current_subphase,
      type: 'implementation'
    },
    context: {
      project_id: progress.project_id,
      stack: progress.stack
    },
    errors_encountered: progress.self_healing?.escalated?.map(e => ({
      type: e.error_type || 'UNKNOWN',
      message: e.reason || e.message || '',
      severity: e.severity || 'HIGH',
      first_occurrence: e.iteration || 1
    })) || [],
    corrections_applied: progress.self_healing?.successful_patches?.map(p => ({
      error_type: p.error_type,
      iteration: p.iteration || 1,
      success: true,
      patch_description: p.patch_description || 'Auto-fix applied'
    })) || [],
    iterations_count: progress.hard_rules?.loop_iterations || 1,
    total_time_ms: Date.now() - new Date(progress.timing.started_at).getTime(),
    errors_before: progress.execution_state?.initial_error_count || 0,
    errors_after: progress.execution_state?.remaining_error_count || 0,
    rollback_count: progress.convergence_stats?.rollback_count || 0,
    escalation_triggered: progress.self_healing?.escalated?.length > 0,
    regression_occurred: false // Would need to track during execution
  };
}
```

### Non-Blocking Behavior

The hook is designed to be non-blocking:
- If it fails, log the error but continue
- It runs asynchronously if possible
- Does not affect the execution status

```
TRY:
  await postExecution(session)
CATCH (error):
  LOG: "[E14] Hook error (non-blocking): {error.message}"
  CONTINUE
```

---

## Metrics Schedule

In addition to the per-session hook, metrics can be scheduled:

```bash
# Daily metrics (run at midnight)
node .claude/core/scripts/metrics/scheduled-metrics.js

# Weekly metrics
node .claude/core/scripts/metrics/scheduled-metrics.js --weekly

# With scheduler (requires node-cron)
node .claude/core/scripts/metrics/scheduled-metrics.js --schedule

# Check alert thresholds
node .claude/core/scripts/metrics/scheduled-metrics.js --alert
```

---

*E14: Post-Execution Hook - 2026-02-17*
*MAIS+ Framework v10.2.1*
*RESEARCH-06 Implementation*
