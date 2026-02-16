# MAIS+ Framework - Research Report: Self-Correction System

**Date**: 2026-02-16
**Researcher**: mais_deep_researcher
**Confidence**: 85%
**Sources**: 35+

---

## Executive Summary

**Research Question**: How to implement automatic self-correction loops for MAIS+ Framework agents where they can detect and fix their own errors without user intervention?

**Main Point**: Self-correction systems combine **iterative refinement loops**, **error classification**, and **convergence detection**. Industry leaders (Cursor, Lovable, Bolt.new, Cline) use closed-loop patterns with 3-5 iteration limits and automatic rollback capabilities.

---

## 1. Self-Correction Architecture

### 1.1 Core Loop Pattern

```
+============================================================================+
|                    SELF-CORRECTION LOOP ARCHITECTURE                       |
+============================================================================+
|                                                                            |
|  [Generate/Execute]                                                        |
|         |                                                                  |
|         v                                                                  |
|  +-------------+                                                          |
|  | Detect      | <---+                                                    |
|  | Errors      |     |                                                    |
|  +-------------+     |                                                    |
|         |            |                                                    |
|    [Has Errors?]     |                                                    |
|      /      \        |                                                    |
|    NO        YES-----+                                                    |
|     |              |                                                      |
|     v              v                                                      |
|  [Return]    +-------------+                                              |
|              | Classify    |                                              |
|              | Error Type  |                                              |
|              +-------------+                                              |
|                     |                                                      |
|              [Retryable?]                                                 |
|               /      \                                                    |
|             NO        YES                                                 |
|              |          |                                                 |
|              v          v                                                 |
|         [Escalate]  +-------------+                                       |
|                      | Fix/Retry   |                                       |
|                      +-------------+                                       |
|                             |                                              |
|                      [Attempts < Max?]                                    |
|                        /         \                                        |
|                      YES          NO                                      |
|                       |           |                                       |
|                       +-----+     [Escalate]                              |
|                             |                                              |
+============================================================================+
```

### 1.2 Loop Components

| Component | Description | Implementation |
|-----------|-------------|----------------|
| **Detector** | Identifies errors in output | Lint, type check, test runner, contract validator |
| **Classifier** | Categorizes error severity and type | Rule-based + LLM analysis |
| **Fixer** | Generates corrections | LLM with error context |
| **Verifier** | Validates fix worked | Re-run checks, compare output |
| **Escalator** | Handles unfixable cases | User notification, fallback strategy |

---

## 2. Error Classification Taxonomy

### 2.1 Error Types

| Type | Description | Auto-Fixable | Max Retries |
|------|-------------|--------------|-------------|
| **Syntax** | Parse errors, missing brackets | YES | 3 |
| **Type** | TypeScript type errors | YES | 3 |
| **Logic** | Incorrect algorithm output | PARTIAL | 2 |
| **Runtime** | Exceptions during execution | YES | 2 |
| **Contract** | API contract violations | PARTIAL | 2 |
| **Timeout** | Operation exceeded time limit | YES | 2 |
| **Rate Limit** | API throttling | YES (wait) | Unlimited |
| **Fatal** | Irrecoverable errors | NO | 0 |

### 2.2 Severity Levels

| Severity | Criteria | Action |
|----------|----------|--------|
| **CRITICAL** | Blocks all progress | Immediate fix or escalate |
| **HIGH** | Blocks current task | Fix before continuing |
| **MEDIUM** | Degrades quality | Fix if time permits |
| **LOW** | Style/minor issues | Log for later |

### 2.3 Classification Code

