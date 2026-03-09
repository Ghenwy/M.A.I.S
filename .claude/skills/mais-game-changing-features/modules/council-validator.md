# Council Validator Module

Multi-Agent Council Validation for idea quality assessment.

---

## HARD RULES

### CV-001: Mandatory Execution
This module MUST execute for ALL Game-Changers and Mid-Range ideas.
- NO skip allowed
- NO partial execution allowed
- 5 perspectives REQUIRED per idea
- Consensus MUST be documented

### CV-002: Consensus Rules
- IF 3+ Endorse: Consensus ACHIEVED, maintain [Fire]
- IF 2 Endorse: Consensus DIVIDED, review scores
- IF 0-1 Endorse: Consensus REJECTED, downgrade to [OK] or lower

### CV-003: Single-Pass Synthesis
Generate all 5 perspectives inline in single pass (no parallel spawn required).

---

## Trigger

**MANDATORY**: Always runs for ALL Game-Changers (4) and Mid-Range (6) ideas.

---

## Rationale

Single-perspective ideation has 40% pivot rate. Multi-agent council reduces to 10%.

---

## Personas (Spawn in Parallel)

| Persona | Role | Question |
|---------|------|----------|
| Optimist | Best case analyst | "Why this will succeed?" |
| Pessimist | Worst case analyst | "How this will fail?" |
| Pragmatist | Reality checker | "What it really takes?" |
| User | Value lens | "Would I actually use this?" |
| Competitor | Market lens | "How would competitors respond?" |

---

## Debate Protocol

**MAX ROUNDS**: 3

```
Round 1: Each persona writes 1 position paragraph (independent)
Round 2: Each persona responds to others' positions (cross-examination)
Round 3: Synthesis - find consensus OR flag irreconcilable differences
```

**Time Limit**: 5 minutes total. Graceful degradation on timeout.

---

## Consensus Rules

| Rating | Requirement |
|--------|-------------|
| [Fire] | 3/5 personas must AGREE |
| No consensus | DOWNGRADE to [OK] with note "Council divided" |

---

## Output Format

```markdown
## Council Validation: [Idea Name]

### Persona Positions

| Persona | Position | Key Argument |
|---------|----------|--------------|
| Optimist | Endorse/Downgrade/Reject | ... |
| Pessimist | Endorse/Downgrade/Reject | ... |
| Pragmatist | Endorse/Downgrade/Reject | ... |
| User | Endorse/Downgrade/Reject | ... |
| Competitor | Endorse/Downgrade/Reject | ... |

### Consensus: [Achieved/Divided]

### Final Recommendation: [Endorse/Downgrade/Reject]

### Confidence Adjustment: [Original Rating] -> [Post-Council Rating]

### Key Insights
- [Top insight from debate]
- [Critical concern raised]
- [Actionable improvement]
```

---

## Graceful Degradation

```
IF timeout (5 min) OR max rounds without consensus:
  1. Output current summary
  2. List irreconcilable differences
  3. Present to user for final decision
  4. Do NOT force artificial consensus
```

---

## Implementation Notes

- Spawn personas as parallel agents for efficiency
- Use structured output format for parseability
- Track debate rounds to enforce MAX ROUNDS limit
- Log consensus score for metrics collection
- Preserve dissenting opinions in final output

---

## Error Codes

| Code | Description |
|------|-------------|
| COUNCIL-TIMEOUT | Debate exceeded 5 minute limit |
| COUNCIL-NOQUORUM | Fewer than 3 personas responded |
| COUNCIL-DEADLOCK | 3+ rounds with 0 consensus movement |

---

*Module v1.0 | MAIS+ Game-Changing Features*
