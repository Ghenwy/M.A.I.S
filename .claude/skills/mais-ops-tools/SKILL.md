---
name: mais-ops-tools
description: "Ops tooling: quota predictor, memory deduplication. Use for operations automation."
---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | tool_name (predictQuotaExhaustion / deduplicateMemoryEntries), quota history data or memory file path, options (dryRun) |
| **Outputs** | JSON report con predictions, deduplication results, recommendation (PAUSE_NOW / MONITOR / HEALTHY) |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | OPS-NO-DATA: insufficient history data / OPS-QUOTA-CRITICAL: quota exhaustion imminent / OPS-DEDUP-FAIL: deduplication error |

# MAIS+ Ops Tools v1.0

> 2 operations tools in one skill. IA-first, compact, executable.

## Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | project_root, tool_name, options |
| **Outputs** | JSON reports |
| **Errors** | `OPS-NO-DATA` | `OPS-PARSE-FAIL` | `OPS-NO-MEMORY` |

---

## TOOLS

### 1. Predictive Quota Intelligence (GC1)
```javascript
function predictQuotaExhaustion(quotaData, opts = {}) {
  const results = { prediction: null, recommendation: 'MONITOR', alerts: [], metrics: {} };

  if (!quotaData || !quotaData.used || !quotaData.total) {
    results.error = 'INSUFFICIENT_DATA';
    return results;
  }

  const { used, total, resetAt, history } = quotaData;
  const remaining = total - used;
  const usagePercent = Math.round((used / total) * 100);
  const now = Date.now();
  const resetTime = resetAt ? new Date(resetAt).getTime() : now + 3600000;
  const msUntilReset = Math.max(0, resetTime - now);
  const minutesUntilReset = Math.round(msUntilReset / 60000);

  results.metrics = { used, total, remaining, usagePercent, minutesUntilReset };

  // Calculate consumption rate from history or estimate
  let consumptionRate = opts.assumedRate || 1000; // tokens per minute default
  if (history && history.length >= 2) {
    const recent = history.slice(-10);
    const timeDeltas = [];
    const usageDeltas = [];
    for (let i = 1; i < recent.length; i++) {
      const dt = (recent[i].timestamp - recent[i - 1].timestamp) / 60000;
      const du = recent[i].used - recent[i - 1].used;
      if (dt > 0 && du > 0) { timeDeltas.push(dt); usageDeltas.push(du); }
    }
    if (usageDeltas.length > 0) {
      const totalTime = timeDeltas.reduce((a, b) => a + b, 0);
      const totalUsage = usageDeltas.reduce((a, b) => a + b, 0);
      consumptionRate = totalUsage / totalTime;
    }
  }

  results.metrics.consumptionRate = Math.round(consumptionRate);

  // Predict exhaustion
  const minutesUntilExhaustion = remaining / consumptionRate;
  const exhaustionTime = new Date(now + minutesUntilExhaustion * 60000);

  results.prediction = {
    minutesUntilExhaustion: Math.round(minutesUntilExhaustion),
    exhaustionTime: exhaustionTime.toISOString(),
    willExhaustBeforeReset: minutesUntilExhaustion < minutesUntilReset
  };

  // Generate alerts and recommendations
  const thresholds = opts.thresholds || { critical: 90, warning: 75, caution: 50 };
  const timeThresholds = opts.timeThresholds || { critical: 15, warning: 30, caution: 60 };

  if (usagePercent >= thresholds.critical) {
    results.alerts.push({ level: 'CRITICAL', message: `Quota at ${usagePercent}% - immediate action required` });
    results.recommendation = 'PAUSE_NOW';
  } else if (results.prediction.willExhaustBeforeReset && minutesUntilExhaustion < timeThresholds.critical) {
    results.alerts.push({ level: 'CRITICAL', message: `Quota will exhaust in ${Math.round(minutesUntilExhaustion)}min before reset` });
    results.recommendation = 'PAUSE_NOW';
  } else if (usagePercent >= thresholds.warning || (results.prediction.willExhaustBeforeReset && minutesUntilExhaustion < timeThresholds.warning)) {
    results.alerts.push({ level: 'WARNING', message: `Quota at ${usagePercent}% - consider pausing soon` });
    results.recommendation = 'PAUSE_SOON';
  } else if (usagePercent >= thresholds.caution || (results.prediction.willExhaustBeforeReset && minutesUntilExhaustion < timeThresholds.caution)) {
    results.alerts.push({ level: 'CAUTION', message: `Quota at ${usagePercent}% - monitor closely` });
    results.recommendation = 'THROTTLE';
  }

  // Suggest optimal usage window
  if (results.recommendation !== 'PAUSE_NOW' && remaining > 0) {
    const safeUsage = remaining * 0.8;
    const safeMinutes = safeUsage / consumptionRate;
    results.suggestedWindow = {
      maxTokens: Math.round(safeUsage),
      maxMinutes: Math.round(safeMinutes),
      message: `Safe to use ~${Math.round(safeUsage)} tokens over ${Math.round(safeMinutes)} minutes`
    };
  }

  return results;
}
```

