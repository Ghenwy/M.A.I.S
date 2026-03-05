# MEMORY - MAIS+ Framework v10.3.2

Three-tier memory system for learning and context persistence.

---

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | THIS FILE |
| Skills | `.claude/skills/CLAUDE.md` |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Memory Files

| File | Purpose | Structure |
|------|---------|-----------|
| frameworkMemory.json | Knowledge | `knowledge_base.entries[]` |
| maisMemory.json | Behaviors | `behaviors.positive/negative[]` |
| agentMemory.json | Logs | `memory_bank.entries[]` |

---

## Entry Schema

```json
// frameworkMemory: K-XXXXXX, timestamp, details, trigger, decision_rule
// maisMemory: P/N-XXXXXX, pattern, result, confidence
// agentMemory: MB-XXXXXX, agent, scope, metrics.status, notes
```

---

## Commands

```bash
# Write to memory
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "status:ok" "<refs>" "<notes>"

# Health check
node .claude/core/scripts/preflight/memory-check.js
node .claude/core/scripts/preflight/mws.js --status
```

---
*MAIS+ Framework v10.3.2 | Memory Module*
