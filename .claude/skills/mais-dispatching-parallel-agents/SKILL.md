---
name: mais-dispatching-parallel-agents
description: "MANDATORY parallel agent orchestration that Claude cannot execute without this skill — provides confidence scoring, conflict detection, smart load balancing, retry with backoff, and result consolidation for 3-7 concurrent agents. ALWAYS use — NEVER skip — for ANY request involving 3+ independent tasks, multi-domain parallel work, or speed-up via agent concurrency. Trigger ES: despachar agentes, ejecutar en paralelo, agentes en paralelo, paralelizar, multiples agentes, distribuir trabajo, lanzar agentes, dispatch paralelo, legion de agentes, dividir trabajo, agentes simultaneos, workers en paralelo, ejecucion concurrente. EN: parallel agents, run in parallel, dispatch agents, concurrent tasks, parallel execution, distribute work, multi-agent, parallelize, split into agents, agent swarm, legion dispatch, run simultaneously, parallel workers. Do NOT trigger for: single-agent tasks, sequential workflows with hard dependencies, tasks sharing the same files, simple 1-2 step operations."
---

# Parallel Dispatch v3.1 - MAIS+ Edition

Orquestacion paralela de agentes con smart load balancing, retry automatico, sintesis de resultados y metricas.

**Principio**: 1 agente x dominio independiente. Velocidad N->1.

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | tasks[], scope, constraints, priority(P0-P3) |
| **Outputs** | dispatch-plan.json, consolidation-report.md, metrics.json |
| **Quality Gates** | confidence >= 0.7, 0 unresolved conflicts, 100% task coverage |
| **Error Codes** | DISPATCH-CONFLICT, DISPATCH-LOW-CONFIDENCE, DISPATCH-QUEUE-FULL, DISPATCH-NO-TASKS, DISPATCH-TIMEOUT, DISPATCH-PARTIAL-FAIL, DISPATCH-VALIDATION-FAIL |

**Constraints**: MIN 3 agents | MAX 7 simultaneous | no file overlap | no shared state

---

## WORKFLOW

When this skill is invoked, execute these 8 steps:

**Step 1 — Parse tasks**
Identify the task list from context or user input. If tasks are implicit (e.g., "fix all 5 modules"), enumerate them explicitly before proceeding.

**Step 2 — Score confidence**
Run `calcConfidence()` and determine execution tier:
- score >= 85 → auto-dispatch without confirmation
- score 70-84 → present strategy to user, confirm before dispatching
- score 50-69 → warn user, recommend sequential, let user decide
- score < 50 → decline parallel, recommend sequential, explain why

**Step 3 — Detect conflicts**
Run `detectConflicts()`. If file overlaps exist: STOP, report `DISPATCH-CONFLICT`, do not dispatch until scopes are separated.

**Step 4 — Select agents**
Map each task to the appropriate agent from the MAIS+ Agent Mapping table. Apply load balancing when multiple candidates qualify.

**Step 5 — Dispatch via Agent tool**
Launch all agents in a single `Agent` tool message. Max 7 per round; agents 8+ launch sequentially with 15s offset between each. Include scope, task description, and output path per agent.

**Step 6 — Collect results + retry**
Await all agent completions. On failure: retry up to 3x with exponential backoff. After 3 failures: mark task as `PARTIAL`, continue with remaining agents (do not block delivery).

**Step 7 — Consolidate**
Run `consolidate()`. Auto-merge non-conflicting results. Flag manual-review items. Generate consolidation-report.md with speedup stats.

**Step 8 — Log and deliver**
Write metrics.json. Present CONSOLIDATION REPORT to user.

---

## CORE ENGINE

### Confidence Scoring

