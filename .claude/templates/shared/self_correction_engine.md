# Self-Correction Engine v1.0

Unified retry and correction logic for MAIS+ commands.

---

## IA-First Contract

```
INPUT: { task, agent, context, options }
OUTPUT: { success, result, iterations, corrections, metrics }
```

---

## Options Schema

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `max_iterations` | number | 5 | Maximum correction attempts |
| `max_time_ms` | number | 300000 | Maximum total time (5 min) |
| `confidence_threshold` | number | 0.7 | Minimum fix confidence |
| `rollback_enabled` | boolean | true | Enable checkpoint rollback |
| `learning_enabled` | boolean | true | Update memory with results |
| `checks` | object | all | Which layers to check |

---

## Protocol: SC0-SC9

### SC0: Initialization

```
READ: error_classifier.json, executor_memory.json
INIT: iteration_count=0, corrections=[], errors_history=[]
STATE: READY
```

### SC1: Execute Task

```
RESULT = await agent.execute(task, context)
LOG: execution_log
```

### SC2: Detect Errors

```
LAYERS: lint, type, build, test, contract
FOR layer IN enabled_layers:
  errors += RUN layer.check(result)
```

### SC3: Classify Errors

```
FOR error IN errors:
  MATCH error.message -> error_classifier.patterns
  SET: type, severity, auto_fixable, max_retries, backoff
```

### SC4: Generate Fixes

```
FOR error IN retryable:
  IF known_fix IN memory: USE known_fix
  ELSE: CALL mais_technical_excellence to generate
  FILTER by confidence_threshold
```

### SC5: Convergence Check

```
FAIL IF:
  - same_error_twice
  - error_gets_worse
  - new_errors_introduced
  - regression
  - file_size_growth > 50%
  - max_iterations
  - max_time
```

### SC6: Apply Fix

```
IF rollback_enabled: CREATE checkpoint
APPLY fixes
VERIFY: re-run SC2
```

### SC7: Rollback

```
TRIGGER: convergence_fail OR regression
RESTORE: checkpoint
```

### SC8: Escalate

```
CONDITIONS: fatal, max_iterations, convergence_failed_x3
ACTION: LOG to memory, NOTIFY user
```

### SC9: Finalize

```
METRICS: total_time, success_rate, avg_iteration_time
UPDATE: executor_memory.json
RETURN: { success, result, iterations, corrections, metrics }
```

---

## Convergence Criteria

| Criterion | Detection | Action |
|-----------|-----------|--------|
| `same_error_twice` | error matches previous | Escalate |
| `error_gets_worse` | severity increased | Rollback |
| `new_errors_introduced` | count increased | Rollback |
| `regression` | passing check fails | Rollback |
| `file_size_growth` | >50% size increase | Warn + rollback |

---

## Backoff Strategies

| Strategy | Formula | Use Case |
|----------|---------|----------|
| IMMEDIATE | 0ms | Syntax, Type errors |
| LINEAR | base + (n * increment) | Logic errors |
| EXPONENTIAL | base * (2 ^ n) | Runtime, Timeout |
| JITTER | base * (1 + random(-0.5, 0.5)) | Rate limits |

---

## Error Codes

| Code | Recovery |
|------|----------|
| SC-MAX-ITERATIONS | Increase limit or manual fix |
| SC-FATAL-ERROR | Manual intervention |
| SC-CONVERGENCE-FAIL | Review loop, provide more context |
| SC-ROLLBACK-FAIL | Manual state restoration |
| SC-TIMEOUT | Increase max_time_ms |

---

## Usage Examples

### Basic Execution

```javascript
const engine = require('self_correction_engine');

const result = await engine.execute({
  task: { type: 'implement', spec: '...' },
  agent: mais_technical_excellence,
  context: { project_id: 'API-0001' },
  options: { max_iterations: 3 }
});

if (result.success) {
  console.log('Task completed in', result.iterations, 'iterations');
} else {
  console.log('Escalation:', result.escalation);
}
```

### With Custom Checks

```javascript
const result = await engine.execute({
  task,
  agent,
  options: {
    checks: {
      lint: true,
      type: true,
      build: true,
      test: false,  // Skip tests
      contract: true
    }
  }
});
```

---

*MAIS+ Framework - Self-Correction Engine v1.0*
*RESEARCH-06 Implementation*
