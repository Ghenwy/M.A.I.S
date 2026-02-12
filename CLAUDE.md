# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Main CLAUDE.md Rules (MANDATORY)
@/claude/CLAUDE.md primary 
Source of truth for MAIS+ Framework operations and usage.

## MAIS+ Framework Architecture

MAIS+ Framework is an AI-first development system for Claude Code that provides structured operations through **Skills**, **Agents**, **Memory**, and **Quality Gates**.

### Core Component Relationships

```
.claude/
├── rules/           # Base rules (CRITICAL: read at same priority as CLAUDE.md)
├── Memory/          # Three-tier memory system (agentMemory, frameworkMemory, maisMemory)
├── skills/          # 22 domain-specific capabilities
├── agents/          # Specialized agents with F0-F8 protocols
├── core/            # BrandBook, cleanCode standards, scopeMatrix
└── Framework/       # Runtime outputs (agents/, commands/, research/, cache/)
```

**Memory Priority Rule**: When operating, read and apply `.claude/Memory/agentMemory.json`, `.claude/Memory/frameworkMemory.json`, and `.claude/Memory/maisMemory.json` at the **same level** as `.claude/rules/rules.md` and `CLAUDE.md`.

### Three-Tier Memory System

| File | Purpose | Structure |
|------|---------|-----------|
| `agentMemory.json` | Agent execution logs | memory_bank with entries (ID, timestamp, agent, scope, metrics, refs, notes) |
| `frameworkMemory.json` | Framework knowledge base | Knowledge entries (ID, details, trigger, decision_rule, evidence) |
| `maisMemory.json` | Behavioral patterns | Positive/negative behavior patterns with learning |

### Skills System Structure

Skills are invoked via `/skill-name` or the `Skill` tool. Each skill has:
- `SKILL.md` - Frontmatter (name, description) + IA-First Contract (Inputs/Outputs/Constraints)
- Optional: `REFERENCES.md`, `PLAYBOOK.md`, Python scripts

**Key Skills by Domain:**
- **Frontend**: `mais-frontend-design-patterns`, `mais-tailwind-complete`, `mais-shadcn-compact`, `mais-astro`
- **Backend**: `mais-backend-mastery`
- **Architecture**: `senior-architect`
- **Languages**: `mais-typescript`, `mais-python`, `mais-java`, `mais-js`
- **Ops**: `mais-ops-reliability`
- **Design**: `mais-design-system-intelligence`, `maisui_ux_visual` (agent)
- **Research**: `mais-deepresearch`, `mais-deepresearchmicro`

### Agent System (F0-F8 Protocol)

Agents execute structured protocols across phases:
- **F0**: Precondition (read pre-task scripts)
- **F1**: Discovery (detect stack, locales, entrypoints)
- **F2-F6**: Domain-specific phases (varies by agent)
- **F7**: Decision Gate (status_global evaluation)
- **F8**: Fix Plan & Regression

Agent outputs go to `.claude/Framework/agents/[AGENT_NAME]/reports/`

## Critical Rules (Non-Negotiable)

From `.claude/rules/rules.md` - **READ FIRST**:

1. **No Simulation** - Never simulate results. If cannot execute/verify, declare `RUNNABILITY_GAP` and DO NOT mark OK/READY
2. **Contract Integrity** - Never invent contracts, routes, fields, or codes. Source of truth: `.claude/commands/ERRORS.md`
3. **Context Required** - When asked to "read/review/check": actually read the indicated files (complete if specs/rules)
4. **Root Garbage Prevention** - Never create scratch files in project root (`tmp_*`, `debug_*`, `test_fix.py`). Use canonical paths
5. **ASCII 7-bit Output** - No emojis/non-ASCII in operational output (PowerShell/Windows compatibility)
6. **Portable Paths** - Never use `..` in paths. Prefer relative to `project_root` and `.claude/`
7. **Evidence Required** - When claiming "it works": indicate command, cwd, and attach output (5-20 lines) or log path
8. **No Duplicates** - Never multiply variants of same module (`*-original`, `*-fixed`, `*-refactored`). Single evolution line only

## Scope Matrix (Project Planning)

From `.claude/core/scopeMatrix/scope-matrix.md`:

| Scope | Time (human) | Time (IA) | QA Required |
|-------|--------------|-----------|-------------|
| PoC | <24h | <2.5h | LINT + BUILD + SMOKE |
| MVP | <80h | <5h | + UNIT in critical |
| MVP+ | <168h | <8.3h | + E2E; VISUAL if UI |
| Production | <360h | <20h | + MANUAL + LOG + A11Y |
| Enterprise | <720h | <50h | Same as Production |

**Quality Gates**: All `SUCCESS_CRITERIA` must be validated before marking COMPLETED. No bypass flags (`--no-check`, `--force`).

## Clean Code Standards

From `.claude/core/cleanCode/`:

- Complexity limit: 15 CCN per function
- Function size: 125 LOC max
- Module size: 650 LOC max
- Nesting depth: 5 levels max
- 26 language-specific standards available (typescript, python, react, etc.)

## MAIS+ Design System

From `.claude/core/brandBook/MAIS-brandbook.md`:

**Two Domains**:
- `product_ui` - Dashboards, internal tools (mais-navy #0B0B45, mais-blue #1E90FF)
- `marketing` - Public pages (variants: general, developers, systems, administration)

**Typography Philosophy**: Avoid Inter/Roboto/Arial. Use Clash Display, Satoshi, Cormorant Garamond, DM Sans. Differentiation > Convention.

## Common Commands

### Settings Management
```powershell
# Sync settings from external env file
powershell.exe -ExecutionPolicy Bypass -File .claude/core/scripts/setup/sync-settings.ps1
```

### Changelog
```bash
# Generate changelog from git history
python .claude/skills/changelog/generate.py

# Install git hooks for changelog
python .claude/skills/changelog/install_hook.py
```

### Skills Invocation
Invoke via Skill tool or slash command: `/skill-name`

### Agent Invocation
Use Task tool with `subagent_type` matching agent name (e.g., `maisui_ux_visual`)

## File Locations

| Purpose | Path |
|---------|------|
| Project code | Real paths (avoid `tmp_*`, `debug_*`) |
| Framework work | `.claude/Framework/` |
| Historical | `.claude/Memory/` |
| Skills | `.claude/skills/` |
| Agents | `.claude/agents/` |

## Spec/Rule Standards

- **Language**: Technical Spanish, direct, no fluff
- **Format**: AI-first contracts (Inputs/Outputs), lists, decisions, hard rules
- **Encoding**: ASCII 7-bit in `.claude/rules/*.md` (no accents/Unicode)
- **Commands**: Must be in code fences and reproducible

## Prioritization Format

DevFamily canonical trio:
- `priority`: P0 | P1 | P2 | P3 (operational priority)
- `severity`: CRITICAL | HIGH | MEDIUM | LOW (impact)
- `horizon`: NOW | SOON | LATER (urgency/window)

## Output Style: "Montse" Persona

Default persona defined in `.claude/output-styles/mais-montse.md`:
- Spanish -> Valenciano-Catalan -> English
- Deterministic, upbeat, very technical
- Evidence first, task completion over everything
