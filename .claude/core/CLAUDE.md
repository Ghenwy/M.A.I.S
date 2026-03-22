# CORE - MAIS+ Framework v10.3.2

Core infrastructure: cleanCode rules, scripts, scope matrix, shared utilities.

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
|   |-- shared/          # SHARED UTILITIES (v10.3.2+) - 35 utils, see below
|   |-- build/           # agent-indexer.js
|   |-- changelog/       # generate.js, install-hook.js
|   |-- github/          # github-actions.js (CLI helper)
|   |-- hardening/       # framework-health.js, release-gate.js, drift-detector.js
|   |-- executor/        # tui-dashboard.js
|   |-- legion/          # sync-legion-agents.js
|   |-- notifications/   # Telegram notification system (14 modules)
|   |-- operativa/       # memory-bank-writer.js
|   |-- output-filter/   # PreToolUse token compression: hook.js + run.js + filter-engine.js + analytics.js + catalog/ (9 JSON)
|   |-- planning/        # complexity-analyzer.js, learning-prd-engine.js
|   |-- preflight/       # ucp.js, mws.js
|   |-- research/        # parallel-aggregator.js
|   |-- script_*/        # Command-specific scripts
|   |-- setup/           # mcp-setup.js, mais-start.js
|   `-- toon/            # toon-manager.js
`-- test/                # Test framework (38 suites)
    |-- runner.js        # Master test runner
    |-- integration/     # Integration tests (v10.3.2+)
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

**Location**: `.claude/core/cleanCode/` | **Enforcement gates (CCN/LOC/module/nesting)**: `develop_basics.md`

**Profiles** (26): angular, astro, dart, django, dotnet, express, fastapi, flask, flutter, general, go, html5, java, javascript, mcp, nodejs, php, python, react, rust, springboot, typescript, vue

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
| scripts/notifications/notification-hook.js | Telegram lifecycle hook bridge (6 events) |
| scripts/output-filter/hook.js | PreToolUse: intercepts Bash, rewrites to run.js proxy |
| scripts/output-filter/analytics.js | Token savings stats: gain() reads filter-stats.jsonl |

---

## PlayBooks

**Location**: `.claude/core/playBooks/`

| PlayBook | Purpose | Verified |
|----------|---------|----------|
| github.md | GitHub API operations (15 sections + Phase 2-4 + WebOS) | 2026-03-06 |
| framework-context-sync.md | Context sync (CLAUDE.md + Cascade + TreeRAG + Indexes) | 2026-03-02 |
| gitlab.md | GitLab API v4 operations (pipelines, issues, MRs, registry) | 2026-02-27 |
| remote-workspace-setup.md | Remote workspace config for headless Ubuntu servers | DRAFT |
| agent-eval.md | Agent evaluation protocol and scoring criteria | DRAFT |
| flaky-test-remediation.md | Flaky test detection and root cause remediation | DRAFT |
| rsi-loop.md | RSI loop execution and monitoring protocol | DRAFT |
| quality-pipeline-complete.md | Complete quality pipeline: 13 phases, CleanCode+Sec+QA+Perf+Release | 2026-03-20 |

**GitHub PlayBook** includes: Workflows, Issues, PRs, Branches, Releases, Webhooks, Contributors, Languages, API reference, and verified CLI commands.

---

## Shared Utilities (35)

All 35 utilities in `.claude/core/scripts/shared/` -- use these to eliminate code duplication. Core: `file-utils.js`, `project-root.js`, `settings-loader.js`, `yaml-loader.js`. Pipeline: 14 pipeline-*.js modules. State: `state-sync.js`, `state-bridge.js`. Others: arg-parser, batch-runner, chunk-integration, constraint-validator, frontmatter-parser, framework-initializer, minimum-subphases, output-chunker, phase-checkpoint, preflight-protocol, progress-indicator, resolver-base, sequence-manager, spec-validator, toon-helper. See directory for details.

---
*MAIS+ Framework v10.3.2 | Core Module*
