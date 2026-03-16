---
name: mais-critical-memory
description: |
  Critical memory vault for MAIS+ projects. Stores and retrieves the highest-priority
  corrections, methodologies, and operational patterns using a node/subnode hierarchy.
  LLM-driven: Claude decides importance and relevance -- no keyword heuristics.

  SAVE (invoke immediately, without asking) when any of these occur:
  - A mistake was made that must never repeat (permanent correction)
  - A methodology changes how ALL future similar work is done
  - A dangerous anti-pattern or hard constraint is discovered
  - User says (ES): "no vuelvas a hacer eso", "guarda esto para siempre", "memoria critica",
    "correccion critica", "regla permanente", "anota esto", "metodologia clave",
    "nunca hacer esto", "patron que no debo olvidar", "esto debe quedar guardado",
    "apunta esto bien", "esto no se puede olvidar", "leccion aprendida", "regla de oro",
    "trampa a evitar", "para la proxima vez recuerda", "esto rompe todo", "error que se repite",
    "asi se hace siempre", "constraint critico", "forma correcta de hacer esto",
    "guarda este patron", "warning permanente", "que no se te olvide nunca"
  - User says (EN): "save this permanently", "critical correction", "never do this again",
    "permanent rule", "key methodology", "must not forget", "save this pattern",
    "critical finding to keep", "always do this this way", "note this permanently",
    "lesson learned", "golden rule", "this is a footgun", "make note of this",
    "always remember this", "this breaks everything", "critical trap", "store this pattern",
    "for future reference always", "never forget this", "log this as a rule",
    "this is how we always do it", "important constraint", "avoid this at all costs"

  RECALL (invoke proactively): at session start to surface relevant critical knowledge,
  and before any non-trivial implementation, fix, agent dispatch, or architectural decision.
  Dispatched subagents: read the index before starting domain work.

  Workspace: .claude/skills/mais-critical-memory/workspace/
  Not for: ephemeral notes, things already in CLAUDE.md, rules/*.md, or MEMORY.md.
---

# mais-critical-memory v1.1

Critical memory vault. Node/subnode hierarchy. LLM decides what matters and what matches.

---

## IA-First Contract

**Inputs**: mode (SAVE | RECALL) + content (info to save, or current task description for RECALL)
**Outputs**:
- SAVE: `[SAVED] N{ID}: {title} > {subnode} -- {file}` or `[MEM-BELOW-THRESHOLD]`
- RECALL: `[RECALL] N{ID}: {title} -- {one-line finding}` (0-3 per call) or `[MEM-NO-MATCH]`

**Constraints**: max 3 nodes loaded per RECALL | index max 20 nodes | node files max 100 LOC

**Quality Gates**:
- [ ] index.json valid JSON before every write
- [ ] No duplication with CLAUDE.md, rules/*.md, MEMORY.md
- [ ] Node follows schema: Context section + 2-6 named subnodes

---

## Workspace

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
      "title": "Short node title",
      "domain": "agents",
      "priority": "P0",
      "keywords": ["word1", "word2", "word3"],
      "subnodes": ["Subnode A title", "Subnode B title"],
      "file": "nodes/N001-short-title.md",
      "updated": "YYYY-MM-DD"
    }
  ]
}
```

`domain`: single string — `agents | git | security | architecture | frontend | backend | skills | ops | qa`
`id`: `"N" + String(nodes.length + 1).padStart(3, "0")` — sequential, zero-padded
`slug`: title lowercased, spaces to hyphens, max 4 words (e.g., `agent-frontmatter-rules`)

---

## Node File Schema

```markdown
# N{ID}: {Title}
Domain: {domain} | Priority: {P0|P1|P2} | Updated: {date}

## Context
One sentence: what this node prevents or enables.

## {Subnode A title}
Minimal. Correct. Actionable.

## {Subnode B title}
...
```

Node discipline: max 100 LOC. Subnodes: 2-6 per node. No prose padding.

---

## SAVE Mode

**Criticality threshold** -- save only if ANY of these apply:
- Relearning would cost >30 min or has caused a real mistake
- Changes how ALL future similar work in this domain is done
- Dangerous anti-pattern with real consequences
- User explicitly marks as permanent or critical

**Workflow:**
1. Read `workspace/index.json` (create empty index if missing)
2. Evaluate criticality. Below threshold: `[MEM-BELOW-THRESHOLD]`, stop.
3. **Merge or create**: if an existing node has the same domain AND >=2 keywords overlap
   with the new content, add a new subnode to that node. Otherwise assign the next
   sequential id and create a new node.
4. If index is at 20 nodes: `[MEM-INDEX-FULL]` -- sort P2 nodes by `updated` ascending,
   prune the oldest before continuing. If no P2 nodes exist, warn user and ask which to prune.
5. Write/update `workspace/nodes/N{ID}-{slug}.md` following the schema.
6. Update `index.json` -- bump `updated`, add or update the node entry.
7. Confirm: `[SAVED] N{ID}: {title} > {subnode} -- {file}`

---

## RECALL Mode

**Workflow:**
1. Read `workspace/index.json`. Missing or empty: `[MEM-NO-NODES]`, proceed.
2. Evaluate relevance: which nodes match current task domain and keywords? (LLM judgment)
3. Load matching node files (max 3). For any file missing on disk: emit
   `[MEM-NODE-ORPHANED: {file}]`, skip it, and remove its entry from the index.
4. Surface: `[RECALL] N{ID}: {title} -- {key finding in one line}`
5. Apply recalled knowledge before acting.

No match: `[MEM-NO-MATCH]`, proceed normally.

---

## Worked Example

**SAVE** -- Agent discovers extra frontmatter fields break all 34 agents:

```
[SAVED] N001: Agent Frontmatter Rules > Canonical 8 Fields Only
        -- nodes/N001-agent-frontmatter-rules.md
```

`nodes/N001-agent-frontmatter-rules.md`:
```markdown
# N001: Agent Frontmatter Rules
Domain: agents | Priority: P0 | Updated: 2026-03-16

## Context
Extra frontmatter fields beyond the canonical 8 silently break loading across all 34 agents.

## Canonical 8 Fields Only
name / description / model / color / memory / background / tools / skills

## Never Add Extra Fields
Fields like `version`, `tier`, `domain` cause silent load failure. No exceptions.
```

**RECALL** -- Next session, before editing any agent file:
```
[RECALL] N001: Agent Frontmatter Rules -- only 8 canonical fields; extras break all 34 agents
```

---

## Error Codes

| Code | Description | Action |
|------|-------------|--------|
| `MEM-WRITE-FAIL` | Cannot write to workspace/ | Check path and permissions |
| `MEM-INDEX-CORRUPT` | index.json is invalid JSON | Read raw, repair schema, rewrite |
| `MEM-BELOW-THRESHOLD` | Content not critical enough | Declare and stop, do not save |
| `MEM-NO-NODES` | Index empty or missing | Proceed without recall |
| `MEM-NO-MATCH` | No relevant nodes for current task | Proceed without recall |
| `MEM-INDEX-FULL` | 20-node limit reached | Prune oldest P2 node before saving |
| `MEM-NODE-ORPHANED` | File in index but not on disk | Skip in recall, remove from index |

---

*mais-critical-memory v1.1 | MAIS+ Framework | Production*
