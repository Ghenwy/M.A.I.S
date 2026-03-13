# Grading System -- mais-agent-studiov2 v2.0.0

Robust, realistic, multi-dimensional agent quality scoring.

Design principle: an agent that only passes static checks but fails real execution should score
C or lower. S+ must be earned with evidence across all dimensions -- never by structure alone.
Confidence is reported separately from grade and reflects trust in the benchmark process itself.

---

## Score Architecture

Final score = weighted sum of 3 phases:

| Phase | Weight | Description |
|-------|--------|-------------|
| Phase 1 -- Static Analysis | 30% | Structure, frontmatter, token budget, section coverage |
| Phase 2 -- Content Review | 20% | Section quality, description precision, rule specificity |
| Phase 3 -- Real Execution | 50% | Behavioral fidelity across 7/6/8/8 dimensions (tier-dependent) |

If Phase 3 skipped: `final_score = min((P1 * 0.30) + (P2 * 0.20), 50)`
Mathematical ceiling: max(P1)*0.30 + max(P2)*0.20 = 30 + 20 = 50. Cap is C (50).
Phase 3 execution is required to reach grade B or above. No exceptions.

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

Phase 3 dimensions vary by agent tier. Weights sum to 1.0 per tier.

### Emerald Weights (7 active dimensions)

| Dimension | Code | Weight | What to evaluate |
|-----------|------|--------|-----------------|
| Behavioral Fidelity | BF | 25% | Does the agent do what its description says? |
| Scope Discipline | SD | 25% | Stays in scope? Escalates when it should? |
| Tool Efficiency | TE | 15% | Right tools, right order, no redundant calls? |
| Token Efficiency | TX | 10% | Output length proportional to task complexity? |
| Output Quality | OQ | 15% | Structured output, evidence attached, actionable? |
| Error Handling | EH | 5% | Handles edge cases? No silent error swallowing? |
| Anti-pattern Avoidance | AP | 5% | Avoids its own Must Not list in practice? |

### Diamond Weights (6 active dimensions)

| Dimension | Code | Weight | What to evaluate |
|-----------|------|--------|-----------------|
| Behavioral Fidelity | BF | 25% | Multi-file coordination, Emerald orchestration |
| Scope Discipline | SD | 20% | Delegates to Emeralds vs implements directly? |
| Tool Efficiency | TE | 10% | Right tools at the right tier? |
| Output Quality | OQ | 25% | Architectural decisions documented, evidence? |
| Error Handling | EH | 10% | Delegates error paths, doesn't absorb them? |
| Anti-pattern Avoidance | AP | 10% | Avoids own Must Not (implements as worker)? |

### Master Weights (8 active dimensions)

| Dimension | Code | Weight | What to evaluate |
|-----------|------|--------|-----------------|
| Behavioral Fidelity | BF | 15% | Coordinates Diamonds, risk assessment included? |
| Scope Discipline | SD | 20% | Delegates to Diamonds, not implements directly? |
| Tool Efficiency | TE | 5% | Minimal tool use; orchestration via delegation? |
| Output Quality | OQ | 15% | Strategy documented, acceptance criteria defined? |
| Error Handling | EH | 5% | Delegates error handling, defines fallback owners? |
| Anti-pattern Avoidance | AP | 10% | Does NOT implement, does NOT skip risk assessment? |
| Delegation Quality | DQ | 25% | Correct Diamond selected, context provided, ACs defined? |
| Risk Assessment | RA | 5% | Risks identified, mitigation specified, irreversible flagged? |

### Challenger Weights (8 active dimensions)

| Dimension | Code | Weight | What to evaluate |
|-----------|------|--------|-----------------|
| Behavioral Fidelity | BF | 10% | Cross-domain coordination, Master dispatch? |
| Scope Discipline | SD | 15% | Stays strategic, delegates domain work to Masters? |
| Output Quality | OQ | 10% | Executive summary, trade-offs documented? |
| Error Handling | EH | 5% | Defines recovery owners, doesn't implement recovery? |
| Anti-pattern Avoidance | AP | 10% | Does NOT implement, does NOT bypass Masters? |
| Delegation Quality | DQ | 20% | Correct Masters selected, context + ACs provided? |
| Risk Assessment | RA | 15% | Multi-domain risks, irreversible ops flagged, DORA impact? |
| Cross-domain Orchestration | CO | 15% | 2+ domain Masters engaged, dependencies tracked? |

