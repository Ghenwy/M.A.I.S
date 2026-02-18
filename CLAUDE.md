# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

# Main CLAUDE.md Rules (MANDATORY)

**Source of Truth**: `.claude/CLAUDE.md` (primary reference for MAIS+ Framework operations)

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## MAIS+ Framework Architecture

MAIS+ Framework is an AI-first development system for Claude Code that provides structured operations through **Skills**, **Agents**, **Memory**, and **Quality Gates**.

### Core Component Relationships

```
.claude/
├── CLAUDE.md            # Source of Truth (SOT)
├── CHANGELOG.md         # Framework change history
├── rules/               # Base rules (CRITICAL: read first)
├── Memory/              # Three-tier memory system
├── skills/              # 30 domain-specific capabilities
├── agents/              # 20 specialized agents with F0-F8 protocols
├── commands/            # 9 workflow commands
├── core/                # BrandBook, cleanCode, scopeMatrix, scripts
└── Framework/           # Runtime outputs
```

**Memory Priority Rule**: When operating, read and apply `.claude/Memory/agentMemory.json`, `.claude/Memory/frameworkMemory.json`, and `.claude/Memory/maisMemory.json` at the **same level** as `.claude/rules/rules.md` and `CLAUDE.md`.

---

## Three-Tier Memory System

| File | Purpose |
|------|---------|
| `agentMemory.json` | Agent execution logs (ID, timestamp, agent, scope, metrics) |
| `frameworkMemory.json` | Framework knowledge base (details, trigger, decision_rule) |
| `maisMemory.json` | Behavioral patterns (positive/negative with learning) |

---

## Skills System (30)

Skills are invoked via `/skill-name` or the `Skill` tool.

| Category | Skills |
|----------|--------|
| **Frontend** | `mais-frontend-design-patterns`, `mais-shadcn-compact`, `mais-tailwind-complete`, `mais-frontend-slides` |
| **Backend** | `mais-backend-mastery`, `senior-backend` |
| **Languages** | `mais-typescript`, `mais-python`, `mais-java`, `mais-js` |
| **Architecture** | `senior-architect` |
| **Design** | `mais-design-system-intelligence`, `mais-ui-a11y-tools` |
| **Ops** | `mais-ops-reliability`, `mais-ops-tools`, `mais-playwright` |
| **Research** | `mais-deepresearch`, `mais-deepresearchmicro` |
| **Planning** | `mais-game-changing-features`, `mais-brainstorming`, `mais-planning-tools` |
| **Automation** | `mais-dispatching-parallel-agents`, `changelog`, `mais-git-sync`, `mais-enhance` |
| **Tooling** | `mais-code-analysis`, `mais-quality-tools`, `mais-security-tools` |
| **Mobile** | `mais-astro` |

---

## Agent System (20 Agents)

Agents execute structured F0-F8 protocols:
- **F0**: Precondition | **F1**: Discovery | **F2-F6**: Domain phases | **F7**: Decision Gate | **F8**: Fix Plan

| Agent | Domain |
|-------|--------|
| `mais_master_orchestrator` | Multi-domain orchestration, parallel dispatch |
| `mais_technical_excellence` | Code review, simplification, architecture |
| `mais_back_api_platform` | Backend, API, migrations |
| `mais_frontend_ui_platform` | Frontend, design system, a11y |
| `mais_mobile_platform` | Mobile (React Native, Flutter, PWA) |
| `mais_deep_researcher` | Deep research, synthesis |
| `mais_quality_assurance` | QA, testing, coverage |
| `mais_security_specialist` | Security, pentesting, compliance |
| `mais_ops_guardian` | SRE, observability, docs |
| `mais_ui_ux_visual` | UI/UX, Design System, A11y, i18n |
| `mais_z_legion[1-10]` | Parallel execution swarm |

Agent outputs: `.claude/Framework/agents/[AGENT_NAME]/reports/`

---

## Commands (9)

