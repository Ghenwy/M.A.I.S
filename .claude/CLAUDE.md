# CLAUDE.md - MAIS+ Framework v10.3.2 - Source Of Truth

Enterprise autonomous software development framework by MAIS+. IA-first, deterministic, evidence-driven.

## Quick Start

1. **Read**: `.claude/rules/rules.md` + this file + `.claude/Memory/` files
2. **After clone**: Run `/mais_start`
3. **TOON**: Prefer `.toon` over `.json` when fresh (30-60% token savings)
4. **Shared Utils**: Use `.claude/core/scripts/shared/` for common operations

---

## Claude Cascade

| Component | Path | Content |
|-----------|------|---------|
| **Agents** | `.claude/agents/CLAUDE.md` | 35 agents, F0-F8 |
| **Commands** | `.claude/commands/CLAUDE.md` | 14 commands |
| **Core** | `.claude/core/CLAUDE.md` | CleanCode, scripts |
| **Framework** | `.claude/Framework/CLAUDE.md` | Outputs, inventario |
| **Memory** | `.claude/Memory/CLAUDE.md` | Three-tier |
| **Skills** | `.claude/skills/CLAUDE.md` | 32 skills |
| **Templates** | `.claude/templates/CLAUDE.md` | Schemas, prompts, shared |
| **Rules** | `.claude/rules/rules.md` | Base rules (CRITICAL) |

---

## MCP Infrastructure

