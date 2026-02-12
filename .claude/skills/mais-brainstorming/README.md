# Brainstorming v3.0 - MAIS+ Edition

Strategic ideation skill by MAIS+ Framework. Deep thinking, structured options with actionable outputs, and guaranteed 5-7 contrasted ideas.

## What's New in v3.0

### Deep Thinking Phase
- **Context Analysis**: Nueva fase de analisis profundo antes de idear
- **Problem Understanding**: Entender el problema REAL (no superficie)
- **Constraint Analysis**: Limites tecnicos, tiempo, equipo
- **MAIS+ Strategic Lens**: Alineacion con roadmap y vision

### Guaranteed Output Structure
- **5-7 Ideas** minimum (no 1-2 solas como antes)
- **Actionable Bullets**: Implementacion, mejora, ventajas, riesgos
- **Technical Focus**: Output simple pero eficaz y tecnico
- **Contrasted Options**: Multiples enfoques por idea

### Enhanced Methods
- **SCAMPER**: 5-7 ideas, una por letra
- **Six Hats**: 6 ideas minimo (una por hat)
- **5 Whys**: Cadena why + 2-3 soluciones raiz
- **Reverse**: Causas invertidas -> soluciones

## Purpose

This skill transforms ambiguous problems into structured, actionable options through deep thinking and systematic ideation methods. Instead of "let's brainstorm" with free-form ideas, it applies proven frameworks (SCAMPER, Six Thinking Hats, 5 Whys, Reverse Brainstorming) to generate **5-7 contrasted alternatives** with implementation paths, improvements, advantages, and risks.

**v3.0 Focus**: MORE thinking depth, MORE ideas (5-7 guaranteed), ACTIONABLE bullets for each option, technical yet simple output. No more 1-2 ideas only - always multiple contrasted approaches.

## When to Use

Activate this skill when you need:

- Structured ideation for features or improvements
- Multiple options with trade-offs analysis
- Decision making with pros/cons
- Problem understanding before solutioning
- Strategic options generation
- Contrast alternatives before committing

Trigger phrases:
- "Brainstorm ideas for..."
- "Que opciones tenemos para..."
- "Necesitamos ideas para mejorar..."
- "Como resolver [problema]?"
- "Decision: [opcion A] vs [opcion B]"

## How It Works

### The Approach (v3.0 Enhanced)

**9-Step Workflow**:

0. **Deep Context Analysis** (NEW v3.0)
   - Project state (commits, issues, docs)
   - Problem understanding (real problem, not symptoms)
   - Constraint analysis (technical, time, team)
   - MAIS+ strategic lens (roadmap fit)

1. **Select Ideation Method** based on goal:
   - SCAMPER for features/improvements
   - Six Hats for decisions/strategy
   - 5 Whys for problems/bugs
   - Reverse for obstacles

2. **Generate Ideas** (5-7 minimum guaranteed)
   - Concept claro (una linea)
   - Por que funciona (razonamiento)
   - Implementacion (bullets concretos)
   - Mejora (aspectos especificos)
   - Ventajas (beneficios claros)
   - Riesgos | Mitigacion
   - Enfoques alternativos
   - Feasibility + MAIS+ Score

3. **Contrast and Rank** all ideas
   - Compare against each other
   - Score based on: Feasibility (30%), Impact (40%), Unico (15%), MAIS+ Fit (15%)
   - Identify winner and alternatives

