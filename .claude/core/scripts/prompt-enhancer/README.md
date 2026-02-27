# MAIS+ Prompt Enhancer

Automatic prompt enhancement system using the MAIS-PROMPTS framework for software development tasks.

## Overview

Based on RESEARCH-03, this module implements a complete prompt enhancement system with:

- **Linear Mode**: For execution tasks (implement, fix, create)
- **ToT Mode**: For exploration tasks (compare, design, evaluate)
- **Auto-Enhancement Decision Matrix**: AUTO/SUGGEST/SKIP logic
- **Component Templates**: 11 MAIS-PROMPTS components

## MAIS-PROMPTS Framework

```
M - Mission     | A - Architecture | I - Instructions | S - Standards
P - Persona     | R - Requirements | O - Output       | M - Metrics
P - Paths (ToT) | T - Tests        | S - Selection
```

## Installation

```javascript
const PromptEnhancer = require('./.claude/core/scripts/prompt-enhancer');
```

## Usage

### Basic Enhancement

```javascript
const { enhance, createEnhancer } = require('./prompt-enhancer');

// Quick enhancement
const result = await enhance('implement user authentication');
console.log(result.enhanced);

// With configuration
const enhancer = createEnhancer({
  mode: 'suggest',
  context: {
    stack: 'Node.js/TypeScript',
    framework: 'React'
  }
});

const result = await enhancer.preProcess('fix login bug');
```

### Analyze Only

```javascript
const { analyze } = require('./prompt-enhancer');

const analysis = analyze('compare REST vs GraphQL');
console.log(analysis.mode);     // 'tot'
console.log(analysis.taskType); // 'architecture_decision'
console.log(analysis.components); // ['M1', 'A', 'P2', 'S2', 'R']
```

### Mode Detection

```javascript
const ModeDetector = require('./prompt-enhancer/mode-detector');
const detector = new ModeDetector();

const result = detector.detect('design microservices architecture');
// { mode: 'tot', confidence: 0.85, suggestedPaths: [...] }
```

### Task Classification

```javascript
const TaskClassifier = require('./prompt-enhancer/task-classifier');
const classifier = new TaskClassifier();

const taskType = classifier.classify('implement login');
// 'code_generation'

const details = classifier.classifyDetailed('fix bug in payment');
// { primary: 'debugging', primaryScore: 4, secondary: 'code_generation', ... }
```

## CLI Usage

```bash
# Basic enhancement
node cli.js "implement user authentication"

# Analyze without enhancing
node cli.js --analyze "compare REST vs GraphQL"

# Show detected mode
node cli.js --mode "design microservices architecture"

# Force enhancement with JSON output
node cli.js --force --json "fix login bug"

# Auto mode (no confirmation)
node cli.js --auto "create component Button"
```

## Module Structure

```
prompt-enhancer/
  index.js                  # Entry point, exports
  cli.js                    # Command-line interface
  mais-prompt-enhancer.js   # Main PromptEnhancerHook class
  mode-detector.js          # Linear vs ToT detection
  task-classifier.js        # Task type classification
  component-templates.js    # MAIS-PROMPTS templates
  enhancement-matrix.js     # AUTO/SUGGEST/SKIP logic
  intent-filter.js          # Two-filter intent detection (v1.1)
  prompt-enhancer-hook.js   # UserPromptSubmit hook entry point
  enhance-suggestion-hook.js # Alternative suggestion hook
  test.js                   # Test suite
  README.md                 # This file
```

## Mode Detection

### Linear Mode Indicators
- implement, create, build, fix, debug
- write, add, update, remove, refactor
- test, document, explain

### ToT Mode Indicators
- compare, versus, vs, alternative, option
- decide, choose, best approach, which
- architect, design, evaluate, trade-off
- research, investigate, explore

## Enhancement Matrix

| Condition | Action | User sees |
|-----------|--------|-----------|
| Prompt < 15 words + no context + no objective | AUTO | Enhanced silently |
| Complexity > 0.6 OR ToT mode detected | SUGGEST | Confirmation dialog |
| Prompt >= 30 words + context + objective + format | SKIP | Original prompt used |
| Default | SUGGEST | Confirmation dialog |

## Intent Filter (v1.1)

The system now includes a two-filter mechanism to prevent unnecessary enhancement:

### Filtro 1: Technical Intent
Detects if the prompt has technical intention by looking for action verbs:
- implement, crear, fix, debug, refactor, write, etc.

**Result**: If no technical intent -> SKIP (casual conversation)

### Filtro 2: Simple Technical Task
Detects if the prompt is a simple technical task that doesn't need enhancement:
- "hello world", "ejemplo", "demo", "simple", "basico"
- Very short prompts (< 6 words) without technical terms

**Result**: If simple -> SKIP

### Examples

| Prompt | Filtro 1 | Filtro 2 | Resultado |
|--------|----------|----------|-----------|
| "vamos por una cerveza" | NO tecnico | - | SKIP |
| "que dia es hoy" | NO tecnico | - | SKIP |
| "crea un hello world" | Tecnico | Simple | SKIP |
| "implementa auth con JWT" | Tecnico | Complejo | EVALUAR |

### Hook Activation

To enable automatic prompt enhancement on UserPromptSubmit, add to `settings.local.json`:

```json
{
  "UserPromptSubmit": [
    {
      "matcher": "",
      "hooks": [
        {
          "type": "command",
          "command": "node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js"
        }
      ]
    }
  ]
}
```

## Task Types & Components

| Task Type | Active Components | Skipped |
|-----------|-------------------|---------|
| code_generation | M, A, I, S, O, T | P-Paths, S-Selection |
| architecture_decision | M, A, P-Paths, S-Selection, R | Instructions, Tests |
| debugging | M, I, O, T | P-Paths, S-Selection |
| refactoring | A, S, P-Paths, T | Mission, Output |
| documentation | M, P, O | Paths, Tests |
| research | M, P-Paths, S-Selection | Instructions, Tests |

## API Reference

### PromptEnhancerHook

```javascript
const enhancer = new PromptEnhancerHook(config);

// Main method
const result = await enhancer.preProcess(prompt, context);

// Analysis
const analysis = enhancer.analyzePrompt(prompt);

// Component selection
const components = enhancer.selectComponents(taskType, mode);

// Metrics
const metrics = enhancer.getMetrics();
enhancer.resetMetrics();
```

### Result Object

```javascript
{
  original: 'fix login bug',
  enhanced: '---\n[MAIS-PROMPTS - Linear Mode]\n---\n...',
  action: 'auto' | 'suggest' | 'skip',
  mode: 'linear' | 'tot',
  taskType: 'debugging',
  components: ['M1', 'I', 'O', 'T'],
  overhead: 12,
  confidence: 0.85,
  reasoning: 'Detected 2 linear indicators...',
  needsConfirmation: false,
  metadata: {
    framework: 'MAIS-PROMPTS',
    version: '1.0.0',
    timestamp: '2026-02-17T...'
  }
}
```

## Performance

- Average overhead: 5-13ms
- 99th percentile: <25ms
- Caching supported for repeated prompts

## References

- RESEARCH-03-Prompt-Enhancer.md - Full research documentation
- MAIS-PROMPTS Framework - M-A-I-S | P-R-O-M | P-T-S

---

*MAIS+ Framework v10.1.0 | Prompt Enhancer v1.1.0*
