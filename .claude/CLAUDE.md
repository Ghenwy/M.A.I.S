# CLAUDE.md - MAIS+ Framework v9.9.1 - Source Of Truth

Enterprise autonomous software development framework by MAIS+. IA-first, deterministic, evidence-driven.

---

## Quick Start

1. **Read**: `.claude/rules/rules.md` (base rules) + this file
2. **Context**: Read `.claude/Memory/` files
3. **After clone**: Run `/mais_start`

---

## TOON Reading (Token Optimization)

Prefer `.toon` over `.json` when fresh (mtime >= .json). Applies to: Memory/, Framework/, commands/, core/index/. Savings: 30-60% tokens.

---

## Claude Cascade

| Component | Path | Content |
|-----------|------|---------|
| **Agents** | `.claude/agents/CLAUDE.md` | 20 agents, F0-F8 |
| **Commands** | `.claude/commands/CLAUDE.md` | 9 commands |
| **Core** | `.claude/core/CLAUDE.md` | CleanCode, scripts |
| **Framework** | `.claude/Framework/CLAUDE.md` | Outputs, inventario |
| **Memory** | `.claude/Memory/CLAUDE.md` | Three-tier |
| **Skills** | `.claude/skills/CLAUDE.md` | 28 skills |
| **Rules** | `.claude/rules/rules.md` | Base rules (CRITICAL) |

---

## Index Files

| File | Content |
|------|---------|
| `core/index/agents.json` | Agent selection: scope scores, useCases, invocation syntax |

---

## Documentation (READMEs)

| Module | Path | Content |
|--------|------|---------|
| Agents | `.claude/agents/README.md` | 20 agents, F0-F8, invocation |
| Commands | `.claude/commands/README.md` | 9 commands, workflow |
| Skills | `.claude/skills/README.md` | 28 skills, contracts |
| Memory | `.claude/Memory/README.md` | Three-tier, FIFO, hooks |
| Core | `.claude/core/README.md` | CleanCode, scripts, templates |
| Scripts | `.claude/core/scripts/README.md` | 37 scripts, usage |
| CleanCode | `.claude/core/cleanCode/README.md` | 26 profiles, limits |
| Framework | `.claude/Framework/README.md` | Outputs, locations |
| Rules | `.claude/rules/README.md` | Base rules reference |
| Output Styles | `.claude/output-styles/README.md` | Personas, format |

---

## MCP Infrastructure

```
desktopCommander: Terminal + File ops (preferred)
playwright:        UI testing + Browser automation
```

**Setup**: `node .claude/core/scripts/setup/mcp-setup.js --install`

---

## Memory (Three-Tier)

| File | Purpose |
|------|---------|
| `agentMemory.json` | Agent logs |
| `frameworkMemory.json` | Knowledge base |
| `maisMemory.json` | Behavioral patterns |

---

## Agents (20)

**Breakdown**: 2 orchestrators | 10 legion | 8 specialists

**Index**: `core/index/agents.json` (scope scores, useCases)

Key: `mais_master_orchestrator`, `mais_technical_excellence`, `mais_back_api_platform`, `mais_frontend_ui_platform`, `mais_quality_assurance`, `mais_security_specialist`, `mais_z_legion[1-10]`

---

## Commands (9)

| Command | Purpose |
|---------|---------|
| /mais_start | Init |
| /mais_prd_gen | PRD |
| /mais_plan_creator | Plan |
| /mais_executor | Execute |
| /mais_analyst_debug | Analyze |
| /mais_fixer | Fix |
| /enhance | Prompt Enhancement |

**Workflow**: Start -> PRD -> Plan -> Executor -> Analyst -> Fixer

**Prompt Enhancement**: `/enhance <prompt>` uses MAIS-PROMPTS framework (M-A-I-S | P-R-O-M | P-T-S)

---

## Skills (29)

Frontend: `mais-frontend-design-patterns`, `mais-shadcn-compact`, `mais-tailwind-complete`
Backend: `mais-backend-mastery`, `senior-backend`
Languages: `mais-typescript`, `mais-python`, `mais-java`, `mais-js`
Ops: `mais-ops-reliability`, `mais-playwright`
Tooling: `mais-dashboard`, `changelog`

---

## Dashboard

**Skill**: `/mais_dashboard` - Dynamic mode selection (Web/TUI)

| Mode | Command | Features |
|------|---------|----------|
| Web | `node .claude/core/scripts/executor/dashboard/dashboard-server.js` | SSE, API, MAIS+ design |
| TUI | `node .claude/core/scripts/executor/tui-dashboard.js --inline` | ASCII, keybindings |

**Web**: http://localhost:3333 | **API**: /api/metrics, /api/state, /health

---

## Scope Matrix v2.0

| Scope | Time (IA) | QA |
|-------|-----------|-----|
| PoC | <2.5h | LINT+BUILD+SMOKE+UNIT/FUNC |
| MVP | <5h | +UNIT en criticos |
| MVP+ | <8.3h | +E2E+VISUAL |
| Production | <20h | +MANUAL+LOG+A11Y |
| Enterprise | <50h | Igual Production |

**CLI Tools**:
```bash
# Calculator
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --output json

# Gate Runner
node .claude/core/scripts/validation/gate-runner.js --plan ./plan.json

# Learning
node .claude/core/scripts/learning/evidence-collector.js --report
```

**Docs**: `.claude/core/scopeMatrix/` | **Templates**: `.claude/templates/scope/`

---

## Error Codes

`ANALYST-*`, `FIXER-*`, `PLAN-*`, `EXEC-*`, `PRD-*` -> `.claude/core/templates/errors/errors.md`

---

## Test Framework

**Runner**: `node .claude/core/test/runner.js` | 14 suites (10 critical) | Usage: `--suite=name --verbose`

---

## Framework Artifacts

| Location | Content |
|----------|---------|
| `Framework/inventario/` | Metrics: 416 files, 33K lines MD |
| `Framework/docs/research/` | RESEARCH-02 to 09 |
| `Framework/architecture-analysis/ADRs/` | ADR-001 to 003 |

---

## Critical Rules

1. **No Simulation** - Declare `RUNNABILITY_GAP` if cannot verify
2. **Contract Integrity** - Never invent contracts/routes/fields
3. **Root Garbage Prevention** - Use `.claude/Framework/temp/`
4. **ASCII 7-bit** - No emojis in operational output
5. **Evidence Required** - Attach command, cwd, output

---

*MAIS+ Framework v9.9.1*
