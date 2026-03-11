# Output Template - 10x Analysis v4.1

## Session Header

```markdown
# 10x: <Product> | Session N | YYYY-MM-DD | Obj: [growth/retention/revenue/efficiency]
Flags: [--ci]
```

---

## Reasoning Chain (MANDATORY)

```markdown
## M.A.R.V.I.S Reasoning Chain
### Thought 1: Intent Analysis
[Decoded user intent]
### Thought 2: Context Inventory
[Available context sources]
### Thought 3: Constraint Mapping
[Active constraints]
### Thought 4: Risk Assessment
[Identified risks + mitigations]
### Thought 5: Strategy Selection
[Chosen approach + rationale]
```

---

## Codebase Context (F3)

```markdown
## Codebase
Resources: Components(X) Endpoints(X) Features(X) | Pain: TODO(X) FIXME(X) BOTTLENECK(X) | Debt: [Low/Med/High]
```

---

## Competitive Intelligence (F4 --ci)

```markdown
## CI (Confidence: H/M/L)
| Competitor | Share | Diff | Pricing |
| Gaps: [P0-P3 features] | Blind Spots: [list]
```

---

## Current Value

```markdown
## Current
Problem: [desc] | Users: [personas] | Pains: [quantified] | MAIS+: [diff]
```

---

## 4 GAME-CHANGERS

```markdown
## GC1. [Name] (Score: X/100 [Band] | Confidence: H/M/L)

**Concept**: [2-3 lines]

**Incubation**: Problem[quantified] | For[persona] | Now[timing] | Must-True[assumptions] | Delta[before->after%] | MAIS+[fit] | Fallback[pivot]

**Council** (MANDATORY):
| Persona | Position | Key Arg |
| Optimist | [E/C/R] | [1-line] |
| Pessimist | [E/C/R] | [1-line] |
| Pragmatist | [E/C/R] | [1-line] |
| User | [E/C/R] | [1-line] |
| Competitor | [E/C/R] | [1-line] |
**Consensus**: [Achieved/Divided] | **Final**: [Endorse/Downgrade/Reject]

**Scoring**: R[X]/I[X]/E[X]/D[X]/M[X] -> **X/100 [Band]**

**Effort**: [timeline] | **Unlocks**: [dependencies]

---
[GC2-GC4: same structure]
```

---

## 6 MID-RANGE

```markdown
## MR1. [Name] (X/100 [Band] | H/M/L)

**What**: [1-2 lines] | **Incubation**: [condensed] | **Council**: [summary] | **Score**: R/I/E/D/M -> X

---
[MR2-MR6: same structure]
```

---

## 10 GEMS

```markdown
## Gems
| # | Name | What | Impact | Effort | Score | Band |
|---|------|------|--------|--------|-------|------|
| 1 | [name] | [1-line] | [value] | [h/d] | X | [band] |
...
| 10 | [name] | [1-line] | [value] | [h/d] | X | [band] |
```

---

## Roadmap

```markdown
## Roadmap
**Do Now (W1-4)**: [Fire small/med, high-confidence]
**Do Next (W5-12)**: [Fire massive, OK strategic]
**Explore (M3-6)**: [High-risk, needs validation]
**Backlog**: [Low priority, someday]
```

---

## Brand Check (F6)

```markdown
## Brand
| Color | Tone | Format | Encoding | Scoring |
| PASS/FAIL | PASS/FAIL | PASS/FAIL | PASS/FAIL | PASS/FAIL |
Fixes: [list]
```

---

## Actions

```markdown
## Next
- [ ] Validate: [assumptions]
- [ ] Research: [gaps]
- [ ] Decide: [choices]
- [ ] Build: [first item]
```

---

## Scoring Ref

| D | W | 3 | 2 | 1 | 0 |
|---|---|---|---|---|---|
| Reach | 25% | All daily | Most weekly | Some rare | Niche |
| Impact | 30% | 10x | 5x | 2x | None |
| Effort | 20% | Hours | Days | Weeks | Unknown |
| Diff | 15% | Cant copy | Better | Same | Worse |
| MAIS+ | 10% | High | Med | Low | Misaligned |

**Bands**: 85-100 [Fire] | 70-84 [OK] | 50-69 [EMOJI] | <50 *

---

## Session Validation Checklist

### Pre-Output Verification (AI Self-Check)

Before marking session complete, verify:

**Structure Check**
- [ ] Session Header present (product, date, objective)
- [ ] Reasoning Chain section present (5 thoughts)
- [ ] Codebase Context section present
- [ ] Current Value section present (4 dimensions)
- [ ] 4 Game-Changer sections present (GC1-GC4)
- [ ] 6 Mid-Range sections present (MR1-MR6)
- [ ] 10 Gems table present
- [ ] Roadmap section present (Do Now/Do Next/Explore/Backlog)
- [ ] Brand Check section present (5 criteria)

**Content Check**
- [ ] Each GC has: Concept + Incubation (7Q) + Council (5 perspectives) + Scoring
- [ ] Each MR has: What + Incubation (condensed) + Council + Score
- [ ] Each Gem has: Name + What (1 line) + Impact + Effort + Score + Band
- [ ] Roadmap has all 4 timeframes populated
- [ ] Brand Check has 5 criteria with PASS/FAIL status

**File Check**
- [ ] Directory exists: `.claude/docs/ai/<product>/10x/`
- [ ] File exists: `session-N.md`
- [ ] File size > 0
- [ ] File is valid markdown (no syntax errors)

### If Validation Fails

Report: "Session INCOMPLETE - Missing items:"
- List all unchecked items
- Provide remediation steps
- HALT until fixed

---

*v4.1 | MAIS+*
