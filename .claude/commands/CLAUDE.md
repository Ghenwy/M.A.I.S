# COMMANDS - MAIS+ Framework v9.9.1

Workflow commands for MAIS+ development cycle. IA-First contracts.

---

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | THIS FILE |
| Core | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Commands (9)

| Command | Purpose | When |
|---------|---------|------|
| /mais_start | **Init framework** | After clone |
| /mais_prd_gen | PRD/Specs | From requirements |
| /mais_plan_creator | Plan | From PRD |
| /mais_plan_creator_atdd | ATDD plan | Tests first |
| /mais_executor | Execute | Implementation |
| /mais_analyst_debug | Analysis | Bugs, smells |
| /mais_fixer | Fixes | From findings |
| /enhance | **Prompt Enhancement** | Improve prompts |
| /tui | Dashboard | Monitor |

---

## Workflow

```
/mais_start -> /mais_prd_gen -> /mais_plan_creator -> /mais_executor -> /mais_analyst_debug -> /mais_fixer
```

### Prompt Enhancement

```
/enhance <prompt>           # Enhance with MAIS-PROMPTS
/enhance --analyze <prompt> # Analysis only
/enhance --tot <prompt>     # Force ToT mode
```

**MAIS-PROMPTS Framework**:
```
M-A-I-S | P-R-O-M | P-T-S
Mission, Architecture, Instructions, Standards
Persona, Requirements, Output, Metrics
Paths (ToT), Tests, Selection
```

---

## IA-First Contract

- **Inputs**: Defined requirements
- **Outputs**: Structured artifacts
- **Error Codes**: EXEC-*, PLAN-*, PRD-*, ANALYST-*, FIXER-*

---
*MAIS+ Framework v9.9.1 | Commands Module*