```javascript
// Illustrative pseudo-code
function calcConfidence(tasks) {
  let score = 50;
  if (tasks.length >= 3)                          score += 15;
  if (uniqueFiles(tasks).length >= tasks.length)  score += 20;
  if (noSharedState(tasks))                       score += 15;
  if (uniqueModules(tasks).length >= 2)           score += 15;
  if (diffStackTraces(tasks))                     score += 10;
  if (hasSharedDeps(tasks))                       score -= 20;
  if (hasGlobalState(tasks))                      score -= 25;
  return clamp(score, 0, 100);
}

const TIERS = {
  'auto':       { min: 85, action: 'auto-dispatch' },
  'suggest':    { min: 70, action: 'confirm-then-dispatch' },
  'ask':        { min: 50, action: 'user-decides' },
  'sequential': { min: 0,  action: 'no-parallel' }
};
```

### Strategy Recommender

```javascript
// Illustrative — apply this logic to explain the recommended strategy
function explainStrategy(tasks) {
  const score     = calcConfidence(tasks);
  const conflicts = detectConflicts(tasks.map(t => ({ agent: t.agent, files: t.files || [] })));
  const tier      = Object.entries(TIERS).find(([_, v]) => score >= v.min)?.[0] || 'sequential';

  const reasons = [];
  if (conflicts.length > 0)  reasons.push(`${conflicts.length} file overlap(s) detected`);
  if (hasSharedDeps(tasks))  reasons.push('shared dependencies found');
  if (hasGlobalState(tasks)) reasons.push('global state mutation risk');
  if (tasks.length < 3)      reasons.push(`only ${tasks.length} tasks (min 3 for parallel)`);

  const parallelTime   = Math.ceil(tasks.reduce((s, t) => s + (t.estimatedTime || 5), 0) / Math.min(tasks.length, 7));
  const sequentialTime = tasks.reduce((s, t) => s + (t.estimatedTime || 5), 0);

  return {
    tier, confidence: score,
    reason: reasons.length ? reasons.join('; ') : 'no conflicts, independent tasks',
    timeEstimate: {
      parallel:   `${parallelTime}min`,
      sequential: `${sequentialTime}min`,
      speedup:    `${(sequentialTime / parallelTime).toFixed(1)}x`
    }
  };
}
```

**Output example**:
```json
{
  "tier": "suggest", "confidence": 75,
  "reason": "no conflicts, independent tasks",
  "timeEstimate": { "parallel": "4min", "sequential": "12min", "speedup": "3.0x" }
}
```

### Conflict Detection

```javascript
// Illustrative
function detectConflicts(dispatches) {
  const conflicts = [], fileMap = new Map();
  dispatches.forEach(d => d.files?.forEach(f => {
    if (fileMap.has(f)) conflicts.push({ type: 'file-overlap', file: f, agents: [fileMap.get(f), d.agent], severity: 'high' });
    fileMap.set(f, d.agent);
  }));
  return conflicts;
}
```

---

## PATTERN LIBRARY

| Pattern | Confidence | Split By | Use Case |
|---------|------------|----------|----------|
| testByFile | HIGH | file | Test failures by file |
| testByDomain | MED | domain | Auth/data/ui tests |
| codeByModule | HIGH | module | Code errors by module |
| apiByEndpoint | HIGH | endpoint | API errors by route |
| microservices | V-HIGH | service | Multi-service errors |
| frontendRoutes | MED | route | UI errors by page |
| backendLayers | MED | layer | Controller/service/repo |
| dataByTable | HIGH | table | DB errors by table |
| legion | V-HIGH | arbitrary | Generic parallel batch |

---

## ORCHESTRATION

### Queue (priority-ordered)

```javascript
// Illustrative
const QUEUE  = { P0: [], P1: [], P2: [], P3: [] };
const LIMITS = { maxConcurrent: 7, backpressureThreshold: 20 };

function enqueue(task) {
  if (queueLength() > LIMITS.backpressureThreshold) throw new Error('DISPATCH-QUEUE-FULL');
  QUEUE[task.priority].push({ ...task, ts: Date.now(), status: 'pending' });
}

function dequeue() {
  for (const p of ['P0', 'P1', 'P2', 'P3']) {
    if (QUEUE[p].length) return QUEUE[p].shift();
  }
  return null;
}
```

