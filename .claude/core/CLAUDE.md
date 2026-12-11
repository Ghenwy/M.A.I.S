# CORE - MAIS+ Framework v10.3.2

Core infrastructure: cleanCode rules, scripts, scope matrix, shared utilities.

---

## Claude Cascade

| Component | Path | Content |
|-----------|------|---------|
| **SOT** | `.claude/CLAUDE.md` | Primary reference |
| Agents | `.claude/agents/CLAUDE.md` | 35 agents, F0-F8 |
| Commands | `.claude/commands/CLAUDE.md` | 14 commands |
| **Core** | THIS FILE | CleanCode, scripts |
| Framework | `.claude/Framework/CLAUDE.md` | Outputs, inventario |
| Memory | `.claude/Memory/CLAUDE.md` | Three-tier |
| Skills | `.claude/skills/CLAUDE.md` | 32 skills |
| Templates | `.claude/templates/CLAUDE.md` | Schemas, prompts, shared |
| Rules | `.claude/rules/rules.md` | Base rules (CRITICAL) |

---

## Directory Structure

```
.claude/core/
|-- brandBook/           # MAIS+ design tokens
|-- cleanCode/           # 26 language profiles (YAML)
|-- context/             # Cascade v2.0 context system
|-- index/               # Machine-readable indexes (agents.json)
|-- playBooks/           # Operational guides (VERIFIED)
|-- scopeMatrix/         # Project scope definitions
|-- scripts/
|   |-- shared/          # SHARED UTILITIES (v10.3.2+) - 30 utils, see below
|   `-- build/ changelog/ github/ hardening/ executor/ notifications/
|       operativa/ output-filter/ planning/ preflight/ research/ setup/ toon/
|-- software/
|   `-- MaisMcp/         # MCP server nativo (8 tools, hexagonal arch) -- .claude/rules/mcp-rules.md
`-- test/                # Test framework (77 suites, runner.js)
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
| scripts/output-filter/hook.js | PreToolUse (Bash) passthrough: always answers `{}` (exit 0), never approves or rewrites (package 0.3) |
| scripts/output-filter/analytics.js | Token savings stats: gain() reads filter-stats.jsonl |

---

## PlayBooks

**Location**: `.claude/core/playBooks/`

| PlayBook | Purpose | Verified |
|----------|---------|----------|
| github.md | GitHub API operations (15 sections + Phase 2-4 + WebOS) | 2026-03-06 |
| framework-context-sync.md | Context sync (CLAUDE.md + Cascade + TreeRAG + Indexes) | 2026-03-02 |
| gitlab.md | GitLab API v4 read operations on any instance (pipelines, issues, MRs, registry) | DRAFT |
| remote-workspace-setup.md | Copy the project to a remote server over SSH (/remote-sync) | DRAFT |
| agent-eval.md | Agent evaluation protocol and scoring criteria | DRAFT |
| flaky-test-remediation.md | Flaky test detection and root cause remediation | DRAFT |
| rsi-loop.md | RSI loop execution and monitoring protocol | DRAFT |
| quality-pipeline-complete.md | Complete quality pipeline: 13 phases, CleanCode+Sec+QA+Perf+Release | 2026-03-20 |

---

## Shared Utilities (30)

All 30 utilities in `.claude/core/scripts/shared/` -- use these to eliminate code duplication. Core: `file-utils.js`, `project-root.js`, `framework-version.js`, `settings-loader.js`, `yaml-loader.js`. Pipeline: `pipeline-context-sync.js`. State: `state-sync.js`, `state-bridge.js`. Persistence: 6 versioned-persistence*.js modules. Others: arg-parser, batch-runner, compatibility-bridge, constraint-validator, frontmatter-parser, gate-emitter, memory-normalizers, minimum-subphases, output-chunker, phase-checkpoint, preflight-protocol, progress-indicator, resolver-base, sequence-manager, spec-validator, toon-helper. See directory for details.

---
*MAIS+ Framework v10.3.2 | Core Module*
