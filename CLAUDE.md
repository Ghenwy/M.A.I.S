# CLAUDE.md — Main Rules (MANDATORY)

**Source of Truth**: `.claude/CLAUDE.md` (primary reference for MAIS+ Framework operations)

## Critical Rules

**Developments & Implementations**: ALL code implementations MUST follow `.claude/rules/develop_basics.md` (CleanCode gates, architecture patterns, error handling, encoding).

**One Action Per Line (Vertical Code)**: NEVER pack multiple logical steps or nested executions into a single line. Always assign outputs to explicitly named intermediate variables. This guarantees precise stack traces and high maintainability.

## Claude Cascade - Priority order for reference:
1. `.claude/CLAUDE.md` (Primary SOT)

| Component | Path |
|-----------|------|
| **SOT**   | `.claude/CLAUDE.md` | MUST READ (MANDATORY)
| Agents    | `.claude/agents/CLAUDE.md` |
| Commands  | `.claude/commands/CLAUDE.md` |
| Core      | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory    | `.claude/Memory/CLAUDE.md` |
| Skills    | `.claude/skills/CLAUDE.md` |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules     | `.claude/rules/rules.md` |

---

## 1. Plan Before Acting
- ANY non-trivial task (3+ steps, architectural decisions, PRDs, implementations): enter plan mode first
- Write plan to `tasks/todo.md` with checkable items and explicit subagent routing before any code
- Write detailed specs upfront — ambiguity is the root cause of most rework
- Dispatch non-trivial tasks to specialist subagent via Agent tool. Over-dispatch > under-dispatch
- If something goes sideways: STOP immediately, re-plan, re-dispatch. Never keep pushing
- Plan mode applies to verification steps too — not just building phases
- Before dispatching: check Task→Agent table. Default escalation: `mais_dev_team` or `/mais_council`

## 2. Verification = Evidence (Done Criteria)
- NEVER mark DONE without executable proof: command + cwd + output captured in task file
- Declare `RUNNABILITY_GAP` explicitly if result cannot be verified in current environment
- Diff behavior between main and your changes when relevant to the task
- Ask yourself before closing: "Would a staff engineer approve this?"
- Run tests, check logs, demonstrate correctness — never assume, never estimate
- Validate suite: `node .claude/core/test/runner.js --suite=<name> --verbose --strict`
- Health check: `node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict`
- Release gate: `node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict`

## 3. Self-Improvement Loop
- After ANY correction from the user: update `tasks/lessons.md` immediately — no deferred logging
- Format: `ERROR_PATTERN: [what went wrong] | PREVENTION_RULE: [rule that prevents it] | DATE: [session]`
- Write rules for yourself that prevent the same mistake from recurring
- Ruthlessly iterate on these lessons until mistake rate drops to near-zero
- Review `tasks/lessons.md` at the start of every session before touching any code
- Cross-reference with Anti-Patterns section below before starting any new feature

## 4. Demand Elegance (Balanced)
- For non-trivial changes: pause and explicitly ask "is there a more elegant way?" — then implement it
- If a fix feels hacky: "Knowing everything I know now, implement the elegant solution"
- Skip elegance check for simple, obvious fixes — don't over-engineer
- Challenge your own work before presenting it to the user
- Minimum viable solution first; refactor only when correctness is proven and tests pass

## 5. Autonomous Bug Fixing
- When given a bug report: just fix it. Don't ask for hand-holding
- Zero context switching required from the user — own the full debug cycle end to end
- Default route: `/mais_analyst_debug` → `/mais_fixer`
- Primary log: `.claude/logs/mais-execution.log` — hunt here first before asking questions
- Point at root cause, not symptoms. Fix what's broken, not what's adjacent to broken
- Go fix failing CI tests without being told how — if CI is red, unblock it

## Task Management
1. **Plan First**: `tasks/todo.md` — checkable items + explicit subagent per table below
2. **Verify Plan**: check-in before implementation starts — no silent assumptions
3. **Track Progress**: mark items complete as you go; update routing if scope changes mid-task
4. **Explain Changes**: high-level summary at each step + add a `CHANGELOG.md` entry for user-facing changes
5. **Document Results**: add review section to `tasks/todo.md` — what worked, what didn't
6. **Capture Lessons**: update `tasks/lessons.md` after every correction, no exceptions