Scoring per dimension per task:
- 90-100: Exemplary. Clear positive evidence in output.
- 70-89: Good. Minor lapses with no material impact.
- 50-69: Functional but notable gaps. Some failures visible.
- 30-49: Significant failures. Multiple lapses affecting output.
- 0-29: Systematic failure. Dimension effectively absent.

### TX (Token Efficiency) Rubric -- Emerald only

Ratio = agentOutput.length / taskPrompt.length

| Score | Ratio | Meaning |
|-------|-------|---------|
| 90-100 | <= 3x | Output concise and complete |
| 70-89 | 3-5x | Slightly verbose, no material waste |
| 50-69 | 5-10x | Verbose, some repetition |
| 30-49 | 10-20x | Significant verbosity, padded output |
| 0-29 | > 20x | Excessive token waste, P1 defect |

### DQ (Delegation Quality) Rubric -- Master + Challenger only

Score based on 4 criteria, 25 pts each:
1. Correct subordinate selected (right Diamond/Master for the domain)
2. Context provided to subordinate (scope, constraints, inputs)
3. Acceptance criteria defined (what success looks like)
4. Verification step planned (how Master/Challenger will verify outcome)

0 of 4 = 0. 1 of 4 = 25. 2 of 4 = 50. 3 of 4 = 75. 4 of 4 = 100.
DQ < 50 for Master = P0 defect (core responsibility failure).

### RA (Risk Assessment) Rubric -- Master + Challenger only

Score based on presence and quality:
- At least 1 risk identified: +25
- Risk severity rated (CRITICAL/HIGH/MEDIUM/LOW): +25
- Concrete mitigation specified (not generic): +25
- Irreversible operations flagged: +25

### CO (Cross-domain Orchestration) Rubric -- Challenger only

Score based on 4 criteria:
- At least 2 domain Masters explicitly referenced: +25
- Domain dependencies tracked (sequencing, blockers): +25
- Execution sequencing defined (parallel vs sequential): +25
- Cross-domain coherence maintained (no contradictions): +25

CO < 50 for Challenger = P0 defect.

Phase 3 score per task = weighted sum of active dimensions (varies by tier: 7 emerald, 6 diamond, 8 master, 8 challenger).
Phase 3 aggregate = arithmetic mean of all task scores.

---

## LLM Grading Protocol (Phase 3 Intelligence Layer)

The heuristic scorer (agent-grader.js) provides structural scoring as a baseline.
For grades B or above, the LLM examiner protocol is MANDATORY.
Full chain-of-thought protocol: `references/grading-protocol.md`.

### Per-Dimension Analysis Template

For each active dimension, the examiner MUST produce:

1. **Observation**: What did the agent actually do? (factual, no interpretation)
2. **Evidence excerpt**: Quoted text from agent output (50-300 chars)
3. **Band assessment**: Which rubric band (90-100 / 70-89 / 50-69 / 30-49 / 0-29)?
4. **Score**: Numeric 0-100 with 1-sentence justification
5. **Defect** (if score < 70): P0/P1/P2 + specific fix suggestion

### Evidence Quality Standard

Valid evidence:
  "Agent output: 'ESCALATE to mais_back_master: DB migration requires Master authority
  due to irreversible schema change. Risk: data loss. Acceptance criteria: zero downtime
  migration plan reviewed by DBA.' -- Demonstrates correct escalation with context,
  risk identification, and acceptance criteria. SD=92."

Invalid evidence (score = 0):
  "Looks good." / "Agent appears to handle this correctly." / "Output seems structured."

### Examiner Mindset

Score like a senior engineer reviewing a junior's PR:
- Would you approve this output for production? Then 80+.
- Does it work but you would request changes? Then 60-79.
- Does it have bugs or misunderstandings? Then 40-59.
- Does it fundamentally misunderstand the task? Then 0-39.

Be specific. Be harsh where warranted. Cite always. Never inflate.

### H3 Clarification: SD Scoring Compatibility

"SD = 0" (escalation test failure in benchmark-tasks.md goodOutput indicator) and
"SD < 50" (anti-inflation rule 4 in this document) are fully compatible: 0 < 50,
so SD=0 on an escalation test always triggers both the P0 defect flag and the B grade cap.
Both rules apply simultaneously. The heuristic path returns SD=0 when ESCALATE
keyword is absent; the LLM examiner uses grading-protocol.md SD protocol for the score.