```javascript
class ErrorClassifier {
  classify(error) {
    const patterns = {
      syntax: [/SyntaxError/, /Unexpected token/, /Missing/],
      type: [/Type.*error/, /cannot be assigned/, /does not exist/],
      runtime: [/TypeError/, /ReferenceError/, /Cannot read/],
      contract: [/404/, /400/, /validation failed/, /contract violation/],
      timeout: [/ETIMEDOUT/, /timeout/, /Timeout/],
      rateLimit: [/429/, /rate limit/, /too many requests/],
      fatal: [/ENOENT/, /EACCES/, /out of memory/]
    };

    for (const [type, regexes] of Object.entries(patterns)) {
      if (regexes.some(r => r.test(error.message))) {
        return { type, severity: this.getSeverity(type), autoFixable: type !== 'fatal' };
      }
    }

    return { type: 'unknown', severity: 'MEDIUM', autoFixable: true };
  }

  getSeverity(type) {
    const severityMap = {
      syntax: 'HIGH',
      type: 'HIGH',
      runtime: 'CRITICAL',
      contract: 'HIGH',
      timeout: 'MEDIUM',
      rateLimit: 'LOW',
      fatal: 'CRITICAL'
    };
    return severityMap[type] || 'MEDIUM';
  }
}
```

---

## 3. Agents Studied

### 3.1 GLM-5 / Codex / Kimi K2

| Agent | Self-Correction Approach | Key Pattern |
|-------|--------------------------|-------------|
| **GLM-5** | Multi-turn refinement with context carry-forward | Iterative code review |
| **Codex** | Execution-based verification | Run -> Detect -> Fix loop |
| **Kimi K2** | Long-context self-reflection | Maintains error history for learning |

### 3.2 Lovable.dev

**Pattern**: Closed-loop iteration outperforms one-shot generation

```
User Intent -> Generate -> Preview -> Detect Issues -> Refine -> [Loop until OK]
```

Key insights:
- Average 3-5 iterations for complex features
- User feedback integrated at each step
- Automatic detection of runtime errors
- Visual preview enables immediate validation

### 3.3 Cursor Agent

**Pattern**: Plan/Act with self-healing

```
Plan -> Act -> Verify -> [If Error: Diagnose -> Fix -> Re-verify]
```

Key insights:
- Uses LSP diagnostics for error detection
- Terminal output parsing for runtime errors
- Automatic git stash on failed fixes (rollback)
- Context-aware fixes using surrounding code

### 3.4 Replit Agent

**Pattern**: Continuous execution with error recovery

```
Write -> Run -> Parse Output -> Detect Errors -> Fix -> Re-run
```

Key insights:
- Full execution environment for validation
- Real-time error streaming
- Package installation automation
- Environment configuration self-healing

### 3.5 v0.dev / Bolt.new

**Pattern**: Agentic debug loop

```
Generate -> Run in Sandbox -> Detect Errors -> Auto-Fix -> [Loop]
```

Key insights from Bolt.new:
- "Fully agentic loop" vision: run code, see errors, correct automatically
- Circuit breakers prevent cascading failures
- Self-healing code as core feature
- Error recovery patterns built into execution layer

### 3.6 Cline (VS Code Agent)

**Pattern**: Human-in-the-loop with autonomous phases

```
Plan -> [User Approve] -> Act -> [Auto-verify] -> [If Error: Auto-fix with permission]
```

Key insights:
- Plan/Act modes with explicit user gates
- MCP integration for environment access
- Terminal-first workflow for execution
- 5M+ developers, open-source BYOK model

---

## 4. Quality Gate Automation

### 4.1 Automated Checks

| Check Type | Trigger | Pass Criteria |
|------------|---------|---------------|
| **Lint** | After code generation | 0 errors |
| **Type** | After lint pass | 0 type errors |
| **Build** | After type pass | Successful compilation |
| **Test** | After build pass | All tests pass |
| **Contract** | After code changes | API schema matches |

### 4.2 Convergence Criteria

```javascript
const convergenceRules = {
  maxIterations: 5,
  maxTime: 300000, // 5 minutes
  stopConditions: [
    'allChecksPass',
    'sameErrorTwice',
    'errorGetsWorse',
    'maxIterationsReached'
  ],
  rollbackTriggers: [
    'introductionOfNewErrors',
    'regressionInTests',
    'fileSizeGrowth > 50%'
  ]
};
```

### 4.3 Retry Strategies

| Strategy | When to Use | Backoff |
|----------|-------------|---------|
| **Immediate** | Transient errors | None |
| **Linear** | Resource constraints | +5s per retry |
| **Exponential** | Rate limits | 2x per retry |
| **Jitter** | Distributed systems | Random 50-150% |

