# Output Template - 10x Analysis v4.1

## Session Header

```markdown
# 10x: <Product> | Session N | YYYY-MM-DD | Obj: [growth/retention/revenue/efficiency]
Flags: [--ci] [--no-council]
```

---

## CoT (MANDATORY - simplified format)

```markdown
## CoT: Intent -> Context -> Constraints -> Risks -> Strategy

[1-line each, ~20 lines total max]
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

**Council** (unless --no-council):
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

**What**: [1-2 lines max]

**Incubation**: Problem[quantified] | For[persona] | Delta[metric] | MAIS+[fit]

**Council**: X/5 endorse → [Fire]/[OK] | [1-line consensus note]

**Score**: R[X]/I[X]/E[X]/D[X]/M[X] → X

---
[MR2-MR6: same structure]
```

**Condensed format defined above**:
- Incubation: 4 fields only (Problem/For/Delta/MAIS+)
- Council: 1-line summary with endorse count + band
- Score: R/I/E/D/M values + total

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

*v4.0 | MAIS+*
