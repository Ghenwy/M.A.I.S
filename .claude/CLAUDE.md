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
| **Agents** | `.claude/agents/CLAUDE.md` | 34 agents, F0-F8 |
| **Commands** | `.claude/commands/CLAUDE.md` | 12 commands |
| **Core** | `.claude/core/CLAUDE.md` | CleanCode, scripts |
| **Framework** | `.claude/Framework/CLAUDE.md` | Outputs, inventario |
| **Memory** | `.claude/Memory/CLAUDE.md` | Three-tier |
| **Skills** | `.claude/skills/CLAUDE.md` | 38 skills |
| **Templates** | `.claude/templates/CLAUDE.md` | Schemas, prompts, shared |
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
**GitHub Playbook**: `.claude/core/playBooks/github.md` - Complete operations guide (VERIFIED 2026-02-19)

---

## Memory (Three-Tier)

| File | Purpose |
|------|---------|
| `agentMemory.json` | Agent logs (MB-XXXXXX) |
| `frameworkMemory.json` | Knowledge base (K-XXXXXX) |
| `maisMemory.json` | Behavioral patterns (P/N-XXXXXX) |

---

## Agents (34) — v2.1.1 Hierarchy

**Breakdown**: 1 Challenger | 7 Masters | 12 Diamonds | 14 Emeralds

**Escalation**: `.claude/agents/escalation-matrix.json` (56 entries)

Key tiers: `mais_cto` (Challenger/Vicente) | `mais_*_master` (7 Masters, opus) | `mais_*_one/two` (12 Diamonds, sonnet) | `mais_*_worker_*` (14 Emeralds, haiku)

See `.claude/agents/CLAUDE.md` for full tier/domain breakdown.

---

## Commands (12)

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
| /mais_webOS | Launch WebOS dev environment |
| /tui | Dashboard |

**Workflow**: Start -> PRD -> Plan (or Plan Mode) -> Executor -> Analyst -> Fixer

---

## Skills (37)

**Lista completa de skills y funciones**: [.claude/skills/CLAUDE.md](.claude/skills/CLAUDE.md) | **Indice JSON**: [.claude/core/index/skills.json](.claude/core/index/skills.json)

**Regenerar indice**: `node .claude/core/scripts/build/skills-indexer.js`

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

## Dashboard & Notifications

**Dashboard**: `/mais_dashboard` | **Web**: http://localhost:3333 | **TUI**: `tui-dashboard.js --inline`
**Notifications** (one-way): `.claude/core/scripts/notifications/` | Telegram via hooks: SubagentStart/Stop, TaskCompleted, SessionStart/End, idle_prompt
**SDK Bridge** (bidirectional): `sdk-bridge.js` + `bot-daemon.js` | Telegram <-> Claude via `@anthropic-ai/claude-agent-sdk`

## Telegram Control (`/mais-telegram`)

**Skill**: `/mais-telegram` (toggle start/stop). Session Handoff (SH-001): daemon hereda sesion CLI -- misma conversacion en terminal y Telegram. Context Recovery: al apagar, CLI lee mensajes de Telegram desde `bot-audit.jsonl` automaticamente. Cero perdida de contexto.
**Comandos**: /status /help /session /newsession /sync (re-heredar CLI) /stop /log

---

## Error Codes

`ANALYST-*`, `FIXER-*`, `PLAN-*`, `EXEC-*`, `PRD-*` -> `.claude/templates/errors/errors.md`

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
6. **Slash Priority** - Apply HR-001/HR-002/HR-003 from `.claude/rules/rules.md`
7. **No Token Exposure** - SEC-TOKEN-001: NEVER show tokens/PAT/keys in terminal or chat. Always [REDACTED]

---

## Shared Utilities (v10.3.2+)

The framework includes shared utilities in `.claude/core/scripts/shared/` to eliminate code duplication:

| Utility | Purpose | Key Functions |
|---------|---------|---------------|
| `file-utils.js` | JSON I/O operations | `readJson()`, `writeJson()`, `fileExists()` |
| `sequence-manager.js` | ID generation | `getNextSequence()`, `generateHash()` |
| `resolver-base.js` | File resolution | `resolveInput()`, `autoDetectLatest()` |
| `preflight-protocol.js` | Standardized F0 phase | `executePreflight()` |
| `spec-validator.js` | PRD/Plan validation | `validateSpec()` |
| `compatibility-bridge.js` | Pipeline compatibility | `validatePRDtoPlan()`, `validatePlanToExecutor()` |
| `toon-helper.js` | TOON compression | `toonRead()`, `toonWrite()` |
| `state-sync.js` | Cross-command state | `registerState()`, `getState()` |
| `batch-runner.js` | Parallel execution | `batchRun()` |
| `progress-indicator.js` | Visual feedback | `ProgressBar`, `Spinner` |

**Plan Mode Utilities (v2.0+)** in `.claude/core/scripts/plan-mode/`:

| Utility | Purpose | Usage |
|---------|---------|-------|
| `exit-plan-mode.js` | Exit survey handler | `--plan-id <ID> --survey` |
| `reentry-detector.js` | Re-entry detection | `--plan-id <ID>` |
| `hash-validator.js` | Plan integrity | `--plan-path <path>` |
| `executor-bridge.js` | Executor compatibility | `--plan-id <ID> --validate` |

**Usage Example**:
```javascript
// Instead of:
const data = JSON.parse(fs.readFileSync('./file.json', 'utf8'));

// Use:
const { readJson } = require('../../shared/file-utils');
const data = readJson('./file.json');
```

**Benefits**: ~1,376 lines eliminated | consistent error handling | atomic writes | -40-44% friction | +6-17% compatibility. See [CHANGELOG.md](CHANGELOG.md).

---
*MAIS+ Framework v10.3.2*