4. **Generate Mind Map** with clusters
   - Mermaid visualization
   - Group related ideas
   - MAIS+ colors (Blue #1E90FF, Navy #0B0B45)

5. **Write Structured Output**
   - Contexto analizado
   - Ideas with bullets accionables
   - Ranking table
   - Mind map
   - Next steps (Do Now, Do Next, Ask)

### Output Format (v3.0)

**Each Idea Contains**:
```markdown
## Idea N. [Nombre]

**Concepto**: Una linea (que es)

**Por que**: Razonamiento tecnico (2-3 lineas)

**Implementacion**:
- bullet1: [Accion concreta]
- bullet2: [Accion concreta]
- bullet3: [Accion concreta]

**Mejora**:
- bullet1: [Aspecto + mejora]
- bullet2: [Aspecto + mejora]

**Ventajas**:
- bullet1: [Beneficio claro]
- bullet2: [Beneficio claro]

**Riesgos | Mitigacion**:
- [Riesgo] -> [Plan para mitigar]

**Alternativas**:
- [Enfoque A]: [Diferencia clave]
- [Enfoque B]: [Diferencia clave]

**Feasibility**: X/10 | **MAIS+ Score**: Y/100
```

**Minimal Verbose, Maximum Actionable**:
- Bullets instead of long paragraphs
- Technical but simple language
- Specific implementation steps
- Clear risks with mitigation
- Contrast alternatives explicitly

## Key Features

### Guaranteed Output Quantity

**EVERY session produces**:

| Metric | v2.0 | v3.0 |
|--------|---------|---------|
| Min Ideas | 1-2 | **5-7** |
| Actionable Bullets | No | **Yes (per idea)** |
| Alternatives | No | **Yes (2-3 per idea)** |
| Contrast | No | **Yes (ranking table)** |

### Deep Thinking Methods

**SCAMPER** (features/improvements):
- S: Substitute - What can we replace?
- C: Combine - What can we mix?
- A: Adapt - What from other contexts?
- M: Modify - What change/repurpose?
- P: Put to other use - What other use?
- E: Eliminate - What remove?
- R: Reverse - What invert?

**Six Thinking Hats** (decisions/strategy):
- White: Facts/data
- Red: Feelings/intuition
- Black: Precautions/risks
- Yellow: Benefits/pros
- Green: Creativity/alternatives
- Blue: Process/plan

**5 Whys** (problems/bugs):
- Ask "why?" 5 times to root
- Generate 2-3 solutions attacking root

**Reverse Brainstorming** (obstacles):
- "How would we cause [problem]?"
- Invert each answer into solution

### Context-Aware Analysis

**Before ideating**:
- Last 10-20 relevant commits
- Open related issues
- Recent docs in `.claude/Framework/Documentacion/`
- Detected stack (if exists)

**Smart detection**:
- Topic keywords trigger relevant file reads
- Max 10 files read (context cap)
- Context cache if same topic in session

### MAIS+ Quality Standards

**Every idea MUST have**:
- Implementation bullets (how to build)
- Improvement bullets (what gets better)
- Advantage bullets (why worth it)
- Risk | Mitigation pairs
- 2-3 alternative approaches
- Feasibility score (1-10)
- MAIS+ alignment score (0-100)

**Output is**:
- Simple but technical
- Easy to understand
- Actionable (can execute)
- Contrasted (options compared)
- Not verbose (bullets, not essays)

## Usage Examples

### Example 1: Feature Onboarding

**Input**: "Necesitamos mejorar el onboarding de usuarios nuevos"

**Output Structure (v3.0)**:

```
FASE 0: Deep Context
- Problem: 40% drop-off en step 2
- Docs: onboarding-specs.md leido
- Restriccion: Timeline 4 semanas

FASE 1-2: SCAMPER Ideation
7 ideas generated:
1. Interactive tour (replaces PDF)
2. Progress checklist (combines guides)
3. Smart defaults (adapts from product X)
4. Mobile-first (modifies layout)
5. Gamified progress (puts to other use)
6. Skip to action (eliminates friction)
7. Reverse flow -> start with use case

Each idea with:
- Implementation bullets
- Improvement bullets
- Advantage bullets
- Risk | Mitigation
- 2 alternative approaches

FASE 3: Ranking
Table comparing all 7 ideas
Winner identified with rationale
```

### Example 2: Decision Architecture

**Input**: "Monolito o microservicios para proyecto X?"

**Output Structure (v3.0)**:

```
FASE 0: Deep Context
- Facts: Data 2TB, growing 20%/month
- Team: Teme monolito lento
- Constraint: Migration en 12 meses

FASE 1-2: Six Hats Ideation
6 hats applied:
- White: Current metrics, growth projections
- Red: Team anxiety about scale
- Black: Ops complexity risks
- Yellow: Monolito faster to deploy
- Green: Micros scale independently
- Blue: Phased migration plan

Each with full action bullets + alternatives + risks
```

### Example 3: Bug Performance

**Input**: "Dashboard loading slow (8s)"

**Output Structure (v3.0)**:

```
FASE 1-2: 5 Whys
Why 1: Dashboard slow?
Why 2: Because queries N+1
Why 3: Because no indexes
Why 4: Because schema not optimized
Why 5: Because never tuned -> ROOT PROBLEM

2-3 solutions attacking root:
1. Add indexes on X, Y, Z
2. Rewrite query for X
3. Denormalize table Y

Each with implementation steps + risks + alternatives
```

## What You Get (Guaranteed)

After a session, you'll ALWAYS have:

- **Deep Context Analysis**: Project state, problem understanding, constraints
- **5-7 Ideas** (not 1-2): All with full analysis
- **Implementation Bullets**: How to build each option
- **Improvement Bullets**: What gets better
- **Advantage Bullets**: Why worth doing
- **Risk | Mitigation**: All risks with plans
- **2-3 Alternatives**: Different approaches per idea
- **Feasibility Score**: Technical assessment (1-10)
- **MAIS+ Score**: Alignment (0-100)
- **Ranking Table**: All ideas compared
- **Mind Map**: Mermaid visualization
- **Next Steps**: Do Now/Next/Ask

## Core Principles (v3.0)

**Deep Thinking First**:
1. Context Before Ideas - Analyze project state first
2. Understand Real Problem - Not surface symptoms
3. Multiple Approaches - Never single option only
4. Contrast Options - Compare ideas against each other

**MAIS+ Quality**:
5. Actionable Output - Bullets, not paragraphs
6. Technical But Simple - Effective, easy to understand
7. Risks Mitigated - Never list without plan
8. Minimum Quantity - 5-7 ideas guaranteed

**No Verbose**:
9. Implementation Clear - How to build
10. Improvement Specific - What changes
11. Advantage Concrete - Why do it
12. Alternative Approaches - 2-3 per idea

## Output Location

All sessions saved to:
```
.claude/Framework/Documentacion/planificadores/YYYY-MM-DD-<topic>-design.md
```

## Not Included

This skill does NOT:
- Write implementation code (use after decision is made)
- Make final decisions (provides ranked options)
- Replace user research (complements with analysis)

## Related Skills

- `game-changing-features` - For 10x product opportunities
- `senior-architect` - For architecture decisions
- `decision-framework` - For complex trade-off analysis

---

**Remember**: This skill is about generating **5-7 contrasted, actionable ideas** with deep thinking. No more 1-2 generic suggestions - always multiple approaches with implementation paths, improvements, advantages, risks, and alternatives. Technical but simple. Effective.

**MAIS+ Framework v3.0 | Strategic Brainstorming**
