# CLAUDE.md

---

# Main CLAUDE.md Rules (MANDATORY)

**Source of Truth**: `.claude/CLAUDE.md` (primary reference for MAIS+ Framework operations)

## Critical Rules

**Developments & Implementations**: ALL code implementations MUST follow `.claude/rules/develop_basics.md` (CleanCode gates, architecture patterns, error handling, encoding).

**One Action Per Line (Vertical Code)**: NEVER pack multiple logical steps or nested executions into a single line. Always assign outputs to explicitly named intermediate variables. This guarantees precise stack traces and high maintainability.

## Claude Cascade - Priority order for reference:
1. `.claude/CLAUDE.md` (Primary SOT)

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` | MUST READ (MANDATORY)
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Workflow Anchors

**Subagent dispatch**: Non-trivial tasks (2+ steps, implementations, PRDs, architectural decisions) MUST use Agent tool with specialist subagent. Over-dispatch > under-dispatch.

**Git ops**: ALL commits / push / PR via `/mais-git-sync`. NEVER raw git for those operations.

**Auto-commit**: After every verified change set (2+ files, feature complete, bug fixed). Local only — push only when explicitly requested.

**Done criteria**: Evidence required (command + cwd + output). Declare `RUNNABILITY_GAP` if unverifiable. NEVER mark DONE without executable proof.

**Token safety** (SEC-TOKEN-001): NEVER print, log, or display tokens, PAT, API keys, or credentials. Always `[REDACTED]`.

---

## Key Scripts

```bash
# Validation
node .claude/core/test/runner.js --suite=<name> --verbose
node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict

# Release gate (production)
node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict

# Changelog (generate before commit)
node .claude/core/scripts/changelog/generate.js

# Output Filter: gain() stats
node .claude/core/scripts/output-filter/analytics.js

# Dashboard
.claude/core/scripts/executor/launch-tui.sh
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/tui-dashboard.js --inline

# One-time setup
node .claude/core/scripts/setup/mcp-setup.js --install
```

---

## Anti-Patterns (Session-Proven)

**Agent frontmatter**: ONLY 8 canonical fields — `name / description / model / color / memory / background / tools / skills`. Any extra field breaks agent loading across all 34 agents.

**Hook scripts**: Verify the script file EXISTS on disk before adding to `settings.*.json`. Missing hook = session startup error (was C1-C6 in audit).

**Inventario** (`Framework/inventario/`): snapshot at v10.3.2, NOT live. Never trust counts — always verify with `grep`/`ls`.

**Backup drift** (`.claude/Memory/*.backup.*`): never read by any script. Delete on sight.

**Logging pollution** (`console.log` / `console.error` en `core/scripts`): NO usar para trazas de diagnóstico, rompe los contratos JSON de inter-comunicación CLI. Usar `.claude/core/utils/logger.js` (Pino) que rutea a `.claude/logs/mais-execution.log`. Reservar consolas estándar **exclusivamente** para entregar payloads JSON.

---

## Task -> Agent / Command

| Task | Route |
|------|-------|
| Feature (multi-domain / 3+ steps) | `mais_dev_team` or `/mais_council` |
| Frontend component / UI | `mais_front_one` -> `mais_front_worker_*` |
| Backend API / DB | `mais_back_one` -> `mais_back_worker_*` |
| Debug / bug hunt | `/mais_analyst_debug` -> `/mais_fixer` |
| Plan from PRD | `/mais_plan_creator` or `_atdd` |
| Security audit | `mais_sec_one` -> `mais_sec_worker_*` |
| QA / test strategy | `mais_qa_one` -> `mais_qa_worker_*` |

---

## Subproject: webos/

Vite + TypeScript + Svelte desktop-in-browser app. Dev server: `/mais_webOS` (port 5173). Issue tracker: GitHub #16. Branch: `feature/webOS`. All PRs target `master`.

*MAIS+ Framework v10.3.2*
