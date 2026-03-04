---
name: mais-dispatching-parallel-agents
description: "Parallel agent dispatch for MAIS+. Use when: 3+ independent tasks, parallel execution needed, multi-domain work. Features: load balancing, retry, result synthesis, metrics, conflict detection."
---
# Parallel Dispatch v3.0 - MAIS+ Edition

Orquestacion paralela de agentes con smart load balancing, retry automatico, sintesis de resultados y metricas.

**Principio**: 1 agente x dominio independiente. Velocidad N->1.

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | tasks[], scope, constraints, priority(P0-P3) |
| **Outputs** | dispatch-plan.json, consolidation-report.md, metrics.json |
| **Triggers** | parallel, dispatch, simultaneo, 3+ agentes |
| **Constraints** | MIN 3, MAX 7 agents; no file overlap; no shared state |

**Quality Gates**: confidence >= 0.7 | 0 unresolved conflicts | 100% task coverage

**Error Codes**:
- `DISPATCH-CONFLICT`: Scope overlap detected
- `DISPATCH-LOW-CONFIDENCE`: Score < 70, use sequential
- `DISPATCH-QUEUE-FULL`: Backpressure active, wait

---

## QUICK START

```bash
/mais-dispatching-parallel-agents --pattern=testByFile --scope="src/"
/mais-dispatching-parallel-agents --tasks="auth,payment,ui" --mode=parallel
/mais-dispatching-parallel-agents --auto --confident-only
```

---

## CORE ENGINE

### Confidence Scoring

```javascript
function calcConfidence(tasks) {
  let score = 50;
  if (tasks.length >= 3) score += 15;
  if (uniqueFiles(tasks).length >= tasks.length) score += 20;
  if (noSharedState(tasks)) score += 15;
  if (uniqueModules(tasks).length >= 2) score += 15;
  if (diffStackTraces(tasks)) score += 10;
  if (hasSharedDeps(tasks)) score -= 20;
  if (hasGlobalState(tasks)) score -= 25;
  return clamp(score, 0, 100);
}

const TIERS = {
  'auto': { min: 85, action: 'auto-dispatch' },
  'suggest': { min: 70, action: 'confirm-then-dispatch' },
  'ask': { min: 50, action: 'user-decides' },
  'sequential': { min: 0, action: 'no-parallel' }
};
```

### Execution Strategy Recommender (NEW)

```javascript
function explainStrategy(tasks) {
  const score = calcConfidence(tasks);
  const conflicts = detectConflicts(tasks.map(t => ({ agent: t.agent, files: t.files || [] })));
  const tier = Object.entries(TIERS).find(([_, v]) => score >= v.min)?.[0] || 'sequential';

  const reasons = [];
  if (conflicts.length > 0) reasons.push(`${conflicts.length} file overlap(s) detected`);
  if (hasSharedDeps(tasks)) reasons.push('shared dependencies found');
  if (hasGlobalState(tasks)) reasons.push('global state mutation risk');
  if (tasks.length < 3) reasons.push('only ${tasks.length} tasks (min 3 for parallel)');

  const parallelTime = Math.ceil(tasks.reduce((s, t) => s + (t.estimatedTime || 5), 0) / Math.min(tasks.length, 7));
  const sequentialTime = tasks.reduce((s, t) => s + (t.estimatedTime || 5), 0);

  return {
    strategy: tier === 'sequential' ? 'sequential' : 'parallel',
    tier,
    confidence: score,
    reason: reasons.length ? reasons.join('; ') : 'no conflicts, independent tasks',
    timeEstimate: { parallel: `${parallelTime}min`, sequential: `${sequentialTime}min`, speedup: `${(sequentialTime / parallelTime).toFixed(1)}x` },
    recommendation: tier === 'auto' ? 'proceed with parallel dispatch' : tier === 'suggest' ? 'confirm then dispatch' : 'use sequential execution'
  };
}
```

**Output Example**:
```json
{
  "strategy": "parallel",
  "tier": "suggest",
  "confidence": 75,
  "reason": "no conflicts, independent tasks",
  "timeEstimate": { "parallel": "4min", "sequential": "12min", "speedup": "3.0x" },
  "recommendation": "confirm then dispatch"
}
```

### Conflict Detection

