# Diamond Selection Algorithm (Masters — shared)

4 criteria, weighted:
1. Heartbeat: tail -5 .claude/agents/agent-heartbeat.jsonl | grep '"domain":"[DOMAIN]"'
   status must be "idle" or "completing" (not "failed" or "stalled").
2. Specialization: task_type (impl|validation) vs diamond_role (_one=implementation, _two=validation).
3. Performance: domain-health.json diamonds_status.[name].avg_exec_time_ms (lower=preferred).
4. Load: active_tasks per diamond (dispatch to agent with fewer active tasks).
If only 1 Diamond available: dispatch regardless of load. If 0 available: execute directly as Master.
