# CORE - MAIS+ Framework v10.2.2

Core infrastructure: cleanCode rules, scripts, scope matrix, shared utilities.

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
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Directory Structure

```
.claude/core/
|-- brandBook/           # MAIS+ design tokens
|-- cleanCode/           # 26 language profiles (YAML)
|-- context/             # Cascade v2.0 context system
|-- index/               # Machine-readable indexes (agents.json)
|-- playBooks/           # Operational guides (VERIFIED)
|   `-- github.md        # GitHub API operations
|-- scopeMatrix/         # Project scope definitions
|-- scripts/
|   |-- shared/          # SHARED UTILITIES (v10.2.2+) ⭐
|   |   |-- file-utils.js           # JSON I/O operations
|   |   |-- sequence-manager.js     # ID generation
|   |   |-- resolver-base.js        # File resolution
|   |   |-- preflight-protocol.js   # Standardized F0
|   |   |-- spec-validator.js       # PRD/Plan validation
|   |   |-- compatibility-bridge.js # Pipeline compatibility
|   |   |-- toon-helper.js          # TOON compression
|   |   |-- state-sync.js           # Cross-command state
|   |   |-- batch-runner.js         # Parallel execution
|   |   `-- progress-indicator.js   # Visual feedback
|   |-- a11y/            # a11y-quick-checks.js
|   |-- build/           # agent-indexer.js
|   |-- changelog/       # generate.js, install-hook.js
|   |-- github/          # github-actions.js (CLI helper)
|   |-- hardening/       # framework-health.js, release-gate.js, drift-detector.js
|   |-- executor/        # tui-dashboard.js
|   |-- legion/          # sync-legion-agents.js
|   |-- notifications/   # Telegram notification system (7 modules)
|   |-- operativa/       # memory-bank-writer.js
|   |-- planning/        # complexity-analyzer.js, learning-prd-engine.js
|   |-- preflight/       # ucp.js, mws.js
|   |-- research/        # parallel-aggregator.js
|   |-- script_*/        # Command-specific scripts
|   |-- setup/           # mcp-setup.js, mais-start.js
|   `-- toon/            # toon-manager.js, toon-sync.js
|-- templates/           # MIGRATED -> .claude/templates/ (legacy symlink)
`-- test/                # Test framework (22+ suites)
    |-- runner.js        # Master test runner
    |-- integration/     # Integration tests (v10.2.2+) ⭐
    |   |-- test-full-pipeline.js
    |   |-- test-prd-to-plan.js
    |   `-- test-plan-to-executor.js
    |-- cascade/         # Cascade v2.0 tests
    |-- agents/          # Agent structure tests
    |-- skills/          # Skill structure tests
    |-- commands/        # Command structure tests
    `-- ...              # More suites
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
| hardening/framework-health.js | Consolidated framework health |
| hardening/release-gate.js | Production PASS/BLOCK decision |
| operativa/memory-bank-writer.js | Session logging |
| preflight/ucp.js | Context provider |
| preflight/mws.js | Memory warmup |
| scripts/github/github-actions.js | GitHub API CLI helper |
| scripts/notifications/index.js | Telegram notifications (init/notify/shutdown) |
| scripts/notifications/notification-hook.js | Lifecycle hook bridge (6 events) |

---

## PlayBooks

**Location**: `.claude/core/playBooks/`

| PlayBook | Purpose | Verified |
|----------|---------|----------|
| github.md | GitHub API operations (15 sections) | 2026-02-19 |
| framework-context-sync.md | Context sync (CLAUDE.md + Cascade + TreeRAG + Indexes) | 2026-03-02 |

**GitHub PlayBook** includes: Workflows, Issues, PRs, Branches, Releases, Webhooks, Contributors, Languages, API reference, and verified CLI commands.

---
*MAIS+ Framework v10.2.2 | Core Module*
