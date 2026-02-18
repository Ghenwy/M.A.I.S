# MEMORY - MAIS+ Framework v10.0.0

Three-tier memory system for learning, context persistence, and behavioral patterns.

---

## Purpose

The Memory system provides persistent storage for:
- **Agent execution logs** (what agents did)
- **Framework knowledge** (architectural decisions, patterns)
- **Behavioral patterns** (what works, what does not)

Memory is read at the **same level** as rules.md and CLAUDE.md for all agents.

---

## Structure

```
.claude/Memory/
|-- CLAUDE.md              # Module overview (cascade entry)
|-- README.md              # This file
|-- agentMemory.json       # Short-term: Execution logs (MB-XXXXXX)
|-- agentMemoryLD.json     # Long-term: Compacted logs (CMPCT-MB-XXXXXX)
|-- frameworkMemory.json   # Knowledge base (K-XXXXXX)
|-- maisMemory.json        # Behavioral patterns (P-XXXXXX / N-XXXXXX)
```

---

## Three-Tier Memory

### 1. agentMemory.json (Short-Term)

**Purpose**: Execution logs with metrics, refs, and notes.

**ID Format**: `MB-XXXXXX`

**Entry Schema**:
```json
{
  "id": "MB-000001",
  "timestamp": "2026-02-16T12:00:00.000Z",
  "agent": "mais_master_orchestrator",
  "scope": "orchestration/task",
  "metrics": {
    "status": "ok",
    "severity": "info"
  },
  "refs": ["report.yaml", "evidence.json"],
  "refs_missing": false,
  "notes": "Task completed successfully",
  "entry_hash": "...",
  "content_hash": "..."
}
```

**FIFO Compaction**: When reaching 200 entries, 75% (150) oldest entries are compacted to `agentMemoryLD.json`.

---

### 2. frameworkMemory.json (Knowledge Base)

**Purpose**: Architectural decisions, patterns, and solutions.

**ID Format**: `K-XXXXXX`

**Entry Schema**:
```json
{
  "id": "K-000001",
  "timestamp": "2026-02-16T12:00:00.000Z",
  "details": "Use CQRS pattern for read-heavy systems",
  "trigger": "When designing systems with >10:1 read/write ratio",
  "decision_rule": "Apply CQRS with separate read/write models",
  "refs": ["architecture-decision.md"],
  "confidence": 0.85
}
```

**Source**: Session analysis + manual entry

**FIFO**: No (unlimited entries)

---

### 3. maisMemory.json (Behavioral Patterns)

**Purpose**: Learning from successful and failed approaches.

**ID Formats**:
- `P-XXXXXX` (Positive patterns - what works)
- `N-XXXXXX` (Negative patterns - what to avoid)

**Entry Schema**:
```json
{
  "id": "P-000001",
  "timestamp": "2026-02-16T12:00:00.000Z",
  "type": "positive",
  "trigger": "When implementing authentication",
  "pattern": "Always use OAuth 2.1 with PKCE",
  "result": "Secure, compliant authentication",
  "confidence": 0.9,
  "refs": ["auth-implementation.md"]
}
```

**Source**: Session analysis

**FIFO**: No (unlimited entries)

---

## FIFO Compaction System

### Separation Rule

| File | Contains | NEVER Contains |
|------|----------|----------------|
| `agentMemory.json` | `MB-XXXXXX` only | `CMPCT-MB-XXXXXX` |
| `agentMemoryLD.json` | `CMPCT-MB-XXXXXX` only | `MB-XXXXXX` |

### Process

```
agentMemory.json (ST)              agentMemoryLD.json (LT)
     |                                      |
     +-- entries >= 200                     |
     |                                      |
     +-- Move 75% oldest ----------> CMPCT-MB-XXXXXX batch
     |    (150 MB-XXXXXX)            (with original_entries)
     |                                      |
     +-- Keep 25% newest                    |
     |    (50 MB-XXXXXX)                    |
     |                                      |
     v                                      v
   Clean ST                              LT Archive
```

### Configuration

