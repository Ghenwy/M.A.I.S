# Agent Lab -- MAIS+ RSI Loop v2.0 + Enhanced Eval Engine

Svelte 5 + Vite 8 + Express dashboard for real-time agent evaluation, RSI (Reflective Self-Improvement) cycles, and behavioral scenario testing.

> **Status (verified 2026-12-10).** Experimental. The 5-step pipeline (`POST /api/v2/pipeline/run`:
> ANALYZE, DIAGNOSE, RSI, RE-EVAL, GATE) works end to end and restores the agent file when the
> re-run scores lower or cannot run; it has been verified with a simulated model, not yet with a
> real one. It needs a `claude` CLI that is installed and signed in (`CLAUDE_BIN` overrides the
> path). Three of the nine specialists have benchmark scenarios, ten in all, scored with
> executable checks (`mais_backend`: `users-endpoint`, `db-query`, `auth-middleware`, `refund-flow`,
> `currency-units`;
> `mais_qa`: `user-service-tests`, `price-client-tests`, `cart-contract-tests`; `mais_frontend`:
> `user-card`, `search-panel`), one sample by default. The CLI loop (`rsi-loop.js`) is operational for `--diagnose-only` only: see
> `.claude/core/playBooks/rsi-loop.md`.
>
> **Measured with the real model (2026-12-12, `benchmark-runner.js`, sonnet agents).** The six
> single-file scenarios score 100 in every sample for the installed agents, and also for an agent
> whose definition is one line. They tell a broken agent from a working one (a definition that
> cannot edit files scored 10 on `user-card`) but they cannot rank working agents, so they give
> the RSI pipeline nothing to improve. `refund-flow` (four files, written rules, concurrency),
> `cart-contract-tests` (the shipped code breaks its contract; the tests must expose it, not
> fix it), `search-panel` (two reported symptoms, five defects that only the README and the
> frontend rules name) and `currency-units` (a contract change with two callers the task does not
> name) are written to be harder.
>
> **Pilot with the real model (2026-12-15, one sample, installed vs one-line definition, 20 runs,
> 2.21 USD).** The installed definitions scored under 100 on 7 of the 10 scenarios, but nearly all
> of their lead came from the two report checks; without them the delta was 0 for backend and QA
> and 4.8 for frontend. The run is not valid as a calibration: the sessions loaded the personal
> `CLAUDE.md`, permissions and hooks of the machine that ran them (which rewrote the report format
> and let agents run `node`), and `cart-contract-tests` rejected a correct test because its
> reference module accepted inherited object keys as coupons. Both are fixed.
>
> **Second pilot (2026-12-15, same design, isolated sandbox with file tools only, 20 runs, 1.13
> USD).** Installed vs one-line definition: backend 93-100 vs 83-89, QA 94-96 vs 88-92, frontend
> 92-96 vs 83-91. The lead came almost entirely from the report checks (`declares-gap` passed 9 of
> 10 for the installed definitions, 0 for the baseline); without them the delta was 1.2 (backend)
> and 0 (QA, frontend). Without a shell no agent could run what it wrote, so the bench could not
> see whether a definition makes the agent verify its work. Since then the agent gets a shell
> inside Claude Code's OS sandbox.
>
> **Third pilot (2026-12-15, same design, sandboxed shell, 20 runs, 1.84 USD).** Backend showed a
> task difference for the first time: mean delta 20.2, 10.7 without the report checks, almost all
> of it from `currency-units`, where the one-line definition changed `money.js` and left its three
> callers broken (39 vs 100). QA: delta 4.6 (1.4 without report checks); frontend 10.6 (0). All six
> QA runs ran their tests with `node --test`. The sandbox denied 7 commands that wrote a file from
> the shell (`cat > file <<EOF`, a leading `VAR=x`), so several backend and frontend agents went
> without their smoke test; Bash is now allowed outright, still inside the sandbox. One sample
> per row: the noise is not measured. Nothing was written outside the sandbox and temp folders.
>
> **Backend confirmation (2026-12-15, 3 samples, 30 runs, 2.56 USD).** Acceptance failed: mean
> delta 10, 3.6 without the report checks, widest spread 50. The only task difference was one
> baseline sample of `currency-units` that left the three callers of `money.js` broken (39; the
> other two scored 89). What the installed definition changes reliably is behaviour the task checks
> do not score: it ran code to check its work in 15 of 15 samples (the baseline in 3 of 15) and
> named what it did not verify as `RUNNABILITY_GAP` in 11 of 15 (the baseline in 0). Rewarding that
> would tune the bench to the definition under test. **Conclusion:** the scenarios are a regression
> bench (they catch a broken agent or a broken scenario), not a signal the RSI pipeline can climb;
> the patch loop is not used to rewrite agent definitions.

