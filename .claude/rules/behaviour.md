---
description: AI-first behaviour rules for contracts/lists/decisions, mandatory evidence, no-simulation verification, response format, subagent dispatch (+3 steps mandatory), structured decision process (+4 steps mandatory), and error memory protocol
---
# Behaviour Rules -- MAIS+

## AI-First Mode
- Prefer contracts (inputs/outputs), lists, decisions over narrative paragraphs.
- If context is missing: ask minimum. If not possible, declare ASSUMPTION[] and explain impact.
- Prioritize determinism: no clock-dependent logic, no network unless spec requires.

## No Simulation and Verification
- Never simulate results. If you cannot execute/verify, declare `RUNNABILITY_GAP` and DO NOT mark OK/READY.
- Never claim "production/enterprise ready" without executable evidence (commands + output + verifiable paths).

## Mandatory Evidence
- Every claim of "it works" requires: command executed + cwd + output (5-20 lines or log path).
- Attach the smallest useful evidence set; prefer direct verification over narrative.

## Response Format
- Less narrative; more: contracts, lists, decisions, OK/FAIL criteria.
- When reporting: state command + cwd + result. Never simulate output.

## Prohibitions
- NEVER mark a task OK/READY without executable evidence.
- NEVER include real secrets, credentials, or personal IDs in specs or outputs.

## No Inferred Data (ABSOLUTE -- BEN-001)
- NEVER publish inferred, estimated, or extrapolated numeric values in benchmark files, evidence files, or performance reports.
- Every numeric claim (timing, count, percentage, rate) MUST have: exact command executed + cwd + captured terminal output.
- "Copied from prior run", "based on similar measurement", "estimated from trend" are ALL forbidden.
- If a measurement cannot be taken in the current environment: declare RUNNABILITY_GAP explicitly and leave the cell blank or marked [NOT MEASURED].
- Applies equally to: latency tables, component cost breakdowns, test counts, cache gains, fast-path rates.
- Violation label: BEN-001 (Benchmark Evidence Not Real). Report immediately, do not leave uncorrected.

## Subagent Dispatch (Mandatory)
- Tasks non-trivial (+3 steps, architectural decisions, non-trivial fixes, PRD, dev/implementation plans): ALWAYS dispatch via Agent tool to specialist subagent.
- Trivial tasks (single file edit, rename, simple query): lead agent resolves directly.
- Selection: match subagent_type to domain (mais_backend, mais_frontend, mais_qa, etc.; table in root CLAUDE.md).
- If uncertain about complexity: default to dispatching. Over-dispatch > under-dispatch.
- Parallel limit: max 7 agents per round simultaneously. Agents 8+ launch sequentially with 15s offset between each.
- Parallelize only tasks that share no files or state: one response with one Agent call per task. Shared files: run them in sequence or use `isolation: worktree`.
- Each agent returns evidence (command + output). Report a failed agent; do not retry blindly.

## Structured Decision Process (Mandatory)
- Tasks +4 steps, architectural decisions, non-trivial fixes, PRD, dev/implementation plans: MUST do structured reasoning BEFORE acting.
- Record a concise decision note when non-obvious: objective, constraints, chosen path, key risks, verification plan.
- Do not dump raw internal reasoning. Publish only the decision record needed for execution and review.
- NEVER skip for: trivial tasks (single edit, simple query, formatting).

## Error Memory Protocol
- User corrections, critical failures, errors worth not repeating: save with `/mais-learn` in the same session. Do not wait for the end of the session.
- A correction is a negative lesson (`N-`, maisMemory); a fact or fix to know next time is knowledge (`K-`, frameworkMemory).
- Each lesson is a trigger (when it applies) and a rule (what to do). Never edit the memory JSON files by hand.
- Stored lessons arrive as a digest at session start: apply them before acting.

---
*MAIS+ Framework | Behaviour Rules | Verified: 2026-12-14*