| Command | Description |
|---------|-------------|
| `/mais_start` | Framework initializer - run after clone |
| `/mais_prd_gen` | PRD/Specs generator from requirements |
| `/mais_plan_creator` | Implementation plan from PRD |
| `/mais_plan_creator_atdd` | ATDD plan (tests first) |
| `/mais_executor` | Plan executor with agent dispatch |
| `/mais_analyst_debug` | Deep project analysis |
| `/mais_fixer` | Automated fixer for findings |
| `/mais_dev_team` | Full pipeline (PRD -> Plan -> Execute -> Analyze -> Fix) |
| `/tui` | TUI Dashboard for executor monitoring |

---

## Critical Rules (Non-Negotiable)

From `.claude/rules/rules.md`:

1. **No Simulation** - Never simulate results. Declare `RUNNABILITY_GAP` if cannot verify
2. **Contract Integrity** - Never invent contracts, routes, fields, or codes
3. **Context Required** - Actually read indicated files (complete if specs/rules)
4. **Root Garbage Prevention** - No scratch files in root. Use `.claude/Framework/temp/`
5. **ASCII 7-bit Output** - No emojis/non-ASCII in operational output
6. **Portable Paths** - Never use `..`. Prefer relative to `project_root`
7. **Evidence Required** - Attach command, cwd, and output (5-20 lines)
8. **No Duplicates** - Single evolution line only (no `*-original`, `*-fixed`)

---

## Scope Matrix

| Scope | Time (human) | Time (IA) | QA Required |
|-------|--------------|-----------|-------------|
| PoC | <24h | <2.5h | LINT + BUILD + SMOKE |
| MVP | <80h | <5h | + UNIT in critical |
| MVP+ | <168h | <8.3h | + E2E; VISUAL if UI |
| Production | <360h | <20h | + MANUAL + LOG + A11Y |
| Enterprise | <720h | <50h | Same as Production |

**Quality Gates**: All `SUCCESS_CRITERIA` validated before COMPLETED. No bypass flags.

---

## Clean Code Standards

From `.claude/core/cleanCode/`:

- Complexity: 15 CCN per function max
- Function size: 125 LOC max
- Module size: 650 LOC max
- Nesting depth: 5 levels max
- 26 language profiles available

---

## MAIS+ Design System

From `.claude/core/brandBook/MAIS-brandbook.md`:

**Two Domains**:
- `product_ui` - Dashboards, internal tools (mais-navy #0B0B45, mais-blue #1E90FF)
- `marketing` - Public pages (variants: general, developers, systems, administration)

**Typography**: Avoid Inter/Roboto/Arial. Use Clash Display, Satoshi, Cormorant Garamond, DM Sans.

---

## Common Commands

### MCP Setup
```bash
node .claude/core/scripts/setup/mcp-setup.js --install
```

### Changelog
```bash
# Generate changelog
node .claude/core/scripts/changelog/generate.js

# Install git hook
node .claude/core/scripts/changelog/install-hook.js
```

### TUI Dashboard
```bash
# Open in new terminal window
node .claude/core/scripts/executor/launch-tui.js

# Inline mode
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/launch-tui.js
```

### Memory Bank Writer
```bash
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "<metrics>" "<output_path>" "<notes>"
```

---

## File Locations

| Purpose | Path |
|---------|------|
| Project code | Real paths (avoid `tmp_*`, `debug_*`) |
| Framework work | `.claude/Framework/` |
| Temporary files | `.claude/Framework/temp/` |
| Historical | `.claude/Memory/` |
| Skills | `.claude/skills/` |
| Agents | `.claude/agents/` |
| Commands | `.claude/commands/` |

---

## Error Codes

| Prefix | Domain |
|--------|--------|
| ANALYST-* | Analysis errors |
| FIXER-* | Fixer errors |
| PLAN-* | Planning errors |
| EXEC-* | Executor errors |
| PRD-* | PRD generation errors |

**Full reference**: `.claude/core/templates/errors/errors.md`

---

## Prioritization Format

DevFamily canonical trio:
- `priority`: P0 | P1 | P2 | P3 (operational priority)
- `severity`: CRITICAL | HIGH | MEDIUM | LOW (impact)
- `horizon`: NOW | SOON | LATER (urgency/window)

---

## Output Style: "Montse" Persona

Default persona defined in `.claude/output-styles/mais-montse.md`:
- Spanish -> Valenciano-Catalan -> English
- Deterministic, upbeat, very technical
- Evidence first, task completion over everything

---

*MAIS+ Framework v10.0.0*
