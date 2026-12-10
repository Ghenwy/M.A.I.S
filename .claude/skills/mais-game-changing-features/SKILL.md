---
name: mais-game-changing-features
description: >-
  TRIGGER when user needs 10x product opportunities, game-changing features, strategic roadmap, competitive advantage, feature ideation. Usar cuando: "10x better", "game-changing", "what should we build", "roadmap", "strategy", "opportunities", "feature ideas", "how to approach", "brainstorm features", "sesion estrategia", "oportunidades 10x", "caracteristicas diferenciadoras". ALWAYS invoke for product/feature strategy requiring structured output (4 Game-Changers + 6 Mid-Range + 10 Gems guaranteed). DEFAULT=efficiency: gap analysis of X + exponential improvement proposals. Focus: what features could improve X exponentially, complemented by velocity/precision/quality optimization.
---

# 10x Mode v4.3 - MAIS+ Edition (Autopilot)

Strategic product thinking. Find moves that 10x product value with **guaranteed output** and **MAIS+ Identity**. **FULL AUTOPILOT by default (HR-007).**

## HARD RULES (Non-Negotiable)

### HR-001: Input Validation
BEFORE any analysis:
- MANDATORY: <product> argument provided (X to analyze)
- DEFAULT: objective=efficiency (NO HALT, NO ask user)
- OPTIONAL: --growth | --retention | --revenue to override default
- EFFICIENCY MODE: Gap analysis into X -> features for exponential improvement
- IF product missing: ERROR GCF-NO-PRODUCT, HALT execution, ask user

### HR-002: Phase Execution Order
MANDATORY sequential execution. NO phase may start until previous complete:
P0 -> P1 -> P2 -> P3 -> P4 -> P5 -> P6 -> P7 -> P8
Each phase: WARN on incomplete checkpoint, CONTINUE execution (HR-007 autopilot).

### HR-003: CoT Mandatory
Chain-of-Thought is MANDATORY for ALL sessions. NO skip flag exists. OUTPUT section "## M.A.R.V.I.S Reasoning Chain" MUST exist.

### HR-004: Council Mode Mandatory
Council Mode is MANDATORY for ALL Game-Changers and Mid-Range ideas. NO skip flag exists. 5 perspectives REQUIRED. Consensus MUST be documented.

### HR-005: Output Verification
Session is NOT complete until: Directory exists `.claude/Framework/docs/ai/<product>/10x/` + File exists `session-N.md` + File contains required sections.

### HR-006: Guaranteed Output
EVERY session MUST produce: 4 Game-Changers + 6 Mid-Range + 10 Gems. IF count mismatch: ERROR GCF-OUTPUT-INCOMPLETE.

### HR-007: Autopilot Mode (DEFAULT)
BEFORE any phase execution:
- DEFAULT: --autopilot enabled (zero user interaction)
- OPTIONAL: --interactive to enable confirmations/surveys
- Survey bypassed: use smart defaults
- Council auto-proceeds: consensus calculated, not approved
- All checkpoints: WARN + continue (no HALT except critical errors)
- Only HALT on: missing product (GCF-NO-PRODUCT)

---

## Definition of Done

| Phase | Done When | Artefact |
|-------|-----------|----------|
| P0 | Context Matrix + CoT 5-thoughts | Working memory |
| P1 | Current Value 4-dimension table | Working memory |
| P2 | 20 ideas (4 Massive + 6 Medium + 10 Small) | Working memory |
| P3 | 7Q Incubation for all Massive/Medium | Working memory |
| P4 | Score + reasoning for all 20 ideas | Working memory |
| P5 | Council (5 perspectives + consensus) for GC/MR | Working memory |
| P6 | R1-R3 refinement for [Fire] ideas | Working memory |
| P7 | Brand Check 5 criteria status | Working memory |
| P8 | session-N.md file created | Output path |

---

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Product/Area + Objective (growth/retention/revenue/efficiency) + Constraints |
| **Outputs** | 4 Game-Changers + 6 Mid-Range + 10 Gems + Roadmap + Session Document |
| **Quality Gates** | Massive/Medium incubated (7Q) + Council validation + Auto-scoring |
| **Error Codes** | 13 codes (see below) |
| **Output Path** | `.claude/Framework/docs/ai/<product>/10x/session-N.md` |

---

## Invocation

```
/mais-game-changing-features <product> [objective] [--ci] [--interactive]
```

| Flag | Triggers | Token Cost |
|------|----------|------------|
| (none) | Full autopilot workflow (zero interaction) | ~35K |
| --ci | + Competitive Intelligence | +5K |
| --interactive | Enable confirmations at P5/P6 | ~35K |

**BEHAVIOR**:
- Default: P0-P8 executes without ANY user interaction
- Checkpoints: WARN on incomplete, continue execution
- Council: auto-generate consensus, no approval needed
- Refinement: auto-refine [Fire] ideas
- Output: auto-create directory + file

**REMOVED**: `--no-council` (HR-004), `--compact` (HR-003)

---

## Workflow v4.3

**Core Principle**: Think 10x, not 10%. Every idea: incubation -> council -> score -> refine.

