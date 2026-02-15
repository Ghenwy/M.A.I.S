# CLAUDE.md - MAIS+ Framework v9.9.1 - Source Of Truth

Enterprise autonomous software development framework by MAIS+. IA-first, deterministic, evidence-driven development.

---

## Quick Start (mandatory)


### Read and apply


## Claude Cascade Retrieval

## CLAUDE.md RULES paths
MAIN CLAUDE.MD Source of Truth: `.claude/CLAUDE.md`
Agents: `.claude/agents/CLAUDE.md`
Commands: `.claude/commands/CLAUDE.md`
Core: `.claude/CORE/CLAUDE.md`
Scripts: `.claude/CORE/scripts/CLAUDE.md`
Software: `.claude/CORE/software/CLAUDE.md`
Framework: `.claude/Framework/CLAUDE.md`
Skills: `.claude/skills/CLAUDE.md`
Rules: `.claude/rules/CLAUDE.md`

## Critical Paths
Installer:
Dashboard:
HookLog:
Scripts:
Important artifacts:
CHANGELOG:
Version:

## MCP Infrastructure (Required)
```
desktopCommander: Terminal + File ops (preferred for terminal actions)
playwright:        UI testing + Browser automation
```
**Setup**: `node .claude/core/scripts/setup/mcp-setup.js --install`
**Docs**: `.claude/Framework/docs/MCP-SETUP.md`
**If missing**: INFORM user + REFER to docs + WAIT for installation

## Relevant Paths

### M.A.I.S+ Framework Scope-Matrix
### M.A.I.S+ Framework Commands 
### M.A.I.S+ Framework Memory command:
### M.A.I.S+ Framework Specialist Agents
### M.A.I.S+ Framework Skills
### M.A.I.S+ Framework Error Codes (A* pattern)
### M.A.I.S+ Framework CleanCode Rules

---

## Framework Structure
Todo el framework vive bajo la carpeta `.claude/` con la siguiente estructura:
```
.claude/
|-- agents/              # UI/UX agents with F0-F8 protocols
|   `-- maisui_ux_visual.md
|-- commands/            # Command definitions (placeholder)
|-- core/                # Framework core infrastructure
|   |-- brandBook/       # MAIS+ design system tokens
|   |-- cleanCode/       # Language-specific code standards (26 YAML)
|   |-- playBook/        # Playbook (placeholder)
|   |-- scopeMatrix/     # Project scope levels (PoC to Enterprise)
|   |-- scripts/         # Automation scripts
|   |   `-- setup/       # sync-settings.ps1
|   |-- software/        # Software (placeholder)
|   `-- templates/       # Memory templates (agentMemory, frameworkMemory, maisMemory)
|-- docs/                # Documentation (placeholder)
|-- Framework/           # Runtime framework directories
|   |-- agents/          # Agent execution outputs
|   |-- cache/           # Cached data
|   |-- commands/        # Command execution artifacts
|   |-- donwload/        # Downloads
|   |-- hooks/           # Git/automation hooks
|   |-- inventario/      # Asset inventory
|   |-- projects/        # Project-specific data
|   `-- research/        # Research artifacts
|-- Memory/              # Three-tier memory system
|   |-- agentMemory.json
|   |-- frameworkMemory.json
|   `-- maisMemory.json
|-- output-styles/       # Output format definitions
|   `-- mais-montse.md
|-- rules/               # Base rules for all operations
|   `-- rules.md
|-- skills/              # 22 domain-specific skills
|   |-- changangelog/
|   |-- mais-astro/
|   |-- mais-backend-mastery/
|   |-- mais-brainstorming/
|   |-- mais-deepresearch/
|   |-- mais-deepresearchmicro/
|   |-- mais-design-system-intelligence/
|   |-- mais-dispatching-parallel-agents/
|   |-- mais-frontend-design-patterns/
|   |-- mais-frontend-slides/
|   |-- mais-game-changing-features/
|   |-- mais-java/
|   |-- mais-js/
|   |-- mais-ops-reliability/
|   |-- mais-playwright/
|   |-- mais-python/
|   |-- mais-shadcn-compact/
|   |-- mais-tailwind-complete/
|   |-- mais-typescript/
|   |-- senior-architect/
|   |-- senior-backend/
|   `-- senior-frontend/
|-- settings.local.json      # Local settings (not in git)
|-- settings.template.json   # Settings template
`-- CLAUDE.md            # This file
```

---

## Python Dependencies
**Core**: rich>=13.7.0, textual>=0.58.1, typer>=0.12.3, pyyaml>=6.0.2, psutil>=5.9.8, tqdm>=4.66.4
**Dev**: pytest>=7.4.0, pytest-mock>=3.12.0, black>=24.3.0

## Canary Test
"Status Check" -> "Systems Nominal"

---
*M.A.I.S+Framework v9.9.1*