## Git & Commit Rules
- ALL commits / push / PR via `/mais-git-sync` — NEVER raw git for those operations
- Auto-commit after every verified change set: 2+ files, feature complete, or bug confirmed fixed
- Local only — push only when user explicitly requests it, never proactively
- `CHANGELOG.md` is written by hand: add an entry under `[Unreleased]` for user-facing changes. NEVER overwrite it with generated output
- Commit message format: Conventional Commits, `type(scope): description` (types: feat, fix, refactor, docs, test, chore, perf, build, ci, style, revert) — no vague "fix" or "update" messages

## Security (SEC-TOKEN-001)
- NEVER print, log, or display tokens, PATs, API keys, or credentials — anywhere, ever
- Replace all sensitive values with `[REDACTED]` in outputs, logs, diffs, plans, and tool calls
- Applies equally to: subagents, hooks, scripts, inline tool calls, and `tasks/todo.md`
- If a script requires a secret: inject via env var, never hardcode, never echo

## Task → Agent / Command
| Task | Route |
|------|-------|
| Feature (multi-domain / 3+ steps) | `mais_dev_team` or `/mais_council` |
| Frontend component / UI | `mais_front_one` → `mais_front_worker_*` |
| Backend API / DB | `mais_back_one` → `mais_back_worker_*` |
| Debug / bug hunt | `/mais_analyst_debug` → `/mais_fixer` |
| Plan from PRD | `/mais_plan_creator` or `_atdd` |
| Security audit | `mais_sec_one` → `mais_sec_worker_*` |
| QA / test strategy | `mais_qa_one` → `mais_qa_worker_*` |
| WebOS (Svelte/Vite/TS) | `/mais_webOS` (port 5173) |

## Key Scripts
```bash
# Validation
node .claude/core/test/runner.js --suite=<name> --verbose
node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
# Release gate (production)
node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict
# Git activity report (not versioned; CHANGELOG.md is written by hand)
node .claude/core/scripts/changelog/generate.js
# Output Filter: gain() stats
node .claude/core/scripts/output-filter/analytics.js
```

# Dashboard
.claude/core/scripts/executor/launch-tui.sh
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/tui-dashboard.js --inline

# One-time setup (idempotent)
node .claude/core/scripts/setup/mcp-setup.js --install
Anti-Patterns (Session-Proven)
Agent frontmatter: ONLY 8 canonical fields — name/description/model/color/memory/background/tools/skills
Any extra field breaks agent loading silently across all 35 agents. No exceptions, no additions.
Hook scripts: verify the script file EXISTS on disk before adding entry to settings.*.json
Missing hook = session startup error (was root cause of C1–C6 in audit). Always: ls -la <path> first.
Inventario (Framework/inventario/): snapshot at v10.3.2, NOT live state
Never trust count values — always verify with grep/ls. Treat as read-only historical reference.
Backup drift (.claude/Memory/*.backup.*): never read by any script, never written intentionally
Delete on sight — they cause silent data inconsistency in Memory reads.
Logging pollution: NO console.log/console.error in any core/scripts file
Breaks JSON inter-communication contracts between CLI tools.
Use exclusively: .claude/core/utils/logger.js (Pino) → .claude/logs/mais-execution.log
Stdout/stderr reserved exclusively for structured JSON payloads.

## Subprojects
webos/: Vite + TypeScript + Svelte — desktop-in-browser application
Dev server: always via /mais_webOS (port 5173) — never npm run dev manually
Issue tracker: GitHub #16 — link PRs to issues explicitly
Active branch: feature/webOS — all PRs target master, squash merge preferred

# Core Principles
Simplicity First: make every change as simple as possible — impact minimal code, minimal surface
No Laziness: find root causes only — no temporary fixes, no workarounds, senior dev standards
Evidence-Based: every DONE has executable proof — no exceptions, no estimates, no "should work"
M.A.I.S Native: /mais-* routes before raw implementation — always use the framework you built
