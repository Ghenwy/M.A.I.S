# CLAUDE.md - MAIS+ Framework v10.0.0 - Source Of Truth

Enterprise autonomous software development framework by MAIS+. IA-first, deterministic, evidence-driven.

## Quick Start

1. **Read**: `.claude/rules/rules.md` + this file + `.claude/Memory/` files
2. **After clone**: Run `/mais_start`
3. **TOON**: Prefer `.toon` over `.json` when fresh (30-60% token savings)

---

## Claude Cascade

| Component | Path | Content |
|-----------|------|---------|
| **Agents** | `.claude/agents/CLAUDE.md` | 20 agents, F0-F8 |
| **Commands** | `.claude/commands/CLAUDE.md` | 9 commands |
| **Core** | `.claude/core/CLAUDE.md` | CleanCode, scripts |
| **Framework** | `.claude/Framework/CLAUDE.md` | Outputs, inventario |
| **Memory** | `.claude/Memory/CLAUDE.md` | Three-tier |
| **Skills** | `.claude/skills/CLAUDE.md` | 32 skills |
| **Rules** | `.claude/rules/rules.md` | Base rules (CRITICAL) |

---

## MCP Infrastructure

```
desktopCommander: Terminal + File ops (preferred)
playwright:        UI testing + Browser automation
Setup: node .claude/core/scripts/setup/mcp-setup.js --install
```

---

## Secrets Management

All credentials centralized in `settings.local.json` (gitignored):

```json
"secrets": {
  "github_token": { "value": "ghp_xxx", "description": "GitHub PAT - scopes: repo, workflow" }
}
```

| File | Purpose |
|------|---------|
| `settings.local.json` | Real secrets (gitignored) |
| `settings.template.json` | Template with placeholders (committed) |

**GitHub Actions Helper**: `node .claude/core/scripts/github/github-actions.js runs`

---

## Memory (Three-Tier)

| File | Purpose |
|------|---------|
| `agentMemory.json` | Agent logs (MB-XXXXXX) |
| `frameworkMemory.json` | Knowledge base (K-XXXXXX) |
| `maisMemory.json` | Behavioral patterns (P/N-XXXXXX) |

---

## Agents (20)

**Breakdown**: 2 orchestrators | 10 legion | 8 specialists

Key: `mais_master_orchestrator`, `mais_technical_excellence`, `mais_back_api_platform`, `mais_frontend_ui_platform`, `mais_quality_assurance`, `mais_security_specialist`, `mais_z_legion[1-10]`

---

## Commands (9)

| Command | Purpose |
|---------|---------|
| /mais_start | Init framework |
| /mais_prd_gen | PRD/Specs |
| /mais_plan_creator | Implementation plan |
| /mais_plan_creator_atdd | ATDD plan |
| /mais_executor | Execute plans |
| /mais_analyst_debug | Analysis |
| /mais_fixer | Fixes |
| /mais_dev_team | Full pipeline |
| /tui | Dashboard |

**Workflow**: Start -> PRD -> Plan -> Executor -> Analyst -> Fixer

---

## Skills (32)

Frontend: `mais-frontend-design-patterns`, `mais-shadcn-compact`, `mais-tailwind-complete`, `mais-frontend-slides`
Backend: `mais-backend-mastery`, `senior-backend`
Languages: `mais-typescript`, `mais-python`, `mais-java`, `mais-js`
Ops: `mais-ops-reliability`, `mais-playwright`
Automation: `mais-dispatching-parallel-agents`, `changelog`, `mais-git-sync`, `mais-enhance`, `mais-learn`
Tooling: `mais-dashboard`, `mais-code-analysis`, `mais-quality-tools`, `mais-security-tools`

---

## Scope Matrix v2.0

| Scope | Time (IA) | QA |
|-------|-----------|-----|
| PoC | <2.5h | LINT+BUILD+SMOKE+UNIT |
| MVP | <5h | +UNIT en criticos |
| MVP+ | <8.3h | +E2E+VISUAL |
| Production | <20h | +MANUAL+LOG+A11Y |
| Enterprise | <50h | Igual Production |

**CLI**: `scope-calculator.js`, `gate-runner.js`, `evidence-collector.js`

---

## Dashboard

**Skill**: `/mais_dashboard` | **Web**: http://localhost:3333 | **TUI**: `tui-dashboard.js --inline`

---

## Error Codes

`ANALYST-*`, `FIXER-*`, `PLAN-*`, `EXEC-*`, `PRD-*` -> `.claude/core/templates/errors/errors.md`

---

## Test Framework

**Runner**: `node .claude/core/test/runner.js` | 22 suites | Usage: `--suite=name --verbose`

---

## Critical Rules

1. **No Simulation** - Declare `RUNNABILITY_GAP` if cannot verify
2. **Contract Integrity** - Never invent contracts/routes/fields
3. **Root Garbage Prevention** - Use `.claude/Framework/temp/`
4. **ASCII 7-bit** - No emojis in operational output
5. **Evidence Required** - Attach command, cwd, output

---

*MAIS+ Framework v10.0.0*
