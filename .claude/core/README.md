# CORE - MAIS+ Framework v10.0.0

Core infrastructure: cleanCode rules, scripts, templates, scope matrix, brandBook.

---

## Purpose

Core provides the foundational infrastructure for MAIS+ Framework:
- **cleanCode/**: Language-specific code quality rules (26 profiles)
- **scripts/**: Operational JavaScript tools
- **templates/**: Reusable templates for plans, specs, errors
- **scopeMatrix/**: Project scope definitions and QA gates
- **brandBook/**: MAIS+ design tokens and identity

---

## Structure

```
.claude/core/
|-- CLAUDE.md              # Module overview (cascade entry)
|-- README.md              # This file
|-- brandBook/
|   |-- MAIS-brandbook.md  # Design tokens, color palette, typography
|-- cleanCode/
|   |-- index.yaml         # Stack index with aliases
|   |-- {stack}.yaml       # 26 language profiles
|-- scopeMatrix/
|   |-- scope-matrix.md    # PoC/MVP/MVP+/Production/Enterprise
|-- scripts/
|   |-- build/             # agent-indexer.js
|   |-- changelog/         # generate.js, common.js, install-hook.js
|   |-- a11y/              # a11y-quick-checks.js
|   |-- executor/          # tui-dashboard.js, launch-tui.js
|   |-- legion/            # sync-legion-agents.js
|   |-- operativa/         # memory-bank-writer.js, session-analyzer.js
|   |-- planning/          # complexity-analyzer.js, learning-prd-engine.js
|   |-- preflight/         # ucp.js, mws.js, memory-check.js
|   |-- hardening/         # framework-health.js, release-gate.js, drift-detector.js
|   |-- research/          # parallel-aggregator.js
|   |-- setup/             # mcp-setup.js, mais-start.js
|   |-- toon/              # toon-manager.js, toon-sync.js
|-- contracts/
|   |-- script-registry.json
|   |-- hook-registry.json
|   |-- deprecations.json
|   `-- compat-window.json
|-- templates/
|   |-- errors/            # errors.md (error code definitions)
|   |-- executor/          # predictive.md, self_healing.md, tui_dashboard.md
|   |-- hardening/         # framework_health_report.schema.json
|   |-- plans/             # Plan templates
|   |-- progress/          # progress_executor.json template
|   |-- specs/             # spec_plan.json, stack-compatibility-matrix.json
|-- hooks/
|   |-- subagent-preflight.md
|-- playBooks/
|   |-- agentsPreflight.md      # Agent preflight protocol
|   |-- github.md               # GitHub API operations (VERIFIED)
```

---

## CleanCode Rules

**Location**: `.claude/core/cleanCode/`

### Limits (Industry Standards)

| Metric | Limit |
|--------|-------|
| Complexity | 15 CCN per function max |
| Function size | 125 LOC max |
| Module size | 650 LOC max |
| Nesting depth | 5 levels max |

### Profiles (26)

| Category | Stacks |
|----------|--------|
| **Frontend** | react, vue, angular, astro, html5, styles, flutter, dart |
| **Backend** | nodejs, express, fastapi, django, flask, springboot, java, go, rust, php, dotnet |
| **Languages** | typescript, javascript, python, java, go, rust |
| **Other** | general, mcp, testing |

### Usage

```javascript
// Agent runtime check
INPUT:  project_root (package.json | requirements.txt | pom.xml | go.mod | *.csproj)
ACTION: Read COMPLETE .claude/core/cleanCode/{detected_stack}.yaml
OUTPUT: Apply ALL rules | VIOLATION -> BLOCK
```

### Index (index.yaml)

```yaml
stacks: { angular, astro, dart, django, dotnet, express, fastapi, flask, flutter, general, go, html5, java, javascript, mcp, nodejs, php, python, react, rust, springboot, styles, testing, typescript, vue }
aliases: { js: javascript, ts: typescript, node: nodejs, py: python, golang: go, csharp: dotnet }
```

---

## Scope Matrix

**Location**: `.claude/core/scopeMatrix/scope-matrix.md`

### Table 1: Time & Quality

| Scope | Human Time | IA Time | Quality Target |
|-------|------------|---------|----------------|
| PoC | <24h | <2.5h | 40% min, 60% core |
| MVP | <80h | <5h | 40% min, 60% affected |
| MVP+ | <168h | <8.3h | 40% min, 60% core |
| Production | <360h | <20h | 40% min, 60% scope |
| Enterprise | <720h | <50h | 40% min, 60% global |

### Table 2: QA Gates

| Scope | Required QA |
|-------|-------------|
| PoC | LINT + BUILD + SMOKE + (UNIT or FUNC) |
| MVP | + UNIT in critical modules |
| MVP+ | + E2E; VISUAL if UI |
| Production | + MANUAL + LOG + A11Y if UI |
| Enterprise | Same as Production |

### Table 3: Functional Scope

| Scope | Functional Expectation |
|-------|------------------------|
| PoC | Basic but complete main flow |
| MVP | All primary user flows |
| MVP+ | MVP + beta-detected needs |
| Production | MVP+ + error handling, edge cases |
| Enterprise | Full defined scope, robust |

---

## Critical Scripts

### Setup

| Script | Purpose |
|--------|---------|
| `setup/mais-start.js` | Framework initialization after clone |
| `setup/mcp-setup.js` | MCP configuration (desktopCommander, playwright) |
| `hardening/framework-health.js` | Consolidated health report + P0/P1 gate |
| `hardening/release-gate.js` | Final production PASS/BLOCK decision |
| `hardening/drift-detector.js` | Spec/runtime/template drift matrix |
| `hardening/hook-health.js` | Hook integrity and registry validation |
| `hardening/script-usage-audit.js` | ACTIVE/LEGACY/ORPHAN/INTERNAL inventory |

### Operativa

| Script | Purpose |
|--------|---------|
| `operativa/memory-bank-writer.js` | Write to three-tier memory system |
| `operativa/session-analyzer.js` | Parse JSONL with heuristic categorization |
| `operativa/status-line.js` | Status line updates |
| `operativa/auto-memory-save.js` | Automatic memory persistence |
| `operativa/contract-evolution-tracker.js` | Track contract changes |

### Executor

| Script | Purpose |
|--------|---------|
| `executor/tui-dashboard.js` | Real-time execution monitoring |
| `executor/launch-tui.js` | Cross-platform TUI launcher |

### Changelog

| Script | Purpose |
|--------|---------|
| `changelog/generate.js` | Generate changelog from git |
| `changelog/common.js` | Shared functions (git, parsing) |
| `changelog/install-hook.js` | Install git commit hook |
| `changelog/release-notes.js` | Generate release notes |
| `changelog/commit-quality-gate.js` | Validate commit messages |

### Preflight

| Script | Purpose |
|--------|---------|
| `preflight/ucp.js` | Universal Context Provider |
| `preflight/mws.js` | Memory Warmup System |
| `preflight/memory-check.js` | Memory health check |
| `preflight/preflight-cert.js` | Certificate generation |
| `preflight/preflight-escalate.js` | Escalation handling |
| `preflight/temp-enforcer.js` | Temp file enforcement |

### Toon (Optimization)

| Script | Purpose |
|--------|---------|
| `toon/toon-manager.js` | TOON file management |
| `toon/toon-sync.js` | Sync TOON with JSON |

---

## Hardening Outputs

| Artifact | Path |
|----------|------|
| Framework health report | `.claude/Framework/reports/hardening/latest/framework_health_report.json` |
| Drift report | `.claude/Framework/reports/hardening/latest/drift_report.json` |
| Script usage audit | `.claude/Framework/reports/hardening/latest/script_usage_audit.json` |
| Hook health report | `.claude/Framework/reports/hardening/latest/hook_health_report.json` |
| Release gate report | `.claude/Framework/reports/hardening/latest/release_gate_report.json` |
| Production certification | `.claude/Framework/certifications/production-ready-YYYY-MM-DD.json` |

---

## BrandBook

**Location**: `.claude/core/brandBook/MAIS-brandbook.md`

### Color Palette

| Token | Color | Use |
|-------|-------|-----|
| `mais-navy` | #0B0B45 | Dark background, danger |
| `mais-blue` | #1E90FF | Primary actions, links |
| `mais-cyan` | #00BFFF | Info, highlights |
| `mais-sky` | #87CEEB | Secondary accents |
| `mais-green` | #32CD32 | Success |
| `mais-lime` | #7FFF00 | Warnings, highlights |
| `mais-ink` | #333333 | Text primary |
| `mais-white` | #FFFFFF | Background, cards |

### Typography

**AVOID**: Inter, Roboto, Arial, system fonts

**USE**: Clash Display, Satoshi, Cormorant Garamond, DM Sans

### Domains

| Domain | Use Case | Primary Color |
|--------|----------|---------------|
| `product_ui` | Internal tools, dashboards | mais-navy, mais-blue |
| `marketing` | Public pages | Variants: general, developers, systems, admin |

---

## PlayBooks

**Location**: `.claude/core/playBooks/`

### Available PlayBooks

| PlayBook | Purpose | Status |
|----------|---------|--------|
| `agentsPreflight.md` | Agent preflight protocol (F0-F8) | Active |
| `github.md` | GitHub API operations - Workflows, Issues, PRs, Branches, Releases, Webhooks | **VERIFIED** 2026-02-19 |

### GitHub PlayBook Content

```
- Repository Info (verified stats, labels, languages)
- Workflows (CI/CD monitoring, rerun, cancel)
- Branches (current: feature/improvements, master)
- Issues (4 open, label management)
- Pull Requests (create, merge, workflows)
- Releases (workflow, 0 current)
- Webhooks (0 configured, event types)
- Contributors (1: Ghenwy, 47 commits)
- Languages (JS 85%, Python 14%, PS 1%)
- Token Status (storage, scopes)
- API Reference (internal functions)
- Common Workflows (debug CI, feature PR, hotfix)
- Error Codes (5 types + solutions)
- Cheatsheet (quick commands)
- Endpoints Tested (16 verified API calls)
```

---

## Templates

### Executor Templates

| Template | Purpose |
|----------|---------|
| `executor/predictive.md` | E10 risk detection patterns |
| `executor/self_healing.md` | E11 auto-recovery system |
| `executor/memory_bank.md` | E12 memory structure |
| `executor/tui_dashboard.md` | E13 terminal UI |
| `executor/output_formatting.md` | ANSI colors, progress bars |
| `executor/error_codes.md` | EXEC-* codes |

### Spec Templates

| Template | Purpose |
|----------|---------|
| `specs/spec_plan.json` | PRD output structure |
| `specs/stack-compatibility-matrix.json` | Stack conflict detection |

### Error Templates

| Template | Purpose |
|----------|---------|
| `errors/errors.md` | ANALYST-*, FIXER-*, PLAN-*, EXEC-*, PRD-* codes |

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `agents/` | Agents load cleanCode profiles at runtime |
| `commands/` | Commands use scripts for setup, execution |
| `skills/` | Skills reference brandBook tokens |
| `Memory/` | Scripts write to memory files |
| `Framework/` | Templates define output structures |

---

## Key Files

| File | Purpose |
|------|---------|
| `cleanCode/index.yaml` | Stack lookup and aliases |
| `scopeMatrix/scope-matrix.md` | Time/QA definitions |
| `scripts/operativa/memory-bank-writer.js` | Core memory persistence |
| `scripts/setup/mais-start.js` | Framework init |
| `brandBook/MAIS-brandbook.md` | Design tokens |

---

*MAIS+ Framework v10.1.0 | Core Module | Hardening-enabled*
