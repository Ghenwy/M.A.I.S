---
description: Index of the MAIS+ commands folder. Reference document, not a command.
user-invocable: false
disable-model-invocation: true
---

# COMMANDS - MAIS+ Framework v10.3.2

Workflow commands for MAIS+ development cycle. IA-First contracts.

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| **Commands** | THIS FILE |
| Core | `.claude/core/CLAUDE.md` |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

## Commands (14)

| Command | Purpose | When |
|---------|---------|------|
| /mais_start | **Init framework** | After clone |
| /mais_prd_gen | PRD/Specs | Skill: `.claude/skills/mais_prd_gen/` |
| /mais_plan_creator | Plan | Skill: `.claude/skills/mais_plan_creator/` |
| /mais_plan_creator_atdd | ATDD plan | Skill: alias of `/mais_plan_creator --mode=atdd` |
| /mais_executor | Execute | Skill: `.claude/skills/mais_executor/` |
| /mais_analyst_debug | Analysis | Skill: `.claude/skills/mais_analyst_debug/` |
| /mais_fixer | Fixes | Skill: `.claude/skills/mais_fixer/` |
| /mais_dev_team | **Full pipeline** | End-to-end dev |
| /mais_change | **Switch AI provider** | Claude/GLM |
| /mais_webOS | **Launch WebOS** | Dev environment |
| /mais_token_audit | **Context cost audit** | Skill: `.claude/skills/mais_token_audit/` |
| /tui | Dashboard | Monitor |

**Workflow**: `/mais_start` -> `/mais_prd_gen` -> `/mais_plan_creator` -> `/mais_executor` -> `/mais_analyst_debug` -> `/mais_fixer`

## IA-First Contract

- **Inputs**: Defined requirements
- **Outputs**: Structured artifacts
- **Error Codes**: EXEC-*, PLAN-*, PRD-*, ANALYST-*, FIXER-*
- **Dispatch**: Heavy commands (>10K output) via Agent tool, not Skill tool. See `rules.md` Operation Rule 5.

---

## Shared Templates Index

### Executor Templates (`templates/executor/`)

| Template | Purpose | Used By |
|----------|---------|---------|
| `tui_dashboard.md` | Terminal UI | /tui |

### Shared Configs (`templates/shared/`)

| Template | Purpose | Used By |
|----------|---------|---------|
| `convergence_config.json` | Stop conditions, rate limits | mais_dev_team |
| `self_correction_engine.md` | SC0-SC9 protocol | mais_dev_team |

### Template Ownership Rules

```
RULE: Commands DO NOT share execution templates unless explicitly documented.
REASON: Avoid concurrency conflicts and scope creep.

VERIFICATION stays inside each skill:
  - mais_executor verifies each subphase DoD and runs a final check
  - mais_fixer verifies each fix
  - mais_dev_team runs the project's own build, lint and test commands

WHEN TO SHARE:
  - Reference metadata (error codes, state diagrams) -> OK to share
  - Execution protocols (V0-V5, E0-E9) -> AVOID sharing
```

---
*MAIS+ Framework v10.3.2 | Commands Module*