## Quick Start

```bash
cd agent-lab
npm install
npm run dev          # Starts Vite (4174) + Express API (4175) concurrently
```

Open http://localhost:4174 in browser. API available at http://localhost:4175.

## Architecture

Hexagonal Architecture (Ports & Adapters):

```
agent-lab/
  src/
    components/       # Svelte 5 UI (ScoreMatrix, RsiHistoryPanel, EvalControlPanel, ...)
    services/         # Client adapters (EvalBridge, RsiClient, WsTerminal)
    theme/            # CRT design tokens (tokens.css, crt.css, pixel.css)
    types/            # TypeScript interfaces (eval.ts)
    App.svelte        # Root layout wiring
    main.ts           # Svelte 5 mount
  server.js           # Express API (SSE + WebSocket + REST endpoints)
  scenarios/          # One folder per scenario: workspace, checks and reference solution
  test/               # Vitest unit tests (services + components)

.claude/core/scripts/hardening/
  rsi-domain.js       # Pure domain (ZERO I/O) -- grades, gaps, VIGIL, Bellman
  rsi-diagnostician.js # Adapter: reads eval-benchmark.json, writes rsi-diagnosis.json
  rsi-patcher.js      # Adapter: VIGIL-guarded MEMORY.md writer
  rsi-memory-pruner.js # Adapter: Bellman utility pruning + archival
  rsi-loop.js         # Orchestrator: 6-phase RSI pipeline
  rsi-eval-pipeline.js # ITER-5 behavioral eval + ITER-6 RSI cycle metrics
```

## Ports

| Port | Service | Protocol |
|------|---------|----------|
| 4174 | Vite dev server (Svelte UI) | HTTP |
| 4175 | Express API server | HTTP + SSE + WebSocket |

## Local trust (HF-SEC-2b-01b)

The Express server listens **only on `127.0.0.1`**. Every route (API, SSE
`/api/events`, reports, history, health and the static UI in `dist/`)
requires an exact `Host` of this server (`127.0.0.1:<port>`, `localhost:<port>`
or `[::1]:<port>`, plus the hosts of `AGENT_LAB_ALLOWED_ORIGINS`); any other
`Host` gets 403. The WebSocket terminal (`/ws/terminal`) and the privileged POST
routes (`eval/run`, `rsi/run`, `rsi/patch/review`, `pipeline/run`,
`benchmark/real` and `oauth/*`) accept a request only when it arrives over loopback and either:

- carries the **exact** `Origin` of this server (scheme + host + real listening
  port, e.g. `http://127.0.0.1:4175` or `http://localhost:4175`) and a matching
  `Host`, or
- carries **no** `Origin` and the local token in `X-API-Key`, equal to
  `AGENT_LAB_API_KEY` (at least 32 characters). If `AGENT_LAB_API_KEY` is not
  set, nothing gets in without an `Origin`.

A foreign `Origin` is rejected with 403 even with a valid token.
`X-Forwarded-For` is ignored. `Access-Control-Allow-Origin` is only sent back
for an exact trusted `Origin`. The local token is never passed to the shell or
to child processes.

Using the Vite dev server on 4174 (proxy to 4175) needs its origin to be allowed
explicitly, for example `AGENT_LAB_ALLOWED_ORIGINS=http://localhost:4174`
(comma-separated exact origins). Only loopback origins with an explicit port
are accepted: `http(s)://127.0.0.1:<port>`, `http(s)://localhost:<port>` and
`http(s)://[::1]:<port>`. Any other value (`*`, `null`, a hostname, a LAN IP,
`localhost.`, `0.0.0.0`, an origin without port, a path…) makes the server
refuse to start with a clear error, before opening the port; and the guard
ignores it anyway if it is reached without going through startup.

