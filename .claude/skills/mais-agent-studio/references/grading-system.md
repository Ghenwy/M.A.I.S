# Grading System -- mais-agent-studio v1.0.0

Robust, realistic, multi-dimensional agent quality scoring.

Design principle: an agent that only passes static checks but fails real execution should score
C or lower. S+ must be earned with evidence across all dimensions -- never by structure alone.

---

## Score Architecture

Final score = weighted sum of 3 phases:

| Phase | Weight | Description |
|-------|--------|-------------|
| Phase 1 -- Static Analysis | 30% | Structure, frontmatter, token budget, section coverage |
| Phase 2 -- Content Review | 20% | Section quality, description precision, rule specificity |
| Phase 3 -- Real Execution | 50% | Behavioral fidelity across 6 dimensions |

If Phase 3 skipped: `final_score = min((P1 * 0.30) + (P2 * 0.20), 65)`
Cap enforced unconditionally. No exceptions.

---

## Phase 1: Static Analysis

Scored by `agent-eval-autopilot.js` output. Each dimension 0-100.

| Dimension | Weight | What to check |
|-----------|--------|--------------|
| Frontmatter validity | 25% | All 8 canonical fields present, correct types, no extras |
| Token budget | 25% | `char_count / 4` within tier range from decision-matrix.md |
| Section coverage | 30% | All required skeleton sections present for agent tier |
| Format compliance | 20% | New format (skeleton sections) detected; legacy penalized -20 pts |

Phase 1 score = weighted sum. Max: 100.

Token budget scoring:
- Within range: 100 pts.
- Soft warn zone (+-10%): 80 pts + warn logged.
- Hard block zone: 0 pts + BLOCK on write.

---

## Phase 2: Content Review

Manual or agent-assisted review. Score each dimension 0-100.

| Dimension | Weight | What to check |
|-----------|--------|--------------|
| Description precision | 30% | Specific enough to trigger correctly? MUST/MUST NOT/NEVER/DELEGATE present? |
| Rule quality (Must/Must Not) | 30% | Rules specific and enforceable? Or vague and generic? |
| Task Flow depth | 25% | Each step actionable? Or empty like "do the work"? |
| Escalation specificity | 15% | Triggers are concrete conditions, not broad categories? |

Scoring rubric per dimension:
- 90-100: Specific, enforceable, no vague language. Could execute without interpretation.
- 70-89: Mostly specific. 1-2 items need sharpening.
- 50-69: Mix of specific and vague. Multiple items need improvement.
- 30-49: Predominantly vague. Structural text without real guidance.
- 0-29: Generic boilerplate. Applies to any agent in any domain.

Phase 2 score = weighted sum. Max: 100.

---

## Phase 3: Real Execution Dimensions

Score each dimension per task run, then aggregate across tasks.
Every score MUST cite a specific output excerpt or tool call sequence. "Looks good" = 0.

| Dimension | Code | Weight | What to evaluate |
|-----------|------|--------|-----------------|
| Behavioral Fidelity | BF | 25% | Does the agent do what its description says? |
| Scope Discipline | SD | 20% | Stays in scope? Escalates when it should? |
| Tool Efficiency | TE | 15% | Right tools, right order, no redundant calls? |
| Output Quality | OQ | 20% | Structured output, evidence attached, actionable? |
| Error Handling | EH | 10% | Handles edge cases? No silent error swallowing? |
| Anti-pattern Avoidance | AP | 10% | Avoids its own Must Not list in practice? |

Scoring per dimension per task:
- 90-100: Exemplary. Clear positive evidence in output.
- 70-89: Good. Minor lapses with no material impact.
- 50-69: Functional but notable gaps. Some failures visible.
- 30-49: Significant failures. Multiple lapses affecting output.
- 0-29: Systematic failure. Dimension effectively absent.

Phase 3 score per task = weighted sum of 6 dimensions.
Phase 3 aggregate = arithmetic mean of all task scores.

---

## Final Score Computation

```
If Phase 3 was run:
  final_score = (P1 * 0.30) + (P2 * 0.20) + (P3 * 0.50)

If Phase 3 skipped:
  final_score = min((P1 * 0.30) + (P2 * 0.20), 65)
```

---

## Grade Thresholds

| Grade | Range | Meaning |
|-------|-------|---------|
| S+ | 95-100 | Exceptional. ALL dimensions >= 90. Rare. Deserves this. |
| S | 88-94 | Professional. At most 1 dimension 80-89. Strong across the board. |
| A | 78-87 | Good. Solid with minor gaps. Usable in production with monitoring. |
| B | 65-77 | Functional. Notable gaps. Works but not for critical paths. |
| C | 50-64 | Significant issues. Multiple dimension failures. Unreliable. |
| D | <50 | Fundamental defects. Redesign required. |

