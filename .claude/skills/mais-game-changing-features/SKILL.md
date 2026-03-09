---
name: mais-game-changing-features
description: TRIGGER when user needs 10x product opportunities, game-changing features, strategic roadmap, competitive advantage, feature ideation. Usar cuando: "10x better", "game-changing", "what should we build", "roadmap", "strategy", "opportunities", "feature ideas", "how to approach", "brainstorm features", "sesion estrategia", "oportunidades 10x", "caracteristicas diferenciadoras". ALWAYS invoke for product/feature strategy requiring structured output (4 Game-Changers + 6 Mid-Range + 10 Gems guaranteed).
---

# 10x Mode v4.1 - MAIS+ Edition

Strategic product thinking. Find moves that 10x product value with **guaranteed output** and **MAIS+ Identity**.

---

## HARD RULES - EXECUTION MANDATORY

**RULE 10X-EXEC-001 (NON-NEGOTIABLE)**:
YOU MUST EXECUTE THE COMPLETE WORKFLOW. NO SHORTCUTS. NO SKIPPING.

```
FORBIDDEN:
- Displaying this SKILL.md content in chat output
- Explaining what the skill does instead of EXECUTING it
- Creating summaries without full analysis
- Skipping phases P-1 through P8
- Outputting to chat BEFORE file exists
- Stopping after "planning" without generating ideas

MANDATORY EXECUTION ORDER:
1. CREATE output directory: mkdir -p .claude/docs/ai/{product}/10x/
2. CREATE session-N.md with header
3. SCAN codebase (Glob + Grep)
4. EXECUTE CoT (MANDATORY, ~20 lines)
5. GENERATE 4 Game-Changers (with 7Q incubation + Council)
6. GENERATE 6 Mid-Range (with condensed incubation + Council)
7. GENERATE 10 Gems (table format, no Council)
8. WRITE all 20 ideas to session-N.md
9. OUTPUT summary to chat referencing file path
```

**RULE 10X-EXEC-002 (OUTPUT FIRST)**:
```
VIOLATION if chat output appears BEFORE file exists at:
.claude/docs/ai/{product}/10x/session-{N}.md

ZERO TOLERANCE for:
- "Here's my analysis" without file path
- "I'll create..." without actually creating
- Partial output with "continuing..."
```

**RULE 10X-EXEC-003 (COMPLETE IDEATION)**:
```
MINIMUM OUTPUT (NON-NEGOTIABLE):
- 4 Game-Changers with 7Q + Council + Scoring
- 6 Mid-Range with condensed incubation + Council + Scoring
- 10 Gems in table format with Scoring
- Roadmap with 4 buckets

IDEA COUNT < 20 = EXECUTION FAILURE
```

**RULE 10X-EXEC-004 (COUNCIL MODE)**:
```
COUNCIL VALIDATION REQUIRED FOR:
- All 4 Game-Changers (MANDATORY)
- All 6 Mid-Range (MANDATORY)
- 0 Gems (skip Council for Gems)

Each Massive/Medium idea MUST have:
| Perspective | Vote | Key Argument |
| Optimist | Endorse/Downgrade/Reject | 1-line |
| Pessimist | Endorse/Downgrade/Reject | 1-line |
| Pragmatist | Endorse/Downgrade/Reject | 1-line |
| User | Endorse/Downgrade/Reject | 1-line |
| Competitor | Endorse/Downgrade/Reject | 1-line |
**Consensus**: X/5 endorse → [Fire]/[OK]

MISSING COUNCIL TABLE = EXECUTION FAILURE
```

**RULE 10X-EXEC-005 (CoT MANDATORY)**:
```
CoT SECTION REQUIRED IN EVERY SESSION:
## CoT: Intent -> Context -> Constraints -> Risks -> Strategy

[5 sections, ~20 lines total]

SKIPPED CoT = EXECUTION FAILURE
```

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

## CRITICAL: Output-First Execution Order

```
RULE 10X-OUTPUT-001 (REVISED):
  EXECUTION ORDER (STRICT):
    1. THINK (CoT) - interno, no visible
    2. ANALYZE (phases 1-4) - interno, no visible
    3. WRITE complete session-N.md
    4. OUTPUT summary to chat
    5. CHAT output references file path

  FORBIDDEN:
    - Output analysis content in chat BEFORE file exists
    - Partial files with "TBD" placeholders
    - Chat content that is not in the file first
```

---

## Invocation

```
/mais-game-changing-features <product> [objective] [--ci] [--no-council]
```

| Flag | Triggers | Token Cost |
|------|----------|------------|
| (none) | Base + F1/F2/F3/F5/F6/F7 (Council DEFAULT, CoT MANDATORY) | ~30K |
| --ci | +F4 Competitive Intelligence | +5K |
| --no-council | SKIP F5 Council Mode (faster, single-perspective) | -8K |

**EXECUTION WARNING**: This skill REQUIRES full workflow execution. DO NOT display this file content. EXECUTE the workflow from PHASE 1 through PHASE 4.

---

## Workflow MAIS+ v4.1

**Core Principle**: Think 10x, not 10%. Every idea must incubation -> council validation -> score -> refine.

### PHASE 1: Context + Thinking (P-1 + P0 + P1)

**Output Setup (P-1)**:
```
EXTRACT product name from $ARGUMENTS
DETERMINE next session number:
  GLOB: .claude/docs/ai/{product}/10x/session-*.md
  session_n = count(existing) + 1
OUTPUT_PATH = .claude/docs/ai/{product}/10x/session-{session_n}.md

EXECUTE: mkdir -p .claude/docs/ai/{product}/10x/

WRITE OUTPUT_PATH with header:
  # 10x: {product} | Session {session_n} | {DATE} | Obj: {objective}
  Status: IN_PROGRESS

GATE: File MUST exist before proceeding
ERROR: IF cannot write file -> 10X-OUTPUT-FAILED -> HALT
```

