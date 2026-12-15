# CLAUDE.md — Main Rules (MANDATORY)

**Source of Truth**: `.claude/CLAUDE.md` (MUST READ). Base rules: `.claude/rules/rules.md`.
Cascade: `.claude/{agents,commands,core,Framework,Memory,skills,templates}/CLAUDE.md`.

## Critical Rules
- **Implementations**: ALL code MUST follow `.claude/rules/develop_basics.md` (CleanCode gates, architecture, error handling, encoding).
- **One Action Per Line (Vertical Code)**: NEVER pack multiple logical steps or nested executions into a single line. Assign outputs to explicitly named intermediate variables.

## 1. Plan Before Acting
- ANY non-trivial task (3+ steps, architectural decisions, PRDs, implementations): enter plan mode first
- Write the plan to `tasks/todo.md` with checkable items and explicit subagent routing before any code
- Write detailed specs upfront — ambiguity is the root cause of most rework
- Dispatch non-trivial tasks to a specialist subagent via Agent tool. Over-dispatch > under-dispatch
- If something goes sideways: STOP, re-plan, re-dispatch. Never keep pushing
- Check in before implementation starts; mark items complete as you go; add a review section when done

## 2. Verification = Evidence (Done Criteria)
- NEVER mark DONE without executable proof: command + cwd + output captured in the task file
- Declare `RUNNABILITY_GAP` explicitly if a result cannot be verified in the current environment
- Run tests, check logs, demonstrate correctness — never assume, never estimate
- Ask before closing: "Would a staff engineer approve this?"

## 3. Self-Improvement Loop
- After ANY correction from the user: save it with `/mais-learn` in the same session, as a negative lesson (`N-`): trigger = when it applies, rule = what to do instead
- Stored lessons arrive as a digest at session start; search the rest with `mais_memory_search`
- Review the Anti-Patterns below at the start of every session

## 4. Demand Elegance (Balanced)
- Non-trivial changes: ask "is there a more elegant way?" and implement it. Skip for simple, obvious fixes
- Minimum viable solution first; refactor only when correctness is proven and tests pass

## 5. Autonomous Bug Fixing
- Given a bug report: fix it, own the full debug cycle. Route: `/mais_analyst_debug` → `/mais_fixer`
- Primary log: `.claude/logs/mais-execution.log` — look here first
- Root cause, not symptoms. If CI is red, unblock it without being told how

## Git & Commit Rules
- ALL commits and pushes via `/mais-git-sync`; PRs, issues and CI via `/mais-github-actions` — NEVER raw git for those operations
- Auto-commit after every verified change set: 2+ files, feature complete, or bug confirmed fixed
- Local only — push only when the user explicitly requests it
- `CHANGELOG.md` is written by hand: add an entry under `[Unreleased]` for user-facing changes. NEVER overwrite it with generated output
- Commit format: Conventional Commits, `type(scope): description` (feat, fix, refactor, docs, test, chore, perf, build, ci, style, revert). No vague messages
- PRs target `master`, squash merge

## Security (SEC-TOKEN-001)
- NEVER print, log, or display tokens, PATs, API keys, or credentials — anywhere, ever
- Replace sensitive values with `[REDACTED]` in outputs, logs, diffs, plans, and tool calls
- Applies equally to subagents, hooks, scripts, inline tool calls, and `tasks/todo.md`
- If a script requires a secret: inject via env var, never hardcode, never echo

## Task → Agent / Command
| Task | Route |
|------|-------|
| Feature (multi-domain / 3+ steps) | `/mais_dev_team` or `/mais-council` |
| Frontend component / UI | `mais_frontend` (styles and tokens: `mais_styles`) |
| Backend API / DB | `mais_backend` |
| Debug / bug hunt | `/mais_analyst_debug` → `/mais_fixer` |
| Plan from PRD | `/mais_plan_creator` or `_atdd` |
| Security audit | `mais_security` |
| QA / tests | `mais_qa` |
| Refactor / code quality | `mais_tech_quality` |
| Docs / CI / runbooks | `mais_ops_docs` |
| Review of a diff (read-only) | `mais_reviewer` |
| Web research | `mais_researcher` |
| WebOS (Svelte/Vite/TS) | `/mais_webOS` (port 5173) |

## Key Scripts
```bash
pnpm install --frozen-lockfile   # Node 24 + pnpm 12 (corepack); one lockfile at the root
pnpm test                        # every suite: framework, MCP, maisrag, webos, agent-lab
node .claude/core/test/runner.js --suite=<name> --verbose --strict
node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict
node .claude/core/scripts/changelog/generate.js    # git activity report, not versioned
node .claude/core/scripts/setup/mcp-setup.js --install   # one-time setup, idempotent
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/tui-dashboard.js --inline
```

## Anti-Patterns (Session-Proven)
- **Agent frontmatter**: only fields from the official sub-agents documentation (list in `agent-eval-lib-config.js`); `agent-eval-autopilot.js` rejects any other
- **Hook scripts**: verify the script file EXISTS on disk before adding an entry to `settings.*.json`. A missing hook is a session startup error
- **Inventario** (`Framework/inventario/`): historical snapshot, NOT live state. Never trust its counts — verify with grep/ls
- **Backup drift** (`.claude/Memory/*.backup.*`): never read by any script. Delete on sight
- **Output**: in `core/scripts`, stdout carries only the JSON payload. Diagnostics go to stderr or to `.claude/core/utils/logger.js` (Pino → `.claude/logs/mais-execution.log`)

## Subprojects
- `webos/`: Vite + TypeScript + Svelte desktop-in-browser app. Dev server via `/mais_webOS` (port 5173)
- `agent-lab/`: agent evaluation lab (Vite 4174 + Express API 4175)
- `maisrag/`: hierarchical YAML RAG

## Core Principles
- Simplicity First: make every change as simple as possible — minimal code, minimal surface
- No Laziness: find root causes — no temporary fixes, no workarounds
- Evidence-Based: every DONE has executable proof — no estimates, no "should work"
- M.A.I.S Native: `/mais-*` routes before raw implementation