```javascript
function detectConflicts(dispatches) {
  const conflicts = [], fileMap = new Map();
  dispatches.forEach(d => d.files?.forEach(f => {
    if (fileMap.has(f)) conflicts.push({ type: 'file-overlap', file: f, agents: [fileMap.get(f), d.agent], severity: 'high' });
    fileMap.set(f, d.agent);
  }));
  return conflicts;
}
```

### Smart Load Balancer (NEW)

```javascript
function selectAgent(tasks, agentPool = EMERALD_POOL) {
  const loads = getAgentLoads(); // From metrics
  const scores = agentPool.map(a => ({
    agent: a,
    score: (1 - loads[a] / 100) * 0.4 + skillMatch(tasks, a) * 0.4 + historySuccess(a) * 0.2
  }));
  return scores.sort((a, b) => b.score - a.score)[0].agent;
}

const EMERALD_POOL = [
  'mais_front_worker_one', 'mais_front_worker_two', 'mais_front_worker_three',
  'mais_back_worker_one', 'mais_back_worker_two', 'mais_back_worker_three',
  'mais_qa_worker_one', 'mais_qa_worker_two', 'mais_qa_worker_three',
  'mais_sec_worker_one', 'mais_sec_worker_two',
  'mais_tech_worker_one'
];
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
| legion | V-HIGH | arbitrary | Generic parallel |

```javascript
const PATTERNS = {
  testByFile: { split: t => groupBy(t, 'file'), agent: f => `Fix ${f}` },
  testByDomain: { split: t => groupBy(t, 'domain'), agent: d => `Fix ${d}` },
  microservices: { split: t => groupBy(t, 'service'), agent: s => `Fix ${s}` },
  legion: { split: t => chunk(t, Math.ceil(t.length / 5)), agent: c => `Legion batch ${c}` }
};
```

---

## ORCHESTRATION SUITE

### Task Queue Manager (NEW)

```javascript
const QUEUE = { P0: [], P1: [], P2: [], P3: [] };
const LIMITS = { maxConcurrent: 7, backpressureThreshold: 20 };

function enqueue(task) {
  QUEUE[task.priority].push({ ...task, ts: Date.now(), status: 'pending' });
  if (queueLength() > LIMITS.backpressureThreshold) applyBackpressure();
}

function dequeue() {
  for (const p of ['P0', 'P1', 'P2', 'P3']) {
    if (QUEUE[p].length) return QUEUE[p].shift();
  }
  return null;
}

function queueLength() { return Object.values(QUEUE).flat().length; }
```

### Retry Manager (NEW)

```javascript
const RETRY_CONFIG = { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, backoff: 'exponential' };

async function withRetry(fn, task) {
  for (let attempt = 1; attempt <= RETRY_CONFIG.maxRetries; attempt++) {
    try { return await fn(task); }
    catch (e) {
      if (attempt === RETRY_CONFIG.maxRetries) throw e;
      const delay = Math.min(RETRY_CONFIG.baseDelay * Math.pow(2, attempt - 1), RETRY_CONFIG.maxDelay);
      await sleep(delay);
      recordRetry(task, attempt);
    }
  }
}
```

### Evidence Validator (NEW)

```javascript
const EVIDENCE_SCHEMA = {
  required: ['legion-report.yaml', 'evidence.json'],
  fields: { status: /^(ok|warn|fail)$/, files: Array, commands: Array, duration: Number }
};

function validateEvidence(report) {
  const missing = EVIDENCE_SCHEMA.required.filter(f => !report[f]);
  const invalid = Object.entries(EVIDENCE_SCHEMA.fields)
    .filter(([k, v]) => report[k] && !v.test?.(report[k]) && !(v === Array && Array.isArray(report[k])));
  return { valid: !missing.length && !invalid.length, missing, invalid };
}
```

---

## RESULT SYNTHESIS

### Consolidation Engine

```javascript
async function consolidate(results) {
  const summaries = results.map(r => parseSummary(r.output));
  const conflicts = detectMergeConflicts(summaries);
  if (!conflicts.length) return autoMerge(summaries);

  const categorized = conflicts.map(c => ({
    ...c,
    complexity: categorizeConflict(c),
    autoResolvable: canAutoResolve(c)
  }));

  return {
    autoMerged: categorized.filter(c => c.autoResolvable).length,
    manualNeeded: categorized.filter(c => !c.autoResolvable).length,
    plan: generateMergePlan(summaries, categorized),
    eta: calculateMergeTime(categorized)
  };
}

