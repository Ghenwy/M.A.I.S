# MAIS+ Framework - Research Report: Pipeline Command Router

**Date**: 2026-02-16
**Researcher**: mais_deep_researcher
**Confidence**: 88%
**Sources**: 25+

---

## Executive Summary

**Research Question**: How to implement a `/mais_dev_team` pipeline command that chains MAIS+ commands without interruption until completion?

**Main Point**: The recommended approach is a **Hybrid Orchestrator + State Machine** pattern that provides resume capability, built-in error recovery, and never-interrupt execution through automatic retry with exponential backoff.

---

## 1. Pipeline Architecture

### 1.1 Command Chain

```
/mais_prd_gen -> /mais_plan_creator -> /mais_executor -> /mais_analyst_debug -> /mais_fixer
```

### 1.2 Architecture Diagram (ASCII)

```
+============================================================================+
|                     MAIS+ DEV TEAM PIPELINE v1.0                           |
+============================================================================+
|                                                                            |
|  +----------------+     +--------------------+     +------------------+    |
|  | /mais_dev_team | --> | Pipeline Controller| --> | State Machine    |    |
|  +----------------+     +--------------------+     +------------------+    |
|                                |                         |                |
|                                v                         v                |
|                    +--------------------+     +------------------+        |
|                    | Retry Manager      |     | State Persister  |        |
|                    +--------------------+     +------------------+        |
|                                |                         |                |
|                                v                         v                |
|                    +--------------------+     +------------------+        |
|                    | Rate Limit Handler |     | Checkpoint Mgr   |        |
|                    +--------------------+     +------------------+        |
+============================================================================+
                                 |
                                 v
+============================================================================+
|                         COMMAND EXECUTION LAYER                            |
+============================================================================+
|  +------------+   +------------+   +------------+   +------------+        |
|  | PRD Gen    |-->| Plan       |-->| Executor   |-->| Analyst    |        |
|  | (ops)      |   | (tech)     |   | (orchestr) |   | (qa)       |        |
|  +------------+   +------------+   +------------+   +------------+        |
|                                                           |               |
|                                                           v               |
|                                                    +------------+        |
|                                                    | Fixer      |        |
|                                                    | (tech)     |        |
|                                                    +------------+        |
+============================================================================+
```

---

## 2. State Machine Definition

### 2.1 States

| State | Description | Next States |
|-------|-------------|-------------|
| IDLE | Pipeline not started | PRD_RUNNING |
| PRD_RUNNING | PRD generation in progress | PRD_COMPLETE, PRD_RETRY, ABORTED |
| PRD_COMPLETE | PRD generated successfully | PLAN_RUNNING |
| PLAN_RUNNING | Plan creation in progress | PLAN_COMPLETE, PLAN_RETRY, ABORTED |
| PLAN_COMPLETE | Plan created successfully | EXEC_RUNNING |
| EXEC_RUNNING | Executor running | EXEC_COMPLETE, EXEC_RETRY, ABORTED |
| EXEC_COMPLETE | Execution completed | ANALYST_RUNNING |
| ANALYST_RUNNING | Analysis in progress | ANALYST_COMPLETE, ANALYST_RETRY, ABORTED |
| ANALYST_COMPLETE | Analysis completed | FIXER_RUNNING, PIPELINE_COMPLETE |
| FIXER_RUNNING | Fixer running | FIXER_COMPLETE, FIXER_RETRY, ABORTED |
| FIXER_COMPLETE | Fixes applied | PIPELINE_COMPLETE |
| PIPELINE_COMPLETE | Pipeline completed successfully | (Final) |
| PIPELINE_FAILED | Pipeline failed after retries | (Final) |
| ABORTED | Pipeline aborted by user | (Final) |
| PAUSED | Pipeline paused | RESUME, ABORTED |

### 2.2 State Transitions (YAML)