### Retry (exponential backoff)

```javascript
// Illustrative
const RETRY_CONFIG = { maxRetries: 3, baseDelay: 1000, maxDelay: 10000 };

async function withRetry(fn, task) {
  for (let attempt = 1; attempt <= RETRY_CONFIG.maxRetries; attempt++) {
    try { return await fn(task); }
    catch (e) {
      if (attempt === RETRY_CONFIG.maxRetries) throw e;
      const delay = Math.min(RETRY_CONFIG.baseDelay * Math.pow(2, attempt - 1), RETRY_CONFIG.maxDelay);
      await sleep(delay);
    }
  }
}
```

### Partial Failure Handling

When one or more agents fail after max retries:
1. Mark failed tasks as `PARTIAL` in the consolidation report
2. Continue consolidation with all successful results
3. Present user with: which tasks succeeded, which failed, and retry options
4. Never block delivery of successful results waiting for failed ones

---

## RESULT SYNTHESIS

```
=== CONSOLIDATION REPORT ===
Tasks: 5 | Parallel: 3.2x speedup | Time: 4:12 vs 13:30
Auto-merged: 4 | Manual: 1 | Partial failures: 0
Conflicts: 1 (src/utils.ts:42-52)
Recommendation: Review conflict, then commit
Evidence: .claude/Framework/dispatches/<slug>/evidence.json
```

---

## OUTPUT LOCATIONS

```
.claude/Framework/dispatches/<slug>/
+-- dispatch-plan.json         # Agent assignments + scopes
+-- consolidation-report.md    # Merged results + speedup stats
+-- metrics.json               # Parallelism efficiency + success rates
+-- evidence/                  # Per-agent evidence files
```

`<slug>` = kebab-case task name + date, e.g., `fix-auth-modules-20260316`.

---

## ERROR CODES

| Code | Cause | Action |
|------|-------|--------|
| `DISPATCH-CONFLICT` | File overlap between agents | Separate scopes, re-partition tasks |
| `DISPATCH-LOW-CONFIDENCE` | Score < 70 | Use sequential; explain risk to user |
| `DISPATCH-QUEUE-FULL` | Queue > 20 tasks | Wait for active agents to complete |
| `DISPATCH-NO-TASKS` | Empty or undefined task list | Ask user to enumerate tasks explicitly |
| `DISPATCH-TIMEOUT` | Agent exceeded expected time | Retry once; if fail, mark PARTIAL |
| `DISPATCH-PARTIAL-FAIL` | 1+ agents failed after retries | Deliver successful results, report failures |
| `DISPATCH-VALIDATION-FAIL` | Evidence missing required fields | Re-request evidence from failed agent |

---

## MAIS+ AGENT MAPPING

| Domain | Agent |
|--------|-------|
| Frontend | mais_frontend |
| Styles and design tokens | mais_styles |
| Backend and database | mais_backend |
| Security | mais_security |
| QA | mais_qa |
| Refactor and code quality | mais_tech_quality |
| Docs, CI and deployment | mais_ops_docs |
| Web research | mais_researcher |
| Read-only review | mais_reviewer |

Several instances of the same agent can run in parallel on separate files.

---

## QUICK REFERENCE

| Condition | Action |
|-----------|--------|
| confidence >= 85 | Auto-dispatch, no confirmation |
| confidence 70-84 | Present strategy, confirm, dispatch |
| confidence < 70 | Recommend sequential, explain why |
| file overlap detected | DISPATCH-CONFLICT, stop |
| queue >= 20 | DISPATCH-QUEUE-FULL, wait |
| agent fails after 3x | PARTIAL, continue with rest |

**Pre-Dispatch gate**: confidence >= 70 | 0 file conflicts | queue < 20
**Post-Dispatch gate**: all evidence valid | 0 unresolved conflicts | metrics logged

---

*Parallel Dispatch v3.1 - MAIS+ Edition*