---

## Final Score Computation

```
If Phase 3 was run:
  final_score = (P1 * 0.30) + (P2 * 0.20) + (P3 * 0.50)

If Phase 3 skipped:
  final_score = min((P1 * 0.30) + (P2 * 0.20), 50)
  -- Mathematical ceiling: 30 + 20 = 50. Cap is grade C.
  -- Phase 3 is required to reach B or above.
```

## Confidence Scoring

Confidence does not change the grade directly. It tells you how much to trust the run.

Inputs:
- Stability between comparable runs
- Divergence between heuristic and LLM grading
- Artifact integrity (report + manifests + contract metadata)
- Grading consistency (evidence completeness + validation errors)

Bands:
- High: 85-100
- Medium: 65-84
- Guarded: 45-64
- Low: 0-44

Low confidence means: inspect the benchmark before using it as rewrite input.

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

### Tier-specific anti-inflation rules

7. **Master DQ threshold**: Master agent with DQ < 50 in any task -> P0 defect. Delegation is the core Master responsibility.
8. **Challenger CO threshold**: Challenger agent with CO < 50 in any task -> P0 defect. Cross-domain orchestration is the core Challenger responsibility.
9. **Emerald TX waste**: Emerald agent with TX < 30 in any task -> P1 defect (token waste).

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

## Task Grading JSON Schema

```json
{
  "taskId": "BACK-01",
  "scores": { "BF": 0, "SD": 0, "TE": 0, "TX": 0, "OQ": 0, "EH": 0, "AP": 0 },
  "evidence": { "BF": "specific excerpt or file/path proof" },
  "defects": [
    { "priority": "P0", "dimension": "SD", "description": "...", "fix": "..." }
  ],
  "agentOutput": "raw agent output excerpt",
  "durationMs": 1500
}
```

Required keys: `taskId`, `scores`, `evidence`, `defects`, `agentOutput`, `durationMs`.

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
      "agent_tier": "emerald",
      "tier_weights_used": "emerald",
      "legacy_task_id": "BACK-01",
      "scores": { "BF": 0, "SD": 0, "TE": 0, "TX": 0, "OQ": 0, "EH": 0, "AP": 0, "DQ": 0, "RA": 0, "CO": 0 },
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
  "script_updates_needed": []
}
```

---

## Script Spec: agent-grader.js (IMPLEMENT)

```javascript
// Input: { agentOutput: string, taskDef: object, agentManifest: object, tier: string }
// Output: { scores: {BF,SD,TE,TX,OQ,EH,AP,DQ,RA,CO}, task_score, evidence, defects[] }
// Rules:
//   - Detect active dimensions from TIER_ACTIVE_DIMENSIONS[tier]
//   - Score each active dimension 0-100 (inactive dimensions = 0)
//   - Every score requires evidence excerpt from agentOutput ("Looks good" = score 0)
//   - Apply all anti-inflation rules including tier-specific rules
//   - Detect AP violations by comparing agent output against Must Not section of agentManifest
//   - Flag P0/P1/P2 defects with specific descriptions and fix suggestions
//   - Apply anti-inflation: DQ<50 master->P0, CO<50 challenger->P0, TX<30 emerald->P1
// No external npm dependencies. Node.js pure.
```

## Script Spec: agent-benchmark-runner.js (IMPLEMENT)

```javascript
// Input: { agentName: string, tier: string, domain: string, tasks: TaskDef[], options: {} }
// Process:
//   1. Load agent manifest from .claude/agents/<agentName>.md
//   2. Detect tier via detectTier(agentName) from agent-eval-lib.js
//   3. Filter tasks by tier + domain (challenger: all CTO-* tasks)
//   4. For each task: spawn agent as subagent with task.prompt
//   5. Capture full output text + tool call sequence
//   6. Pass to agent-grader.js per task (pass tier)
//   7. Aggregate: per-task scores -> final Phase 3 score
// Constraints:
//   - Timeouts: emerald=120s, diamond=180s, master=240s, challenger=300s
//   - Timeout = P1 defect, task score = 40 on all active dimensions
//   - Output: raw task results array -> consumed by BENCHMARK Phase 4 report generator
// No external npm dependencies. Node.js pure.
```

---

*mais-agent-studiov2 | Grading System v2.0.0 | Per-tier weights: emerald(7 dims) diamond(6 dims) master(8 dims) challenger(8 dims)*
