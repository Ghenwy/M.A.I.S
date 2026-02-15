# Executor Predictive Failure Detection (GC3)

## E10: Predict Failure

### Input
`subphase_id`

### Checks
| Check | Description |
|-------|-------------|
| DEPENDENCY_HEALTH | Are all deps in completed_subphases? |
| AGENT_HISTORY | Has this agent failed similar subphases? |
| ENV_READY | Required files/env vars exist? |
| MEMORY_PATTERNS | Similar subphases failed in past? |

### Scoring
```
risk_score = 0
IF NOT deps_ready:       risk_score += 30
IF agent_fail_rate > 0.3: risk_score += 20
IF NOT env_ready:        risk_score += 25
IF memory_pattern.exists: risk_score += 15
```

### Risk Levels
| Level | Score | Action |
|-------|-------|--------|
| LOW | 0-30 | Proceed normally |
| MEDIUM | 31-60 | Warning + suggestion |
| HIGH | 61+ | Warning + auto-prep |

### Auto-Prep (HIGH risk)
```
IF missing_deps:  RUN install command
IF env_missing:   PROMPT user or use default
IF agent_risky:   SUGGEST secondary_agent
```

### Output
```json
{
  "risk": "LOW|MEDIUM|HIGH",
  "reason": "...",
  "suggestion": "..."
}
```