### 2. Memory Entry Deduplication (Gem 4)
```javascript
function deduplicateMemoryEntries(memoryPath, opts = {}) {
  const results = { analyzed: 0, duplicates: [], merged: [], summary: { found: 0, merged: 0, kept: 0 } };

  // Load memory file
  let memory;
  try {
    const content = readFile(memoryPath);
    memory = JSON.parse(content);
  } catch (e) {
    results.error = 'PARSE_FAIL';
    return results;
  }

  if (!memory.memory_bank || !Array.isArray(memory.memory_bank)) {
    results.error = 'INVALID_FORMAT';
    return results;
  }

  const entries = memory.memory_bank;
  results.analyzed = entries.length;

  // Group by dedup key
  const windowMinutes = opts.windowMinutes || 60;
  const groups = new Map();

  for (const entry of entries) {
    const key = `${entry.agent || 'unknown'}|${entry.scope || 'unknown'}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }

  // Find duplicates within time window
  const toMerge = [];

  for (const [key, group] of groups) {
    if (group.length < 2) continue;

    // Sort by timestamp
    group.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    for (let i = 0; i < group.length - 1; i++) {
      const current = group[i];
      const next = group[i + 1];

      const currentTime = new Date(current.timestamp).getTime();
      const nextTime = new Date(next.timestamp).getTime();
      const diffMinutes = (nextTime - currentTime) / 60000;

      if (diffMinutes <= windowMinutes) {
        const isDuplicate = current.scope === next.scope &&
          current.agent === next.agent &&
          (current.status === next.status || !next.status);

        if (isDuplicate) {
          results.duplicates.push({
            older: { id: current.id, timestamp: current.timestamp },
            newer: { id: next.id, timestamp: next.timestamp },
            key, diffMinutes: Math.round(diffMinutes)
          });
          toMerge.push({ keep: next, remove: current });
        }
      }
    }
  }

  results.summary.found = results.duplicates.length;

  // Perform merge if requested
  if (opts.merge && toMerge.length > 0) {
    const idsToRemove = new Set(toMerge.map(m => m.remove.id));
    const mergedEntries = entries.filter(e => !idsToRemove.has(e.id));

    memory.memory_bank = mergedEntries;

    // Update metadata
    if (memory.metadata) {
      memory.metadata.last_dedup = new Date().toISOString();
      memory.metadata.entries_removed = idsToRemove.size;
    }

    // Write back if not dry run
    if (!opts.dryRun) {
      try {
        writeFile(memoryPath, JSON.stringify(memory, null, 2));
        results.merged = toMerge.map(m => ({ kept: m.keep.id, removed: m.remove.id }));
        results.summary.merged = toMerge.length;
        results.summary.kept = mergedEntries.length;
      } catch (e) {
        results.error = 'WRITE_FAIL';
        results.errorDetail = e.message;
      }
    } else {
      results.dryRun = true;
      results.wouldMerge = toMerge.map(m => ({ kept: m.keep.id, removed: m.remove.id }));
    }
  }

  results.recommendation = results.summary.found > 10 ? 'DEDUPLICATION_RECOMMENDED' : results.summary.found > 0 ? 'DEDUPLICATION_AVAILABLE' : 'NO_DUPLICATES';
  return results;
}

function readFile(path) {
  const fs = require('fs');
  return fs.readFileSync(path, 'utf8');
}

function writeFile(path, content) {
  const fs = require('fs');
  fs.writeFileSync(path, content, 'utf8');
}
```

---

## Usage
```bash
/skill:mais-ops-tools --tool=predictQuotaExhaustion --data=quota.json
/skill:mais-ops-tools --tool=deduplicateMemoryEntries --path=.claude/Memory/agentMemory.json --merge
/skill:mais-ops-tools --tool=deduplicateMemoryEntries --path=.claude/Memory/agentMemory.json --dryRun
```

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*mais-ops-tools v1.0 | MAIS+ Framework | 2 Ops Tools*
