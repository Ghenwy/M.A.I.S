# CLAUDE.md - MAIS+ Framework v9.9.1 - Source Of Truth

Enterprise autonomous software development framework by MAIS+. IA-first, deterministic, evidence-driven.

---

## Quick Start

1. **Read**: `.claude/rules/rules.md` (base rules) + this file
2. **Context**: Read `.claude/Memory/` files
3. **After clone**: Run `/mais_start`

---

## TOON Reading (Token Optimization)

MAIS+ uses TOON format for token-efficient LLM context. When reading JSON files:

```
TOON_PATTERN: Prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json

APPLIES TO ALL JSON FILES IN:
  - .claude/Memory/           (agentMemory, frameworkMemory, maisMemory)
  - .claude/Framework/        (all reports, plans, evidence)
  - .claude/commands/         (all command outputs)
  - .claude/core/index/       (agents.json)

EXCLUDES (always read .json):
  - settings*.json, package*.json, tsconfig*.json
  - CERT-*.json, *.template.json
```

**Savings**: 30-60% tokens per file. Generated automatically by SessionStart/SubagentStart hooks.

---

## Claude Cascade Retrieval

| Component | Path | Content |
|-----------|------|---------|
| **Agents** | `.claude/agents/CLAUDE.md` | 20 agents, F0-F8 protocol |
| **Commands** | `.claude/commands/CLAUDE.md` | 8 commands, workflow |
| **Core** | `.claude/core/CLAUDE.md` | CleanCode, Scope Matrix, scripts |
| **Framework** | `.claude/Framework/CLAUDE.md` | Runtime outputs, temp dir |
| **Memory** | `.claude/Memory/CLAUDE.md` | Three-tier memory |
| **Skills** | `.claude/skills/CLAUDE.md` | 28 skills |
| **Rules** | `.claude/rules/rules.md` | Base rules (CRITICAL) |

---

## Index Files (Machine-Readable)

| File | Content |
|------|---------|
| `.claude/core/index/agents.json` | Agent selection index: scope scores, useCases, invocation syntax |

**Agent Selection**: Use `.claude/core/index/agents.json` for programmatic agent selection. Contains:
- `scope.primary.domain` + `scope.primary.score` for best match
- `scope.secondary` for fallback domains
- `useCases` array for quick decision
- `invocation.syntax` for exact Task() call format

---

## MCP Infrastructure

```
desktopCommander: Terminal + File ops (preferred)
playwright:        UI testing + Browser automation
```

**Setup**: `node .claude/core/scripts/setup/mcp-setup.js --install`

---

## Critical Scripts

| Script | Purpose |
|--------|---------|
| `core/scripts/setup/mais-start.js` | Framework init |
| `core/scripts/operativa/memory-bank-writer.js` | Session logging |
| `core/scripts/executor/tui-dashboard.js` | Real-time monitoring |
| `core/scripts/preflight/ucp.js` | Context Provider |
| `core/scripts/preflight/mws.js` | Memory Warmup |

---

## Memory (Three-Tier)

| File | Purpose |
|------|---------|
| `agentMemory.json` | Agent logs |
| `frameworkMemory.json` | Knowledge base |
| `maisMemory.json` | Behavioral patterns |

---

## Agents (20) - F0-F8 Protocol

**Breakdown**: 3 orchestrators | 10 legion (parallel) | 7 specialists

**Index**: `.claude/core/index/agents.json` (use for selection decisions)

Key: `mais_master_orchestrator`, `mais_technical_excellence`, `mais_back_api_platform`, `mais_frontend_ui_platform`, `mais_quality_assurance`, `mais_security_specialist`, `mais_z_legion[1-10]`

**Full list**: `.claude/agents/CLAUDE.md`

---

## Commands (8)

| Command | Purpose |
|---------|---------|
| /mais_start | Init framework |
| /mais_prd_gen | PRD/Specs |
| /mais_plan_creator | Plan |
| /mais_executor | Execute |
| /mais_analyst_debug | Analyze |
| /mais_fixer | Fix |

**Workflow**: Start -> PRD -> Plan -> Executor -> Analyst -> Fixer

---

## Skills (28)

Frontend: `mais-frontend-design-patterns`, `mais-shadcn-compact`, `mais-tailwind-complete`
Backend: `mais-backend-mastery`, `senior-backend`
Languages: `mais-typescript`, `mais-python`, `mais-java`, `mais-js`
Ops: `mais-ops-reliability`, `mais-playwright`

**Full list**: `.claude/skills/CLAUDE.md`

---

## Scope Matrix

| Scope | Time (IA) | QA |
|-------|-----------|-----|
| PoC | <2.5h | LINT+BUILD+SMOKE |
| MVP | <5h | +UNIT |
| Production | <20h | +MANUAL+LOG+A11Y |

**Full**: `.claude/core/scopeMatrix/scope-matrix.md`

---

## Error Codes

`ANALYST-*`, `FIXER-*`, `PLAN-*`, `EXEC-*`, `PRD-*`

**Full**: `.claude/core/templates/errors/errors.md`

---

## Test Framework

**Runner**: `node .claude/core/test/runner.js`

| Suite | Critical | Coverage |
|-------|----------|----------|
| Cascade v2.0 | YES | Context system |
| Changelog | YES | Generate, hooks |
| Preflight | YES | UCP, MWS |
| Memory | YES | Three-tier |
| Agents | YES | Structure F0-F8 |
| Skills | YES | SKILL.md |
| Commands | YES | Workflow chain |
| Integration | YES | End-to-end |
| TOON | no | Token optimization |
| Operativa | no | Scripts |
| Planning | no | PRD engine |
| Setup | no | Init scripts |

**Usage**: `node .claude/core/test/runner.js [--suite=name] [--verbose]`

---

## Critical Rules

1. **No Simulation** - Declare `RUNNABILITY_GAP` if cannot verify
2. **Contract Integrity** - Never invent contracts/routes/fields
3. **Root Garbage Prevention** - Use `.claude/Framework/temp/`
4. **ASCII 7-bit** - No emojis in operational output
5. **Evidence Required** - Attach command, cwd, output

---

## Canary Test

"Status Check" -> "Systems Nominal"

---

*MAIS+ Framework v9.9.1*
