# Executor Memory Bank (MR2)

## Path
`.claude/Framework/commands/mais_executor/executor_memory.json`

## Subphase Types (for pattern matching)
| Methodology | Types |
|-------------|-------|
| TRADITIONAL | skeleton, core, nice, qa, prerelease, hardening, finalqa |
| ATDD | acceptance, red, green, refactor, enhancement, validation |

## Structure
```json
{
  "version": "1.0",
  "sessions_analyzed": 0,
  "failure_patterns": [
    {
      "pattern_id": "FP-{hash}",
      "subphase_type": "skeleton|core|nice|qa|prerelease|hardening|finalqa|acceptance|red|green|refactor|enhancement|validation",
      "error_signature": "{error_type}:{first_50_chars}",
      "occurrences": 3,
      "known_fixes": ["fix_1", "fix_2"],
      "auto_recoverable": true
    }
  ],
  "agent_performance": {
    "{agent_name}": {
      "subphases_completed": 15,
      "subphases_failed": 2,
      "avg_duration_seconds": 45,
      "success_rate": 0.87,
      "best_for_types": ["frontend", "ui"]
    }
  },
  "successful_patches": [
    {
      "patch_id": "PATCH-{hash}",
      "applied_to": "{subphase_id}",
      "error_type": "{type}",
      "patch_description": "{description}",
      "success": true
    }
  ],
  "predictive_stats": {
    "predictions_made": 0,
    "predictions_accurate": 0,
    "false_positives": 0,
    "false_negatives": 0
  }
}
```

## Operations

### On Subphase Failure
1. LOOKUP similar failures in `memory.failure_patterns`
2. IF found AND `auto_recoverable`: APPLY known_fix
3. IF success: RECORD to `successful_patches`

### On Session End
1. INCREMENT `sessions_analyzed`
2. UPDATE `agent_performance` with session stats
3. ADD new `failure_patterns` if novel
4. WRITE `executor_memory.json`