```yaml
state_transitions:
  - IDLE -> PRD_RUNNING
  - PRD_RUNNING -> PRD_COMPLETE
  - PRD_COMPLETE -> PLAN_RUNNING
  - PLAN_RUNNING -> PLAN_COMPLETE
  - PLAN_COMPLETE -> EXEC_RUNNING
  - EXEC_RUNNING -> EXEC_COMPLETE
  - EXEC_COMPLETE -> ANALYST_RUNNING
  - ANALYST_RUNNING -> ANALYST_COMPLETE
  - ANALYST_COMPLETE -> FIXER_RUNNING
  - FIXER_RUNNING -> FIXER_COMPLETE
  - FIXER_COMPLETE -> PIPELINE_COMPLETE

  # Error transitions
  - "*_RUNNING" -> ERROR
  - ERROR -> RETRY
  - RETRY -> "*_RUNNING"
  - ERROR -> PIPELINE_FAILED

  # Recovery transitions
  - PAUSED -> RESUME
  - RESUME -> "*_RUNNING"
```

---

## 3. Never-Interrupt Pattern Implementation

### 3.1 Automatic Retry with Exponential Backoff

```javascript
class RetryManager {
  constructor(options = {}) {
    this.maxRetries = options.maxRetries || 3;
    this.baseDelayMs = options.baseDelayMs || 1000;
    this.maxDelayMs = options.maxDelayMs || 60000;
    this.multiplier = options.multiplier || 2;
    this.jitter = options.jitter || true;
  }

  async executeWithRetry(operation, context) {
    let attempt = 0;
    let lastError = null;

    while (attempt < this.maxRetries) {
      try {
        const result = await operation();
        return { success: true, result, attempts: attempt + 1 };
      } catch (error) {
        lastError = error;
        attempt++;

        if (this.isFatalError(error)) {
          return { success: false, error, fatal: true, attempts: attempt };
        }

        if (attempt < this.maxRetries) {
          const delay = this.calculateDelay(attempt);
          await this.sleep(delay);
        }
      }
    }

    return { success: false, error: lastError, attempts: attempt, exhausted: true };
  }

  calculateDelay(attempt) {
    let delay = Math.min(
      this.baseDelayMs * Math.pow(this.multiplier, attempt - 1),
      this.maxDelayMs
    );
    if (this.jitter) delay = delay * (0.5 + Math.random());
    return Math.floor(delay);
  }

  isFatalError(error) {
    const fatalCodes = ['PRD-NO-CONFIDENCE', 'EXEC-USER-ABORT', 'PLAN-INVALID-SPEC'];
    return fatalCodes.some(code => error.code?.includes(code));
  }
}
```

### 3.2 Rate Limit Handler

```javascript
class RateLimitHandler {
  constructor(options = {}) {
    this.requestsPerMinute = options.requestsPerMinute || 60;
    this.burstCapacity = options.burstCapacity || 10;
    this.requestTimestamps = [];
  }

  async throttle() {
    const now = Date.now();
    this.requestTimestamps = this.requestTimestamps.filter(ts => now - ts < 60000);

    if (this.requestTimestamps.length < this.requestsPerMinute) {
      this.requestTimestamps.push(now);
      return true;
    }

    const oldestInWindow = this.requestTimestamps[0];
    const waitTime = 60000 - (now - oldestInWindow) + 100;
    await this.sleep(waitTime);
    return this.throttle();
  }
}
```

### 3.3 Timeout Handler with Graceful Degradation

```javascript
class TimeoutHandler {
  constructor(options = {}) {
    this.defaultTimeoutMs = options.defaultTimeoutMs || 300000; // 5 min
    this.gracefulDegradationSteps = [
      { timeout: 180000, action: 'simplify' },
      { timeout: 120000, action: 'skip_optional' },
      { timeout: 60000, action: 'minimal' }
    ];
  }

  async executeWithTimeout(operation, options = {}) {
    const timeout = options.timeout || this.defaultTimeoutMs;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const result = await operation(controller.signal);
      clearTimeout(timeoutId);
      return { success: true, result };
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        return this.handleTimeout('graceful', options);
      }
      throw error;
    }
  }
}
```

---