### P0: Deep Context (F3 + F7) - MANDATORY

**CHECKPOINT P0-IN**: Product=[defined] | Objective=[defined]

**Step 1: Codebase Scanner (F3)**
EXECUTE `modules/codebase-scanner.md`:
- Glob: `**/*.{ts,tsx,js,jsx,md,json}`
- Grep: `TODO|FIXME|FEATURE|PAIN|BOTTLENECK`
- Grep: `HACK|XXX|BUG|SLOW|COMPLEX`
- Grep: `route|path|endpoint|page|screen`
ARTEFACT: Context Matrix

**Step 2: Competitive Intel (F4) - OPTIONAL**
IF `--ci`: EXECUTE `modules/ci-injector.md`

**Step 2.5: Gap Analysis Core (DEFAULT MODE)**
WHEN objective=efficiency (default):
FOR each area of X:
  - VELOCITY GAP: What's slow? Time cost?
  - PRECISION GAP: What's imprecise? Error rate?
  - QUALITY GAP: What's low quality? Debt cost?
  - FEATURE GAP: What's missing? Capability gap?
ARTEFACT: Gap Matrix
| # | Gap Type | Current State | Target State | Delta | Feature Type |
|---|---------|---------------|--------------|-------|-------------|
| 1 | Velocity | X takes Y min | Y/2 min | -50% | [GC/MR/Gem] |
| 2 | Precision | Z% accuracy | Z+20% | +20pp | [GC/MR/Gem] |
| 3 | Quality | N bugs/month | N/4 | -75% | [GC/MR/Gem] |
| 4 | Feature | missing X | full X | +100% | [GC/MR/Gem] |

**Step 3: Chain-of-Thought (F7)**
THOUGHT-CHAIN (5): 1.Intent 2.Context 3.Constraints 4.Risks 5.Strategy
ARTEFACT: "## M.A.R.V.I.S Reasoning Chain"

**CHECKPOINT P0-OUT**: [ ] Context Matrix [ ] CoT 5-thoughts | WARN if incomplete, CONTINUE

---

### P1: Current Value - MANDATORY

**CHECKPOINT P1-IN**: P0-OUT passed

**WHEN objective=efficiency (default):**

| Dimension | Question | Answer |
|-----------|----------|--------|
| X Purpose | What does X do? | [REQUIRED] |
| X Users | Who uses X and why? | [REQUIRED] |
| X Gaps | What's slow/imprecise/low-quality? | [REQUIRED] |
| X Impact | If X improved 10x, what changes? | [REQUIRED] |

**WHEN override objective (growth/retention/revenue):**

| Dimension | Question | Answer |
|-----------|----------|--------|
| Value Proposition | What problem? | [REQUIRED] |
| Target Users | Who and why? | [REQUIRED] |
| Core Action | What action? | [REQUIRED] |
| Pain Points | What hurts (quantified)? | [REQUIRED] |

**CHECKPOINT P1-OUT**: [ ] All 4 dimensions | WARN if incomplete, CONTINUE

---

### P2: Opportunities (3 Scales) - MANDATORY

**CHECKPOINT P2-IN**: P1-OUT passed

| Scale | Trigger Question | Count |
|-------|------------------|-------|
| Massive | Platform shift? New market? Viral? Moat? | 4 |
| Medium | 10x faster core? Unused data? Automation? | 6 |
| Small | Single button saves minutes? Hidden info? | 10 |

**CHECKPOINT P2-OUT**: [ ] 4 Massive [ ] 6 Medium [ ] 10 Small | WARN if incomplete, CONTINUE

---

### P3: Incubation (Massive/Medium) - MANDATORY

**CHECKPOINT P3-IN**: P2-OUT passed | 20+ ideas

7Q for EACH Massive (4) + Medium (6):
1. Specific Problem? (Quantified)
2. For Whom? (Persona)
3. Why Now? (Timing)
4. Must-Be-True? (Assumptions + riskiest)
5. Metric Delta? (Before->After %)
6. MAIS+ Alignment?
7. Fallback Plan?

**CHECKPOINT P3-OUT**: [ ] 4 Massive incubated [ ] 6 Medium incubated | WARN if incomplete, CONTINUE

---

### P4: Auto-Scoring (F1 + F2) - MANDATORY

**CHECKPOINT P4-IN**: P3-OUT passed

THOUGHT-CHAIN per idea: 1.Reach 2.Impact 3.Effort 4.Differentiation 5.MAIS+ Fit