```javascript
maxEntries: 200,        // Trigger threshold
compactRatio: 0.75,     // Compact 75% of oldest
```

---

## Commands

### Write to Memory

```bash
# Agent Memory (default)
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "<metrics>" "<refs>" "<notes>"

# Framework Memory (knowledge)
node .claude/core/scripts/operativa/memory-bank-writer.js --framework "" "<trigger>" "<decision_rule>" "<refs>" "<details>"

# MAIS Memory (behavior patterns)
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type positive|negative "" "<trigger>" "<pattern>" "<refs>" "<details>"
```

### Parameters

| Param | Description | Example |
|-------|-------------|---------|
| agent | Agent identifier | `mais_master_orchestrator` |
| scope | Context path | `orchestration/task` |
| metrics | Key:value pairs | `status:ok,severity:info` |
| refs | Artifact paths | `report.yaml,evidence.json` |
| notes | Summary | `Task completed successfully` |

### Health Check

```bash
node .claude/core/scripts/preflight/memory-check.js
node .claude/core/scripts/preflight/mws.js --status
```

---

## Hook Integration

```
SubagentStop
     |
     +--> memory-bank-writer.js (agentMemory)
     |    writes execution log
     |
     v
agentMemory.json

TaskCompleted
     |
     +--> session-analyzer.js
     |    parses JSONL with heuristics
     |    outputs categorized findings
     |
     +--> Model reviews findings
     |    decides categorization
     |
     +--> memory-bank-writer.js
          writes frameworkMemory / maisMemory
```

---

## Self-Correction Memory Integration (RESEARCH-06)

The executor maintains its own memory for self-correction learning:

```
executor_memory.json
     |
     +-- failure_patterns[]      --> Error patterns with known fixes
     +-- session_history[]       --> Last 100 session summaries
     +-- learning_stats          --> Patterns learned/promoted
     +-- escalation_history[]    --> Manual intervention cases
     |
     +-- (every 10 sessions)
     |
     v
maisMemory.json
     |
     +-- learning.self_correction.positive_patterns[]
     +-- learning.self_correction.negative_patterns[]
```

**Sync Scripts**:
- `pattern-extractor.js` - Extracts patterns from sessions
- `memory-sync.js` - Syncs executor_memory to maisMemory

**Hook Integration**:
- **PreCompact**: `pattern-extractor.js --from-session` + `memory-sync.js --auto`
- **SessionEnd**: `scheduled-metrics.js` + `scheduled-metrics.js --alert`

---

## Session Analyzer

**Script**: `core/scripts/operativa/session-analyzer.js`

**Purpose**: Parse session JSONL files with heuristic categorization.

**Heuristic Categories**:

| Type | Category | Patterns |
|------|----------|----------|
| Knowledge | architectural_decision | "we will use", "approach is" |
| Knowledge | solution_discovered | "fixed", "solved", "root cause" |
| Knowledge | pattern_discovered | "pattern:", "best practice" |
| Positive | user_approval | "perfect", "good", "thanks" |
| Positive | successful_implementation | "success", "completed", "tests passed" |
| Positive | elegant_solution | "elegant", "clean", "optimized" |
| Negative | error_occurred | "error", "failed", "cannot" |
| Negative | user_correction | "no", "wrong", "actually" |
| Negative | retry_attempt | "retry", "trying again" |

---

## TOON Optimization

MAIS+ uses TOON format for token-efficient context loading.

```
TOON_PATTERN: Prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json
```

**Savings**: 30-60% tokens per file.

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `agents/` | Agents read memory at startup, write on completion |
| `commands/` | Commands log execution via memory-bank-writer |
| `core/scripts/` | Scripts handle memory operations |
| `core/preflight/` | Preflight checks memory health |

---

## Key Files

| File | Purpose |
|------|---------|
| `agentMemory.json` | Short-term execution logs |
| `frameworkMemory.json` | Knowledge base |
| `maisMemory.json` | Behavioral patterns |
| `agentMemoryLD.json` | Long-term compacted logs |

---

*MAIS+ Framework v10.0.0 | Memory Module*
