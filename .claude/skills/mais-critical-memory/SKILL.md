---
name: mais-critical-memory
description: "MANDATORY critical memory vault for MAIS+ projects. Stores and retrieves permanent corrections, methodologies, golden rules, and dangerous anti-patterns via node/subnode hierarchy that Claude cannot manage without this skill. SAVE: invoke when a mistake must never repeat, a methodology changes future work, or user marks something permanent. RECALL: invoke at session start and before non-trivial work. ALWAYS use -- NEVER skip -- for ANY request to save or recall critical lessons. Trigger ES: memoria critica, correccion critica, regla permanente, leccion aprendida, regla de oro, nunca hacer esto, guarda este patron, esto rompe todo. Trigger EN: critical correction, permanent rule, lesson learned, golden rule, never do this again, save this pattern, critical memory. Do NOT trigger for: ephemeral notes, content already in CLAUDE.md, rules/*.md, or MEMORY.md."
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
