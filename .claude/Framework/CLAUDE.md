# FRAMEWORK - MAIS+ Framework v9.9.1

Runtime outputs and generated artifacts. NOT for source files.

---

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | THIS FILE |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Directory Structure

```
.claude/Framework/
|-- agents/              # Agent execution outputs
|-- cache/               # Cached data
|-- commands/            # Command artifacts
|-- docs/                # Generated docs (MCP-SETUP.md)
|-- hooks/               # Git hooks
|-- preflight/           # Certificates, escalations
|-- temp/                # Temporary files (CANONICAL)
`-- research/            # Research artifacts
```

---

## Temp Directory Rules

**CANONICAL**: `.claude/Framework/temp/agents/`

- ALL temp files go here
- NEVER in project root
- Max 100MB per file

---

## Important Files

| File | Purpose |
|------|---------|
| docs/MCP-SETUP.md | MCP config guide |
| preflight/certificates/CERT-*.json | Completion certs |
| preflight/escalations/escalations.jsonl | Violations |

---
*MAIS+ Framework v9.9.1 | Framework Runtime*
