---
name: mais-game-changing-features
description: TRIGGER when user needs 10x product opportunities, game-changing features, strategic roadmap, competitive advantage, feature ideation. Usar cuando: "10x better", "game-changing", "what should we build", "roadmap", "strategy", "opportunities", "feature ideas", "how to approach", "brainstorm features", "sesion estrategia", "oportunidades 10x", "caracteristicas diferenciadoras". ALWAYS invoke for product/feature strategy requiring structured output (4 Game-Changers + 6 Mid-Range + 10 Gems guaranteed).
---

# 10x Mode v4.1 - MAIS+ Edition

Strategic product thinking. Find moves that 10x product value with **guaranteed output** and **MAIS+ Identity**.

## HARD RULES (Non-Negotiable)

### HR-001: Input Validation
BEFORE any analysis:
- MANDATORY: <product> argument provided
- MANDATORY: [objective] specified (growth/retention/revenue/efficiency)
- IF missing: ERROR 10X-NO-GOAL, HALT execution, ask user

### HR-002: Phase Execution Order
MANDATORY sequential execution. NO phase may start until previous complete:
```
P0 Deep Context  -> MANDATORY output: Context Matrix + CoT
    |
    v (HALT if P0 incomplete)
P1 Current Value -> MANDATORY output: 4-dimension table
    |
    v (HALT if P1 incomplete)
P2 Opportunities -> MANDATORY output: 4 Massive + 6 Medium + 10 Small ideas
    |
    v (HALT if P2 incomplete)
P3 Incubation    -> MANDATORY output: 7Q table for each Massive/Medium
    |
    v (HALT if P3 incomplete)
P4 Scoring       -> MANDATORY output: Score table with reasoning for all ideas
    |
    v (HALT if P4 incomplete)
P5 Council       -> MANDATORY output: 5 perspectives + consensus for all GC/MR
    |
    v (HALT if P5 incomplete)
P6 Refinement    -> MANDATORY output: R1-R3 for [Fire] ideas
    |
    v (HALT if P6 incomplete)
P7 Brand Check   -> MANDATORY output: Brand table with PASS/FAIL
    |
    v (HALT if P7 incomplete)
P8 Output        -> MANDATORY output: session-N.md file created
```

### HR-003: CoT Mandatory
Chain-of-Thought is MANDATORY for ALL sessions.
- NO skip flag exists
- 5-thought chain REQUIRED before ideation
- OUTPUT section "## M.A.R.V.I.S Reasoning Chain" MUST exist

### HR-004: Council Mode Mandatory
Council Mode is MANDATORY for ALL Game-Changers and Mid-Range ideas.
- NO skip flag exists
- 5 perspectives (Optimist/Pessimist/Pragmatist/User/Competitor) REQUIRED
- Consensus MUST be documented (Achieved/Divided)
- OUTPUT section "## Council Validation" per GC/MR MUST exist

### HR-005: Output Verification
Session is NOT complete until:
1. Directory exists: `.claude/docs/ai/<product>/10x/`
2. File exists: `session-N.md`
3. File contains: 4 GC sections + 6 MR sections + 10 Gems table + Roadmap + Brand Check

IF any missing: Session marked INCOMPLETE with remediation steps

### HR-006: Guaranteed Output
EVERY session MUST produce these counts:
- 4 Game-Changers (Massive scale)
- 6 Mid-Range (Medium scale)
- 10 Gems (Small scale)

IF count mismatch: ERROR 10X-OUTPUT-INCOMPLETE, list missing items

---

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Product/Area + Objective (growth/retention/revenue/efficiency) + Constraints (time, team, budget) |
| **Outputs** | 4 Game-Changers + 6 Mid-Range + 10 Gems + Prioritized Roadmap + Session Document |
| **Quality Gates** | All Massive/Medium incubated (7Q) + Council validation + Auto-scoring with reasoning |
| **Error Codes** | `10X-NO-GOAL`: Objective undefined / `10X-NO-METRICS`: Missing impact metrics / `10X-NO-DEEP`: Insufficient analysis |
| **Output Path** | `.claude/docs/ai/<product>/10x/session-N.md` |

---

## Invocation

```
/mais-game-changing-features <product> [objective] [--ci] [--no-council] [--compact]
```

