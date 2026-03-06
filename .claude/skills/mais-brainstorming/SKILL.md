---
name: mais-brainstorming
description: Use when you need structured ideas with multiple contrasted options, deep thinking, and technical reasoning. Compact output with actionable bullets.
---

# Brainstorming v3.0 - MAIS+ Edition

Structured ideation with deep thinking, multiple contrasted options, and actionable output.

**v3.0 NEW**:
- **Deep Thinking Phase**: New deep analysis phase before ideation
- **Guaranteed Output**: 5-7 ideas (not 1-2), all contrasted
- **Actionable Bullets**: Implementation, improvement, advantages, risks per idea
- **Technical Focus**: Simple but technical, effective, easy-to-understand output
- **MAIS+ Quality**: Highest quality and effectiveness ideas

---

## IA-First Contract

### Inputs
- **Topic**: Problem, feature, decision, or strategy
- **Objective**: What needs to be achieved
- **Constraints**: Time, team, stack, budget

### Constraints
- Max 10 files read (context-aware)
- Clarification question before ideation
- Structured output (no free-form)

### Outputs
- `idea-map.md` - Mind map with all ideas
- `ideas-ranked.json` - Scored ideas with metadata
- `next-steps.md` - Recommended next steps

### Quality Gates
- 5-7 ideas minimum (not 1-2 alone)
- Each idea with feasibility (1-10) and actionability
- All with: how to implement, improvement, advantages, risks
- At least 3 contrasted approaches per idea
- MAIS+ quality: effective, applicable ideas

### Error Codes
- `BRAIN-MISSING-GOAL`: Objective not defined
- `BRAIN-SCOPE-AMBIGUOUS`: Insufficient scope
- `BRAIN-NO-ALTERNATIVES`: Fewer than 3 options
- `BRAIN-NO-ACTION`: Ideas without actionability

---

## Workflow v3.0

### PHASE 0: Deep Context Analysis (NEW)

Before ideating, analyze deeply:

**0.1 Project State**
- Last 10-20 relevant commits
- Related open issues
- Recent docs in `.claude/Framework/Documentacion/`
- Detected stack (if any)

**0.2 Problem Understanding**
- What is the REAL PROBLEM?
- Who suffers from it?
- What impact does it have?
- What solutions were attempted?

**0.3 Constraint Analysis**
- Technical limits
- Time/team limits
- External dependencies

**0.4 MAIS+ Strategic Lens**
- Fits current roadmap?
- Incremental or transformational?
- Aligned with MAIS+ vision?

Output: Context Matrix with deep insights.

---

### PHASE 1: Structured Ideation (Methods)

Choose method based on problem type:

**SCAMPER** (for features/improvements):
- S: Substitute - What can we replace?
- C: Combine - What can we merge?
- A: Adapt - What can we adapt from other contexts?
- M: Modify - What can we change/reshape?
- P: Put to other use - What other use can we apply this to?
- E: Eliminate - What can we remove?
- R: Reverse - What can we invert?

**Six Thinking Hats** (for decisions/strategy):
- White: Objective data/facts
- Red: User feelings/intuition
- Black: Cautions/risks
- Yellow: Benefits/advantages
- Green: Creativity/alternatives
- Blue: Process/action plan

**5 Whys** (for problems/bugs):
- Ask "why?" 5 times until root cause
- Generate 2-3 solutions attacking root cause

**Reverse Brainstorming** (for obstacles):
- "How would we cause [problem]?"
- Invert each answer into a solution

---

### PHASE 2: Idea Generation (5-7 minimum)

Generate multiple options with structured format:

```markdown
## Idea 1. [Name]

**Concept**: One line (what it is)

**Why it works**: Technical reasoning (2-3 lines)

**How to implement**:
- [Step 1]: Concrete action
- [Step 2]: Concrete action
- [Step 3]: Concrete action

**What it improves**:
- [Aspect 1]: Specific improvement
- [Aspect 2]: Specific improvement

**Advantages**:
- [Advantage 1]: Clear benefit
- [Advantage 2]: Clear benefit

**Risks**:
- [Risk 1] -> [Mitigation]
- [Risk 2] -> [Mitigation]

**Feasibility**: X/10 (technical, time, complexity)
**Alternative approaches**:
- [Alternative A]: Different approach
- [Alternative B]: Different approach
```

---

### PHASE 3: Comparison and Ranking

Compare ideas against each other:

| Idea | Feasibility | Impacto | Unico | MAIS+ Fit | Score (0-100) |
|-------|-------------|----------|--------|------------|----------------|
| Idea 1 | 7/10 | Alto | Si | Alto | 85 |
| Idea 2 | 5/10 | Medio | No | Medio | 52 |

**Scoring Formula**:
- Feasibility (30%): Technical + time + complexity
- Impact (40%): How much it improves the problem
- Unique (15%): Differentiation / copiability
- MAIS+ Fit (15%): Alignment with MAIS+ quality

---

### PHASE 4: Visualization (Mind Map)

Generate mind map with clusters:

```mermaid
mindmap
  root(([TOPIC]))
    Idea1[Podria X porque...]
    sub1.1[Ventaja:...]
    sub1.2[Riesgo:...]
    Idea2[O alternativamente Y...]
    Idea3[O combinando con Z...]
    Idea4[O invirtiendo W...]
    Idea5[O simplificando V...]
    Idea6:::cluster
      sub6.1[Enfoque A]
      sub6.2[Enfoque B]
    Idea7:::cluster
    
    classDef idea fill:#1E90FF,stroke:#0B0B45,color:#fff
    classDef cluster fill:#0B0B45,stroke:#fff,color:#1E90FF
```