| Dimension | Score (0-3) | Reasoning |
|-----------|-------------|-----------|
| Reach | X | [1-line] |
| Impact | X | [1-line] |
| Effort | X | [1-line] |
| Differentiation | X | [1-line] |
| MAIS+ Fit | X | [1-line] |
| **TOTAL** | **X/100** | [Band: Fire/OK/EMOJI/*] |

**Confidence**: High/Med/Low + Data quality + Assumption risk + Validation path

**CHECKPOINT P4-OUT**: [ ] 20 ideas scored [ ] Confidence each | WARN if incomplete, CONTINUE

---

### P5: Council Mode (F5) - MANDATORY BUT AUTO

**CHECKPOINT P5-IN**: P4-OUT passed

EXECUTE `modules/council-validator.md` for ALL GC (4) + MR (6):

| Persona | Role | Question |
|---------|------|----------|
| Optimist | Best case | "Why succeed?" |
| Pessimist | Worst case | "How fail?" |
| Pragmatist | Reality | "What it takes?" |
| User | Value | "Would I use?" |
| Competitor | Market | "Competitor response?" |

**AUTO-CONSENSUS PROTOCOL (HR-007)**:
- Auto-generate 5 perspectives per idea
- Auto-calculate consensus (majority vote: 3+ agree)
- Auto-endorse if score >= 70 | Auto-downgrade if score < 50
- NO user approval required in --autopilot mode
- IF --interactive: pause for user review

**Consensus**: [Achieved/Divided] | **Final**: [Endorse/Downgrade/Reject] | **Confidence**: [Original]->[Post-Council]

**CHECKPOINT P5-OUT**: [ ] 4 GC council [ ] 6 MR council [ ] Consensus each | WARN if incomplete, CONTINUE

---

### P6: Refinement - MANDATORY (AUTO IN --autopilot)

**CHECKPOINT P6-IN**: P5-OUT passed

R1 (Raw) -> R2 (Mitigate) -> R3 (Mature) for [Fire] ideas only.
First Principles Drill (5 Whys) for Massive [Fire].

**AUTO-REFINEMENT (HR-007)**:
- Auto-apply R1-R3 transformation for all [Fire] ideas
- Auto-execute 5 Whys for each Massive [Fire]
- NO confirmation required in --autopilot mode
- IF --interactive: pause for user approval

**CHECKPOINT P6-OUT**: [ ] [Fire] refined R1-R3 [ ] First Principles | WARN if incomplete, CONTINUE

---

### P7: Brand Enforcer (F6) - MANDATORY (AUTO-FIX)

**CHECKPOINT P7-IN**: P6-OUT passed

EXECUTE `modules/brand-enforcer.md`:

| Criterion | Required |
|-----------|----------|
| Color variants | PASS |
| Tone | PASS |
| Format | PASS |
| Encoding | PASS |
| Scoring | PASS |

**AUTO-FIX PROTOCOL (HR-007)**:
- Auto-fix violations (3 attempts max)
- Soft-fail: continue with WARN if unfixable
- NO halt on non-critical violations

**CHECKPOINT P7-OUT**: [ ] 5 criteria checked [ ] PASS or soft-fail | WARN + CONTINUE

---

### P8: Output - MANDATORY (AUTO-CREATE)

**CHECKPOINT P8-IN**: P7-OUT passed

**Roadmap**: Do Now (W1-4) | Do Next (W5-12) | Explore (M3-6) | Backlog
**File**: `.claude/Framework/docs/ai/<product>/10x/session-N.md`
**Contents**: Header + CoT + Context + Value + 4GC + 6MR + 10Gems + Roadmap + Brand

**AUTO-CREATE PROTOCOL (HR-007)**:
- Auto-create directory if not exists
- Auto-increment session-N.md number
- Auto-write all sections
- NO confirmation required

**CHECKPOINT P8-OUT**: [ ] Dir created [ ] File created [ ] All sections | WARN if incomplete, LOG result

**SESSION COMPLETE**: Output file created at `.claude/Framework/docs/ai/<product>/10x/session-N.md`

---

## Error Codes

| Code | Description | Recovery |
|------|-------------|----------|
| `GCF-NO-GOAL` | Product/objective undefined | Ask user |
| `GCF-NO-METRICS` | Missing impact metrics | Require 7Q metric delta |
| `GCF-NO-DEEP` | Insufficient analysis depth | Require deeper CoT |
| `GCF-P0..8-INCOMPLETE` | Checkpoint failed | Complete phase artefacts |
| `GCF-P7-CRITICAL` | Brand check critical | Fix violations |
| `GCF-P8-OUTPUT-FAILED` | File creation failed | Create dir+file |
| `GCF-OUTPUT-INCOMPLETE` | Missing sections | List missing |

---

## Modules

| Module | Trigger |
|--------|---------|
| `codebase-scanner.md` | P0 MANDATORY |
| `ci-injector.md` | --ci OPTIONAL |
| `council-validator.md` | P5 MANDATORY |
| `brand-enforcer.md` | P7 MANDATORY |

---

## References

| File | Purpose |
|------|---------|
| `scoring-formula.md` | Scoring formula |
| `output-template.md` | Full output structure |

---

## Scoring Quick Reference

| Score | Band | Action |
|-------|------|--------|
| 85-100 | [Fire] | MUST DO |
| 70-84 | [OK] | Prioritize |
| 50-69 | [EMOJI] | Validate first |
| <50 | * | Pass |

---

## Unstick Prompts

- "What would make a user tell 3 friends about this?"
- "What do users do DAILY that's annoying?"
- "What would a competitor need to KILL us?"
- "What sounds CRAZY but might work?"

---

*MAIS+ Framework v4.3 | Strategic Product Thinking*
