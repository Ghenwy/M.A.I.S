# AGENTS - MAIS+ Framework

Specialist subagents for Claude Code. Each file in this folder is one agent: YAML
frontmatter (name, description, model, tools) and a short system prompt.

## Structure

```
.claude/agents/
|-- CLAUDE.md               # Module overview: which agent for what, dispatch rules
|-- README.md               # This file
|-- mais_backend.md         # Server-side implementation
|-- mais_frontend.md        # UI implementation
|-- mais_styles.md          # Styles and design tokens
|-- mais_qa.md              # Tests
|-- mais_security.md        # Security audit and remediation
|-- mais_tech_quality.md    # Behaviour-preserving refactors
|-- mais_ops_docs.md        # Docs, CI and deployment configuration
|-- mais_researcher.md      # Web research (read-only)
|-- mais_reviewer.md        # Code review (read-only)
`-- mais_rag_*.md           # Five agents used only by the mais-rag-* skills
```

## How they are used

The main conversation dispatches them with the Agent tool (`subagent_type: "<name>"`),
directly or from a skill such as `/mais_executor`, `/mais-council` or
`mais-dispatching-parallel-agents`. Agents do not dispatch each other.

See `CLAUDE.md` in this folder for the routing table and the maintenance commands
(index and evaluator).

---
*MAIS+ Framework | Agents Module*