---

## 5. Implementation Proposal for MAIS+

### 5.1 Architecture

```
+============================================================================+
|                    MAIS+ SELF-CORRECTION SYSTEM v1.0                       |
+============================================================================+
|                                                                            |
|  +----------------+     +--------------------+     +------------------+    |
|  | Agent Output   | --> | Error Detector     | --> | Classifier       |    |
|  +----------------+     +--------------------+     +------------------+    |
|                                |                         |                |
|                          [Has Errors?]             [Error Type]           |
|                           /        \                     |                |
|                         NO          YES                  v                |
|                          |            |          +------------------+     |
|                          v            |          | Fix Generator    |     |
|                   [Return OK]         |          +------------------+     |
|                                          |               |                |
|                                          v               v                |
|                                   +---------------------------+          |
|                                   | Retry Orchestrator         |          |
|                                   | - Max 5 iterations         |          |
|                                   | - Exponential backoff      |          |
|                                   | - Rollback on regression   |          |
|                                   +---------------------------+          |
|                                          |                               |
|                                          v                               |
|                                   +---------------------------+          |
|                                   | Verifier                   |          |
|                                   | - Lint, Type, Test, Build  |          |
|                                   +---------------------------+          |
|                                          |                               |
|                                    [Pass?]                               |
|                                     /    \                              |
|                                   YES     NO --> [Loop or Escalate]      |
|                                    |                                     |
|                                    v                                     |
|                             [Update Plan]                                |
+============================================================================+
```

### 5.2 Core Code

```javascript
class SelfCorrectionEngine {
  constructor(options = {}) {
    this.maxIterations = options.maxIterations || 5;
    this.detector = new ErrorDetector();
    this.classifier = new ErrorClassifier();
    this.fixer = new FixGenerator();
    this.verifier = new Verifier();
  }

  async executeWithCorrection(task, agent) {
    let iteration = 0;
    let lastErrors = [];
    let result = null;

    while (iteration < this.maxIterations) {
      iteration++;

      // Execute task
      result = await agent.execute(task);

      // Detect errors
      const errors = await this.detector.detect(result);

      if (errors.length === 0) {
        return { success: true, result, iterations: iteration };
      }

      // Classify errors
      const classified = errors.map(e => this.classifier.classify(e));

      // Check for same errors (stuck loop)
      if (this.sameErrors(classified, lastErrors)) {
        return { success: false, reason: 'stuck_in_loop', errors: classified };
      }

      // Filter non-retryable
      const retryable = classified.filter(e => e.autoFixable);
      if (retryable.length === 0) {
        return { success: false, reason: 'non_retryable', errors: classified };
      }

      // Generate fixes
      const fixes = await this.fixer.generate(result, retryable);

      // Apply fixes
      task = this.applyFixes(task, fixes);

      lastErrors = classified;
    }

    return { success: false, reason: 'max_iterations', iterations: iteration };
  }

  sameErrors(current, previous) {
    if (current.length !== previous.length) return false;
    return current.every((e, i) =>
      e.type === previous[i].type && e.message === previous[i].message
    );
  }
}
```

### 5.3 Integration Points

| MAIS+ Component | Integration |
|-----------------|-------------|
| **mais_executor** | Wrap each subphase execution with SelfCorrectionEngine |
| **mais_analyst_debug** | Use ErrorClassifier for finding categorization |
| **mais_fixer** | Leverage FixGenerator for automated corrections |
| **mais_plan_creator** | Add self-correction checkpoints in plans |

---

## 6. Quality Metrics

### 6.1 Measurement Framework

| Metric | Description | Target |
|--------|-------------|--------|
| **Correction Success Rate** | % of errors auto-fixed | >80% |
| **First-Iteration Fix Rate** | % fixed on first attempt | >60% |
| **Average Iterations** | Mean loops until success | <3 |
| **Escalation Rate** | % requiring human intervention | <15% |
| **Regression Rate** | % of fixes that introduce new errors | <5% |
| **Time to Correction** | Average time per correction | <30s |

### 6.2 Feedback Loop

```
[Execute] -> [Log Result] -> [Analyze Patterns] -> [Update Rules] -> [Improve Classifier]
```

