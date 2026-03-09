---
name: mais-brainstorming
description: Structured ideation with deep thinking and 5-7 contrasted options. TRIGGER whenever: brainstorming, ideation, decision options, alternatives needed, strategic thinking, problem solving, feature ideas, how to approach, what options, compare approaches, need ideas, multiple solutions, pros and cons, trade-offs analysis, decision matrix, evaluate options, weigh alternatives. Typical cases: brainstorm features, generate alternatives, compare approaches, strategic decisions, solve problems with multiple solutions, need structured options.
---

# Brainstorming v3.1 - MAIS+ Edition

Structured ideation with deep thinking, 5-7 contrasted options, and actionable output.

---

## IA-First Contract

**Inputs**: Topic (problem/feature/decision) + Objective + Constraints (time/team/stack)

**Outputs**:
- `idea-map.md` - Mind map with all ideas
- `ideas-ranked.json` - Scored ideas with metadata
- `next-steps.md` - Recommended next steps

**Quality Gates**:
- 5-7 ideas minimum (not 1-2)
- Each idea: feasibility (1-10), implementation bullets, risks with mitigation
- At least 2 alternative approaches per idea

**Error Codes**:
- `BRAIN-MISSING-GOAL`: Objective not defined
- `BRAIN-SCOPE-AMBIGUOUS`: Insufficient scope
- `BRAIN-NO-ALTERNATIVES`: Fewer than 3 options

---

## Workflow (5 Phases)

### PHASE 0: Deep Context Analysis

Before ideating, analyze:

| Aspect | Action |
|--------|--------|
| Project State | Last 10-20 commits, open issues, recent docs |
| Problem | What is the REAL problem? Who suffers? Impact? |
| Constraints | Technical/time/team limits, dependencies |
| MAIS+ Lens | Roadmap fit? Incremental or transformational? |

**Output**: Context Matrix with deep insights.

---

### PHASE 1: Select Method

| Method | Trigger | Output |
|--------|---------|--------|
| **SCAMPER** | feature, improvement, redesign | 5-7 ideas (one per letter) |
| **Six Hats** | decision, strategy, architecture | 6 ideas (one per hat) |
| **5 Whys** | bug, error, performance, bottleneck | Chain + 2-3 root solutions |
| **Reverse** | blocker, obstacle, "can't do" | Inverted causes -> solutions |

**SCAMPER Letters**: Substitute / Combine / Adapt / Modify / Put to other use / Eliminate / Reverse

**Six Hats**: White (facts) / Red (feelings) / Black (risks) / Yellow (benefits) / Green (creativity) / Blue (process)

---

### PHASE 2: Generate Ideas (5-7 minimum)

Each idea follows this structure:

```markdown
## [N]. [Idea Name]

**Concept**: [One clear line - what it is]

**Why**: [Technical reasoning - 2-3 lines]

**Implementation**:
- [Step 1]: Concrete action
- [Step 2]: Concrete action
- [Step 3]: Concrete action

**Improvements**:
- [Aspect 1]: Specific improvement
- [Aspect 2]: Specific improvement

**Advantages**:
- [Benefit 1]: Clear benefit
- [Benefit 2]: Clear benefit

**Risks | Mitigation**:
- [Risk] -> [Mitigation plan]

**Alternatives**:
- [Approach A]: Key difference
- [Approach B]: Key difference

**Feasibility**: X/10 | **MAIS+ Score**: Y/100
```

---

### PHASE 3: Compare and Rank

| Idea | Feasibility | Impact | Unique | MAIS+ Fit | Score |
|------|-------------|--------|--------|-----------|-------|
| Idea 1 | 7/10 | High | Yes | High | 85 |
| Idea 2 | 5/10 | Medium | No | Medium | 52 |

**Scoring Formula**:
- Feasibility (30%): Technical + time + complexity
- Impact (40%): How much it improves the problem
- Unique (15%): Differentiation / copiability
- MAIS+ Fit (15%): Alignment with quality standards

---

### PHASE 4: Visualization (Mind Map)

```mermaid
mindmap
  root(([TOPIC]))
    Idea1[Could X because...]
    sub1.1[Advantage:...]
    sub1.2[Risk:...]
    Idea2[Or alternatively Y...]
    Idea3[Or combining with Z...]
    Idea4[Or inverting W...]
    Idea5[Or simplifying V...]
    Idea6:::cluster
      sub6.1[Approach A]
      sub6.2[Approach B]
    Idea7:::cluster

    classDef idea fill:#1E90FF,stroke:#0B0B45,color:#fff
    classDef cluster fill:#0B0B45,stroke:#fff,color:#1E90FF
```

---

### PHASE 5: Structured Output

Save to `.claude/Framework/Documentacion/planificadores/YYYY-MM-DD-<topic>-design.md`:

**Section 1: Analyzed Context**
- Commits reviewed, docs consulted, problem identified, constraints

**Section 2: Generated Ideas (5-7)**
- Each with actionable bullets, alternatives, risks

**Section 3: Ranking and Recommendation**
- Scoring table, winner with justification, next steps

**Section 4: Mind Map**
- Mermaid code for visualization

**Section 5: Next Steps**
- **Do Now**: Immediate actions
- **Do Next**: Required research
- **Ask**: Pending decisions

---

## Context Detection Keywords

| Domain | Patterns |
|--------|----------|
| auth | `**/auth*`, `**/login*`, `**/user*`, `**/session*` |
| dashboard | `**/dashboard*`, `**/ui*`, `**/frontend*`, `**/view*` |
| api | `**/api*`, `**/backend*`, `**/routes*`, `**/controller*` |
| database | `**/db*`, `**/sql*`, `**/models*`, `**/schema*` |
| testing | `**/test*`, `**/spec*`, `**/__tests__*` |
| perf | `**slow*`, `**/performance*`, `**/optimization*` |
| security | `**/security*`, `**/vulnerab*`, `**/auth*` |

Max 10 files read per session (context cap).

---

## Principles

**Deep Thinking**: Context before ideas / Real problem (not symptoms) / Multiple approaches / Contrast options

**MAIS+ Quality**: Actionable ideas / Concrete implementation / Mitigated risks / Quantified advantages

**Efficiency**: 5-7 ideas minimum / Simple but technical / No verbosity / Bullets over paragraphs

---

## Example

**Input**: "Necesitamos mejorar el onboarding de usuarios nuevos"

**PHASE 0**: Commits reviewed: onboarding-v2, welcome-email fix. Problem: 40% drop-off en step 2.

**PHASE 1**: SCAMPER selected (feature improvement)

**PHASE 2**: 7 ideas generated:
- S: Welcome video -> Interactive tour
- C: Tour + checklist combined
- A: Adapt guides from product X
- M: Modify progress indicators
- P: Mobile-first onboarding
- E: Eliminate PDF download
- R: Start with use case, not features

**PHASE 3**: Ranked - Interactive tour wins (85/100)

**PHASE 5**: Do Now - Build tour prototype / Do Next - A/B test plan / Ask - Budget for video?

---

## Related Skills

- `mais-game-changing-features` - For 10x product opportunities
- `senior-architect` - For architecture decisions
- `mais-deepresearch` - For research before ideation

---

*Brainstorming v3.1 - MAIS+ Framework*
*Deep Thinking + 5-7 Contrasted Options + Actionable Output*