const MERGE_STRATEGY = {
  none: 'direct', simple: 'adjacent', medium: 'git-merge', complex: 'human'
};
```

### Output Format

```
=== CONSOLIDATION REPORT ===
Tasks: 5 | Parallel: 3.2x speedup | Time: 4:12 vs 13:30
Auto-merged: 4 | Manual: 1
Conflicts: 1 (src/utils.ts:42-52)
Recommendation: Review conflict, then commit
Evidence: .claude/parallel/evidence-2026-02-16.json
```

---

## METRICS SUITE

### Task Counter

```javascript
const METRICS = { dispatched: 0, completed: 0, failed: 0, retried: 0 };

function recordMetric(type) { METRICS[type]++; persistMetrics(); }
function getSuccessRate() { return METRICS.completed / (METRICS.dispatched || 1); }
```

### Skill Usage Tracker

```javascript
const SKILL_USAGE = {};

function recordSkillUse(skill, agent, success) {
  const key = `${skill}:${agent}`;
  SKILL_USAGE[key] = (SKILL_USAGE[key] || { uses: 0, success: 0 });
  SKILL_USAGE[key].uses++;
  if (success) SKILL_USAGE[key].success++;
}

function getTopSkills(n = 5) {
  return Object.entries(SKILL_USAGE).sort((a, b) => b[1].uses - a[1].uses).slice(0, n);
}
```

### Parallelism Calculator

```javascript
function calcParallelism(dispatch) {
  const theoretical = dispatch.agents.length;
  const actual = dispatch.agents.filter(a => a.overlapMs < 100).length;
  const efficiency = actual / theoretical;
  return { theoretical, actual, efficiency, wastedSlots: theoretical - actual };
}
```

### Success Rate Calculator

```javascript
function calcSuccessRate(agent, range = '7d') {
  const history = getHistory(agent, range);
  return {
    total: history.length,
    success: history.filter(h => h.result === 'success').length,
    rate: history.filter(h => h.result === 'success').length / history.length,
    avgDuration: avg(history.map(h => h.duration))
  };
}
```

---

## DSL (YAML)

```yaml
name: Parallel workflow
pattern: testByFile
dispatches:
  - agent: mais_front_worker_one
    scope: src/auth/**/*.test.ts
  - agent: mais_back_worker_one
    scope: src/payment/**/*.test.ts
queue: { maxConcurrent: 5, backpressure: 20 }
retry: { maxRetries: 3, backoff: exponential }
consolidation: { strategy: auto-merge, onConflict: human-review }
metrics: { enabled: true, historyDays: 30 }
```

---

## DASHBOARD STATE

```javascript
const DASHBOARD = {
  agents: [{ id: 1, name: 'legion1', progress: 70, status: 'running', eta: '45s' }],
  queue: { pending: 3, active: 5, completed: 12 },
  metrics: { successRate: 0.92, avgParallelism: 4.2, totalTokens: 45000 },
  overall: { progress: 63, elapsed: '2:34', eta: '1:15' }
};
```

Commands: `--dashboard` | `--history` | `--metrics` | `--status`

---

## MAIS+ AGENT MAPPING

| Domain | Primary Agent | Emerald Workers |
|--------|---------------|-----------------|
| Frontend | mais_front_one | mais_front_worker_one/two/three |
| Backend | mais_back_one | mais_back_worker_one/two/three |
| Database | mais_back_one | mais_back_worker_three |
| Security | mais_sec_one | mais_sec_worker_one/two |
| QA | mais_qa_one | mais_qa_worker_one/two/three |

---

## QUICK REFERENCE

| Feature | Command | Status |
|---------|---------|--------|
| Pattern dispatch | `--pattern=<name>` | READY |
| Strategy recommender | `--explain` | READY |
| Load balancing | auto | READY |
| Retry | auto (3x) | READY |
| Evidence validation | auto | READY |
| Metrics | `--metrics` | READY |
| History | `--history` | READY |
| Queue | auto | READY |

**Pre-Dispatch**: confidence >= 70 | no conflicts | queue < 20

**Post-Dispatch**: all evidence valid | 0 unresolved | metrics logged

---

*Parallel Dispatch v3.1 - MAIS+ Edition*

**Version**: 3.1 | **Status**: Production | **Updated**: 2026-02-16
