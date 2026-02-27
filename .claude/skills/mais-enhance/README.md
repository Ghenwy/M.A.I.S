# /enhance Command

MAIS-PROMPTS Prompt Enhancer for MAIS+ Framework.

## Quick Start

```bash
/enhance implement user authentication
/enhance --analyze "REST vs GraphQL"
/enhance --tot "design API architecture"
```

## What It Does

1. **Analyzes** your prompt for structure, complexity, and task type
2. **Detects** mode: Linear (execution) or ToT (exploration)
3. **Generates** MAIS-PROMPTS formatted enhancement
4. **Provides** structured sections for better AI understanding

## MAIS-PROMPTS Components

```
M - Mission     | A - Architecture | I - Instructions | S - Standards
P - Persona     | R - Requirements | O - Output       | M - Metrics
P - Paths (ToT) | T - Tests        | S - Selection
```

## Mode Detection

| Keywords | Mode | Paths |
|----------|------|-------|
| implement, fix, create, build | LINEAR | 0 |
| compare, design, vs, evaluate | ToT | 3-5 |

## Files

```
.claude/skills/mais-enhance/
  SKILL.md          # This skill definition

.claude/core/scripts/prompt-enhancer/
  index.js          # Main module
  cli.js            # CLI tool
  test.js           # Test suite (23/23 passing)
  README.md         # Documentation
```

## API

```javascript
const { enhance, analyze } = require('./.claude/core/scripts/prompt-enhancer');

// Enhance
const result = await enhance('implement login');
console.log(result.enhanced);

// Analyze only
const analysis = analyze('REST vs GraphQL');
// { mode: 'tot', taskType: 'research', components: [...] }
```

---

*MAIS+ Framework v10.2.2*