```
playwright:        UI testing + Browser automation
Setup: node .claude/core/scripts/setup/mcp-setup.js --install

mais:              Memory search, health, context, state, settings, agents, RAG
Setup: node .claude/core/software/MaisMcp/scripts/register.js (or restart Claude Code)
Tools: mais_memory_search, mais_memory_write, mais_health_check, mais_release_gate,
       mais_context_search, mais_state_sync, mais_settings, mais_agent_lookup, mais_rag_query
Triggering rules: .claude/rules/mcp-rules.md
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
**GitHub Playbook**: `.claude/core/playBooks/github.md` - Complete operations guide (VERIFIED 2026-03-06)

---

## Memory (Three-Tier)

| File | Purpose |
|------|---------|
| `agentMemory.json` | Agent logs (MB-XXXXXX) |
| `frameworkMemory.json` | Knowledge base (K-XXXXXX) |
| `maisMemory.json` | Behavioral patterns (P/N-XXXXXX) |

---

## Agents (35) -- v2.1.1 Hierarchy

**Breakdown**: 1 Challenger | 7 Masters | 12 Diamonds | 14 Emeralds + 1 Cross-Domain (mais_qa_back_reviewer)

**Escalation**: `.claude/agents/escalation-matrix.json` (56 entries)

Key tiers: `mais_cto` (Challenger/Vicente) | `mais_*_master` (7 Masters, opus) | `mais_*_one/two` (12 Diamonds, sonnet) | `mais_*_worker_*` (14 Emeralds, haiku)

See `.claude/agents/CLAUDE.md` for full tier/domain breakdown.

---

## Commands (14)

| Command | Purpose |
|---------|---------|
| /mais_start | Init framework |
| /mais_prd_gen | PRD/Specs |
| /mais_plan_creator | Implementation plan |
| /mais_plan_creator_atdd | ATDD plan |
| /mais_plan_mode | Interactive plan mode (Claude Code pattern) |
| /mais_executor | Execute plans |
| /mais_analyst_debug | Analysis |
| /mais_fixer | Fixes |
| /mais_dev_team | Full pipeline |
| /mais_council | Multi-agent council (debate + consensus) |
| /mais_token_audit | Token hygiene audit with interactive survey |
| /mais_change | Switch AI provider (Claude/GLM) |
| /mais_webOS | Launch WebOS dev environment |
| /tui | Dashboard |

**Workflow**: Start -> PRD -> Plan (or Plan Mode) -> Executor -> Analyst -> Fixer

---

## Skills (32)

**Full list of skills and functions** (32): [.claude/skills/CLAUDE.md](.claude/skills/CLAUDE.md) | **JSON Index**: [.claude/core/index/skills.json](.claude/core/index/skills.json)

**Regenerate index**: `node .claude/core/scripts/build/skills-indexer.js`

---

## Scope Matrix v2.0

| Scope | Time (IA) | QA |
|-------|-----------|-----|
| PoC | <2.5h | LINT+BUILD+SMOKE+UNIT |
| MVP | <5h | +UNIT on critical modules |
| MVP+ | <8.3h | +E2E+VISUAL |
| Production | <20h | +MANUAL+LOG+A11Y |
| Enterprise | <50h | Same as Production |

**CLI**: `scope-calculator.js`, `gate-runner.js`, `evidence-collector.js`

---

## Dashboard & Notifications

**Dashboard**: `/tui (command)` | **Web**: http://localhost:3333 | **TUI**: `tui-dashboard.js --inline`
**Agent Lab**: http://localhost:4174 (Vite) + http://localhost:4175 (Express API) | RSI Loop + Eval Engine | `cd agent-lab && npm run dev`
**Notifications** (one-way): `.claude/core/scripts/notifications/` | Telegram via hooks: SubagentStart/Stop, TaskCompleted, SessionStart/End, idle_prompt
**SDK Bridge** (bidirectional): `sdk-bridge.js` + `bot-daemon.js` | Telegram <-> Claude via `@anthropic-ai/claude-agent-sdk`

## Telegram Control (`/mais-telegram`)

**Skill**: `/mais-telegram` (toggle start/stop). Session Handoff (SH-001): daemon inherits CLI session -- same conversation in terminal and Telegram. Context Recovery: on shutdown, CLI reads Telegram messages from `bot-audit.jsonl` automatically. Zero context loss.
**Commands**: /status /help /session /newsession /sync (re-inherit CLI) /stop /log

---

## Error Codes

`ANALYST-*`, `FIXER-*`, `PLAN-*`, `EXEC-*`, `PRD-*` -> `.claude/templates/errors/errors.md`

---

## Test Framework

**Runner**: `node .claude/core/test/runner.js` | 74 suites | Usage: `--suite=name --verbose` | Groups: `--group=rsi-scripts` `--group=agent-lab`

**Output Filter Engine**: the PreToolUse (Bash) hook `hook.js` is a passthrough since package 0.3: it reads stdin and always answers `{}` (exit 0), never approving or rewriting commands, so only the permission list applies. The filter engine (`run.js`) is for explicit use only. 9 catalog files: 11 filters in 6 of them (git 4, docker 2, grep 2, ls 1, node 1, npm 1); `gh.json`, `npx.json` and `curl.json` are empty (`[]`) since package 0.3. 9-stage pipeline. Stats: `node .claude/core/scripts/output-filter/analytics.js`

---

## Critical Rules

1. **No Simulation** - Declare `RUNNABILITY_GAP` if cannot verify
2. **Contract Integrity** - Never invent contracts/routes/fields
3. **Root Garbage Prevention** - Use `.claude/Framework/temp/`
4. **ASCII 7-bit** - No emojis in operational output
5. **Evidence Required** - Attach command, cwd, output
6. **Slash Priority** - Apply HR-001/HR-002/HR-003 from `.claude/rules/rules.md`
7. **No Token Exposure** - SEC-TOKEN-001: NEVER show tokens/PAT/keys in terminal or chat. Always [REDACTED]
8. **Subagent Dispatch** - Non-trivial tasks (+3 steps) MUST use Agent tool with specialist subagent
9. **Decision Process** - Complex tasks (+4 steps, architectural) MUST use structured reasoning before acting; publish concise decision notes, not raw internal reasoning
10. **Error Memory** - Save errors/corrections to `frameworkMemory.json` immediately, do not wait
11. **Implementation Discipline** - Spec-first + deterministic architecture/method selection mandatory for non-trivial implementations
12. **Vertical Code (One Action Per Line)** - NEVER pack multiple logical steps or nested executions into a single line. Assign outputs to explicitly named intermediate variables.
13. **RAG-First** - When RAG registered: `mais_rag_query` BEFORE Glob/Grep for any project-specific knowledge query. See `mcp-rules.md` RAG-FIRST Protocol.

---

## Subproject: webos/

Vite 6 + TypeScript 5.6 (strict) + Svelte 5 (runes) desktop-in-browser OS. Dev server: `/mais_webOS` (port 5173). Branch: `feature/MaiStack`. PRs target `master`.

| CLAUDE.md | Scope |
|-----------|-------|
| `webos/CLAUDE.md` | Root architecture, boot sequence, services, backend plugins |
| `webos/src/apps/mais-dashboard/CLAUDE.md` | 8-tab MAIS dashboard, lazy loading, design tokens |
| `webos/src/apps/maistack/CLAUDE.md` | AI IDE chat (Claude OAuth, SessionManager, providers) |

---

## Shared Utilities (v10.3.2+)

34 utilities in `.claude/core/scripts/shared/` | Full index + descriptions: `.claude/core/CLAUDE.md`

**Plan Mode Utilities (v2.0+)** in `.claude/core/scripts/plan-mode/`: `exit-plan-mode.js` / `reentry-detector.js` / `hash-validator.js` / `executor-bridge.js`

**Benefits**: ~1,376 lines eliminated | atomic writes | -40-44% friction. See [CHANGELOG.md](../CHANGELOG.md).

---
*MAIS+ Framework v10.3.2*