## 4. Implementation Options Comparison

### Option 1: Single Mega-Command
- **Pros**: Simple invocation, full control, easier error handling
- **Cons**: Large file, cannot run steps independently, tightly coupled
- **Recommended**: NO

### Option 2: Orchestrator Agent
- **Pros**: Leverages existing agents, parallel dispatch, expertise utilization
- **Cons**: Agent dispatch overhead, state sharing complexity
- **Recommended**: YES (with modifications)

### Option 3: Hook-Based Pipeline
- **Pros**: Native Claude Code integration, each command independent
- **Cons**: Hook execution order complexity, limited error recovery
- **Recommended**: PARTIAL (for optional automation)

### Option 4: State Machine with Persistent Context
- **Pros**: Resume capability, clear transitions, supports pause/resume
- **Cons**: State file management overhead
- **Recommended**: YES (primary approach)

### Option 5: Hybrid Orchestrator + State Machine (RECOMMENDED)
- **Pros**: Best of both worlds - resume + orchestrator + state machine
- **Cons**: More components, higher initial complexity
- **Recommended**: YES (best for production)

---

## 5. State Persistence Code

```javascript
class PipelineStateManager {
  constructor(pipelineId, basePath = '.claude/Framework/commands/mais_dev_team') {
    this.pipelineId = pipelineId;
    this.stateFile = path.join(basePath, pipelineId, 'pipeline_state.json');
    this.checkpointDir = path.join(basePath, pipelineId, 'checkpoints');
  }

  getState() {
    if (!fs.existsSync(this.stateFile)) return this.getInitialState();
    return JSON.parse(fs.readFileSync(this.stateFile, 'utf8'));
  }

  setState(state) {
    const tempFile = `${this.stateFile}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(state, null, 2));
    fs.renameSync(tempFile, this.stateFile); // Atomic
    return state;
  }

  transition(newState, eventData = {}) {
    const state = this.getState();
    if (!this.isValidTransition(state.current_state, newState)) {
      throw new Error(`Invalid transition: ${state.current_state} -> ${newState}`);
    }
    state.previous_state = state.current_state;
    state.current_state = newState;
    state.updated_at = new Date().toISOString();
    return this.setState(state);
  }

  saveCheckpoint(state, stepName) {
    const checkpointFile = path.join(this.checkpointDir, `${stepName}_${Date.now()}.json`);
    fs.writeFileSync(checkpointFile, JSON.stringify(state, null, 2));
    return checkpointFile;
  }

  canResume() {
    const state = this.getState();
    return !['IDLE', 'PIPELINE_COMPLETE', 'PIPELINE_FAILED', 'ABORTED'].includes(state.current_state);
  }
}
```

---

## 6. Error Handling Flow

```
[Command Execution]
        |
        v
[Try Execute]
        |
        +----------+----------+
        |          |          |
   [SUCCESS]  [ERROR]   [TIMEOUT]
        |          |          |
        v          v          v
  [Return OK] [Classify] [Check Type]
                    |          |
            +-------+-------+  |
            |       |       |  |
       [RATE    [FATAL  [RETRY- [TRANSIENT]
        LIMIT]   ERROR]  ABLE]
            |       |       |
            v       v       v
        [Wait   [LOG & [Retry w/
        &Retry]  FAIL]  Backoff]
            |              |
       [Retry < Max?]  [Continue]
            |              |
       YES | NO           |
            v             v
        [RETRY]     [CONTINUE]
```

### Error Classification Table

| Error Type | Retryable? | Max Retries | Backoff Strategy |
|------------|------------|-------------|------------------|
| Rate Limit | YES | Unlimited | Exponential |
| Network Error | YES | 3 | Exponential |
| Timeout | YES | 2 | Linear |
| Invalid Spec | NO | 0 | N/A |
| User Abort | NO | 0 | N/A |
| Dependency Fail | YES | 2 | Exponential |
| Agent Fail | YES | 3 | Exponential |
| Memory Error | NO | 0 | N/A |

---

## 7. Command Specification

```yaml
---
name: mais_dev_team
description: "End-to-end development pipeline: PRD -> Plan -> Executor -> Analyst -> Fixer. Never-interrupt execution with automatic retry and state persistence."
agent: mais_master_orchestrator
context: fork
requires:
  - .claude/commands/mais_prd_gen.md
  - .claude/commands/mais_plan_creator.md
  - .claude/commands/mais_executor.md
  - .claude/commands/mais_analyst_debug.md
  - .claude/commands/mais_fixer.md