---

### PHASE 5: Structured Output

Save to `.claude/Framework/Documentacion/planificadores/YYYY-MM-DD-<topic>-design.md`:

**Section 1: Analyzed Context**
- Commits reviewed: [count]
- Docs consulted: [list]
- Problem identified: [description]
- Constraints: [list]

**Section 2: Generated Ideas (5-7)**
- Each idea with actionable bullets
- Implementation, improvement, advantages, risks
- Contrasted alternative approaches

**Section 3: Ranking and Recommendation**
- Scoring table
- Winner with justification
- Next steps with priority

**Section 4: Mind Map**
- Mermaid code for visualization

**Section 5: Next Steps**
- Immediate actions (Do Now)
- Required research (Do Next)
- Pending decisions (Ask)

---

## Methods Configuration

```yaml
IDEATION_METHODS:
  SCAMPER:
    trigger: feature, mejora, enhancement, redesign
    output: 5-7 ideas, una por letra
    min_ideas: 5
    
  SIX_HATS:
    trigger: decision, estrategia, roadmap, arquitectura
    output: 1-2 ideas por hat, 6 hats minimo
    min_ideas: 6
    
  FIVE_WHYS:
    trigger: problema, bug, error, performance, bottleneck
    output: cadena why + 2-3 soluciones raiz
    min_ideas: 2
    
  REVERSE:
    trigger: bloqueo, obstaculo, riesgo, "no se puede"
    output: causas invertidas -> soluciones
    min_ideas: 3
```

---

## Context Detection Keywords

```yaml
CONTEXT_KEYWORDS:
  auth: "**/auth*", "**/login*", "**/user*", "**/session*"
  dashboard: "**/dashboard*", "**/ui*", "**/frontend*", "**/view*"
  api: "**/api*", "**/backend*", "**/routes*", "**/controller*"
  database: "**/db*", "**/sql*", "**/models*", "**/schema*"
  testing: "**/test*", "**/spec*", "**/__tests__*"
  perf: "**slow*", "**/performance*", "**/optimization*"
  security: "**/security*", "**/vulnerab*", "**/auth*"
```

---

## Principles v3.0

**Deep Thinking**:
- Analyze context before ideating
- Understand real problem (not surface)
- Consider multiple approaches
- Contrast options against each other

**MAIS+ Quality**:
- Actionable ideas (not theoretical)
- Concrete implementation (clear steps)
- Mitigated risks (not just listed)
- Quantified advantages (not generic)

**Effectiveness**:
- 5-7 ideas minimum (not 1-2 alone)
- Simple but technical output
- No unnecessary verbosity
- Easy to understand and execute

**Deterministic**:
- Same format always
- Bullets, not long paragraphs
- Objective scoring (not subjective)

---

## Usage Examples

### Example 1: Feature Onboarding

**Input**: "Necesitamos mejorar el onboarding de usuarios nuevos"

**PHASE 0 - Deep Context**:
- Commits: onboarding-v2 add, welcome-email fix
- Docs: onboarding-specs.md
- Problema: 40% drop-off en step 2

**PHASE 1-2 - SCAMPER Ideation**:
- S: Welcome video -> Interactive tour
- C: Tour + checklist combined
- A: Adapt from product X (guides)
- M: Modify progress indicators
- P: Put to mobile-first
- E: Eliminate PDF manual download
- R: Reverse -> Start with use case, not features

**Output**: 7 contrasted ideas with actionable bullets

### Example 2: Architecture Decision

**Input**: "Monolito o microservicios para proyecto X?"

**PHASE 1-2 - Six Hats Ideation**:
- White: Data actual 2TB, growing 20%/mes
- Red: Equipo teme monolito lento
- Black: Microservicios anaden complejidad ops
- Yellow: Monolito mas rapido de desplegar
- Green: Micros permiten escalar independiente
- Blue: Migration faseada en 12 meses

**Output**: 6 approaches with compared advantages/risks

---

## Output Templates

### Template Per Idea (Compact)

```markdown
## [N]. [Idea Name]

**Concept**: [One clear line]

**Why**: [Technical reasoning 2-3 lines]

**Implementation**:
- bullet1: [Concrete action]
- bullet2: [Concrete action]
- bullet3: [Concrete action]

**Improvement**:
- bullet1: [Aspect + improvement]
- bullet2: [Aspect + improvement]

**Advantages**:
- bullet1: [Clear benefit]
- bullet2: [Clear benefit]

**Risks | Mitigation**:
- [Risk] -> [Mitigation plan]

**Alternatives**:
- [Approach A]: [Key difference]
- [Approach B]: [Key difference]

**Feasibility**: X/10 | **MAIS+ Score**: Y/100
```

### Ranking Template

```markdown
## Options Ranking

| Idea | Feasibility | Impacto | Unico | MAIS+ Fit | Score | Priority |
|-------|-------------|----------|--------|------------|-------|----------|
| [Nombre] | X/10 | [Alto/Medio/Bajo] | [Si/No] | [Alto/Medio/Bajo] | XX | [Now/Next/Later] |
```

---

## Version History
- v3.0: Deep thinking, 5-7 guaranteed ideas, actionable bullets, MAIS+ quality
- v2.0: AI-powered ideation + visualization + context-aware (deprecated)
- v1.0: Dialogue-only brainstorming (deprecated)

---

*Brainstorming v3.0 - MAIS+ Framework*
*Deep Thinking + Structured Options + Actionable Output*
