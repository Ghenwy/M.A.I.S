# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

# Main CLAUDE.md Rules (MANDATORY)

**Source of Truth**: `.claude/CLAUDE.md` (primary reference for MAIS+ Framework operations)

## Claude Cascade - Priority order for reference:
1. `.claude/CLAUDE.md` (Primary SOT)

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## MAIS+ Framework

AI-first development system: **Skills** (36), **Agents** (20), **Commands** (11), **Memory** (3-tier).

**Structure**: `.claude/` -> SOT | rules/ | Memory/ | skills/ | agents/ | commands/ | core/ | templates/ | Framework/

**Memory Priority**: Read `agentMemory.json`, `frameworkMemory.json`, `maisMemory.json` at same level as rules.md

---

## Skills (36)

See `.claude/core/index/skills.json` for complete index.

**Categories**: Frontend(4) Backend(2) Languages(4) Architecture(3) Ops(3) Research(5) Automation(11) Other(2)

Invoke via `/skill-name` or `Skill` tool.

---

## Agents (20)

See `.claude/core/index/agents.json` for complete index.

**F0-F8 protocols**: F0(Precondition) → F1(Discovery) → F2-F6(Domain) → F7(Decision) → F8(Fix)

**Breakdown**: 3 orchestrators | 10 legion | 7 specialists

Outputs: `.claude/Framework/agents/[AGENT]/reports/`

---

## Commands (11)

| Command | Purpose |
|---------|---------|
| `/mais_start` | Init framework |
| `/mais_prd_gen` | PRD/Specs from requirements |
| `/mais_plan_creator` | Plan from PRD |
| `/mais_plan_creator_atdd` | ATDD plan (tests first) |
| `/mais_plan_mode` | Interactive plan mode (Claude Code) |
| `/mais_executor` | Execute (implementation) |
| `/mais_analyst_debug` | Analysis (bugs, smells) |
| `/mais_fixer` | Fixes from findings |
| `/mais_dev_team` | Full pipeline (end-to-end dev) |
| `/mais_council` | Multi-agent council (debate + consensus) |
| `/tui` | Dashboard (monitor) |

**Workflow**: Start → PRD → Plan → Executor → Analyst → Fixer

---

## Critical Rules (from `.claude/rules/rules.md`)

1. **No Simulation** - Declare `RUNNABILITY_GAP` if cannot verify
2. **Contract Integrity** - Never invent contracts/routes/fields
3. **Context Required** - Actually read indicated files
4. **Root Garbage Prevention** - Use `.claude/Framework/temp/`
5. **ASCII 7-bit** - No emojis in operational output
6. **Portable Paths** - Never use `..`, prefer relative
7. **Evidence Required** - Command + cwd + output
8. **No Duplicates** - Single evolution line

---

## Scope Matrix v2.0

| Scope | Time(IA) | QA Required |
|-------|----------|-------------|
| PoC | <2.5h | LINT+BUILD+SMOKE+UNIT/FUNC (core) |
| MVP | <5h | +UNIT (critical modules) |
| MVP+ | <8.3h | +E2E+VISUAL (if UI) |
| Production | <20h | +MANUAL+LOG+A11Y (if UI) |
| Enterprise | <50h | Same as Production |

**Coverage**: min 40%, focus 60% on scope. All `SUCCESS_CRITERIA` validated before COMPLETED. No bypass.

---

## Clean Code (`.claude/core/cleanCode/`)

**Metrics**:
- Complexity: 15 CCN per function max
- Function size: 125 LOC max
- Module size: 650 LOC max
- Nesting depth: 5 levels max

**Profiles** (26): angular, astro, dart, django, dotnet, express, fastapi, flask, flutter, general, go, html5, java, javascript, mcp, nodejs, php, python, react, rust, springboot, styles, testing, typescript, vue

---

## Design System

From `.claude/core/brandBook/MAIS-brandbook.md`:
- `product_ui`: mais-navy #0B0B45, mais-blue #1E90FF
- `marketing`: variants for public pages
- **Typography**: Clash Display, Satoshi, Cormorant Garamond, DM Sans (NOT Inter/Roboto/Arial)

---

## Common Commands

```bash
# MCP setup
node .claude/core/scripts/setup/mcp-setup.js --install

# Changelog
node .claude/core/scripts/changelog/generate.js

# TUI Dashboard
node .claude/core/scripts/executor/launch-tui.js
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/launch-tui.js

# Memory Bank
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "<metrics>" "<output_path>" "<notes>"

# Hardening and release gates
node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict

# Telegram notifications (test hook manually)
node .claude/core/scripts/notifications/notification-hook.js subagent-stop
node .claude/core/scripts/notifications/notification-hook.js session-start

# Telegram bot daemon (bidirectional control via Agent SDK)
CLAUDECODE= nohup node .claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &
```

---

## GitHub Operations

**RULE**: ALL GitHub operations (commit, push, issue comments, PRs) MUST use `/mais-git-sync` skill.

| Operation | Skill | Script |
|-----------|-------|--------|
| Commit + Push | `/mais-git-sync` | - |
| Issue comment | `/mais-git-sync --issue=N` | `github-actions.js` |
| PR create | `/mais-git-sync` | `github-actions.js` |

**Playbook**: `.claude/core/playBooks/github.md`

---

## File Locations

| Purpose | Path |
|---------|------|
| Project code | Real paths (no `tmp_*`, `debug_*`) |
| Framework work | `.claude/Framework/` |
| Temporary files | `.claude/Framework/temp/` |
| Memory/Skills/Agents/Commands | `.claude/{Memory,skills,agents,commands}/` |
| Core (rules/indexes/scope/PlayBooks/tests) | `.claude/core/` |
| Templates (schemas/prompts/executor/shared/errors) | `.claude/templates/` |
| CleanCode rules | `.claude/core/cleanCode/` (26 profiles) |

---

## Error Codes

`ANALYST-*` `FIXER-*` `PLAN-*` `EXEC-*` `PRD-*` -> `.claude/templates/errors/errors.md`

---

## Prioritization

DevFamily trio: `priority` (P0-P3) | `severity` (CRITICAL-LOW) | `horizon` (NOW/SOON/LATER)

---

## Output Style

Default: `.claude/output-styles/mais-montse.md` (Spanish → Valenciano → English, deterministic, evidence-first)

## Also in SoT .claude/CLAUDE.md
Shared Utilities (v10.2.1) | Secrets Management | Test Framework | MCP Infrastructure | Dashboard

---

*MAIS+ Framework v10.2.1*