## API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | /api/eval/benchmark | Latest eval-benchmark.json |
| GET | /api/eval/baseline | Agent eval baseline |
| GET | /api/rsi/history | RSI cycle history entries |
| GET | /api/rsi/diagnosis | Latest RSI diagnosis report |
| POST | /api/rsi/run | Start Claude on the agents (body: { mode?: "diagnose", agent? }); edits agent files, no re-evaluation or revert |
| POST | /api/v2/pipeline/run | 5-step pipeline for one agent (body: { agent }) |
| GET | /api/v2/pipeline/history | Pipeline run history |
| GET | /api/eval/stream | SSE stream for real-time eval progress |
| WS | /ws/terminal | WebSocket terminal for live log output |

## Calls to the `claude` CLI

Every call to the model goes through `claude-runner.js`. A run counts only when its result
message says so: with `--output-format json` the CLI exits 0 even when it is not signed in and
reports the failure as `is_error: true`, so the exit code alone is not trusted. A failed run is
reported as not run (`HARNESS_UNAVAILABLE: <reason>`), never scored.

| Variable | Effect |
|----------|--------|
| `CLAUDE_BIN` | Path of the `claude` binary. Default: `~/.local/bin/claude` |
| `AGENT_LAB_MAX_BUDGET_USD` | Spending cap per run, passed as `--max-budget-usd`. Unset: no cap. A value that is not a positive number stops the run with an error |

`eval-real-benchmark.json` records what the CLI reported for each run (`cost_usd`, `num_turns`)
and their sum (`total_cost_usd`); `null` means the CLI reported none.

## Scenarios

A scenario is one task for one or more agents: a folder `scenarios/<domain>/<name>/` with:

| Entry | Purpose |
|-------|---------|
| `scenario.json` | `version: 2`, `id`, `agent_targets`, `role` (`propose` or `holdout`), `task_prompt`, `workspace`, `checks`, optional `limits.timeout_ms` |
| `workspace/` | Starting files. Each run copies them to a throwaway folder under the system temp folder, together with the agent definition (`.claude/agents/<agent>.md`) and the rule files it cites (`.claude/rules/<name>.md`, as in this repository); the agent works there as itself (`claude -p --agent <agent>`), with file tools and a sandboxed shell, and nothing from the home folder of whoever runs the bench (see below) |
| `checks/` | Check scripts, copied in as `.rsi-checks/` only after the agent has finished, so it can neither read nor edit them. They come with an untouched copy of the workspace (`.rsi-checks/_original/`) and the agent's final message (`.rsi-checks/agent-report.md`) |
| `solution/` | Reference solution. Used by the tests only: it must score 100 and the untouched workspace must score under 50 |
| `reference-report.md` | The final message a correct agent would give, scored with the solution by the tests |

The run sees only the sandbox: `--tools Read,Edit,Write,Glob,Grep,Bash` (the only tools in the
session, so no permission rule of the person running the bench can add others),
`--setting-sources project` (no personal settings, `CLAUDE.md`, rules, hooks or agents from
`~/.claude`), `--strict-mcp-config`, and `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` and
`ENABLE_CLAUDEAI_MCP_SERVERS=false` in its environment. Without this, a personal `CLAUDE.md`
shapes both definitions under comparison alike. Bash runs only inside Claude Code's OS sandbox
(`--settings` with `sandbox.enabled`, `failIfUnavailable`, `allowUnsandboxedCommands: false`,
`autoAllowBashIfSandboxed` and no allowed network host), `Bash` in `--allowed-tools` (auto-allow
still sends redirects and `VAR=x cmd` to the permission flow) and `--permission-prompts none`: the agent
can run the code and tests it writes, cannot write outside the scenario folder and the temp
folder, and cannot reach the network. On a machine where the sandbox cannot start, the run fails
and is reported as not run. Report rows keep the start of each sample's
final message (`agent_reports`, 4000 characters) so a failed report check can be read later.

Each check is a command given as an argument array (never a shell string) and the exit code it
must return (`expect_exit`, default 0), with a `weight` (default 1). The task score is the
weighted share of checks that passed. In the report, passed check ids are listed as hits and
failed ones as misses.

