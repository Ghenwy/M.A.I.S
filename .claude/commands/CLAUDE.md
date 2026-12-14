---
description: Index of the MAIS+ commands folder. Reference document, not a command.
user-invocable: false
disable-model-invocation: true
---

# COMMANDS - MAIS+ Framework v10.3.2

Commands of the MAIS+ development cycle and the pipeline skills that replaced the rest.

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

## Commands (3)

Files in this folder. Everything else invoked with `/` is a skill in `.claude/skills/`.

| Command | Purpose | When |
|---------|---------|------|
| /mais_start | **Init framework** | After clone; manual only. Reference: `.claude/core/scripts/setup/README.md` |
| /mais_webOS | **Launch WebOS** | Dev environment |
| /tui | Dashboard | Monitor `/mais_executor`; manual only |

## Pipeline skills

| Skill | Purpose | Where |
|-------|---------|-------|
| /mais_prd_gen | PRD/Specs | `.claude/skills/mais_prd_gen/` |
| /mais_plan_creator | Plan | `.claude/skills/mais_plan_creator/` |
| /mais_plan_creator_atdd | ATDD plan | Alias of `/mais_plan_creator --mode=atdd` |
| /mais_executor | Execute | `.claude/skills/mais_executor/` |
| /mais_analyst_debug | Analysis | `.claude/skills/mais_analyst_debug/` |
| /mais_fixer | Fixes | `.claude/skills/mais_fixer/` |
| /mais_dev_team | **Full pipeline** | `.claude/skills/mais_dev_team/` |
| /mais_token_audit | Context cost audit | `.claude/skills/mais_token_audit/` |

**Workflow**: `/mais_start` -> `/mais_prd_gen` -> `/mais_plan_creator` -> `/mais_executor` -> `/mais_analyst_debug` -> `/mais_fixer`

## IA-First Contract

- **Inputs**: Defined requirements
- **Outputs**: Structured artifacts
- **Error Codes**: EXEC-*, PLAN-*, PRD-*, ANALYST-*, FIXER-*

---

## Shared Templates Index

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
