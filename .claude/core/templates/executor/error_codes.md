# Executor Error Codes

## Codes Table

| Code | Description | Recovery |
|------|-------------|----------|
| EXEC-NO-PLAN | No implementation plan found | Run plan_creator |
| EXEC-INVALID-PLAN | Plan JSON structure invalid | Fix structure |
| EXEC-DEP-NOT-MET | Dependency not completed | Complete deps first |
| EXEC-MINIMUM-NOT-MET | Completed subphases below calculated minimum threshold | Continue or override |
| EXEC-CHECKPOINT-FAILED | Checkpoint validation failed | Fix or skip |
| EXEC-AGENT-FAIL | Agent dispatch failed | Retry secondary |
| EXEC-INCOMPLETE | Not all subphases completed | Continue execution |
| EXEC-INFINITE-LOOP | Loop iterations exceeded limit | User intervention |
| EXEC-PLAN-INCOMPLETE | Plan missing required fields | E9 write required |
| EXEC-HEAL-FAILED | Self-healing could not resolve | Manual intervention |
| EXEC-PREDICT-HIGH-RISK | High risk prediction | Review suggestion |
| EXEC-REENTRY-FAILED | Could not resume from reentry | Fresh start |

## Error Output Format
```
{RED}[FAIL]{RESET} {CODE}: {message}
  Context: {context_info}
  Recovery: {recovery_action}
```