| Flag | Triggers | Token Cost |
|------|----------|------------|
| (none) | Base + F1/F2/F3/F5/F6/F7 (Council DEFAULT) | ~35K |
| --ci | +F4 Competitive Intelligence | +5K |
| --no-council | SKIP F5 Council Mode (faster, single-perspective) | -20K |
| --compact | Skip CoT verbose output | -3K |

---

## Workflow MAIS+ v4.0

**Core Principle**: Think 10x, not 10%. Every idea must incubation -> council validation -> score -> refine.

### P0: Deep Context Analysis (F3 + F7)

**Step 1: Codebase Scanner (F3)**

Execute `modules/codebase-scanner.md`:
- Scan resources (Glob): `**/*.{ts,tsx,js,jsx,md,json}`
- Find pain points (Grep): `TODO|FIXME|FEATURE|PAIN|BOTTLENECK`
- Detect tech debt (Grep): `HACK|XXX|BUG|SLOW|COMPLEX`
- Map user flows (Grep): `route|path|endpoint|page|screen`

**Step 2: Competitive Intelligence (F4) -- OPTIONAL**

IF `--ci` flag: Execute `modules/ci-injector.md`
- 4 parallel WebSearch queries
- Credibility scoring (A-D tiers)
- Feature gap analysis

**Step 3: Chain-of-Thought (F7) -- SKIP if --compact**

THOUGHT-CHAIN execution:
1. What is the user REALLY asking? (Decode intent)
2. What context do I have? (Inventory available data)
3. What are the constraints? (Time, team, budget, tech)
4. What are the risks? (What could go wrong?)
5. What is the BEST approach? (Optimal strategy)

OUTPUT:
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

**Gate**: Context Matrix + CoT complete before ideation.

---

### P1: Understand Current Value

| Dimension | Question |
|-----------|----------|
| Value Proposition | What problem does it solve? |
| Target Users | Who uses it and why? |
| Core Action | What action does it facilitate? |
| Pain Points | What hurts today? (quantified) |

---

### P2: Find Opportunities (3 Scales)

| Scale | Trigger Question |
|-------|------------------|
| **Massive** | Platform shift? New market? Viral loop? Moat? |
| **Medium** | 10x faster core? Unused data? Workflow automation? |
| **Small** | Single button saves minutes? Hidden info? Anxiety elimination? |

---

### P3: Incubation Phase (Massive/Medium only)

Answer 7 questions for each idea:
1. **Specific Problem?** Quantified. Not "better UX" -> "Users lose 5.3min finding X, 4x/day"
2. **For Whom?** Persona. Not "users" -> "Junior devs using dashboard <3x/week"
3. **Why Now?** Timing: tech/market/behavior/competition window?
4. **Must-Be-True?** All assumptions. Which riskiest? How validate?
5. **Metric Delta?** Before -> After. "Time-to-X: 5min -> 30s = 90% reduction"
6. **MAIS+ Alignment?** How fits MAIS+ identity/value?
7. **Fallback Plan?** If assumption fails, what's the pivot?

**Output**: Incubation Table per idea.

---

### P4: Auto-Scoring + Confidence (F1 + F2)

**Auto-Scoring Engine (F1)**

BEFORE any manual scoring, AI generates preliminary scores:

THOUGHT-CHAIN for each idea:
1. Who is affected? (Reach estimation)
2. How transformative? (Impact assessment)
3. What effort required? (Complexity analysis)
4. Can competitors copy? (Differentiation)
5. Does this fit MAIS+? (Brand alignment)

OUTPUT per idea:

| Dimension | Score (0-3) | Reasoning |
|-----------|-------------|-----------|
| Reach | X | [1-line justification] |
| Impact | X | [1-line justification] |
| Effort | X | [1-line justification] |
| Differentiation | X | [1-line justification] |
| MAIS+ Fit | X | [1-line justification] |
| **TOTAL** | **X/100** | [Band: Fire/OK/EMOJI/*] |

**Formula**: See `references/scoring-formula.md`

**Confidence Score (F2)**:

```markdown
**Confidence**: High/Med/Low
**Confidence Reasoning**:
- Data quality: [What evidence supports this score?]
- Assumption risk: [What could be wrong?]
- Validation path: [How to increase confidence?]
```

User can OVERRIDE any score with tracked justification.

---

### P5: Council Mode (F5) -- DEFAULT

**Trigger**: DEFAULT - Always runs unless `--no-council`

Execute `modules/council-validator.md`:

**Personas (Parallel)**:
| Persona | Role |
|---------|------|
| Optimist | Best case analysis |
| Pessimist | Worst case analysis |
| Pragmatist | Reality check |
| User | Value lens |
| Competitor | Market lens |

**Debate Protocol**: 3 rounds max

**Consensus**: 3/5 must AGREE for [Fire] rating

**Output**:
```markdown
## Council Validation: [Idea Name]
| Persona | Position | Key Argument |
|---------|----------|--------------|
| Optimist | Endorse/Concern/Reject | [1-line] |
| Pessimist | Endorse/Concern/Reject | [1-line] |
| Pragmatist | Endorse/Concern/Reject | [1-line] |
| User | Endorse/Concern/Reject | [1-line] |
| Competitor | Endorse/Concern/Reject | [1-line] |

**Consensus**: [Achieved/Divided]
**Final Recommendation**: [Endorse/Downgrade/Reject]
**Confidence Adjustment**: [Original] -> [Post-Council]
```

**Graceful Degradation**: IF timeout (5 min) OR max rounds without consensus, output summary, let user decide.

---

### P6: Refinement + First Principles

**3-Round Refinement**: R1 (Raw) -> R2 (Mitigate stress test) -> R3 (Mature, de-risked)

**First Principles Drill** (Massive [Fire] only): 5 Whys to ROOT problem.

---

### P7: Brand Enforcer (F6) -- POST-PROCESS

Execute `modules/brand-enforcer.md`:

| Criterion | Status | Notes |
|-----------|--------|-------|
| Color variants | PASS/FAIL | [Issues] |
| Tone | PASS/FAIL | [Issues] |
| Format | PASS/FAIL | [Issues] |
| Encoding | PASS/FAIL | [Issues] |
| Scoring | PASS/FAIL | [Issues] |

**Auto-Fixes Applied**: [What was corrected]

---

### P8: Categorize + Prioritize

**Impact Types**: Compounding / Force Multiplier / Platform Shift / Market Creator / Moat Builder

**Roadmap**:
- **Do Now** (W1-4): [Fire] Small/Medium, high-confidence, quick wins
- **Do Next** (W5-12): [Fire] Massive, [OK] high-leverage, strategic bets
- **Explore** (M3-6): High-risk high-reward, needs validation
- **Backlog**: Low priority, someday/maybe

---

## Output Structure (Guaranteed)

**EVERY session produces**:
- 4 Game-Changers (Massive, transformative)
- 6 Mid-Range Improvements (Medium, force multipliers)
- 10 Gems (Small, high impact/low effort)

**Full template**: See `references/output-template.md`

---

## Session Persistence

**Auto-Save**: After each phase, write to `workspace/sessions/session-{N}.json`

**Resume Protocol**: On invocation, check for existing session. If found, ask user to resume or start fresh.

---

## Modules

| Module | Trigger | Purpose |
|--------|---------|---------|
| `codebase-scanner.md` | Always (P0) | Auto context extraction |
| `ci-injector.md` | --ci flag | Competitive intelligence |
| `council-validator.md` | DEFAULT (--no-council to skip) | Multi-agent validation |
| `brand-enforcer.md` | Always (Post-P6) | Output validation |

---

## References

| File | Purpose |
|------|---------|
| `scoring-formula.md` | Formula + dimension criteria |
| `output-template.md` | Full output structure |

---

## Scoring Quick Reference

| Score | Band | Action |
|-------|------|--------|
| 85-100 | [Fire] | MUST DO - Game changer |
| 70-84 | [OK] | STRONG - Prioritize |
| 50-69 | [EMOJI] | INTERESTING - Validate first |
| <50 | * | PASS - Not worth it |

---

## MAIS+ Unstick Prompts

**Deep Thinking**:
- "What would make a user tell 3 friends about this?"
- "What do users do DAILY that's annoying or repetitive?"
- "What if we had 10x engineering resources? What about 1/10th?"
- "What would a competitor need to build to KILL us?"
- "What feature sounds CRAZY but might actually work?"

**MAIS+ Brand**:
- "Is this MAIS+ quality or just good enough?"
- "Does this make users say 'BRUTAL' or just 'meh'?"

---

*MAIS+ Framework v4.0 | Strategic Product Thinking*
