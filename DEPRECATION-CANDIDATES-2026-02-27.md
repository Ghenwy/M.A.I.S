# Deprecation Candidates Report - MAIS+ Framework

**Date**: 2026-02-27
**Branch**: feature/telegram_notification
**Cutoff**: 2026-02-20 (files not modified in last 7 days)
**Scope**: Scripts, docs, research artifacts, framework temp/cache, loose files
**Excluded**: skills, commands, agents, cleanCode, brandBook, scopeMatrix, templates, rules, CLAUDE.md, settings, package.json, node_modules, .git

---

## Executive Summary

| Category | Files | Estimated Size | Action |
|----------|-------|---------------|--------|
| DEAD (delete safe) | 18 | ~380 KB | DELETE |
| STALE (needs review) | 31 | ~620 KB | REVIEW |
| RESEARCH ARTIFACTS (served purpose) | 11 | ~150 KB | DELETE |
| TEMP/CACHE (cleanable) | 57 | ~520 KB | DELETE |
| OLD COMMAND ARTIFACTS (historical) | ~106 | ~900 KB | DELETE/ARCHIVE |
| **TOTAL** | **~223** | **~2.57 MB** | |

---

## 1. DEAD -- Not Modified in 7+ Days AND Not Referenced

These files have zero or negligible external references and have not been modified since before 2026-02-20.

