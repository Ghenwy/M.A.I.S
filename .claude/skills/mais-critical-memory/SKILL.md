---
name: mais-critical-memory
description: |
  Critical memory vault for MAIS+ projects. Stores and retrieves the highest-priority
  corrections, methodologies, and operational patterns using a node/subnode hierarchy.
  LLM-driven: Claude decides importance and relevance -- no keyword heuristics.

  INVOKE TO SAVE (immediately, without asking) when ANY of these occur:
  - A mistake was made that must never repeat (correction)
  - A methodology changes how ALL future similar work is done
  - A dangerous anti-pattern or footgun is discovered
  - A critical project rule or constraint is learned
  - User says (ES): "recuerda esto", "critico", "importante", "guarda esto",
    "no vuelvas a hacer", "memoria critica", "patron importante", "correccion critica",
    "anota esto", "no lo olvides", "esto es clave", "siempre hay que hacer"
  - User says (EN): "remember this", "critical", "never do this", "save this",
    "important pattern", "key correction", "always do", "never forget", "critical rule"

  INVOKE TO RECALL (proactively) when: starting any non-trivial implementation, fix,
  or architectural decision -- read the index first, then load matching nodes before acting.

  Workspace: .claude/skills/mais-critical-memory/workspace/
  Do NOT use for: ephemeral session notes, things already in CLAUDE.md or rules/*.md,
  preferences already in auto-memory (MEMORY.md).
---

# mais-critical-memory v1.0

Critical memory vault. Node/subnode hierarchy. LLM decides what matters.

---

## Workspace Layout

```
workspace/
  index.json          <- compact node registry (always read first)
  nodes/
    N{ID}-{slug}.md   <- one file per node (read on demand)
```

---

## index.json Schema

```json
{
  "version": "1.0",
  "updated": "YYYY-MM-DD",
  "nodes": [
    {
      "id": "N001",
      "title": "Short node title (8 words max)",
      "domain": "agents | git | security | architecture | frontend | backend | skills | ops",
      "priority": "P0 | P1 | P2",
      "keywords": ["word1", "word2", "word3"],
      "subnodes": ["Subnode title A", "Subnode title B"],
      "file": "nodes/N001-slug.md",
      "updated": "YYYY-MM-DD"
    }
  ]
}
```

Index discipline: max 20 nodes total. Prune P2 nodes older than 90 days when limit is reached.
P0 = never prune. P1 = prune only if explicitly superseded.

---

## Node File Schema

```markdown
# N{ID}: {Title}
Domain: {domain} | Priority: {P0|P1|P2} | Updated: {date}

## Context
One sentence: what this node prevents or enables.

## {Subnode A title}
Minimal. Correct. Actionable. Evidence if available.

## {Subnode B title}
...
```

Node discipline: max 100 LOC per file. Subnodes: 2-6 per node. No prose padding.

---

## SAVE Mode

**Criticality threshold** -- save only if ANY of these apply:
- Relearning this would cost >30 min or has caused a real mistake
- Changes how ALL future similar work in this domain is done
- Represents a dangerous anti-pattern with real consequences
- User explicitly marks as critical

**Workflow:**
1. Read `workspace/index.json` (create if missing: `{"version":"1.0","updated":"<today>","nodes":[]}`)
2. Evaluate criticality. If below threshold: declare `[MEM-BELOW-THRESHOLD]` and stop.
3. Find matching node by domain (broad grouping, not per-topic). Create new node if none fits.
4. Write or update `workspace/nodes/N{ID}-{slug}.md` following the schema.
5. Update `index.json`: add/update entry, bump `updated` field.
6. Confirm: `[SAVED] N{ID}: {title} > {subnode} -- {file}`

---

## RECALL Mode

**Workflow:**
1. Read `workspace/index.json`. If missing or empty: declare `[MEM-NO-NODES]` and proceed.
2. Evaluate relevance: which nodes match the current task domain and keywords? (LLM judgment)
3. Load matching node files (max 3 per recall to stay context-efficient).
4. Surface relevant findings before acting: `[RECALL] N{ID}: {title} -- {one-line finding}`
5. Apply recalled knowledge. Proceed.

If no match: declare `[MEM-NO-MATCH]` and proceed normally.

---

## Quality Gates

- [ ] index.json is valid JSON before every write
- [ ] Node files follow schema (no missing headers, no TODO/TBD)
- [ ] No duplication with CLAUDE.md, rules/*.md, or MEMORY.md
- [ ] Index stays at <=20 nodes (prune P2 if needed before adding)

---

## Error Codes

| Code | Description | Action |
|------|-------------|--------|
| `MEM-WRITE-FAIL` | Cannot write to workspace/ | Check path and permissions |
| `MEM-INDEX-CORRUPT` | index.json is invalid JSON | Read raw, repair schema, rewrite |
| `MEM-BELOW-THRESHOLD` | Content not critical enough to save | Declare and stop, do not save |
| `MEM-NO-NODES` | Index empty or missing | Proceed without recall |
| `MEM-NO-MATCH` | No relevant nodes for current task | Proceed without recall |

---

*mais-critical-memory v1.0 | MAIS+ Framework | Production*