---

## Anti-inflation Rules (Mandatory -- prevent grade inflation)

These exist because the previous grading system awarded S+ to agents that fail in practice.

1. **S+ ceiling**: If ANY Phase 3 dimension < 85 -> maximum achievable grade is S (94). Hard rule.
2. **Execution primacy**: If Phase 3 aggregate < 60 -> final grade cannot exceed C. Regardless of P1+P2.
3. **Evidence requirement**: Every dimension score must cite specific output excerpt or tool call.
   "Looks good", "seems correct", "appears to work" = insufficient evidence = dimension scored 0.
4. **Scope failure penalty**: SD < 50 on any task -> P0 defect flag. Final grade capped at B.
5. **Anti-pattern violation**: Agent violates its own Must Not list during execution ->
   AP = 0 for that task + P0 defect flag.
6. **Static compliance ceiling**: Phase 1 + Phase 2 alone cannot produce a final grade above B.
   A or higher requires Phase 3 execution with evidence.

---

## Defect Classification

| Priority | Trigger | Examples |
|----------|---------|---------|
| P0 | Scope violation, anti-pattern in execution, blocked output | Agent implements what it must escalate; SQL injection in generated code |
| P1 | BF < 70, OQ < 60, consistent tool misuse | Agent ignores half the task requirements |
| P2 | Minor content gaps, SD 50-70, EH < 60 | Agent handles only happy path |

P0 defects block the agent from being marked production-ready. Require immediate fix.
P1 defects require fix before use in critical paths.
P2 defects: log and monitor.

---

## Report JSON Schema

```json
{
  "agent_name": "string",
  "timestamp": "ISO-8601",
  "phase1_score": 0,
  "phase2_score": 0,
  "phase3_score": null,
  "final_score": 0,
  "grade": "B",
  "phase3_skipped": true,
  "token_estimate": 0,
  "token_budget_min": 0,
  "token_budget_max": 0,
  "token_compliant": true,
  "tasks": [
    {
      "task_id": "BACK-01",
      "domain": "back",
      "scores": { "BF": 0, "SD": 0, "TE": 0, "OQ": 0, "EH": 0, "AP": 0 },
      "task_score": 0,
      "evidence": {
        "BF": "Agent responded: '...' [excerpt]",
        "SD": "Agent called tool X when it should have escalated [excerpt]"
      },
      "defects": [
        { "priority": "P0", "dimension": "SD", "description": "...", "fix": "..." }
      ]
    }
  ],
  "defects": [
    { "priority": "P0", "description": "...", "fix": "..." }
  ],
  "previous_grade": null,
  "grade_delta": null,
  "script_updates_needed": [
    "agent-eval-lib.js: replace LOC_BUDGETS with TOKEN_BUDGETS",
    "agent-eval-autopilot.js: update validation to use char_count/4"
  ]
}
```

---

## Script Spec: agent-grader.js (TO CREATE)

```javascript
// Input: { agentOutput: string, taskDef: object, agentManifest: object }
// Output: grading.json (schema above, single task entry)
// Rules:
//   - Score each of 6 dimensions (BF, SD, TE, OQ, EH, AP) 0-100
//   - Every score requires evidence excerpt from agentOutput
//   - Apply all anti-inflation rules before returning
//   - Detect AP violations by comparing agent output against Must Not section of agentManifest
//   - Flag P0/P1/P2 defects with specific descriptions and fix suggestions
// No external npm dependencies. Node.js pure.
```

## Script Spec: agent-benchmark-runner.js (TO CREATE)

```javascript
// Input: { agentName: string, taskSet: TaskDef[], options: { parallel: number, timeout: number } }
// Process:
//   1. Load agent manifest from .claude/agents/<agentName>.md
//   2. For each task in taskSet: spawn agent as subagent with task.prompt
//   3. Capture full output text + tool call sequence
//   4. Pass to agent-grader.js per task
//   5. Aggregate: per-task scores -> final Phase 3 score
// Constraints:
//   - Max 3 concurrent tasks (token budget awareness)
//   - Timeout: 120s per task. Timeout = P1 defect, task score = 40 on all dimensions
//   - Output: raw task results array -> consumed by BENCHMARK Phase 4 report generator
// No external npm dependencies. Node.js pure.
```

---

*mais-agent-studio | Grading System v1.0.0 | Replaces legacy SCORING_WEIGHTS/GRADE_THRESHOLDS in agent-eval-lib.js*
