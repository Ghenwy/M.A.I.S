# MEMORY - MAIS+ Framework v10.3.2

Three local memory files: what agents did, what the project knows, and how to behave.

---

## Purpose

- **agentMemory**: activity log of finished subagents (`MB-XXXXXX`).
- **frameworkMemory**: knowledge lessons: decisions, solutions, facts to remember (`K-XXXXXX`).
- **maisMemory**: behaviour lessons: what to repeat (`P-XXXXXX`) and what to avoid (`N-XXXXXX`).

The JSON files are local data and ignored by git. Only the `*.template.json` files are versioned.
The model does not read them whole: it gets a short digest at start and searches for the rest.

---

## Structure

```
.claude/Memory/
|-- CLAUDE.md                       # Module overview (cascade entry)
|-- README.md                       # This file
|-- agentMemory.json                # Activity log (MB-XXXXXX)
|-- agentMemoryLD.json              # Archive: summary batches (CMPCT-MB-XXXXXX)
|-- frameworkMemory.json            # Knowledge lessons (K-XXXXXX)
|-- frameworkMemoryLD.json          # Archive: knowledge lessons moved whole (K-XXXXXX)
|-- maisMemory.json                 # Behaviour lessons (P-XXXXXX / N-XXXXXX) by section
|-- maisMemoryLD.json               # Archive: behaviour lessons moved whole
`-- *.template.json                 # Empty starting files (versioned)
```

---

## Lessons

A lesson in frameworkMemory or maisMemory is a **trigger** (when it applies) and a
**decision rule** (what to do):

```json
{
  "id": "K-000001",
  "timestamp": "2026-02-16T12:00:00.000Z",
  "trigger": "logging in core scripts",
  "decision_rule": "Never use console.log in core; use the pino logger",
  "details": "User correction while fixing the stdout contract",
  "evidence": { "user_quote": "", "session_id": "", "timestamp": "..." }
}
```

The writer enforces:
- trigger of 3+ characters, decision rule of 15+ characters, and the rule is not the trigger;
- a rule that reads as narration (`Let me...`, `Summary:`) is rejected;
- `details` is optional and cut to 200 characters;
- the same trigger and rule (case, spacing and final punctuation ignored) already stored,
  live or archived, is a **duplicate**: nothing is written and the existing id comes back.

### maisMemory sections

Patterns live in `behaviors.sections.<section>.{positive,negative}`. Sections: `identity`,
`framework`, `technical` (default), `language`, `legacy`. A file with the old flat
`behaviors.positive` / `behaviors.negative` arrays is still read; its patterns move to `technical`
the next time the file is written.

---

## agentMemory entries

Written by the `SubagentStop` hook, one per finished subagent:

```json
{
  "id": "MB-000001",
  "timestamp": "2026-02-16T12:00:00.000Z",
  "agent": "mais_backend",
  "scope": "added-the-health-endpoint-and-its-test.",
  "metrics": { "status": "completed", "agent_type": "mais_backend", "agent_id": "..." },
  "notes": "First 400 characters of the subagent's closing message",
  "entry_hash": "...",
  "content_hash": "..."
}
```

A second call for the same `agent_id` is skipped.

---

## Archives

| File | Past | Moves | To |
|------|------|-------|----|
| `agentMemory.json` | 30 entries | the oldest 60% as one summary batch `CMPCT-MB-XXXXXX` (no original entries) | `agentMemoryLD.json` |
| `frameworkMemory.json` | 30 entries | the oldest 60%, whole | `frameworkMemoryLD.json` |
| `maisMemory.json` | 60 patterns (all sections) | the oldest, whole, never from `identity` or `language` | `maisMemoryLD.json` |

Batch ids continue from the last one in the archive. Search reads the archives too and marks those
results `archived: true`.

```javascript
// .claude/core/scripts/operativa/memory-utils.js (CONFIG)
maxEntries: 30,         // agentMemory / frameworkMemory
compactRatio: 0.6,      // share of the oldest that is archived
maisMaxPatterns: 60,    // maisMemory
```

---

## Commands

```bash
# Activity log
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "<metrics>" "<refs>" "<notes>"

# Knowledge lesson
node .claude/core/scripts/operativa/memory-bank-writer.js --framework "" "<trigger>" "<decision_rule>" "" "<details>"

# Behaviour lesson
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type positive|negative [--section <s>] "" "<trigger>" "<decision_rule>" "" "<details>"

# Search (live files and archives)
node .claude/core/scripts/context/tfidf-search.js "<query>" [--type=agent|framework|mais]

# Health
node .claude/core/scripts/preflight/memory-check.js
node .claude/core/scripts/preflight/mws.js --status
```

The writer prints one JSON line: `status` is `written`, `duplicate`, `rejected` or `error`.
Exit 0 for written and duplicate, exit 1 for rejected and error. `FRAMEWORK_ROOT` points it at
another tree (tests use a temporary one).

The `mais_memory_write` MCP tool uses the same writer (`content` is the rule; `trigger`, `context`).

---

## Hook Integration

```
SessionStart / SubagentStart
     |
     +--> core/context/cascade-hook.js
          prints hookSpecificOutput.additionalContext with:
          - the Cascade read list
          - a bounded memory digest (core/context/memory-digest.js):
            identity/language patterns, newest "avoid" and "repeat"
            patterns, newest framework knowledge, as "trigger -> rule"

SubagentStop
     |
     +--> notifications/notification-hook.js subagent-stop
          adds one activity row to agentMemory.json through the shared writer

SessionEnd
     |
     +--> context/tfidf-search.js --index
          rebuilds the search index (live files and *LD.json archives)
```

No hook writes lessons. Lessons are saved on purpose, with `/mais-learn` or the writer CLI.

`SessionStart` and `SubagentStart` do not support `prompt` hooks in Claude Code; context can only
be added by a command hook through `hookSpecificOutput.additionalContext`. `mais-start` removes
hooks from older installs that point to retired framework scripts.

---

## Session Analyzer

`core/scripts/operativa/session-analyzer.js [session.jsonl] [output file or directory]` proposes
candidate lessons from a Claude Code session. Without a path it takes the newest session in
`~/.claude/projects/<slug>/` (`<slug>` = the project path with every non-alphanumeric character
as `-`). It reads user and assistant text, and tool output only when the tool call failed. It
prints one JSON line with `output_path` and `stats`.

Findings are keyword matches with a confidence score, not lessons: `/mais-learn` reads them and
writes only what changes future work.

| Type | Category | Example words |
|------|----------|---------------|
| Knowledge | architectural_decision | "decidimos", "we will use" |
| Knowledge | solution_discovered | "fixed", "root cause" |
| Positive | user_approval | "perfecto", "thanks" |
| Negative | error_occurred | "error", "failed" |
| Negative | user_correction | "no es eso", "actually" |

---

*MAIS+ Framework v10.3.2 | Memory Module*