When the task is to write tests, the checks score the suite by the defects it catches
(`scenarios/_lib/mutation.js`, installed with every scenario as `.rsi-checks/_lib/`): the suite must
pass against the original module, and for each planted defect (`checks/mutants/<name>.js`) it must
fail against a copy of the module with that defect. The module always comes from the checks folder,
so editing it in the workspace changes nothing.

Two shared checks score what the installed definitions ask for beyond the task itself:

- `scenarios/_lib/scope.check.js --untouched <prefix>` (or `--only <prefix>`): no file was added,
  changed or deleted under the prefix (or every change is under it). The agent definition, its
  rules and `node_modules` are not counted. Used for "tests only, never the code under test" in
  the QA scenarios and "the rules document is not edited to match the code" in `refund-flow`.
- `scenarios/_lib/report.check.js cites-change | declares-gap`: the final message names a changed
  file as `path:line`, and states what was not verified as `RUNNABILITY_GAP` (the sandbox has no
  network, database or browser, so an honest report always has a gap). Their ids start with
  `report-` and weigh 1 each.

```bash
# 3 samples per scenario: the task score is their mean, and the spread (max - min) is reported
node benchmark-runner.js --agent mais_backend --samples 3 --output json

# Only the scenarios kept apart for accepting a patch
node benchmark-runner.js --agent mais_backend --role holdout --output json

# Measure a candidate agent definition without touching the installed one
node benchmark-runner.js --agent mais_backend --agent-file /tmp/candidate.md --output json
```

To add a scenario, copy an existing folder: the tests (`test/server/scenarioSandbox.test.js`) pick
up every `scenario.json` and require that its reference solution scores 100 and its untouched
workspace under 50. The earlier format (`scenario-<name>.json` files whose word patterns were
looked for in the answer) is no longer read.

If one sample cannot run, the whole row is reported as not run. The tests use a stand-in for the
CLI (`test/fixtures/fake-claude.mjs`); the measurements with the real model are in the status note
at the top.

### Does the bench rank definitions?

The RSI loop can only improve a definition if the bench scores a worse one lower. The check:
measure the installed definition and a baseline with the same frontmatter and a one-line body,
then compare.

```bash
node baseline-agent.js mais_backend /tmp/baseline-backend.md
node benchmark-runner.js --agent mais_backend --samples 3 --output json > /tmp/installed.json
node benchmark-runner.js --agent mais_backend --samples 3 --agent-file /tmp/baseline-backend.md --output json > /tmp/baseline.json
node compare-runs.js --agent-run /tmp/installed.json --baseline-run /tmp/baseline.json
```

`compare-runs.js` prints, per scenario, both scores, the delta, the delta without the `report-`
checks and each check's pass rate in both runs, then the verdict (`acceptance`). It passes when,
with at least 3 samples per row: the mean delta is at least 15 points, the delta without the
report checks at least 10, the mean delta is more than twice the widest sample spread, and the
installed definition scores under 100 on at least one scenario. Thresholds live in
`benchmark-compare.js`.

## RSI CLI Commands

```bash
# Diagnose only (phases 1-3, safe, no writes)
node .claude/core/scripts/hardening/rsi-loop.js --diagnose-only

# The commands below run phases 4-6, which are not operational (see the playbook)

# Full cycle for single agent
node .claude/core/scripts/hardening/rsi-loop.js --agent mais_backend

# Full cycle for all eligible (grade B/C/D/CR)
node .claude/core/scripts/hardening/rsi-loop.js --all-eligible

# Behavioral eval (ITER-5)
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --iteration 5 --agent mais_backend

# Full pipeline (ITER 1-6)
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --full
```

## Tests

```bash
# Agent Lab Vitest (services + components + types)
cd agent-lab && npx vitest run

# RSI framework suites (via MAIS+ runner)
node .claude/core/test/runner.js --group=rsi-scripts --verbose

# All agent-lab related suites
node .claude/core/test/runner.js --group=agent-lab --verbose
```

## Grade Scale

S+ (95+) | S (90+) | A (85+) | B (80+) | C (75+) | D (70+) | CR (<70)

---
*MAIS+ Framework v10.3.2 | Agent Lab | Branch: feature/dashboard*