---

INPUTS:
  - user_requirements: Natural language project description
  - scope: PoC | MVP | MVP+ | produccion | enterprise (default: MVP)
  - options:
      - resume: boolean (resume from checkpoint)
      - skip_steps: [prd, plan, exec, analyst, fixer]
      - max_retries: number (default: 3)
      - timeout_per_step: minutes (default: 30)

OUTPUTS:
  PRIMARY: .claude/Framework/commands/mais_dev_team/{pipeline_id}/pipeline_output.json
  STATE: .claude/Framework/commands/mais_dev_team/{pipeline_id}/pipeline_state.json
  CHECKPOINTS: .claude/Framework/commands/mais_dev_team/{pipeline_id}/checkpoints/*.json

INVOCATION:
  /mais_dev_team "Build a REST API for task management"
  /mais_dev_team --resume
  /mais_dev_team "..." --scope=MVP --skip_steps=analyst
```

---

## 8. References

### Tier 1: Authoritative Sources

| Source | URL | Date |
|--------|-----|------|
| Anthropic - Multi-Agent Research System | https://www.anthropic.com/engineering/multi-agent-research-system | 2025 |
| Anthropic - Effective Context Engineering | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | 2025 |
| Microsoft Azure - AI Agent Design Patterns | https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/ai-agent-design-patterns | 2025 |
| Google Cloud - Agentic AI Design Patterns | https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system | Oct 2025 |
| LangChain - Multi-Agent Architecture | https://www.blog.langchain.com/choosing-the-right-multi-agent-architecture/ | Jan 2026 |

### Tier 2: Verified Sources

| Source | URL | Date |
|--------|-----|------|
| Claude Code Hooks Guide | https://code.claude.com/docs/en/hooks-guide | Official |
| Claude Code Ultimate Guide | https://github.com/FlorianBruniaux/claude-code-ultimate-guide | Feb 2026 |
| XState Documentation | https://github.com/statelyai/xstate | 2025 |
| Temporal - Workflow Orchestration | https://james-carr.org/2026/01/29/temporal-workflow-orchestration/ | Jan 2026 |
| AWS - Strands Agents Orchestration | https://aws.amazon.com/blogs/machine-learning/customize-agent-workflows-with-advanced-orchestration-techniques-using-strands-agents/ | Dec 2025 |
| LangGraph State Management | https://medium.com/@bharatraj1918/langgraph-state-management-part-1-how-langgraph-manages-state-for-multi-agent-workflows-da64d352c43b | Nov 2025 |

---

## 9. Conclusion

### Recommended Implementation

**Approach**: Hybrid Orchestrator + State Machine (Option 5)

**Key Components**:
1. **Pipeline Controller** - Main entry point, coordinates execution
2. **State Machine** - Manages transitions, persistence, checkpoints
3. **Retry Manager** - Handles exponential backoff, error classification
4. **Rate Limit Handler** - Prevents API throttling
5. **Orchestrator Agent** - Dispatches to appropriate agents

**Critical Success Factors**:
- Atomic state writes for crash recovery
- Checkpoint after each successful step
- Exponential backoff for rate limits
- Graceful degradation for timeouts
- Clear error classification for retry decisions

**Implementation Timeline**:
- Week 1-2: Core state machine and persistence
- Week 3-4: Error handling and retry logic
- Week 5-6: Integration with existing commands
- Week 7-8: TUI dashboard integration and testing

---

*Research completed by mais_deep_researcher*
*MAIS+ Framework v9.9.1*
*Generated: 2026-02-16*
