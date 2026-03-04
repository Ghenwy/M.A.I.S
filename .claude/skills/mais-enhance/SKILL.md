---
name: mais-enhance
description: "Enhance a prompt using MAIS-PROMPTS framework. Analyzes prompt quality, detects mode (Linear vs ToT), and generates structured enhancement. Usage: invoke skill with prompt text. Outputs MAIS-PROMPTS formatted enhancement with Mission, Architecture, Instructions, Standards, Persona, Requirements, Output, Metrics, Paths (ToT), Tests, Selection."
---

# mais-enhance - MAIS-PROMPTS Prompt Enhancer

Enhances user prompts using the MAIS-PROMPTS framework for better AI interactions.

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | User prompt text, optional mode flag (--tot, --linear) |
| **Outputs** | MAIS-PROMPTS formatted enhancement (Mission, Architecture, Instructions, Standards, Persona, Requirements, Output, Metrics, Paths, Tests, Selection) |
| **Quality Gates** | Mode detection accuracy >90%, prompt structure complete |
| **Error Codes** | ENHANCE-001 (empty prompt -- input validation failed), ENHANCE-002 (mode detection failed -- ambiguous structure), ENHANCE-003 (output generation failed -- template expansion error) |
| **Error Reference** | `.claude/templates/errors/errors.md` |

## Usage

```bash
/enhance <your prompt here>
/enhance --analyze <prompt>    # Analysis only
/enhance --tot <prompt>        # Force ToT mode
/enhance --linear <prompt>     # Force Linear mode
```

## MAIS-PROMPTS Framework

```
+============================================================================+
|                    MAIS-PROMPTS FRAMEWORK                                  |
+============================================================================+
| M - Mission     | Clear objective aligned with project goals               |
| A - Architecture| Technical context, stack, constraints                    |
| I - Instructions| Explicit step-by-step requirements (supports branching)  |
| S - Standards   | Code quality, style, patterns to follow                  |
| - - - - - - - - | - - - - - - - - - - - - - - - - - - - - - - - - - - - -- |
| P - Persona     | Role/expertise level required                            |
| R - Requirements| Functional and non-functional specs                      |
| O - Output      | Expected deliverable format                              |
| M - Metrics     | Success criteria and validation                          |
| P - Paths       | ToT integration: Multiple reasoning paths, alternatives  |
| T - Tests       | Test requirements and acceptance criteria                |
| S - Selection   | Criteria for choosing best path, confidence scoring      |
+===========================================================================+
```

## Modes

### Linear Mode
- **When**: "implement", "fix", "create", "build", "debug"
- **Components**: M, A, I, S, P, R, O, M, T
- **Use**: Direct execution tasks

### ToT (Tree-of-Thought) Mode
- **When**: "compare", "design", "vs", "evaluate", "which"
- **Components**: M, A, I, S, P, R, O, M, P, T, S (includes Paths + Selection)
- **Use**: Exploration, decision-making, architecture decisions

## Enhancement Decision Matrix

| Prompt Quality | Action |
|----------------|--------|
| < 15 words, no context | AUTO enhance |
| Complexity > 0.6 OR ToT detected | SUGGEST with confirmation |
| >= 30 words + context + objective | SKIP (already good) |

## Implementation

```javascript
const PromptEnhancer = require('./.claude/core/scripts/prompt-enhancer');

// Enhance a prompt
const result = await PromptEnhancer.enhance('implement user authentication');

// Analyze only
const analysis = PromptEnhancer.analyze('REST vs GraphQL');
console.log(analysis.mode);     // 'tot'
console.log(analysis.taskType); // 'research'
```

## Examples

### Example 1: Linear Mode Enhancement

**Input**: `implementar autenticacion JWT`

**Output**:
```
[MAIS-PROMPTS - Linear Mode]

## Mission
Objective: Implementar autenticacion JWT.
Context: This task requires code implementation.

## Architecture
Stack: Node.js/TypeScript
Framework: React
...

## Output
Expected: Complete implementation with tests
```

### Example 2: ToT Mode Enhancement

**Input**: `comparar REST vs GraphQL para API`

**Output**:
```
[MAIS-PROMPTS - ToT Mode - Multi-path reasoning enabled]

## Mission
Objective: Comparar REST vs GraphQL para API.
Context: Architecture decision required.

## Paths (ToT)
Path A: REST
  - Pros: Simple, cacheable, widely supported
  - Cons: Over-fetching, multiple endpoints

Path B: GraphQL
  - Pros: Flexible, precise queries, single endpoint
  - Cons: Complexity, caching harder

Path C: Hybrid
  - Pros: Best of both for different use cases
  - Cons: More complex architecture

## Selection
Criteria: Developer experience, performance, scalability
Recommendation: [Analyze and select]
```

## Files

| File | Purpose |
|------|---------|
| `.claude/core/scripts/prompt-enhancer/index.js` | Entry point |
| `.claude/core/scripts/prompt-enhancer/cli.js` | CLI tool |
| `.claude/core/scripts/prompt-enhancer/mode-detector.js` | Linear vs ToT |
| `.claude/core/scripts/prompt-enhancer/task-classifier.js` | Task types |
| `.claude/core/scripts/prompt-enhancer/component-templates.js` | MAIS-PROMPTS templates |
| `.claude/core/scripts/prompt-enhancer/enhancement-matrix.js` | Decision logic |
| `.claude/core/scripts/prompt-enhancer/intent-filter.js` | Two-filter intent detection (v1.1) |
| `.claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js` | UserPromptSubmit hook |
| `.claude/core/scripts/prompt-enhancer/test.js` | Test suite |

## Intent Filter (v1.1)

The system includes a two-filter mechanism to prevent unnecessary enhancement:

- **Filtro 1**: Detects technical intent (action verbs: implement, crear, fix, etc.)
- **Filtro 2**: Detects simple tasks (hello world, demo, ejemplo, etc.)

Casual conversation ("vamos por una cerveza") and simple technical tasks ("crea un hello world") are automatically skipped.

## CLI

```bash
# From command line
node .claude/core/scripts/prompt-enhancer/cli.js "implement login"
node .claude/core/scripts/prompt-enhancer/cli.js --analyze "REST vs GraphQL"
node .claude/core/scripts/prompt-enhancer/cli.js --force --json "fix bug"
```

---

*MAIS-PROMPTS v1.1 | MAIS+ Framework v10.3.2*