| # | Full Path | Last Git Modification | Referenced By | Recommendation |
|---|-----------|----------------------|---------------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/docs/COMMAND-CONTRACTS-MATRIX.md` | 2026-02-25 (PR #7 merge) | NONE | DELETE |
| 2 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/docs/HOOKS-MATCHERS-GUIDE.md` | 2026-02-25 (PR #7 merge) | Self-references MCP-SETUP only | DELETE |
| 3 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/docs/MEMORY-MAINTENANCE-AUTOPILOT.md` | 2026-02-25 (PR #7 merge) | NONE | DELETE |
| 4 | `/home/eco-user/projects/M.A.I.S/.claude/core/playBooks/remote-workspace-setup.md` | 2026-02-25 (PR #7 merge) | NONE (only self-referencing mcp-setup.js) | DELETE |
| 5 | `/home/eco-user/projects/M.A.I.S/.claude/docs/FRAMEWORK-AUDIT.md` | 2026-02-25 (PR #7 merge) | Only itself | DELETE |
| 6 | `/home/eco-user/projects/M.A.I.S/.claude/reports/FRAMEWORK-FIX-AUDIT-VERIFIED-2026-02-24.md` | 2026-02-25 (PR #7 merge) | NONE | DELETE |
| 7 | `/home/eco-user/projects/M.A.I.S/.claude/launch.toon` | Untracked (fs: 2026-02-26) | NONE | DELETE |
| 8 | `/home/eco-user/projects/M.A.I.S/.claude/reports/snippets-quality-report.toon` | Untracked (fs: 2026-02-26) | snippet-quality-scorer.js (TOON is duplicate of .json) | DELETE |
| 9 | `/home/eco-user/projects/M.A.I.S/.claude/core/Framework/temp/monitoring/remote-monitor-history.json` | Untracked | remote-monitor.js writes here | DELETE (misplaced path) |
| 10 | `/home/eco-user/projects/M.A.I.S/.claude/core/Framework/temp/monitoring/remote-monitor-history.toon` | Untracked | remote-monitor.js (TOON duplicate) | DELETE (misplaced path) |
| 11 | `/home/eco-user/projects/M.A.I.S/.claude/core/Framework/monitoring/remote-monitor.html` | Untracked | remote-monitor.js generates it | DELETE (misplaced path) |
| 12 | `/home/eco-user/projects/M.A.I.S/.claude/core/test/cascade/.claude/Framework/cache/cascade-cache.toon` | Untracked | Test artifact (nested .claude/) | DELETE |
| 13 | `/home/eco-user/projects/M.A.I.S/.claude/core/test/cascade/.claude/Framework/cache/cascade-cache.json` | Untracked | Test artifact (nested .claude/) | DELETE |
| 14 | `/home/eco-user/projects/M.A.I.S/.claude/core/test/integration/.claude/Framework/temp/logs/cascade.log` | Untracked | Test artifact (nested .claude/) | DELETE |
| 15 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/DocContratos/Architecture/evidence.toon` | Untracked (fs: 2026-02-26) | TOON duplicate of evidence.json | DELETE |
| 16 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/Documentacion/planificadores/2026-02-26-ideas-ranked.toon` | Untracked | TOON duplicate of .json | DELETE |
| 17 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/prompt-enhancer-context.toon` | Untracked (fs: 2026-02-26) | NONE (TOON of .json that is tracked) | DELETE |
| 18 | `/home/eco-user/projects/M.A.I.S/.claude/core/scripts/prompt-enhancer/.enhanced-prompt.tmp` | Untracked (fs: 2026-02-27) | prompt-enhancer-hook.js (runtime output) | DELETE |

---

## 2. STALE -- Not Modified in 7+ Days BUT Still Referenced

These files are old but still actively imported/referenced by other code. They need review to determine if they are still needed or should be updated.

### 2a. Core Scripts (Last Modified: 2026-02-13)

| # | Full Path | Last Git Modification | Referenced By | Recommendation |
|---|-----------|----------------------|---------------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/core/scripts/changelog/commit-quality-gate.js` | 2026-02-13 | install-hook.js, README.md, tests, hardening reports (5+) | KEEP -- active infrastructure |
| 2 | `/home/eco-user/projects/M.A.I.S/.claude/core/scripts/changelog/install-hook.js` | 2026-02-13 | README.md, CLAUDE.md, tests, hardening reports (5+) | KEEP -- active infrastructure |
| 3 | `/home/eco-user/projects/M.A.I.S/.claude/core/scripts/changelog/release-notes.js` | 2026-02-13 | README.md, tests, inventario, hardening reports (5+) | KEEP -- active infrastructure |
| 4 | `/home/eco-user/projects/M.A.I.S/.claude/core/scripts/changelog/generate.js` | 2026-02-13 | 10+ files: CLAUDE.md, context system, build scripts | KEEP -- critical script |
| 5 | `/home/eco-user/projects/M.A.I.S/.claude/core/scripts/operativa/status-line.js` | 2026-02-13 | settings.template.json, mais-start.js, README.md, hardening (5+) | KEEP -- active infrastructure |
| 6 | `/home/eco-user/projects/M.A.I.S/.claude/core/scripts/setup/mcp-setup.js` | 2026-02-15 | rules.md, CLAUDE.md, tests, MCP-SETUP.md (10+) | KEEP -- critical script |

### 2b. Memory Files (Last Modified: 2026-02-13)

| # | Full Path | Last Git Modification | Referenced By | Recommendation |
|---|-----------|----------------------|---------------|----------------|
| 7 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/agentMemory.json` | 2026-02-13 | 10+ scripts: cascade, preflight, memory-bank-writer, mais-start | KEEP -- core memory |
| 8 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/frameworkMemory.json` | 2026-02-13 | 10+ scripts: cascade, preflight, memory-bank-writer, mais-start | KEEP -- core memory |
| 9 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/maisMemory.json` | 2026-02-13 | 10+ scripts: cascade, preflight, memory-bank-writer, mais-start | KEEP -- core memory |
| 10 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/agentMemoryLD.json` | 2026-02-13 | 8+ scripts: memory-maintenance, memory-bank-writer, tests | KEEP -- core memory |
| 11 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/agentMemoryLD.template.json` | 2026-02-13 | 3 files: memory test, runner, structure-validator | KEEP -- template |
| 12 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/agentMemory.template.json` | 2026-02-13 | memory-bank-writer.js, tests, README | KEEP -- template |
| 13 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/frameworkMemory.template.json` | 2026-02-13 | memory-bank-writer.js, tests, README | KEEP -- template |
| 14 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/maisMemory.template.json` | 2026-02-13 | memory-bank-writer.js, tests, README | KEEP -- template |

### 2c. Framework Docs & Inventory (Last Modified: 2026-02-25 via PR #7 merge)

| # | Full Path | Last Git Modification | Referenced By | Recommendation |
|---|-----------|----------------------|---------------|----------------|
| 15 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/docs/MCP-SETUP.md` | 2026-02-25 | rules.md, CLAUDE.md, inventario (5 refs) | KEEP -- active reference |
| 16 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/00-resumen-ejecutivo.md` | 2026-02-25 | CLAUDE.md, context_tree, self-refs | REVIEW -- may be outdated |
| 17 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/01-estructura-directorios.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 18 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/02-agentes-comandos.md` | 2026-02-25 | CLAUDE.md reference | REVIEW -- may be outdated |
| 19 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/03-skills-docs.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 20 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/04-scripts-core.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 21 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/05-memory-framework.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 22 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/06-patio-backlog.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 23 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/07-configuracion-build.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 24 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/08-issues-gap-detected.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 25 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/09-metrics-total.md` | 2026-02-25 | CLAUDE.md reference | REVIEW -- may be outdated |
| 26 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/10-scripts-completo.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 27 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/11-skills-completo.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 28 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/12-comandos-agentes-completo.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 29 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/99-VALIDACION-REPORT.md` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |
| 30 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/inventario/validation-report.yaml` | 2026-02-25 | Internal inventario refs | REVIEW -- may be outdated |

### 2d. Other Stale Files

| # | Full Path | Last Git Modification | Referenced By | Recommendation |
|---|-----------|----------------------|---------------|----------------|
| 31 | `/home/eco-user/projects/M.A.I.S/.claude/core/hooks/subagent-preflight.md` | 2026-02-13 | core/README.md (1 ref) | REVIEW -- minimal reference, possibly superseded |

---

## 3. RESEARCH ARTIFACTS -- One-Time Use Reports (Untracked TOON Duplicates)

These are `.toon` compressed versions of already-tracked `.json` evidence files. The `.json` files are committed and the `.toon` files are runtime duplicates. All related to the Telegram notification feature (Issue #11/#12), which is now implemented.

| # | Full Path | FS Date | JSON Tracked? | Recommendation |
|---|-----------|---------|---------------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/bidirectional-cli-agent-control-2026/evidence.toon` | 2026-02-26 | Yes | DELETE |
| 2 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/claude-code-hooks-bidirectional-2026/evidence.toon` | 2026-02-26 | Yes | DELETE |
| 3 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/claude-code-sdk-2026/evidence.toon` | 2026-02-27 | Yes | DELETE |
| 4 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/ipc-state-sync-nodejs-2026/evidence.toon` | 2026-02-26 | Yes | DELETE |
| 5 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/notification-system-architecture/evidence.toon` | 2026-02-26 | Yes | DELETE |
| 6 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/openclaw-unified-session-2026/evidence.toon` | 2026-02-27 | Yes | DELETE |
| 7 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/pty-input-injection-linux/evidence.toon` | 2026-02-26 | Yes | DELETE |
| 8 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/telegram-bot-api-2026/evidence.toon` | 2026-02-26 | Yes | DELETE |
| 9 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/telegram-bot-security-bidirectional/evidence.toon` | 2026-02-26 | Yes | DELETE |
| 10 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/telegram-mini-apps-advanced-2026/evidence.toon` | 2026-02-26 | Yes | DELETE |
| 11 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/research/telegram-remote-control-chatops/evidence.toon` | 2026-02-26 | Yes | DELETE |

---

## 4. TEMP/CACHE -- Runtime Generated Files (All Untracked, Safe to Clean)

### 4a. Framework Temp (25 files, ~324 KB)

| # | Full Path | FS Date | Recommendation |
|---|-----------|---------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/agents/session-analysis-2b2c85b0-*.json` | 2026-02-27 | DELETE |
| 2 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/agents/session-analysis-2b2c85b0-*.toon` | 2026-02-27 | DELETE |
| 3 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/agents/session-analysis-3accdb0a-*.json` | 2026-02-27 | DELETE |
| 4 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/agents/session-analysis-3accdb0a-*.toon` | 2026-02-27 | DELETE |
| 5 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/agents/test-telegram-e2e.js` | 2026-02-26 | DELETE |
| 6 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/e2e-smoke-test.js` | 2026-02-26 | DELETE |
| 7 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/notifications-mock.log` | 2026-02-26 | DELETE |
| 8 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/scripts/build-prompts.js` | 2026-02-26 | DELETE |
| 9 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/context-tests/test-entry.json` | 2026-02-26 | DELETE |
| 10 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/zhipuai_state.json` | 2026-02-27 | DELETE |
| 11 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/logs/memory-maintenance.log` | 2026-02-27 | DELETE |
| 12 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/contracts/evolution.json` | Untracked | DELETE |
| 13 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/contracts/evolution.toon` | Untracked | DELETE |
| 14 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/state-sync.json` | Untracked | DELETE |
| 15 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/state-sync.toon` | Untracked | DELETE |
| 16-21 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/bot-ipc/` (6 runtime files) | Active | KEEP (active daemon IPC) |

### 4b. Framework Cache (7 files, ~168 KB)

| # | Full Path | FS Date | Recommendation |
|---|-----------|---------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/cache/cascade-cache.toon` | 2026-02-26 | DELETE (regenerable) |
| 2 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/cache/cascade-versions/v-2026-02-16T15-34-10-851Z.toon` | 2026-02-26 | DELETE (regenerable) |
| 3 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/cache/tfidf-index.toon` | 2026-02-26 | DELETE (regenerable) |

### 4c. Preflight Certificates (15 files, ~60 KB)

These are one-time execution certificates. Historical records with no ongoing reference.

| # | Path Pattern | Recommendation |
|---|-------------|----------------|
| 1-15 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/preflight/certificates/CERT-*.json` (15 files) | DELETE all |

### 4d. Preflight Escalations (15 files, ~72 KB)

One-time escalation records. JSON + TOON duplicates.

| # | Path Pattern | Recommendation |
|---|-------------|----------------|
| 1-15 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/preflight/escalations/ESC-*.json` + `.toon` + `escalations.jsonl` (15 files) | DELETE all |

### 4e. Metrics Self-Correction TOON Files (8 files, ~64 KB)

Untracked TOON duplicates of tracked JSON metrics.

| # | Path Pattern | FS Date | Recommendation |
|---|-------------|---------|----------------|
| 1-8 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/metrics/self_correction/aggregate_daily_2026-02-*.toon` | 2026-02-26 | DELETE (TOON duplicates) |
| 9 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/metrics/snippet-quality-report.toon` | 2026-02-26 | DELETE (TOON duplicate) |

### 4f. Certifications TOON Files (3 files, ~12 KB)

| # | Path Pattern | Recommendation |
|---|-------------|----------------|
| 1-3 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/certifications/production-ready-2026-02-*.toon` | DELETE (regenerable) |

### 4g. Hardening Reports TOON Duplicates (5 files, ~40 KB)

| # | Path Pattern | Recommendation |
|---|-------------|----------------|
| 1-5 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/reports/hardening/latest/*.toon` | DELETE (TOON duplicates of tracked .json) |

### 4h. Framework Logs (1 file)

| # | Full Path | Recommendation |
|---|-----------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/logs/bot-daemon.log` | DELETE (runtime log) |

### 4i. Agent Report TOON Duplicates (8 files)

| # | Path Pattern | Recommendation |
|---|-------------|----------------|
| 1-8 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/agents/*/reports/*.toon` (8 files) | DELETE (TOON duplicates of tracked .json) |

### 4j. Memory TOON Files (5 files, untracked)

| # | Full Path | Recommendation |
|---|-----------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/agentMemory.toon` | DELETE (TOON of tracked .json) |
| 2 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/agentMemoryLD.toon` | DELETE (TOON of tracked .json) |
| 3 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/frameworkMemory.toon` | DELETE (TOON of tracked .json) |
| 4 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/frameworkMemoryLD.json` | REVIEW (untracked JSON -- may need committing) |
| 5 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/frameworkMemoryLD.toon` | DELETE (TOON duplicate) |
| 6 | `/home/eco-user/projects/M.A.I.S/.claude/Memory/maisMemory.toon` | DELETE (TOON of tracked .json) |

### 4k. Core Context/Contracts/Data TOON Duplicates (6 files, untracked)

| # | Full Path | Recommendation |
|---|-----------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/core/context/cascade-keywords.toon` | DELETE (TOON of tracked .json) |
| 2 | `/home/eco-user/projects/M.A.I.S/.claude/core/context/context_tree.toon` | DELETE (TOON of tracked .json) |
| 3 | `/home/eco-user/projects/M.A.I.S/.claude/core/contracts/compat-window.toon` | DELETE (TOON of tracked .json) |
| 4 | `/home/eco-user/projects/M.A.I.S/.claude/core/contracts/deprecations.toon` | DELETE (TOON of tracked .json) |
| 5 | `/home/eco-user/projects/M.A.I.S/.claude/core/contracts/hook-registry.toon` | DELETE (TOON of tracked .json) |
| 6 | `/home/eco-user/projects/M.A.I.S/.claude/core/data/dbz_words.toon` | DELETE (TOON of tracked .json) |

### 4l. Misc Monitoring TOON (1 file)

| # | Full Path | Recommendation |
|---|-----------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/core/scripts/monitoring/dataBase/remote-monitor-history.toon` | DELETE (TOON of tracked .json) |

---

## 5. OLD COMMAND ARTIFACTS -- Historical Pipeline/Execution Outputs

### 5a. PIPE-TEST Artifacts (Pre-2026-02-20, Committed)

34 PIPE-TEST directories (PIPE-TEST-0001 through PIPE-TEST-0036), each containing 2 files (pipeline_context.json + .toon). All dated 2026-02-25 from PR #7 merge but represent historical test runs. Total: ~480 KB.

| # | Path Pattern | Last Git Date | Recommendation |
|---|-------------|---------------|----------------|
| 1-34 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_dev_team/PIPE-TEST-{0001..0036}/` | 2026-02-25 (PR #7) | DELETE -- test pipeline artifacts, historical only |

### 5b. PIPE-TEST Artifacts (Post-2026-02-20, Untracked)

7 PIPE-TEST directories (PIPE-TEST-0037 through PIPE-TEST-0043). Total: ~112 KB.

| # | Path Pattern | Recommendation |
|---|-------------|----------------|
| 1-7 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_dev_team/PIPE-TEST-{0037..0043}/` | DELETE -- untracked test artifacts |

### 5c. Council Session Artifacts (2026-02-21)

| # | Full Path | Last Git Date | Recommendation |
|---|-----------|---------------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_council/COUNCIL-20260221060311/` (20 files) | 2026-02-25 (PR #7) | REVIEW -- historical council session, 268 KB total |
| 2 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_council/COUNCIL-MM211506/` (2 files) | 2026-02-25 (PR #7) | DELETE -- appears to be duplicate/compressed version |

### 5d. Old Executor/Fixer/Plan Artifacts (Pre-Telegram Feature)

| # | Full Path | Last Git Date | Referenced By | Recommendation |
|---|-----------|---------------|---------------|----------------|
| 1 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_executor/executor_memory_v2.json` | 2026-02-25 (PR #7) | NONE (replaced by executor_memory.json) | DELETE |
| 2 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_executor/executor_memory_v2.toon` | 2026-02-25 (PR #7) | NONE | DELETE |
| 3 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_executor/progress_executor.toon` | 2026-02-25 (PR #7) | NONE | DELETE |
| 4 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_executor/snapshots/` (1 file) | 2026-02-25 (PR #7) | NONE | DELETE |
| 5 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_fixer/FIX-6411-0001/` (2 files) | 2026-02-25 (PR #7) | NONE | DELETE |
| 6 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_fixer/FIX-CHECK-0001/` (2 files) | 2026-02-25 (PR #7) | NONE | DELETE |
| 7 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_plan_creator/api-json-to-csv-0022/` | 2026-02-25 (PR #7) | NONE (old project) | DELETE |
| 8 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_plan_creator_atdd/api-json-to-csv-0022/` | 2026-02-25 (PR #7) | NONE (old project) | DELETE |
| 9 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_plan_mode/mais-plan-king-cold-*/` | 2026-02-25 (PR #7) | NONE (old plan session) | DELETE |
| 10 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_prd_gen/api-json-to-csv-0022.json` | 2026-02-25 (PR #7) | NONE (old project) | DELETE |
| 11 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_prd_gen/api-json-to-csv-0022.toon` | 2026-02-25 (PR #7) | NONE (old project) | DELETE |
| 12 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_prd_gen/ops-reliability-assessment.md` | 2026-02-25 (PR #7) | NONE | DELETE |
| 13 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_prd_gen/qops-report.yaml` | 2026-02-25 (PR #7) | NONE | DELETE |
| 14 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_prd_gen/evidence.json` | 2026-02-25 (PR #7) | NONE (generic evidence) | REVIEW |
| 15 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_prd_gen/evidence.toon` | 2026-02-25 (PR #7) | NONE | DELETE |
| 16 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_dev_team/PIPE-AUDI-0015/` (2 files) | 2026-02-25 (PR #7) | NONE | DELETE |
| 17 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_dev_team/PIPE-CHECK-9001/` (2 files) | 2026-02-25 (PR #7) | NONE | DELETE |
| 18 | `/home/eco-user/projects/M.A.I.S/.claude/Framework/commands/mais_dev_team/PIPE-P1TE-0019/` (2 files) | 2026-02-25 (PR #7) | NONE | DELETE |

---

## 6. STRUCTURAL FILES -- Keep (Not Deprecation Candidates)

These files are stale by date but serve structural/legal purposes:

| Full Path | Last Git Modification | Reason to Keep |
|-----------|----------------------|----------------|
| `/home/eco-user/projects/M.A.I.S/LICENSE` | 2026-02-12 | Legal requirement |
| `/home/eco-user/projects/M.A.I.S/.claude/core/LICENSE` | 2026-02-12 | Legal requirement |
| `/home/eco-user/projects/M.A.I.S/.claude/Framework/LICENSE` | 2026-02-12 | Legal requirement |
| `/home/eco-user/projects/M.A.I.S/.claude/Memory/LICENSE` | 2026-02-12 | Legal requirement |
| `/home/eco-user/projects/M.A.I.S/.claude/output-styles/LICENSE` | 2026-02-12 | Legal requirement |
| `/home/eco-user/projects/M.A.I.S/.claude/output-styles/mais-montse.md` | 2026-02-13 | Active: referenced by mais-start.js, CLAUDE.md (7+ refs) |
| `/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/.gitignore` | 2026-02-13 | Structural gitignore |
| `/home/eco-user/projects/M.A.I.S/.claude/Framework/projects/.last_id` | 2026-02-15 | Active: sequence file used by id-generator.js |

---

## 7. MISPLACED FILES -- Wrong Location

These files exist under `.claude/core/Framework/` instead of `.claude/Framework/`:

| Full Path | Should Be | Recommendation |
|-----------|-----------|----------------|
| `/home/eco-user/projects/M.A.I.S/.claude/core/Framework/temp/monitoring/remote-monitor-history.json` | `.claude/Framework/temp/monitoring/` | MOVE or DELETE |
| `/home/eco-user/projects/M.A.I.S/.claude/core/Framework/temp/monitoring/remote-monitor-history.toon` | `.claude/Framework/temp/monitoring/` | MOVE or DELETE |
| `/home/eco-user/projects/M.A.I.S/.claude/core/Framework/monitoring/remote-monitor.html` | `.claude/Framework/monitoring/` | MOVE or DELETE |

---

## Quick Cleanup Commands

```bash
# 1. Delete DEAD files (Section 1)
rm -f .claude/Framework/docs/COMMAND-CONTRACTS-MATRIX.md
rm -f .claude/Framework/docs/HOOKS-MATCHERS-GUIDE.md
rm -f .claude/Framework/docs/MEMORY-MAINTENANCE-AUTOPILOT.md
rm -f .claude/core/playBooks/remote-workspace-setup.md
rm -f .claude/docs/FRAMEWORK-AUDIT.md
rm -f .claude/reports/FRAMEWORK-FIX-AUDIT-VERIFIED-2026-02-24.md
rm -f .claude/launch.toon
rm -f .claude/reports/snippets-quality-report.toon
rm -f .claude/Framework/DocContratos/Architecture/evidence.toon
rm -f .claude/Framework/Documentacion/planificadores/2026-02-26-ideas-ranked.toon
rm -f .claude/Framework/prompt-enhancer-context.toon
rm -f .claude/core/scripts/prompt-enhancer/.enhanced-prompt.tmp
rm -rf .claude/core/Framework/  # misplaced directory tree

# 2. Delete test-generated nested artifacts
rm -rf .claude/core/test/cascade/.claude/
rm -rf .claude/core/test/integration/.claude/

# 3. Delete research TOON duplicates (Section 3)
find .claude/Framework/research -name "evidence.toon" -delete

# 4. Clean temp/cache (Section 4)
rm -rf .claude/Framework/temp/agents/session-analysis-*
rm -f .claude/Framework/temp/agents/test-telegram-e2e.js
rm -f .claude/Framework/temp/e2e-smoke-test.js
rm -f .claude/Framework/temp/notifications-mock.log
rm -f .claude/Framework/temp/scripts/build-prompts.js
rm -f .claude/Framework/temp/context-tests/test-entry.json
rm -f .claude/Framework/temp/zhipuai_state.json
rm -f .claude/Framework/temp/logs/memory-maintenance.log
rm -f .claude/Framework/temp/contracts/evolution.json
rm -f .claude/Framework/temp/contracts/evolution.toon
rm -f .claude/Framework/temp/state-sync.json
rm -f .claude/Framework/temp/state-sync.toon
rm -f .claude/Framework/cache/*.toon
rm -f .claude/Framework/cache/cascade-versions/*.toon
rm -f .claude/Framework/logs/bot-daemon.log

# 5. Clean preflight artifacts
rm -f .claude/Framework/preflight/certificates/CERT-*.json
rm -f .claude/Framework/preflight/escalations/ESC-*.json
rm -f .claude/Framework/preflight/escalations/ESC-*.toon
rm -f .claude/Framework/preflight/escalations/escalations.jsonl

# 6. Clean TOON duplicates across Framework
find .claude/Framework/metrics -name "*.toon" -delete
find .claude/Framework/certifications -name "*.toon" -delete
find .claude/Framework/reports/hardening/latest -name "*.toon" -delete
find .claude/Framework/agents -name "*.toon" -delete

# 7. Clean Memory TOON duplicates
rm -f .claude/Memory/*.toon
rm -f .claude/Memory/frameworkMemoryLD.toon

# 8. Clean core TOON duplicates
rm -f .claude/core/context/*.toon
rm -f .claude/core/contracts/*.toon
rm -f .claude/core/data/*.toon
rm -f .claude/core/scripts/monitoring/dataBase/*.toon

# 9. Delete old PIPE-TEST artifacts (ALL)
rm -rf .claude/Framework/commands/mais_dev_team/PIPE-TEST-*/
rm -rf .claude/Framework/commands/mais_dev_team/PIPE-AUDI-*/
rm -rf .claude/Framework/commands/mais_dev_team/PIPE-CHECK-*/
rm -rf .claude/Framework/commands/mais_dev_team/PIPE-P1TE-*/

# 10. Delete old command execution artifacts
rm -rf .claude/Framework/commands/mais_executor/executor_memory_v2.*
rm -f .claude/Framework/commands/mais_executor/progress_executor.toon
rm -rf .claude/Framework/commands/mais_executor/snapshots/
rm -rf .claude/Framework/commands/mais_fixer/FIX-*/
rm -rf .claude/Framework/commands/mais_plan_creator/api-json-to-csv-0022/
rm -rf .claude/Framework/commands/mais_plan_creator_atdd/api-json-to-csv-0022/
rm -rf .claude/Framework/commands/mais_plan_mode/mais-plan-king-cold-*/
rm -f .claude/Framework/commands/mais_prd_gen/api-json-to-csv-0022.*
rm -f .claude/Framework/commands/mais_prd_gen/ops-reliability-assessment.md
rm -f .claude/Framework/commands/mais_prd_gen/qops-report.yaml
rm -f .claude/Framework/commands/mais_prd_gen/evidence.toon
rm -rf .claude/Framework/commands/mais_council/COUNCIL-MM211506/
```

---

## Notes

1. **TOON files**: The framework generates `.toon` compressed versions alongside `.json` files. When the `.json` is tracked in git, the `.toon` is always a regenerable duplicate and safe to delete. A `.gitignore` rule for `*.toon` would prevent future accumulation.

2. **PIPE-TEST directories**: These are test pipeline execution artifacts (43 directories total). They serve no purpose after the test run completes. Consider adding Framework/commands/mais_dev_team/PIPE-TEST-* to `.gitignore`.

3. **Inventario files**: The 15 inventario files (Section 2c) were all committed via PR #7 merge on 2026-02-25 but their content predates the Telegram notification feature. They should be regenerated to reflect current state.

4. **Misplaced `.claude/core/Framework/`**: This directory tree should not exist -- Framework outputs belong under `.claude/Framework/`, not `.claude/core/Framework/`. The remote-monitor script likely writes to the wrong path.

5. **`frameworkMemoryLD.json` (untracked)**: This file exists in `.claude/Memory/` but is not tracked by git, while its counterpart `agentMemoryLD.json` IS tracked. This may need to be committed or investigated.

---

*Generated: 2026-02-27 | MAIS+ Framework v10.1.0 | Branch: feature/telegram_notification*
