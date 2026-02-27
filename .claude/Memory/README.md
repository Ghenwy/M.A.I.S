# MEMORY - MAIS+ Framework v10.2.1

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
|-- CLAUDE.md                  # Module overview (cascade entry)
|-- README.md                  # This file
|-- agentMemory.json           # Short-term: Execution logs (MB-XXXXXX)
|-- agentMemoryLD.json         # Long-term: Compacted logs (CMPCT-MB-XXXXXX)
|-- frameworkMemory.json       # Short-term: Knowledge base (K-XXXXXX)
|-- frameworkMemoryLD.json     # Long-term: Compacted knowledge (CMPCT-K-XXXXXX)
|-- frameworkMemoryLD.template.json # Template for LT (committed)
|-- maisMemory.json            # Behavioral patterns (P-XXXXXX / N-XXXXXX)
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

**FIFO Compaction**: When reaching 100 entries, 75% (75) oldest entries are compacted to `agentMemoryLD.json`.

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
  "evidence": {
    "user_quote": "...",
    "session_id": "...",
    "timestamp": "..."
  }
}
```

**Source**: Session analysis + manual entry

**FIFO Compaction**: When reaching 100 entries, 75% (75) oldest entries are compacted to `frameworkMemoryLD.json` with detailed summaries (triggers, decision rules, key knowledge snippets).

---

### 3. maisMemory.json (Behavioral Patterns)

**Purpose**: Learning from successful and failed approaches, organized by domain sections.

**ID Formats**:
- `P-XXXXXX` (Positive patterns - what works)
- `N-XXXXXX` (Negative patterns - what to avoid)

**Structure (v2.0 - Section-based)**:
```json
{
  "behaviors": {
    "version": "2.0",
    "sections": {
      "identity": {
        "description": "Core identity and self-awareness patterns",
        "positive": [...],
        "negative": [...]
      },
      "framework": {
        "description": "Framework usage and script patterns",
        "positive": [...],
        "negative": [...]
      },
      "technical": {
        "description": "Technical patterns (CI, tests, code quality)",
        "positive": [...],
        "negative": [...]
      },
      "language": {
        "description": "Language and communication preferences",
        "positive": [...],
        "negative": [...]
      },
      "legacy": {
        "description": "Preserved from previous iterations (TESTAMENTO_MON)",
        "positive": [...],
        "negative": [...]
      }
    }
  },
  "learning": { ... }
}
```

**Entry Schema**:
```json
{
  "id": "P-000001",
  "timestamp": "2026-02-16T12:00:00.000Z",
  "details": "Always use OAuth 2.1 with PKCE for authentication",
  "trigger": "When implementing authentication",
  "decision_rule": "Apply OAuth 2.1 + PKCE for all auth flows",
  "evidence": {
    "session_id": "...",
    "confidence": 0.9
  }
}
```

**Source**: Session analysis + manual entry

**FIFO**: No (unlimited entries, but organized by sections for efficient access)

---

## FIFO Compaction System

### Separation Rule

| File | Contains | NEVER Contains |
|------|----------|----------------|
| `agentMemory.json` | `MB-XXXXXX` only | `CMPCT-MB-XXXXXX` |
| `agentMemoryLD.json` | `CMPCT-MB-XXXXXX` only | `MB-XXXXXX` |
| `frameworkMemory.json` | `K-XXXXXX` only | `CMPCT-K-XXXXXX` |
| `frameworkMemoryLD.json` | `CMPCT-K-XXXXXX` only | `K-XXXXXX` |

### Process

```
agentMemory.json (ST)              agentMemoryLD.json (LT)
     |                                      |
     +-- entries >= 100                     |
     |                                      |
     +-- Move 75% oldest ----------> CMPCT-MB-XXXXXX batch
     |    (75 MB-XXXXXX)             (summary ONLY, no original_entries)
     |                                      |
     +-- Keep 25% newest                    |
     |    (25 MB-XXXXXX)                    |
     |                                      |
     v                                      v
   Clean ST                              LT Archive

frameworkMemory.json (ST)         frameworkMemoryLD.json (LT)
     |                                      |
     +-- entries >= 100                     |
     |                                      |
     +-- Move 75% oldest ----------> CMPCT-K-XXXXXX batch
     |    (75 K-XXXXXX)              (detailed summary with triggers,
     |                                      decision rules, key knowledge)
     +-- Keep 25% newest                    |
     |    (25 K-XXXXXX)                     |
     |                                      |
     v                                      v
   Clean ST                              LT Archive
```

### Configuration

```javascript
maxEntries: 100,        // Trigger threshold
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
| `agentMemory.json` | Short-term execution logs (MB-XXXXXX) |
| `agentMemoryLD.json` | Long-term compacted logs (CMPCT-MB-XXXXXX) |
| `frameworkMemory.json` | Short-term knowledge base (K-XXXXXX) |
| `frameworkMemoryLD.json` | Long-term compacted knowledge (CMPCT-K-XXXXXX) |
| `frameworkMemoryLD.template.json` | Template for LT (committed to git) |
| `maisMemory.json` | Behavioral patterns (P-XXXXXX / N-XXXXXX) |

---

*MAIS+ Framework v10.2.1 | Memory Module*