**Deep Context (P0)**:
- Codebase Scanner (F3): Glob + Grep for resources/pains/debts
- Competitive Intelligence (F4): --ci flag only
- CoT (F7): MANDATORY simplified format (~20 lines max)

**Current Value (P1)**:
| Dimension | Question |
|-----------|----------|
| Value Proposition | What problem does it solve? |
| Target Users | Who uses it and why? |
| Core Action | What action does it facilitate? |
| Pain Points | What hurts today? (quantified) |

---

### PHASE 2: Ideation + Incubation (P2 + P3)

**Find Opportunities (P2)**:
| Scale | Trigger Question |
|-------|------------------|
| **Massive** | Platform shift? New market? Viral loop? Moat? |
| **Medium** | 10x faster core? Unused data? Workflow automation? |
| **Small** | Single button saves minutes? Hidden info? Anxiety elimination? |

**Incubation (P3)** - Massive/Medium only:
Answer 7 questions for each idea:
1. **Specific Problem?** Quantified
2. **For Whom?** Persona
3. **Why Now?** Timing window
4. **Must-Be-True?** Riskiest assumptions
5. **Metric Delta?** Before -> After
6. **MAIS+ Alignment?** Identity fit
7. **Fallback Plan?** Pivot if fails

**Output**: Incubation Table per idea. Gems skip incubation.

---

### PHASE 3: Scoring + Council (P4 + P5)

**Auto-Scoring (P4)**:

| Dimension | Score (0-3) | Reasoning |
|-----------|-------------|-----------|
| Reach | X | [1-line] |
| Impact | X | [1-line] |
| Effort | X | [1-line] |
| Differentiation | X | [1-line] |
| MAIS+ Fit | X | [1-line] |
| **TOTAL** | **X/100** | [Band] |

**Confidence**: High/Med/Low with reasoning.

**Council Mode (P5)** - DEFAULT (skip with --no-council):

Execute `modules/council-validator.md` v2.0 (single-pass synthesis):

| Perspective | Vote | Key Argument |
|-------------|------|--------------|
| Optimist | Endorse/Downgrade/Reject | 1-line |
| Pessimist | Endorse/Downgrade/Reject | 1-line |
| Pragmatist | Endorse/Downgrade/Reject | 1-line |
| User | Endorse/Downgrade/Reject | 1-line |
| Competitor | Endorse/Downgrade/Reject | 1-line |
**Consensus**: X/5 endorse → [Fire]/[OK]

**Quality Gate**: Every Massive/Medium idea MUST have council table. Gems skip.

---

### PHASE 4: Output + Brand (P6 + P7 + P8)

**Refinement (P6)**: 3-Round Refinement (R1 Raw → R2 Mitigate → R3 Mature) + First Principles Drill (Massive [Fire] only)

**Brand Check (P7)**: Execute `modules/brand-enforcer.md`

**Categorize + Prioritize (P8)**:

**Impact Types**: Compounding / Force Multiplier / Platform Shift / Market Creator / Moat Builder

**Roadmap**:
- **Do Now** (W1-4): [Fire] Small/Medium, high-confidence
- **Do Next** (W5-12): [Fire] Massive, [OK] strategic
- **Explore** (M3-6): High-risk, needs validation
- **Backlog**: Low priority

**File Write**: Complete session-N.md with all 20 ideas (4+6+10)

---

## Output Structure (Guaranteed)

**EVERY session produces**:
- 4 Game-Changers (Massive, transformative)
- 6 Mid-Range Improvements (Medium, force multipliers)
- 10 Gems (Small, high impact/low effort)

**Full template**: See `references/output-template.md`

---

## DoD (Definition of Done)

```
CRITICAL (BLOCKING):
[ ] P-1: Output directory created
[ ] P-1: session-N.md file exists with header BEFORE any chat output
[ ] P8: Full session-N.md written with all 20 ideas (4+6+10)
[ ] Session file contains: Reasoning + Codebase + Current + 4 GC + 6 MR + 10 Gems + Roadmap + Brand Check

MANDATORY:
[ ] P0: Codebase scanned (Glob + Grep)
[ ] P0: CoT executed (MANDATORY, simplified format)
[ ] P1: Current Value documented
[ ] P3: All Massive/Medium ideas incubated (7Q each)
[ ] P4: All ideas scored with reasoning
[ ] P5: Council validation (unless --no-council)
[ ] P7: Brand check executed
[ ] P8: Roadmap prioritized

QUALITY GATES:
[ ] No output in chat before file write
[ ] All scores have 1-line reasoning
[ ] All bands assigned (Fire/OK/EMOJI/*)
[ ] File path confirmed in final output
```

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

## FINAL EXECUTION REMINDER

**WHEN THIS SKILL IS INVOKED, YOU MUST:**

1. **NOT** explain what the skill does
2. **NOT** display this SKILL.md file content
3. **NOT** create summaries without full analysis
4. **MUST** execute PHASE 1 → PHASE 2 → PHASE 3 → PHASE 4
5. **MUST** create session-N.md file BEFORE any chat output
6. **MUST** generate 4+6+10 ideas with Council validation
7. **MUST** output ONLY summary to chat with file path reference

**IF YOU CANNOT EXECUTE FULL WORKFLOW**: State "10X-EXEC-FAILED: Cannot complete workflow" and HALT. Do NOT provide partial output.

---

*MAIS+ Framework v4.1 | Strategic Product Thinking | Simplified + Mandatory CoT*
