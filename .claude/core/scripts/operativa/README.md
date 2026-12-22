# Operativa Scripts - MAIS+ Framework

Runtime operational scripts for the MAIS+ Framework memory system.

## Scripts

### memory-bank-writer.js

Writes entries to the three-tier memory system using templates.

**Status:**
- `agentMemory`: **OPERATIONAL** (activity log, compacted)
- `frameworkMemory`: **OPERATIONAL** (knowledge base)
- `maisMemory`: **OPERATIONAL** (behavior patterns)

**Usage:**
```bash
# Agent Memory (default)
node .claude/core/scripts/operativa/memory-bank-writer.js <agent> <scope> <metrics> <refs> <notes>

# Framework Memory (knowledge)
node .claude/core/scripts/operativa/memory-bank-writer.js --framework "" "<trigger>" "<decision_rule>" "<refs>" "<details>"

# MAIS Memory (behavior patterns)
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type positive|negative "" "<trigger>" "<decision_rule>" "<refs>" "<details>"
```

**Parameters:**
| Param | Description | Example |
|-------|-------------|---------|
| agent | Agent identifier | `mais_styles` |
| scope | Context path | `ui/audit` |
| metrics | Key:value pairs | `status:ok,severity:info` |
| refs | Artifact paths | `report.yaml,evidence.json` |
| notes | Summary | `Audit completed` |

**Environment Variables:**
- `AGENT_NAME` - Override agent detection
- `MEMORY_BANK_LAST_N` - Duplicate check window (default: 200)
- `FRAMEWORK_ROOT` - Override framework root

**Hook Integration:**
- `SubagentStop`: `notification-hook.js` logs the finished subagent in agentMemory through `writeAgentMemory`
- Lessons (framework, mais) are written on purpose, with `/mais-learn` or this CLI; no hook writes them

---

### session-analyzer.js

Parses a Claude Code session JSONL with keyword heuristics and proposes candidate lessons.

**Usage:**
```bash
node .claude/core/scripts/operativa/session-analyzer.js [session_jsonl_path] [output_file_or_dir]
```

Without a path it takes the newest session in `~/.claude/projects/<slug>/` (`<slug>` = project
path with every non-alphanumeric character as `-`). It reads user and assistant text, and tool
output only when the tool call failed. Stdout is one JSON line (`status`, `output_path`, `stats`).

**Output:**
JSON file with categorized findings:
- `knowledge`: Architectural decisions, patterns, solutions
- `positive`: Successful approaches, user approvals
- `negative`: Errors, corrections, failed approaches

**Heuristic Categories:**

| Type | Category | Patterns Detected |
|------|----------|-------------------|
| Knowledge | architectural_decision | "we will use", "approach is", architecture decisions |
| Knowledge | solution_discovered | "fixed", "solved", "root cause" |
| Knowledge | pattern_discovered | "pattern:", "best practice", "always/never" |
| Positive | user_approval | "perfect", "good", "thanks", "proceed" |
| Positive | successful_implementation | "success", "completed", "tests passed" |
| Positive | elegant_solution | "elegant", "clean", "optimized" |
| Negative | error_occurred | "error", "failed", "cannot", "invalid" |
| Negative | user_correction | "no", "wrong", "actually", "not quite" |
| Negative | retry_attempt | "retry", "trying again", "still failing" |

---

## Compaction

Each tier keeps a short live file and a long-term archive (`*LD.json`). Nothing is summarised away:
the TF-IDF search (`context/tfidf-search.js`) and `mais_memory_search` read both, and mark archived
results with `archived`.

| Tier | Trigger | What moves to the archive |
|------|---------|---------------------------|
| `agentMemory.json` | 30 entries | oldest 60% as one `CMPCT-MB-NNNNNN` batch summary in `agentMemoryLD.json` (activity log, not lessons) |
| `frameworkMemory.json` | 30 entries | oldest 60% as whole entries (same `K-` id, plus `archived_at`) in `frameworkMemoryLD.json` |
| `maisMemory.json` | 60 patterns | oldest patterns outside `identity` and `language`, whole, in `maisMemoryLD.json` |

Batch ids grow (`CMPCT-MB-000001`, `000002`, ...). Live and archived `K-`/`P-`/`N-` ids never collide.
Older archives may still hold `CMPCT-K-` summaries from before 2026-12; they stay searchable.

## Lessons and duplicates

A framework or mais entry is a lesson: `trigger` (when it applies, 3+ characters) and `decision_rule`
(what to do, 15+ characters, not equal to the trigger). `details` is optional context, cut to 200
characters. The writer rejects a lesson without both (exit 1, `status: rejected`).

Two lessons are the same when trigger and rule match after lowercasing, collapsing spaces and dropping
trailing punctuation. A repeat, live or archived, returns `status: duplicate` with the id that holds it.

### Configuration
```javascript
// In memory-utils.js (CONFIG)
maxEntries: 30,               // agent and framework: compact when reached
compactRatio: 0.6,            // move the oldest 60% to the *LD.json archive
maisMaxPatterns: 60,          // maisMemory: archive the oldest past this
minTriggerLength: 3,          // a lesson needs a trigger (when)...
minRuleLength: 15,            // ...and a rule (what to do)
maxDetailsLength: 200         // optional context, cut to this length
```

---

## Memory Types

### agentMemory (MB-XXXXXX)
Activity log: agent, scope, metrics, refs and notes. 30 live entries, older ones archived as batches.

### frameworkMemory (K-XXXXXX)
Project knowledge as lessons (trigger + decision_rule). 30 live entries, older ones archived whole.

### maisMemory (P-XXXXXX / N-XXXXXX)
Behaviour lessons: P for what worked, N for a mistake to avoid, grouped in sections
(identity, framework, technical, language, legacy). 60 live patterns, older ones archived whole.

---

## Hook Integration Flow

```
SubagentStop
     |
     +--> notifications/notification-hook.js subagent-stop
          writeAgentMemory(): one activity row in agentMemory.json

/mais-learn (on purpose)
     |
     +--> session-analyzer.js  (optional: proposes findings from the session JSONL)
     +--> the model picks the real lessons (trigger + rule)
     +--> memory-bank-writer.js --framework | --mais
```

---

*MAIS+ Framework - Memory Bank Writer v2.2.0 - Session Analyzer v1.0.0*