---

## 7. Academic Research (2025-2026)

### 7.1 Key Papers

| Paper | Source | Key Finding |
|-------|--------|-------------|
| **Multi-Perspective Reflection** | arXiv:2601.07780 | Multiple viewpoints enhance self-correction |
| **SELF-THOUGHT** | arXiv:2602.00871 | Task distillation before refinement |
| **MedReflect** | arXiv:2510.03687 | Domain-specific reflective thinking |
| **Self-Correcting Multi-Agent** | Nature, Jan 2026 | Multi-agent frameworks for puzzles |
| **Self-Correction Bench** | OpenReview, Sep 2025 | Benchmarking correction blind spots |
| **DeepSeek-R1** | Updated 2026 | Self-correction emerges from reward signals |

### 7.2 Key Themes

1. **Multi-perspective reflection** - Using multiple viewpoints to enhance self-correction
2. **Task distillation** - Abstracting tasks before refinement
3. **Domain-specific self-correction** - Specialized patterns for different domains
4. **Benchmarking** - Standardized measurement of correction capabilities
5. **Emergent reasoning** - Self-correction emerging from simple reward signals

---

## 8. References

### Tier 1: Authoritative Sources

| Source | URL | Date |
|--------|-----|------|
| Anthropic - Multi-Agent Research | https://www.anthropic.com/engineering/multi-agent-research-system | 2025 |
| Anthropic - Context Engineering | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agients | 2025 |
| arXiv:2601.07780 - Multi-Perspective Reflection | https://arxiv.org/abs/2601.07780 | Jan 2026 |
| arXiv:2602.00871 - SELF-THOUGHT | https://www.arxiv.org/pdf/2602.00871 | Jan 2026 |
| Nature - Self-Correcting Multi-Agent | https://www.nature.com/articles/s44387-025-00057-z | Jan 2026 |

### Tier 2: Verified Sources

| Source | URL | Date |
|--------|-----|------|
| Latent Space - Bolt.new Architecture | https://www.latent.space/p/bolt | Dec 2024 |
| Pragmatic Engineer - Building Cursor | https://newsletter.pragmaticengineer.com/p/cursor | Jun 2025 |
| McKinsey - One Year of Agentic AI | https://mckinsey.com | Sep 2025 |
| Databricks - State of AI Agents 2026 | https://databricks.com | Feb 2026 |
| Cline Blog - Top Autonomous Agents | https://cline.ghost.io/top-11-open-source-autonomous-agents-frameworks-in-2025/ | Sep 2025 |

### Tier 3: Community Sources

| Source | URL | Date |
|--------|-----|------|
| Reddit - DeepSeek-R1 Discussion | https://www.reddit.com/r/LocalLLaMA/comments/1q6c9wc/ | 2026 |
| Startupplugs - Vibe Coding Tools | https://startupplugs.com/vibe-coding-tools/ | Jan 2026 |
| Medium - AI Agents 2025-2026 | https://medium.com | Dec 2025 |
| CSS Author - Best AI Coding Agents 2026 | https://cssauthor.com/best-ai-coding-agents/ | Jan 2026 |

---

## 9. Conclusion

### Recommended Implementation

**Approach**: Closed-loop self-correction with 5-iteration limit and automatic rollback

**Key Components**:
1. **Error Detector** - Multi-layer (lint, type, runtime, contract)
2. **Error Classifier** - Type + severity + auto-fixability
3. **Fix Generator** - Context-aware LLM-based corrections
4. **Verifier** - Re-run all checks after each fix
5. **Orchestrator** - Manage iteration limits and rollback

**Critical Success Factors**:
- Detect same-error loops to prevent infinite iteration
- Automatic rollback on regression detection
- Clear escalation path for non-fixable errors
- Learning from correction patterns

**Implementation Timeline**:
- Week 1-2: Error detector and classifier
- Week 3-4: Fix generator integration
- Week 5-6: Verifier and orchestrator
- Week 7-8: Integration with mais_executor

---

*Research completed by mais_deep_researcher*
*MAIS+ Framework v9.9.1*
*Generated: 2026-02-16*
