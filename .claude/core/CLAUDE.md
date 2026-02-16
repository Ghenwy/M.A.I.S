# CORE - MAIS+ Framework v9.9.1

Core infrastructure: cleanCode rules, scripts, templates, scope matrix.

---

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | THIS FILE |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Directory Structure

```
.claude/core/
|-- brandBook/           # MAIS+ design tokens
|-- cleanCode/           # 26 language profiles (YAML)
|-- scopeMatrix/         # Project scope definitions
|-- scripts/
|   |-- build/           # agent-indexer.js
|   |-- changelog/       # generate.js
|   |-- executor/        # tui-dashboard.js
|   |-- operativa/       # memory-bank-writer.js
|   |-- planning/        # complexity-analyzer.js
|   |-- preflight/       # ucp.js, mws.js
|   `-- setup/           # mcp-setup.js, mais-start.js
`-- templates/           # plans, progress, specs, errors
```

---

## CleanCode Rules

**Location**: `.claude/core/cleanCode/`

| Metric | Limit |
|--------|-------|
| Complexity | 15 CCN/function |
| Function | 125 LOC max |
| Module | 650 LOC max |
| Nesting | 5 levels max |

**Profiles**: angular, astro, dart, django, dotnet, express, fastapi, flask, flutter, general, go, html5, java, javascript, mcp, nodejs, php, python, react, rust, springboot, typescript, vue (26 total)

---

## Scope Matrix

| Scope | Time (IA) | QA |
|-------|-----------|-----|
| PoC | <2.5h | LINT+BUILD+SMOKE |
| MVP | <5h | +UNIT |
| MVP+ | <8.3h | +E2E |
| Production | <20h | +MANUAL+LOG+A11Y |
| Enterprise | <50h | Same |

---

## Critical Scripts

| Script | Purpose |
|--------|---------|
| setup/mais-start.js | Framework init |
| setup/mcp-setup.js | MCP config |
| operativa/memory-bank-writer.js | Session logging |
| preflight/ucp.js | Context provider |
| preflight/mws.js | Memory warmup |

---
*MAIS+ Framework v9.9.1 | Core Module*
