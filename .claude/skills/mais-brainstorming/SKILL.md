---
name: mais-brainstorming
description: Structured ideation with 5-7 contrasted options using SCAMPER/Six Hats/5 Whys. TRIGGER: brainstorming, ideation, alternatives, strategic decisions, problem solving, feature ideas, "what options", "how to approach", trade-offs, decision matrix. Typical: compare approaches, generate alternatives, evaluate options, strategic choices.
---

# Brainstorming v3.3 - MAIS+ Edition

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

**Use bundled script** (v3.3+):
```bash
node scripts/context-sniffer.js /project/root "topic keywords" context.json
```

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

**Decision Tree** (use this to select method):
```
IF problem=symptom AND unknown_root_cause:
  → 5 Whys (diagnose first)

ELSE IF requires_redesign OR improvement OR "make better":
  → SCAMPER (7 letters = 7 ideas)

ELSE IF strategy_decision AND multiple_stakeholders OR architecture_choice:
  → Six Hats (6 perspectives)

ELSE IF blocker OR "impossible" OR "can't do" OR obstacle:
  → Reverse (invert the problem)

ELSE:
  → Default to SCAMPER (most versatile)
```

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

**Use bundled script** (v3.3+):
```bash
node scripts/score-calculator.js ideas.json ranked-output.json
```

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

**Use bundled script** (v3.3+):
```bash
# Visual Mermaid format
node scripts/mindmap-gen.js ranked.json visual mindmap.json

# Compact JSON format (machine-readable)
node scripts/mindmap-gen.js ranked.json compact mindmap.json

# ASCII format (terminal-friendly)
node scripts/mindmap-gen.js ranked.json ascii mindmap.txt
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

## Bundled Scripts (v3.3+)

This skill includes three utility scripts for deterministic, reusable operations:

### scripts/score-calculator.js
Calculates weighted scores for ideas using MAIS+ formula.

**Usage**:
```bash
node scripts/score-calculator.js ideas.json ranked-output.json
```

**Input format** (JSON array):
```json
[
  {"name": "Idea 1", "feasibility": 7, "impact": 8, "unique": 6, "maisFit": 9},
  {"name": "Idea 2", "feasibility": 5, "impact": 9, "unique": 7, "maisFit": 6}
]
```

**Output**: Ranked ideas with totalScore (0-100), winner identified, average score.

### scripts/context-sniffer.js
Detects project domain and finds relevant files using Grep, reducing context load.

**Usage**:
```bash
node scripts/context-sniffer.js /project/root "dashboard performance" context.json
```

**Output**: Domain detected (auth/dashboard/api/database/testing/perf/security), relevant files list (max 5), or git commits if generic.

### scripts/mindmap-gen.js
Generates Mermaid mindmap from ranked ideas JSON.

**Usage**:
```bash
# Visual format (default)
node scripts/mindmap-gen.js ranked.json visual output.json

# Compact format (machine-readable)
node scripts/mindmap-gen.js ranked.json compact output.json

# ASCII format (terminal-friendly)
node scripts/mindmap-gen.js ranked.json ascii output.txt
```

**Output**: Mermaid diagram with ideas, scores, advantages, and risks.

---

*Brainstorming v3.3 - MAIS+ Framework*
*Deep Thinking + 5-7 Contrasted Options + Actionable Output + Bundled Scripts*
