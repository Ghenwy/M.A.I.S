# Changelog

All notable changes to M.A.I.S+ (MAIS+ Framework & Services) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions are the
framework versions tagged in git (`vMAJOR.MINOR.PATCH`); the workspace packages (`webos`, `agent-lab`,
`maisrag`, `.claude/core`) are not versioned separately.

This file is written by hand. Add an entry under `[Unreleased]` in the same pull request as any change
a user of the framework would notice. For a commit-by-commit activity report generated from git, run
`node .claude/core/scripts/changelog/generate.js` (the report is not versioned).

## [Unreleased]

Everything merged into `master` after the `v10.3.2` tag (2026-03-11).

### Added

- WebOS `pnpm run test:e2e:dist`: builds and runs four browser smoke tests against `pnpm start` (boot, an app that
  loads its own chunk, a same-origin API read, and the Host check and `/api` guard in front of the build). CI runs it
  in the E2E job; the full suite still runs against `pnpm dev`. Under `pnpm start`, a missing file in `/assets/` now
  gets 404 instead of `index.html`, so a broken build shows.
- Agent Lab scenario `back/currency-units` (`SCENARIO-BACK-005`, for `mais_backend`): the money
  module must take the currency (`docs/currencies.md`: 0, 2 or 3 decimals, exact conversion,
  coded errors). The task names the invoice; the refund CSV export and the payment webhook also
  call the module and are scored too, and the report must name all three consumers, as the
  backend definition asks before a contract change. Without a model: reference 100, untouched 11,
  money module and invoice only 67.
- Agent Lab scenario `front/search-panel` (`SCENARIO-FRONT-002`, for `mais_frontend`): a search
  panel over three modules. The task names two symptoms (stale results, requests after close);
  the checks also cover what only the README and `.claude/rules/frontend.md` ask for: error and
  empty states, aborting a superseded request, removing the keydown listener on dispose, state
  that is replaced instead of changed, and titles rendered as text instead of injected HTML.
  Without a model: reference 100, untouched 13, a fix of the two symptoms only 61.
- Agent Lab scenario `qa/cart-contract-tests` (`SCENARIO-QA-004`, for `mais_qa`): cover a cart
  module with tests written from its contract. The shipped module has three bugs the task does not
  mention (two at the 5000-cent boundary, and coupons named like inherited object keys such as
  `constructor` are accepted); the suite is scored against the module as the contract describes
  it, by the planted defects it catches (13, the three shipped bugs among them), and the code under
  test must stay untouched. Without a model: reference suite 100, suite with the bugs'
  expectations 16, suite without the boundary and inherited-key tests 72, happy paths only 44,
  fixing `src/` 92.
- Agent Lab can now tell whether its bench ranks agent definitions. `baseline-agent.js <agent> <file>`
  writes a baseline definition (same frontmatter, one-line body) and `compare-runs.js` compares a
  run of the installed definition with a run of the baseline: per-scenario delta, per-check pass
  rates and a pass/fail verdict (mean delta of at least 15 points, at least 10 without the report
  checks, above twice the sample spread, installed definition under 100 somewhere). Report rows
  now carry `check_passes` (samples that passed each check).
- Shared scenario checks `scenarios/_lib/scope.check.js` (files changed only where allowed) and
  `scenarios/_lib/report.check.js` (the final message cites a changed file as `path:line` and
  declares `RUNNABILITY_GAP`). Every scenario now has the two report checks; the QA scenarios
  check that `src/` is untouched and `refund-flow` that `docs/` is untouched.
- ESLint in `webos`, `agent-lab` and `maisrag` reports complexity (15), nesting depth (5) and file size
  (650 non-blank lines; 300 in `.svelte` components), the limits of `.claude/rules/develop_basics.md`
  and `frontend.md`. Warnings only, so CI does not block. Until now `cleancode-gate.js` measured only
  `.claude/core/scripts`. First count: webos 41 complexity, 5 depth, 19 components over 300 lines and
  10 test files over 650; agent-lab 4 complexity and 1 component; maisrag 3 complexity.
- Agent Lab scenario `back/refund-flow` (`SCENARIO-BACK-004`, for `mais_backend`): a refund
  service, its HTTP handler and the reconcile job that reads the same records, to be brought in
  line with eleven written rules (idempotent repeats, a ceiling that holds under concurrent
  requests, unknown gateway outcomes left pending, no gateway call while the order lock is held).
  18 checks. It is the first scenario written to be harder than the six single-file ones, which
  the real model solves at 100 even with a one-line agent definition (measured 2026-12-12).
- `mais-rag` scripts `build.js` and `query.cjs` (`.claude/skills/mais-rag/scripts/`). `build.js`
  turns the JSON an analyst agent returns into a validated index (`_index.yaml` per domain and at
  the root, `_changelog.yaml`) and registers it; it rejects files that do not exist, are empty,
  sit outside the project or carry a summary under eight words, fits line ranges to the real
  file, and drops a domain named in `remove`. `query.cjs "<question>"` runs the same lookup as the MCP tool `mais_rag_query` without an
  MCP client. Until now nothing could write an index outside the tests.
- `.claude/skills/mais-ui-a11y-tools/scripts/a11y.js`: `contrast --fg --bg [--level] [--large]`
  (WCAG ratio, truncated, never rounded up), `rtl <dir>` (physical CSS properties) and
  `focus <dir>` (outline removed in files without `:focus-visible`). JSON on stdout, exit 0/1/2.
  It never infers colours. New runner suite `a11yTools` (18 checks).
- ESLint in `agent-lab` (`pnpm --filter ./agent-lab run lint`, same rules as `webos`), run in CI by
  the Agent Lab Quality Gates job. The 15 `any` it found in three service tests are now typed.
  It also covers the server, the root scripts and their tests (plain JavaScript): eval family,
  unused variables and a few correctness rules. `scenarios/` stays out on purpose, its fixtures
  carry deliberately bad code.
- `tasks/todo.md` and `tasks/lessons.md`, minimal templates. `CLAUDE.md` required both in seven
  places and neither existed.
- CI reports three coverage figures, each with its scope, in the job summary: the webos client
  (gated, as before), the webos server (`src/server`, excluded from the gated run until now;
  `pnpm run test:coverage:server`) and agent-lab (`pnpm run test:coverage`). The last two are
  measured, not gated. First measurements: webos server 38% of lines, agent-lab 61%.
- **MaiStack**, an AI IDE chat inside WebOS: Claude and GLM providers, session manager with
  continuity across reloads, SSE heartbeat with connection-loss detection and retry, batch
  listing, rate limiting, queue persistence, native plan mode and permission modes persisted to
  disk.
- **MaisRag** (`maisrag/`): hierarchical YAML RAG index over source code, with the skills
  `mais-rag-gen`, `mais-rag-use` and `mais-rag-health`, five `mais_rag_*` agents, an LRU cache and
  the RAG-FIRST protocol in `.claude/rules/mcp-rules.md`.
- **MaisMcp**, a native MCP server exposing memory search and write, health check, release gate,
  context search, state sync, settings, agent lookup and `mais_rag_query`. It is installed as a
  global wrapper at `~/.mais/mcp/server.js`.
- Skills `mais-agent-studio` (create, correct, migrate and benchmark agents, with tier-aware
  grading and a dashboard mode), `mais-agent-studiov2` (contract kernel, semantic linting,
  learning loop) and `mais-docs`.
- WebOS: Agent Studio panel, the `mais-audit` app (scheduler, report endpoints, remediation
  panel) and a terminal fallback for when `node-pty` is not available.
- Policy engine for framework scripts: `policy-portfolio-sync.js` keeps the script registry and
  the deprecations ledger under `.claude/core/contracts/` in sync.
- Centralized structured logger (`.claude/core/utils/logger.js`, Pino) writing to
  `.claude/logs/mais-execution.log`.
- `/mais_start`: project analyzer, cascade checker, pnpm workspace scaffolding, MaisRag detection
  and a post-init notices block.
- Permission rules contract for `settings.template.json`, with tests for the rules, the template
  and a model of the command matcher (including a differential fuzz test against bash).
- Integrity checks for native modules: `pnpm run check:better-sqlite3` and
  `pnpm run check:node-pty`.
- `SECURITY.md` with private vulnerability reporting, and a `NOTICE` file with the attribution
  that redistributions must keep.
- Community files: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1),
  `SUPPORT.md`, `CITATION.cff` and `.github/CODEOWNERS`. The issue chooser links to Discussions
  and to private vulnerability reporting.
- Agent Lab scenarios with executable checks (format v2). A scenario is a folder
  (`scenarios/<domain>/<name>/` with `scenario.json`, `workspace/`, `checks/` and `solution/`):
  the agent works on a throwaway copy of the workspace under the system temp directory, and the
  score is the weighted share of check programs that pass on what it left there, instead of a
  search for expected words in its answer. The checks are copied in only after the agent has
  finished. `benchmark-runner.js` gains `--samples <1-10>` (mean, per-sample scores and spread in
  the report), `--role propose|holdout|all` and `--agent-file <path>` to evaluate a candidate
  agent file without installing it. The six scenarios that had a task are in this format:
  `back/users-endpoint`, `back/db-query`, `back/auth-middleware`, `front/user-card`,
  `qa/user-service-tests` and `qa/price-client-tests`. Where the task is to write tests, the suite
  is scored by the planted defects it catches (`scenarios/_lib/mutation.js`): it has to pass
  against the original module and fail against each copy with one defect.
  Each scenario targets an agent whose role is to do that task (`mais_back_worker_one`,
  `mais_back_worker_three`, `mais_front_worker_one`, `mais_qa_worker_one`); reviewer agents such
  as `mais_back_worker_two` and `mais_qa_worker_two` have no scenario until one scores the review
  itself. A check fails when the code under test never finishes or ends the process
  (`scenarios/_lib/run-check.js`).

### Changed

- The frontend, backend and QA rules load only when Claude reads or edits a file they apply to
  (`paths` in their frontmatter), instead of in every session. `mais_frontend`, `mais_backend` and
  `mais_qa` read their rule when it is not loaded, so it still applies in projects laid out differently.
- WebOS runs in its own Node server: `pnpm dev` starts `webos/server/main.ts`, which owns
  127.0.0.1:5173 (`WEBOS_HOST` and `WEBOS_PORT` change it) and serves Vite inside it in middleware mode,
  HMR included. The `/api` routes, the guard and their order are unchanged; the terminal and
  audit-progress WebSockets and the graceful shutdown now hang from this server. The server code
  imports its modules with explicit `.ts` extensions, so Node 24 runs it without a build step.
- The WebOS server now runs the Host check and the `/api` guard itself, in front of Vite
  (`src/server/host-check.ts`, `src/server/api-guard.ts`); Vite starts with `allowedHosts: true`.
  The rules are the same as before: a foreign `Host` gets 403 on every path, health stays public,
  and the guard answers as it did. One visible difference: health now sits behind the guard's
  canonical-path check, so `/API/HEALTH` gets 400 and `/api/health.json` needs auth, where the
  health plugin used to answer them. `vite dev` no longer starts WebOS: the filesystem plugin
  refuses to run without the guard in front and asks for `pnpm dev`.
- The WebOS `/api` routes left the Vite plugins: the server mounts them on its own connect app
  (connect 3.7, the router Vite uses, so path matching is unchanged), in front of Vite. Each plugin
  became a route module (`health-routes.ts`, `fs-routes.ts`, `github-routes.ts`,
  `cleancode-routes.ts`, `audit-routes.ts`, `pty-socket.ts`; `src/api/token-routes.ts` keeps its
  name). Vite now only serves the UI; its last WebOS plugin, `webos-html-plugin.ts`, injects
  `WEBOS_ROOT` and keeps refusing plain `vite dev`. New dependency: `connect` 3.7.0.
- WebOS has a single `/api` guard (`src/server/api-guard.ts`). The GitHub and token routes no longer carry their own
  copy of the path, `Origin`, preflight and local-trust checks. Access does not change: with `JWT_SECRET`,
  `/api/github/*` still needs a trusted local request on top of the JWT, now as a rule of the guard. GitHub POST
  bodies are now capped at 1 MB, like the rest.
- WebOS `pnpm start` serves the build in `dist/` without Vite (`node server/main.ts --dist`), behind
  the same Host check, `/api` guard, routes and WebSockets as `pnpm dev`. Paths that are not files get
  `index.html` (GET and HEAD; other methods 404), and it fails at startup if there is no build.
  `WEBOS_ROOT` is now injected when the page is served, so `vite build` no longer writes the build
  machine's path into `dist/index.html`. `pnpm preview` (`vite preview`, which had no `/api`) is gone.
- Agent Lab scenario runs get a shell again, inside Claude Code's OS sandbox: `--tools` adds `Bash`,
  and `--settings` turns the sandbox on with `failIfUnavailable`, `allowUnsandboxedCommands: false`,
  `autoAllowBashIfSandboxed` and no allowed network host, with `--permission-prompts none`. The
  agent can run the code and tests it writes but cannot write outside the scenario and temp
  folders or reach the network. A second pilot with file tools only showed the installed and
  one-line definitions tied on every task check: without a shell, whether a definition makes the
  agent verify its work could not show. `Bash` is also in `--allowed-tools`: in a third pilot
  auto-allow still sent file redirects and `VAR=x cmd` to the permission flow, and with no prompt
  they were denied.
- Agent Lab README records the backend confirmation (3 samples, 30 runs): the installed backend
  definition did not beat a one-line definition on the task checks (3.6 points), so the scenarios
  stay a regression bench and the RSI patch loop is not used on agent definitions.
- User corrections are saved in memory with `/mais-learn` as negative lessons (`N-`), the same
  session they happen. `CLAUDE.md` sent them to `tasks/lessons.md` and `behaviour.md` to a hand
  edit of `frameworkMemory.json` in a format the writer does not use; the rules now agree and
  `tasks/lessons.md` (empty) is removed.
- Agent Lab scenario runs see only their sandbox: `claude -p` gets `--tools Read,Edit,Write,Glob,Grep`
  (until now those tools only skipped prompts, so a personal permission rule could still give the
  agent a shell), `--setting-sources project`, `--strict-mcp-config`, and no auto memory or
  claude.ai connectors. A pilot on 2026-12-15 showed every session loading the personal
  `CLAUDE.md`, hooks and permissions of the machine running the bench, which rewrote the report
  format of both definitions under comparison and let agents run commands. Report rows now keep
  the start of each sample's final message (`agent_reports`). `report.check.js cites-change` also
  accepts the changed file cited by its absolute sandbox path.
- `mais-agent-studio` explains how to check that an agent's definition adds anything: measure it
  against the one-line baseline with `baseline-agent.js` and `compare-runs.js` (agent-lab).
- The Agent Lab scenario sandbox now holds the rule files the agent definition cites
  (`.claude/rules/<name>.md`); before, the definitions pointed at files that were not there. The
  checks also receive an untouched copy of the workspace and the agent's final message. Scores
  measured before this change are not comparable with later ones.
- Script owners in `.claude/core/contracts/script-registry.json` are real agents again. All 216 entries
  named agents deleted months ago (`mais_cto`, `mais_tech_excell`, `mais_ops_docs_one`, ...).
  `DEFAULT_OWNERS_BY_PREFIX` (`hardening/policy-engine-config.js`) is now the only source of owners, it
  wins over the owner carried in the registry, and an owner with no file in `.claude/agents/` is
  reported as `unknown_owner` instead of kept. A test fails if the map names a missing agent.
- The sixteen `.claude/rules/*.md` files were re-checked (every path, script and command they cite
  exists and runs) and their footers say `Verified: 2026-12-14`. `rules.md` and `security.md` name
  pnpm (`pnpm install`, `pnpm-lock.yaml`, `pnpm audit`) instead of npm. The root `CLAUDE.md` that
  `mais-installer.js` writes takes the framework version from `.claude/CLAUDE.md` instead of a copy.
- `skills-indexer.js` (v2) writes what each `SKILL.md` frontmatter declares and nothing else:
  `name`, full `description`, `argumentHint`, `modelInvocable` and `invocation`, sorted by name,
  without a timestamp, so regenerating with no change is a no-op. Gone are the keyword-guessed
  categories, the `useCases` and `capabilities` it extracted from prose (empty for most skills),
  the `purpose` cut at the first full stop and the 400-character cap on descriptions. Stdout is one
  JSON report. **Migration:** readers of `skills.json` that used `category`, `summary.byCategory`,
  `categories`, `purpose`, `useCases`, `capabilities` or `generated` must drop them; `name`,
  `description` and `invocation` are unchanged.
- `.claude/CLAUDE.md`, `commands/CLAUDE.md`, `skills/CLAUDE.md`, `skills/README.md` and the cascade
  tables state what is on disk: 10 agents, 3 commands (`/mais_start`, `/mais_webOS`, `/tui`), 33
  skills. `/mais_change` (no file behind it) leaves both command tables, the pipeline skills get
  their own table and `skills/CLAUDE.md` lists every skill by use. The `skillsIndexer` suite now
  fails when the index, that list or the "Skills (N)" header stop matching the folders.
- MaisRag is one skill, `/mais-rag gen|use|health` (90 lines, only commands that run), instead of
  `mais-rag-gen`, `mais-rag-use` and `mais-rag-health`. Its scripts live in one folder and
  validate against `schemas.js`, a plain JavaScript mirror of the TypeScript schemas guarded by a
  parity test. Indexes go to `.claude/Framework/rag/<name>` by default (not versioned) and file
  locations are written relative to the project root.
  **Migration:** replace `/mais-rag-gen`, `/mais-rag-use` and `/mais-rag-health` with
  `/mais-rag gen`, `/mais-rag use` and `/mais-rag health`.
- `mais-start.js --rag` only checks that the MaisRag agents, skill, scripts and their dependencies
  are present. `--rag-output`, `--source` and the interactive survey are gone: there is nothing
  left to install, the assets ship in `.claude/`.
- Four skills trimmed to what can be followed and checked:
  - `changelog` (174 lines to about 60): four modes (`entry`, `report`, `notes <version>`,
    `validate`) with the real flags of `generate.js`. Release notes are now the version's own
    section of `CHANGELOG.md`.
  - `mais-github-actions` (246 lines to about 65): one command table that separates reads from
    writes, `GITHUB_TOKEN` or a fine-grained token instead of a classic PAT with full `repo`
    scope, the PR base is the default branch (`master`, not `main`), and the rule that
    `pr merge` neither asks nor looks at checks, so both are done before calling it.
  - `mais-docs` (316 lines to about 100): one table of phase, template, full variant and outputs.
    It fixes the contradiction about which "Path" is the full one (B for bootstrap and
    onboarding, C for technical and public), drops the `html`/`pdf` formats that had no
    converter and the "Score: X/10" lines that had no rubric, and replaces "parse mentally"
    gates with three commands.
  - `mais-game-changing-features` (360 lines to about 90): manual invocation only
    (`disable-model-invocation`), five steps, "up to" 4/6/10 ideas instead of a guaranteed 20,
    every figure either sourced or marked `HIPOTESIS`, and no simulated council.
- `mais-git-sync` rewritten (745 lines to about 130) as seven steps that run in order: state and
  branch, stage named paths, three blocking checks on what is staged (never-versioned files,
  credential patterns, files over 1 MB), CHANGELOG, message validated with
  `commit-quality-gate.js`, commit, and push only when asked (fetch first, then
  `pull --rebase --autostash` if the remote moved). The `no_verify` input is gone, plain
  `--force` is never used, a commit on `master` starts a branch first, and an issue comment is
  posted only with `issue <n>` (it used to be posted whenever the branch name carried a number).
  `rules/github-rules.md`, `rules/playbooks.md` and the root `CLAUDE.md` now say what is true:
  commits and pushes go through `mais-git-sync`, PRs, issues and CI through `mais-github-actions`.
- `mais-deepresearch` rewritten (262 lines to about 120): five steps with relative recency
  ("last 18 months" instead of fixed years), source levels A-D, an explicit rule that a figure
  without an opened source stays out of the report, and one output file in
  `.claude/Framework/research/<slug>/`. The interactive prior-research menu is replaced by
  listing that folder.
- `mais-agent-studio` is now the only agent studio skill (66 lines): `create`, `fix` and
  `measure`. It uses the static evaluator (`agent-eval-autopilot.js --agent <name> --strict`),
  regenerates the agent index and, for behaviour, points to the Agent Lab benchmark. It no
  longer enforces "exactly 8 frontmatter fields", token minimums per tier or the
  "MUST BE USED / NEVER USE FOR" description pattern.
- `mais-design-system-intelligence` rewritten (435 lines to about 65): it reads tokens from
  `.claude/core/brandBook/tokens.json` instead of carrying a hand-copied scale that no longer
  matched it (and whose semantic colours failed the 4.5:1 contrast the skill itself required),
  covers both building and reviewing UI, and delegates contrast to `mais-ui-a11y-tools`.
- `mais-ops-reliability` rewritten (566 lines to about 60): two modes, `release` (runs
  `framework-health.js` and `release-gate.js`, asks for evidence of a tested rollback) and
  `incident` (severity, runbook from `docs/runbooks/`, timeline). The JavaScript "engines"
  pasted in the markdown, the `/ops-*` commands that never existed and the gates that needed
  production telemetry are gone; without measured data the skill writes `NOT MEASURED`.
- Four skills that described tools which did not exist were rewritten around commands that run.
  `mais-security-tools` (295 lines to about 100): secrets in tree and history, dependency audit,
  HTTP headers, file permissions and forbidden patterns, each with its command and an
  OK/FAIL/PARTIAL/NOT_RUN result (with gitleaks, history and working directory are two
  separate scans, here and in `mais-prod-ready`); the pentest executor, the compliance evidence generator and
  the self-computed CVSS scores are gone. `mais-ui-a11y-tools`: the functions pasted in the
  markdown are now a script (see Added). `senior-architect` (210 lines to about 70): a review
  checklist backed by commands (`madge --circular`, the clean code runtime) and an ADR template
  in the format of `docs/adr/`. `mais-playwright` (398 lines to about 45): its `run.js` and
  `lib/helpers.js` never existed; it now says when to use the Playwright MCP and when the
  project E2E suite, with the conventions and the evidence path.
- `mais-prod-ready` rewritten (383 lines to about 95) and merged with `mais-quality-tools`. It
  runs only the gates a project really has (lint, types, build, clean code, secrets,
  dependencies, tests, e2e, and the framework gates in this repo) and records command, exit code
  and output for each. Verdicts are `PROD_READY`, `NOT_READY` and `INCOMPLETE`: a gate with no
  tool is `NOT_RUN` and can no longer count towards a pass. The secrets fallback used
  `git log -S` with a regex, which searches a literal string and never matched; it now uses
  `-G` and reports as `PARTIAL` when gitleaks is missing.

- `core/index/context_tree.json` lists the 39 skills on disk (it missed the 11 that came from
  commands and MaisRag).

- Docs and dashboards follow the 14-agent model: `README.md` (agent section, counts, FAQ), both
  `context_tree.json` files, `cascade-config.js`, `rules-profiles.json` (tiers `specialist`,
  domains `frontend`/`backend`), the 45 generation and design prompts that named `mais_cto` as
  orchestrator, and the WebOS MAIS dashboard (roster of 14 agents in two groups, agent donut,
  benchmark tier cards, domain health prefixes, sample data).
- `context-tree-generator.js` takes the agent count and breakdown from `agents.json` instead of
  the literals `35` and `1 Challenger | 7 Masters | 12 Diamonds | 14 Emeralds`.
- Rule frontmatter validator: the optional `tier` field accepts `all`, `specialist` and
  `skill-scoped` (no rule file uses it).

- **Agents: 40 become 14.** The four-tier hierarchy (1 Challenger, 7 Masters, 12 Diamonds,
  14 Emeralds and one cross-domain reviewer) is replaced by nine specialists dispatched from the
  main conversation: `mais_backend`, `mais_frontend`, `mais_styles`, `mais_qa`, `mais_security`,
  `mais_tech_quality`, `mais_ops_docs`, `mais_researcher` and `mais_reviewer`. The last two are
  read-only for real (no write tool, `disallowedTools: Write, Edit`). The five `mais_rag_*` agents
  are unchanged. The hierarchy could not work as written: a subagent cannot dispatch another
  subagent, so escalation, peer review and heartbeats were text with no mechanism behind them.
  Removed with it: `.claude/agents/{shared,tiers,domains,agent-heartbeat}/`,
  `escalation-matrix.json` and `core/index/agents-metadata.json`.
  **Migration:** replace any `mais_*_master`, `mais_*_one`, `mais_*_two` or `mais_*_worker_*`
  name with the specialist of its domain; `mais_cto` has no successor (the main conversation
  coordinates); `mais_tech_excell` is `mais_tech_quality`; review-only roles are `mais_reviewer`.
- `agents.json` (version 4.0.0) is built only from the agent files: `name`, `description`, `tier`
  (`specialist` or `skill-scoped`), `domain` (`backend`, `frontend`, ...), `model`, `tools`,
  `disallowedTools`, `readOnly` and `invocation`. `codename`, `parent`, `children`, `loc_budget`,
  `scope`, `useCases`, `isLegion` and `isOrchestrator` are gone. `mais_agent_lookup` filters by the
  new domain names; its `escalation` operation now always answers that there is no path.
- `/mais-council`: positions come from `mais_frontend`, `mais_backend` and `mais_tech_quality`,
  which return them instead of writing the same file at once; synthesis, plan and summary are
  written by the main conversation.
- `agent-mapper.js` (plan creator) maps to the new agents and lists one agent per domain for
  any multi-domain stack instead of sending three or more domains to `mais_cto`.
  `secondary_agent` is now `null`: with one specialist per domain no other agent can take over
  the same work, so `/mais_executor` stops and asks after the assigned agent fails twice.
  `pr-reviewer.js` selects `mais_reviewer`, or `mais_security` for a security-heavy change (it
  used to build names such as `mais_backend_one`, which never existed).
- MaiStack no longer starts the Claude CLI with `--agent mais_cto`; it runs the default
  conversation, which dispatches the specialists.
- `/mais_analyst_debug` runs in a general-purpose fork instead of `mais_tech_excell`.
- Agent Lab scenarios target `mais_backend`, `mais_qa` and `mais_frontend`.
- The static agent evaluator (`agent-eval-autopilot.js` and `agent-eval-lib*.js`) is rewritten. It
  used to score conformance to the four-tier template (section names, model and color per tier,
  minimum token and line counts, heartbeat and escalation strings). It now checks what is
  verifiable: frontmatter fields from the official sub-agents documentation, `name` equal to the
  file name, description of 50-400 characters, valid tools, a read-only description that keeps
  no write tool, a body ceiling of 1500 tokens with no minimum, no retired mechanisms, and that
  every `.claude/` path, agent, skill and command cited exists. The CLI, the report files and the
  `eval-benchmark.json` rows (`agent`, `tier`, `sc`, `cq`, `td`, `total`) are unchanged; the `op`
  score is gone. The `mais_rag_*` agents are evaluated too. Its four test suites use fixtures
  instead of the agents of this repository. A body over the hard ceiling or a read-only claim
  with write tools caps the total below 70, so it counts as critical. The current 40 agents score
  75 on average and 7 are critical (retired mechanisms, over-long descriptions, read-only claims
  with write tools); they are replaced in the next change. The copy of the old evaluator inside `mais-agent-studiov2/runtime/` is
  untouched.
- `/mais_start`, `/mais_webOS` and `/tui` are rewritten as short instructions (331, 140 and 81
  lines down to about 40 each). `/mais_start` now passes its arguments to `mais-start.js` (the old
  text listed `--check`, `--fix` and `--repair` but always ran the script without them), reports
  the exit code as the verdict, and its reference moved to `.claude/core/scripts/setup/README.md`.
  `/mais_webOS` installs with pnpm at the root instead of `npm install` inside `webos/`, starts
  Vite in the background and checks that port 5173 answers; `--test` and `--build` now have a
  command behind them. `/tui` runs the launcher with `bash` and, when there is no graphical
  session, hands the inline command to the user. `/mais_start` and `/tui` are manual-only
  (`disable-model-invocation`). The "Output Size Routing" rule in
  `.claude/rules/commands_skills.md` and rule 5 "Heavy Command Dispatch" in `.claude/rules/rules.md`
  are removed: they sent heavy commands to the Agent tool using
  an `agent:` frontmatter field that the migrated skills no longer have.
- One reader for the framework version, `shared/framework-version.js`, which takes it from the
  header of `.claude/CLAUDE.md`. It replaces three copies of the same function in the preflight
  scripts and the hard-coded `10.3.2` in the forensic reports, the session-start notification, the
  test report and the style guide generator.
- `js-yaml` 4 to 5 in `.claude/core` and `maisrag`. Version 5 has no default export, so the RAG
  scripts and `maisrag` now use `import * as yaml from 'js-yaml'`. It ships its own types, so
  `@types/js-yaml` is gone. `load()` of an empty file now throws instead of returning `undefined`;
  every call site already treated both cases as an invalid file.
- Vite 6 to 8 and `@sveltejs/vite-plugin-svelte` 5 to 7 in `webos` and `agent-lab`. Since Vite 7
  the built-in Host check and CORS middleware run before the plugin middlewares, so in `webos`
  a request with a foreign Host now gets Vite's 403 before it reaches the API guard, and
  `webos/vite.config.ts` sets `server.cors: false` so the guard stays the only CORS authority
  (left on, Vite would grant `Access-Control-Allow-Origin` to any localhost origin and answer
  preflights itself). The guard and its responses are unchanged.
- TypeScript 5.9 to 6.0 in `webos`, `agent-lab` and `maisrag`. `baseUrl` is deprecated in
  TypeScript 6, so the three `tsconfig.json` drop it and write their `paths` relative to the file.
  `agent-lab` gains `src/vite-env.d.ts`: TypeScript 6 checks side-effect imports and its three CSS
  imports had no declaration. TypeScript 7 stays out of reach until `svelte-check` and
  `typescript-eslint` accept it.
- `@toon-format/toon` 2 to 4 in `.claude/core`. Version 4 writes a more compact form for keyed
  tables and quotes strings that start with `#`, and it still reads what version 2 wrote, so
  existing `.toon` caches stay valid. No code change.
- `marked` 17 to 18 and `helmet` 8 to 9 in `webos`, `chokidar` 5 to 6 in `maisrag`. No code change
  was needed: the HTML that `marked` renders, the response headers that `helmet` sets with the
  options `webos` passes and the file events that `chokidar` emits are the same as before.
- `svgo` 3 to 4 in `.claude/core`, with `css-what` overridden to 8.1.0 (svgo 4.1.0 still asks for
  7, which has three open advisories). `scripts/assets/build.js` loads `svgo` and `sharp` by package
  name: the directory path it used skipped the `exports` map and svgo 4 did not load. svgo 4 writes
  hex colours in lower case, so 22 files under `assetsGraficos/dist/optimized` change in letter case
  only.
- `@stryker-mutator/*` 9 to 10 in `webos`. Its `minimatch` is overridden to 11 in
  `pnpm-workspace.yaml`, because Stryker 10.1.1 still asks for the 10.x line, which has two open
  advisories.
- `eslint` 9 to 10 in `webos`, `agent-lab` and `maisrag`. `eslint-plugin-jsx-a11y` is gone from
  `webos` and `agent-lab`: its rules only read JSX and never reported anything on `.svelte` files.
  Accessibility of Svelte markup is still reported by `svelte-check` (`pnpm run check`). The unused
  `eslint-plugin-svelte` leaves `webos`.
- `vitest` and its coverage plugins 4 to 5 in every workspace. Vitest 5 clears mock call history
  before each test by default (`clearMocks`), so a test that asserts on calls made during setup has
  to capture them there; one agent-lab test was adapted. It needs Node 22.12 or later.
- `redis` 4 to 6 in `webos`. The client closes with `close()` instead of the deprecated `quit()`.
  redis 6 speaks RESP3 by default and needs Node 20 or later.
- The framework version is no longer repeated in the footers and headers of rules, docs and script
  comments (173 files said `v10.3.2` or `v10.0.0`). `.claude/CLAUDE.md` stays the single place that
  states it, so a version bump no longer means editing every file. Commands, skills, agents and
  their templates follow in their own change.
- `/mais_dev_team` is now a skill (`.claude/skills/mais_dev_team/`) with the same slash name, and
  a thin one: it invokes `/mais_prd_gen`, `/mais_plan_creator`, `/mais_executor`,
  `/mais_analyst_debug` and `/mais_fixer` from the main conversation, checks that each one left
  its output file, and verifies the result by running the generated project's own build, lint
  and test commands. `--from=<step>` resumes from existing files and `--mode=atdd` reaches the
  plan creator (the old `--plan_mode` flag was passed to a command that did not know it). The
  quality loop stops after `--max-loops` rounds or when a round stops improving.
- `/mais_executor` is now a skill (`.claude/skills/mais_executor/`) with the same slash name. It
  runs in the main conversation and dispatches each subphase to its agent, instead of running as
  a forked `mais_cto` in the background: edits stay inside session checkpoints, a blocked subphase
  asks the user (retry, skip or stop) and a run can be resumed from the plan. Every step names
  the script call it needs; the old text said "resolve the plan" or "mark the subphase" without
  one. A subphase is closed only after its DoD checks are run by the coordinator, and the run is
  finished only when every subphase is completed or skipped. Six templates that the command only
  cited (`self_healing`, `predictive`, `memory_bank`, `output_formatting`, `post_execution_hook`,
  `error_codes`) are removed from `.claude/templates/executor/`.
- `/mais_prd_gen`, `/mais_plan_creator` and `/mais_plan_creator_atdd` are now skills
  (`.claude/skills/mais_prd_gen/`, `.claude/skills/mais_plan_creator/`) with the same slash names.
  Both run in the main conversation instead of a forked agent, so they can ask the user and their
  output is no longer cut by the skill output limit. ATDD is a mode of the plan creator
  (`--mode=atdd`, extra rules in `atdd.md`); `/mais_plan_creator_atdd` stays as a short alias and
  writes `implementation_plan_atdd.json` next to the traditional plan, in
  `mais_plan_creator/<project_id>/`. Every step names a script call that was run and checked; the
  calls to scripts with no CLI (`sequence-manager`, `toon-manager`), to pipeline-only flags of
  `phase-checkpoint` and to `dag-validator --init-progress` (it crashes) are gone, as are the
  brainstorm step and the memory write that a hook already does. The plan schemas stay in
  `.claude/templates/schemas/`, where the scripts read them.
- `/mais_analyst_debug` and `/mais_fixer` are now skills (`.claude/skills/mais_analyst_debug/`,
  `.claude/skills/mais_fixer/`) with the same slash names, and their report schemas live next to
  them. The analyst names a check to run for each phase instead of listing generic categories and
  writes `findings` as one flat array, which is what the scripts always read (the old template
  asked for an object keyed by severity). The fixer runs in the main conversation, so its edits
  stay inside session checkpoints and it can delegate; it requires a clean git tree instead of a
  `backup/` folder that no script ever created. `.claude/templates/commands/` is gone.
- `/mais_token_audit` is now a skill (`.claude/skills/mais_token_audit/`); the slash name is the
  same. It measures what Claude Code really loads (always-listed descriptions, weight of each
  skill, command and agent, memory and session files) with a new `scripts/context-weight.js`, and
  reports measured figures only. The survey, the estimated savings, the `.claudeignore` action
  (Claude Code does not read that file) and the `toon-manager --convert` call (that script has no
  CLI) are gone, as is `.claude/templates/commands/token-audit/`.
- `mais-skill-creator` is rewritten against the current Claude Code skill format. It now
  documents the frontmatter fields that actually have an effect, caps descriptions at 300
  characters, drops the "be pushy, add ES/EN keyword lists" guidance and the mandatory invented
  error codes, requires every cited script and path to exist, and makes the trigger eval
  (`trigger-eval.js` with `evals/trigger-eval.json`) part of creating or improving a skill.
- The root `CLAUDE.md` is 92 lines (was 146) and states one current state: no "active branch"
  or issue tracker lines (the branches named did not exist and the issue was closed), commands
  use pnpm and Node 24, and the output rule is one that can be met: in `core/scripts`, stdout
  carries only the JSON payload and diagnostics go to stderr or the logger
  (`.claude/rules/develop_basics.md` says the same). `webos` CLAUDE.md files use `pnpm run`.
- One commit message format: Conventional Commits, `type(scope): description`. The root
  `CLAUDE.md` and `CONTRIBUTING.md` asked for `[scope] type: description`, while the rules, the
  `mais-git-sync` skill and the repo's own validator (`commit-quality-gate.js`) already asked
  for Conventional Commits.
- Twelve skills have a short description that says what the skill does and when to use it
  (`changelog`, `mais-cleancode-enforcement`, `mais-code-analysis`, `mais-context`,
  `mais-council`, `mais-deepresearch`, `mais-docs`, `mais-game-changing-features`,
  `mais-git-sync`, `mais-github-actions`, `mais-learn`, `mais-telegram`). The old ones ran to
  600-1,000 characters, claimed that "Claude cannot" do the task without the skill and ordered
  it to be used always. `skills.json` is regenerated.
- Agents no longer preload skills. The `skills:` line is gone from the 40 agent files and the
  field is now optional in the agent evaluator (`agent-eval-lib-config.js`, the Agent Studio v2
  contract and `agent-v2-structure.test.js`). Each listed skill was injected in full at subagent
  start (8-20k tokens per agent) and no agent prompt referred to them. An agent that really
  needs a skill can list it again; the field is still accepted.
- `settings.template.json`: the `secrets` blocks tied to one private environment are replaced by
  the generic `gitlab` and `remote_server` blocks. The GitLab and remote workspace playbooks are
  rewritten to be instance-agnostic and marked DRAFT until re-verified.
- **License: the proprietary license is replaced by Apache-2.0.**
- README updated to the current state: real counts (35 skills, 40 agents, 13 commands), MaisRag,
  Node 24 and pnpm install steps, current CI, working section links, a WebOS demo GIF, and
  Contributing and License sections.
- **The repository is now a single pnpm workspace** (pnpm 12.23.0, Node.js >= 24.11) with one
  `pnpm-lock.yaml`. npm and the per-package `package-lock.json` files are no longer used:
  install with `pnpm install` from the repository root.
- Agents: all agents migrated to the skeleton format, and agent validation now uses token
  budgets per tier instead of line counts.
- Output Filter: the PreToolUse hook is a passthrough that always answers `{}`, so it never
  approves or rewrites a command. The filter catalog no longer matches commands that write or
  reach the network (`gh`, `npx` and `curl` catalogs are empty).
- `framework-health.js`: the security gate runs `pnpm audit` and fails closed when it cannot read
  the vulnerability counts.
- Dependencies: vitest 4 and zod 4 across the workspace, sharp 0.35 in `.claude/core`.
- WebOS: TypeScript strict fixes across the code base and a lint-debt cleanup.
- CI: the framework test jobs enable unprivileged user namespaces, which the Output Filter suite
  needs for its isolated environment. The E2E jobs run on `ubuntu-latest` again: the pin to
  `ubuntu-24.04` dates from Playwright 1.58, which had no Chromium build for the newer image.
- `README.md` rewritten for v10.3.2 (cascade network, context tree and inventory systems).
- Changelog: this file is hand-written per version. `changelog/generate.js` now writes an
  activity report to `.claude/Framework/reports/changelog/` and never touches `CHANGELOG.md`.
- RSI documentation now states what runs: the README, the `rsi-loop.md` playbook and the Agent
  Lab README describe static scoring and diagnosis as working, the Agent Lab pipeline as
  experimental, and the CLI phases WRITE, VERIFY and LEARN as not operational pending a redesign.
  The claims about 10 scoring dimensions, automatic revert in the CLI loop, cross-agent pattern
  learning and autonomous improvement of 35 agents were removed.
- Agent Lab calls the `claude` CLI through one adapter (`agent-lab/claude-runner.js`) instead of
  five separate `spawn` calls. The task harness asks for `--output-format json`, so each benchmark
  row now carries `cost_usd` and `num_turns`, the report carries `total_cost_usd`, and the
  evidence pane shows the cost. Setting `AGENT_LAB_MAX_BUDGET_USD` passes `--max-budget-usd` to
  every call; a value that is not a positive number stops the run with an error.
- CI: one workflow (`test.yml`) instead of two that repeated jobs. It now also runs the MaisMcp
  tests, MaisRag typecheck, lint and tests, the MaisRag skills link check, the auth-service
  integration test, the WebOS server type check (`pnpm --filter ./webos run check:server`) and
  the WebOS unit tests with coverage thresholds, and it fails if the tests leave the repository
  dirty. It runs on pull requests and on pushes to `master`.
- `pnpm test` at the repository root runs every test suite (framework, MaisMcp, MaisRag, WebOS
  and Agent Lab), not only WebOS.
- Dependencies are declared once: the root `package.json` no longer repeats what `.claude/core`
  declares (`better-sqlite3` stays at the root, where its integrity check expects it). Packages
  nobody imported are gone (`@stryker-mutator/typescript`, `@types/dompurify`, `devalue`,
  `axe-core`, `@axe-core/playwright`, root `jsdom` and coverage plugin), `@types/node` matches
  Node 24 and every package declares the same `engines` range (`>=24.11 <25`).
- Agent Lab uses Express 5 and xterm 6, the major versions WebOS already used, so the workspace
  has a single major of each.

### Fixed

- `/mais_start` no longer runs `npm install -g pnpm` when the installed pnpm fails or is older than the
  pinned one: it uses `npx pnpm@<pinned>`, which leaves the global pnpm alone.
- A fresh install starts Claude Code with about 26,000 fewer tokens in context (91,600 to 65,500,
  measured with `/context` on macOS). `settings.template.json` set `ENABLE_TOOL_SEARCH=auto:4`, which
  loads every built-in tool up front; without it Claude Code defers them. Existing installs: delete
  that line from `env` in `.claude/settings.local.json`.
- `settings.template.json` no longer pins model ids that age (`claude-sonnet-4-6` and others): the
  `sonnet` alias resolves to the current version. `change-provider.js claude` and the MaiStack switch
  back from Z.AI do the same, and the template no longer carries a `glm_provider` block. To use
  `change-provider.js glm`, add `secrets.glm_provider` with `token` and `base_url` by hand.
- `mais-start.js` always ended `DEGRADED` on a new machine: `mcp-setup.js` registered Playwright for the
  current folder only while the check looks at the user configuration. It now registers it at user
  scope, and leaves an existing entry alone.
- `/mais_token_audit` can run its two scripts without a permission prompt, and counts the CLAUDE.md
  files and rules loaded at start, which it used to leave out.
- `complexity-analyzer.js` always returns the four phases a plan needs (SKELETON, CORE,
  INTEGRATION, QA), with weights that add up to 100. It returned three (weights 80) for most specs,
  and `compatibility-bridge` rejects a plan with fewer than four.
- `qa-gates-mapper.js --project <dir>` builds each gate command from the project's `package.json`
  scripts and package manager, and marks a gate with no script as `NOT_AVAILABLE`. The PRD used
  generic `npm` commands that did not exist in the project.
- `/mais-prod-ready` runs clean code on the source folders, not on the repository root (tests,
  fixtures and generated folders made it `BLOCK`). In this repository that phase is the
  `framework-health` clean code check.
- `mais_rag_analyst` describes what the `mais-rag` skill asks of it (evaluator score 73 -> 100): it
  no longer promises a heartbeat file nor lists error codes nobody reads. `mais_tech_quality` and
  `mais_styles` name the repository's clean code and contrast scripts.
- `rsi-loop.js --diagnose-only` keeps its JSON shape when no agent is eligible, so
  `framework-health` no longer reports the `rsi` gate as `BROKEN_GATE` once every agent scores S+.
- `/mais_start` creates a missing `.claude/settings.local.json` as a copy of `settings.template.json`.
  It used an in-code template that pointed Claude Code at `glm-*` models and at a placeholder
  `ANTHROPIC_BASE_URL` (`__BASE_URL_FROM_ENV__`), so a fresh clone could not reach the API. An
  existing `settings.local.json` is not touched. The install now reconciles hooks before it measures
  drift, so its summary no longer lists hooks it has just added.
- The `/mais_start` health score no longer passes 100. The CLAUDE.md check counted the root and
  `webos/` files as valid but left them out of its total, so a clean install scored 102/100.
- The `mais` MCP server starts from a M.A.I.S clone anywhere on disk. The global wrapper
  (`~/.mais/mcp/server.js`) only looked at `MAIS_PROJECT_ROOT` and `~/projects/`, so a clone in
  another folder failed with `MAIS_NOT_FOUND`, and with several clones it served the wrong one. It now
  looks first in the folder Claude Code starts in and its parents. Run `register.js` (or
  `mcp-setup.js --install`) again to rewrite the wrapper.
- `fix-metrics.js` gives 100 to a severity with no findings. It gave 0, so a fixer run on a report
  with no critical or high findings always failed those gates.
- `/mais-cleancode-enforcement` reports `innerHTML =` in plain JavaScript files too
  (`JS-DOMXSS-001`); it only checked TypeScript. `.claude/core/cleanCode/index.yaml` parses again
  (a closing brace at column 0), so the three YAML warnings on every run are gone.
- `/mais-security-tools patterns` lists `exec` and `execSync` calls whose shell command is built
  from variables, a rule of `security.md` it did not search for.
- `mais_rag_query` and `query.cjs` also match the sections of each indexed file; a finding that
  matches a section points at that section's lines and names it in `section`.
- The test runner counts the tests of `node:test` suites and no longer prints `[PARTIAL]` when
  every suite passed but none printed `[PASS]` lines.
- `session-analyzer.js` finds the current session again: it looked for `~/.claude/projects/<folder
  name>`, but Claude Code names the folder after the whole path (`/home/user/app` ->
  `-home-user-app`), so auto-detect only worked by a loose prefix match that could pick another
  project. It now also reads the output of failed tool calls (it skipped every tool result; ordinary
  tool output stays out so file dumps are not read as user words), accepts a directory as the output path, and prints one JSON line with `output_path`
  and `stats` on stdout.
- `/mais-learn` and `.claude/Memory/README.md` describe the memory as it works: lessons are trigger
  plus rule, the writer reports `written|duplicate|rejected|error`, archives keep whole entries. They
  still promised a TaskCompleted trigger, `CMPCT-K` batches, a 100-entry FIFO and a `learning`
  block. Instructions that told the model to read `.claude/Memory/` files now point to the start
  digest and memory search.
- The `scripts` test suite wrote a real entry into `.claude/Memory/agentMemory.json` on every run;
  it now writes to a temporary `FRAMEWORK_ROOT`.
- Three-tier memory no longer loses lessons. `frameworkMemory` compaction replaced the oldest 60% of
  entries with a text summary that kept only five rules; it now moves them whole to
  `frameworkMemoryLD.json`. Memory search (`tfidf-search.js` and `mais_memory_search`) reads the
  `*LD.json` archives too and marks those results `archived`.
- The memory writer treats an entry as a lesson: a `trigger` (when it applies) and a `decision_rule`
  (what to do). Two lessons are the same only when both match, ignoring case, spaces and trailing
  punctuation, live or archived; before, any entry with the same `details` was dropped as a
  duplicate, so a second rule about the same context was lost with exit 0. The quality gate checks
  trigger and rule (it read `details` with substring matches and rejected good entries, and
  `maisMemory` had no gate at all, so `x`/`y`/`z` was stored). A duplicate now reports the id that
  holds the lesson.
- `agentMemory` archive batches get increasing ids; every batch was `CMPCT-MB-000001`.
- `mais_memory_write` (MaisMcp) stores `content` as the rule and takes a new `trigger` (and
  `context`); it wrote every framework and mais entry with an empty rule. `id_prefix: "N"` stores a
  negative pattern (it was always positive), a rejected entry returns a validation error instead
  of success with id `unknown`, mais writes return their `P-`/`N-` id, and the result carries
  `status: written|duplicate`. Its tests write to a temporary `FRAMEWORK_ROOT`, not the project
  memory.
- The memory digest injected at session start shows each lesson as `trigger -> rule`.
- `SubagentStop` logs finished subagents through the shared memory writer: `MB-` ids in sequence
  instead of `MB-<base36>`, the agent type as the agent name, and compaction to the archive instead
  of cutting the file at 100 entries. A repeated stop for the same agent is skipped.
- `/mais_start` removed nothing when reconciling hooks, so installs kept retired hooks forever,
  including the old prompt hooks that told every subagent to read the raw memory files. It now
  drops prompt hooks from older templates and framework hooks whose script no longer exists; hooks
  the user wrote are kept.
- `violation-logger.js` writes rule violations as negative lessons through the shared writer
  (it wrote `maisMemory.json` directly, past the pattern cap), stores each one once, and
  `--dry-run` no longer writes (the flag was never read).
- `cleancode-gate.js`, `rules-drift-detector.js` and `frontmatter-validator.js` no longer cut their
  JSON at 65,536 bytes when stdout is a pipe. They called `process.exit()` right after writing, which
  dropped whatever the pipe had not taken yet; the full `--all` report was 2 KB away from that limit.
- WebOS dashboard, Changelog card: it now shows the latest entries of `CHANGELOG.md` (category, text and
  release). Its parser looked for commit lines (`* <hash> feat(scope): ...`), a format the file has not used
  since it became Keep a Changelog, so the card always showed the same five hard-coded commits from March. The
  parser lives in `mais-dashboard/domain/changelog/ChangelogParser.ts` with its tests; with no entries the card
  says so instead of inventing them.
- The GitHub CLI (`.claude/core/scripts/github/github-actions.js`) prints its results again. A cleanup in March
  blanked 99 output lines, so `runs`, `issues`, `prs`, `health`, `vitality`, `triage`, `pr-review` and the rest ran and
  showed nothing, and their `--json` modes were gone. Errors now reach the terminal with their message, and `token`
  prints `[OK]` or `[FAIL]`.
- Two dangling references: `rules/develop_basics.md` cited "ADR-004 triggers" for choosing Clean
  Architecture, but ADR-004 is about repository topology (the triggers are listed in the rule
  itself), and `core/index/context_tree.json` still listed the command `mais_change`, which has
  no file.
- `mais_rag_query` (MaisMcp) found nothing in any generated index: it read `entries[].path` while
  the generator writes `children[].location`. It reads the generated shape now (and still accepts
  the old one), and resolves registry and index paths from the project root.
- MaisRag `health-scanner.js` reported every entry as `ORPHAN` because it resolved file locations
  from the index folder instead of the project root.
- MaisRag `registry.js` in `.claude/skills` did not write the `index` field the MCP adapter needs,
  and `yaml-io.js` imported TypeScript schemas that Node cannot load outside the test runner.
- `github-actions.js` reads the repository from `git config --get remote.origin.url` instead of
  opening `.git/config`, which is a file, not a directory, inside a git worktree: every command
  printed "Failed to parse .git/config" there and fell back to the default repository.
- `hardening/gate-runner.js` printed nothing: its output calls had been stripped. It prints the
  gates of the scope again (JSON on stdout, or one text line) and no longer reports `pass: true`
  for gates it does not run. The quality playbook called it with flags it never had.

- Agent Lab showed the wrong tier for the nine specialists and the skill-scoped agents: the
  real benchmark (`benchmark-runner.js`) guessed the tier from the agent name and wrote
  `unknown`, and the agent list labelled every one of them `EMR`. The runner now reads the tier
  from the agent index (`.claude/core/index/agents.json`) and the list shows `SPC` or `SKL`,
  and `---` for a tier it does not know instead of a wrong label.
- `mais-start.js --check` reported every memory file as broken (`BLOCKED`, exit 2) once the
  files were stored in the versioned envelope, and suggested recreating them. The read-only
  inspection now looks inside the envelope, like the installer already did.
- `launch-tui.sh` exited 0 without opening anything on a machine with a terminal emulator
  installed but no graphical session. It now fails with the inline command to use, on stderr,
  and is executable in git.
- `plan-marker.js --mark` now updates `progress_executor.json` (current subphase, completed,
  failed, skipped and blocked lists, completed count and run status), so `/tui` and
  `progress-init.js --status` follow the run; before, the file stayed at `INITIALIZING` with
  zero completed. Marking `IN_PROGRESS` writes `started_at` instead of `completed_at`, and
  options that were not passed are no longer written as `null`.
- `spec-validator.js --spec plan` accepts phases named with `id`, as the plan schema defines
  them; it reported "Phase missing 'phase' field" for every phase of a valid plan.
- The executor called the post-execution hook with `--session-id`, which the hook read as a
  file name and failed (`ENOENT`). The skill passes a session file.
- `pnpm --filter ./webos run test:mutation` works again. Stryker could not find its Vitest runner
  under pnpm ("no TestRunner plugins were loaded") and the type checker was configured under a key
  Stryker does not read. The config now lists both plugins and uses `checkers`.
- `agent-mapper.js` recognises framework names (`express`, `fastify`, `nestjs`, `django`,
  `fastapi`, `angular`, `sveltekit`, `tailwind` and others): a stack such as `react,express` was
  mapped as frontend only. A stack that spans frontend and backend now returns
  `multi_domain: true` with `agents_by_domain`, so a plan assigns one agent per subphase domain,
  and a database on its own maps to the backend agent.
- The framework test runner fails a suite whose file reports a failed check (`[FAIL]`) even when that
  file exits 0. Until now such a suite counted as passed and the run only needed 90 % of the checks,
  which hid 64 failed checks in 8 suites. A new suite, Runner Strictness, covers it.
- Preflight scripts print their result again: `ucp.js`, `memory-check.js`, `preflight-cert.js`,
  `preflight-escalate.js` and `validation/gate-runner.js` ran and exited 0 without writing anything,
  because a clean-up in March replaced their `console.log` lines with blank lines.
- 19 failing checks in six framework test suites that the runner reported as passed (the files
  always exit 0). Eight were the silent preflight scripts and one the silent gate runner; ten
  checked scripts and hooks removed months ago, or a field `pipeline-init.js` never writes.
- `ucp.js --print` shows the framework version again (it was dropped by mistake together with the
  version footers).
- WebOS Redis client ignored `REDIS_HOST`, `REDIS_PORT` and `REDIS_DB` (and the same values passed
  in code): the options went in the wrong place and every client connected to `localhost:6379`,
  database 0. They are now passed as `socket.host`, `socket.port` and `database`.
- `findings-filter.js --process` accepts `--priority P0..P3` (minimum priority, most severe
  first). `/mais_fixer` always passed that flag and the script ignored it, so the default "P1 and
  above" never filtered anything.
- `findings-aggregator.js` reads a report file with `--path`, and `--dedupe` now uses
  `location.file`, `location.line` and `title`: with the nested format every finding had the same
  fingerprint fields empty.
- The script registry counts a test that loads its script with `require(path.join(..., 'name'))`.
  `frontmatter-parser.js` and `trends-aggregator.js` were listed without tests although five
  suites and one suite exercise them.
- Six gate scripts that the commands call printed nothing, so every check that read their
  output passed blind: `preflight-protocol.js`, `spec-validator.js`, `compatibility-bridge.js`,
  `constraint-validator.js`, `phase-checkpoint.js` and `toon-helper.js` (all under
  `.claude/core/scripts/shared/`). They print their JSON result on stdout again and set the exit
  code without cutting a piped output short. `preflight-protocol.js` prints a summary (status,
  errors, warnings, which inputs were found and their size) instead of the contents of the
  files it loads. A new suite, `cliJsonOutput`, runs each script and parses what it prints.
- `mais-start.js --check` (and `/mais_start --check`) is now read-only. It used to run the same
  self-healing and install steps as a full start: `pnpm install`, creating directories, root
  files and `settings.local.json`, rewriting corrupt memory files, auto-installing MCP servers,
  repairing MaisRag skill files and sending a Telegram notification. It now reports each of
  those as a warning or error and leaves the disk untouched. A corrupt memory file is an error
  in `--check`, not something silently replaced.
- `.claude/commands/CLAUDE.md` and `.claude/commands/README.md` no longer register as the
  commands `/CLAUDE` and `/README`: both carry `user-invocable: false` and
  `disable-model-invocation: true`, so they stay out of the `/` menu and of the model's command
  listing. The dispatch note in `commands/CLAUDE.md` now points at the right rule (Operation
  Rule 5, not "Rule 6").
- `mais-git-sync` no longer stages everything with `git add -A` and no longer pushes by default.
  It stages named files only, refuses `.env*`, `settings.local.json` and key files, scans the
  staged diff for credential patterns (`GIT-SECRET-STAGED`), and pushes only when asked
  (`push: true`), in line with the "local only" rule. The commit templates no longer pin a model
  name in `Co-Authored-By`.
- `pipeline-verify.js --verify` (the verification gate of `/mais_dev_team`) decided whether the
  build and the tests passed with `Math.random()` and returned made-up coverage and warning
  counts. It now reports only the results the caller measured (`--build`, `--tests`) and answers
  `NOT_VERIFIED` (`RUNNABILITY_GAP`, exit 1) when they are not provided.
- Template paths in five commands (`mais_analyst_debug`, `mais_fixer`, `mais_plan_creator`,
  `mais_plan_creator_atdd`, `mais_prd_gen`): 12 references still pointed to the layout used
  before the templates moved to `.claude/templates/commands/` and `.claude/templates/schemas/`.
- Secret scans that could never match: the `mais_sec_worker_one` grep (alternation without
  `-E`) and the git-history fallback in `mais-prod-ready` (`git log -S` with a regex; now
  `-E -G`). Both reported "clean" regardless of content.
- Skill and agent frontmatter that Claude Code ignored or strict YAML parsers rejected:
  `user-invocable` in `mais-telegram` (was misspelled), an unknown `version` key in
  `mais-typescript`, an unquoted description in `mais-game-changing-features`, and a duplicated
  `description` key in `mais_ops_docs_worker_one`.
- CI on `master`: framework suites and WebOS E2E tests that failed on a clean checkout (fixed
  paths, optional files that do not exist after a clone, a test runner that ignored
  `--suite=<name>`).
- The script registry no longer depends on the local, gitignored `settings.local.json`, so
  `policy-portfolio-sync.js --check` gives the same result on every machine.
- Framework tests no longer rewrite tracked files (`CHANGELOG.md`, `.claude/core/index/skills.json`).
- `changelog/generate.js --help` overwrote both changelog files instead of printing usage.
- MaiStack: session continuity, health panel display, silent persistence failures, CSRF token
  handling and shell policy.
- MaisMcp: the global wrapper did not start the server; `mcp-setup.js` installed a project path
  instead of the wrapper.
- MaisRag: stale installs are repaired automatically; release-gate adapter parsing.
- WebOS: CORS port mismatch, hardcoded `localhost` in the Memory Explorer and WCAG contrast
  issues in MaiStack.
- GitHub Actions workflows that referenced scripts that no longer existed.
- MaiStack: the fork button and New Chat stayed enabled while a session was being created or
  restored; a fork then failed with "Send a message first..." and a New Chat click was dropped.
  Both buttons are now disabled until the session is ready.
- Notifications: `TelegramAdapter.send()` never returned when Telegram was unreachable, because
  network failures were retried without limit. Only 429 and 5xx responses are retried now, at
  most three times.
- WebOS E2E runs exhausted the API rate limit (500 requests per minute) and failed at random with
  429 responses. The limit is now read from `WEBOS_API_RATE_LIMIT_PER_MINUTE` (default 500) and
  the Playwright config raises it for test runs.
- Agent Lab and MaiStack no longer assume the original developer's home directory: the `claude`
  CLI path comes from `CLAUDE_BIN` (default `~/.local/bin/claude` of the user running the server)
  and the project root from the running WebOS instance.
- The script registry (`policy-portfolio-sync.js`) kept references to tests and consumers that had
  been deleted; they are now purged on every regeneration.
- The `mais-gitlab-actions` and `remote-sync` skills work again. Their scripts had been deleted in
  March 2026 and are restored in a generic form:
  `gitlab/gitlab-actions.js` is a read-only GitLab API v4 client for any instance (host, token and
  default project from `GITLAB_HOST` / `GITLAB_TOKEN` / `GITLAB_PROJECT` or the `secrets.gitlab`
  block, 15 s request timeout); `remote-sync.js` copies the project to a server over rsync/SSH
  (target from `MAIS_REMOTE_*` or `secrets.remote_server`), runs every program without a shell,
  validates its configuration and never copies `settings.local.json`.
- Agent Lab scored a failed `claude` run as a bad agent. When the CLI was missing, not signed in,
  timed out or exited with an error, the benchmark gave the agent a task score of 30 with every
  pattern "missed", and the pipeline then asked Claude to patch the agent for it. Those runs are
  now reported as not run (`DOC_ONLY` row with `harness_error`, no task score, no missed
  patterns), the pipeline stops without patching, and a patch whose re-evaluation cannot run is
  reverted. The report-level `mode` is `REAL` only when every row ran (`MIXED` or `DOC_ONLY`
  otherwise), and `doc_score` is the agent's static score from `eval-benchmark.json` instead of a
  hard-coded 80 (`null` when it was never measured).
- Agent Lab decided whether a `claude` run had failed from its exit code. The CLI exits 0 when it
  is not signed in or runs out of budget and reports the failure in its JSON result
  (`is_error: true`), so those runs counted as valid output. Failure is now read from the result
  itself. The pipeline also waits for the patch step and, if it fails, restores the agent file
  and stops instead of re-evaluating an unpatched agent. The live log printed `[CLAUDE DONE]` for
  failed runs and never showed the cost (it read a field the CLI does not send), and a `claude`
  binary that could not start could take the Agent Lab server down.
- Three-tier memory, write path: `memory-bank-writer.js --framework` and `--mais --type positive|negative`
  now write to `frameworkMemory.json` and `maisMemory.json`. Before, the CLI ignored the mode and
  stored every call as a junk entry in `agentMemory.json`. The CLI prints one JSON line with the
  result and exits 1 when the quality gate rejects an entry.
- Memory entry IDs no longer repeat after a compaction, and `maisMemory` IDs are unique across
  sections.
- `agentMemory` compaction archives the oldest entries; it was archiving the newest ones.
- Auto-learning (`mais-learn-auto.js`) writes through the same writers as the CLI, so its entries
  land where readers look, and hook findings are scored on their text instead of a fixed value
  that could never reach the threshold.
- WebOS session metrics (`/api/session/intelligence`) read the Claude sessions folder and the
  `.claude/Memory` folder of the current checkout. Both paths were fixed to one developer's
  machine, so the panel showed zeros everywhere else.
- Three-tier memory, read path: `maisMemory.json` has one format (`behaviors.sections`). Memory
  search, `mws.js`, `memory-check.js`, `violation-logger.js`, `incremental-updater.js` and the
  file `/mais_start` creates all use it; a file in the old flat format is still read. Before,
  search and the health checks looked in the old place and saw no patterns.
- Memory search finds entries in a memory with a single entry, indexes `details`, `trigger` and
  `decision_rule` of `maisMemory` patterns, and rebuilds its index when a memory file changed
  after it was built.
- `maisMemory` no longer grows without limit: past 60 patterns the oldest are moved whole to
  `maisMemoryLD.json`. The `identity` and `language` sections are never archived.
- `memory-check.js` counts the entries inside the versioned envelope and the `maisMemory`
  patterns; it reported zero for both.
- The script registry no longer lists a test as covering a script just because the test contains
  the script's bare name (any test with the word `build` or `generate` changed the registry and
  broke `policy-portfolio-sync.js --check`). A test counts when it names the script file or loads
  it by module path, and the list is recomputed on every run.
- `framework-health.js --check rules` reported 81 findings because the rules validator required
  five metadata fields that no rule has and no script reads. It now requires `description` and
  validates the optional fields only when present.
- Three-tier memory, hooks: the `SessionStart` and `SubagentStart` hook (`cascade-hook.js`) prints
  its context again, in the `hookSpecificOutput.additionalContext` shape Claude Code reads, and
  adds a bounded digest of stored patterns and knowledge. It had been printing nothing, so
  sessions and subagents started without any of it.
- `settings.template.json` no longer declares the two `prompt` hooks that told the model to read
  the three memory files and to save learnings: `SubagentStart` does not support prompt hooks and
  the installer never copied them. `rules.md` now says to use the digest and memory search
  instead of reading the JSON files whole.
- `SessionEnd` hooks also run on a normal exit (`prompt_input_exit`, `other`), not only on
  `/clear` and logout.
- The `PreCompact` hook (`pattern-extractor.js --from-session`) no longer prints its log lines
  to stdout, where Claude Code read them as compaction instructions.
- The `agentMemory` row written when a subagent stops describes what it did (its closing
  message) instead of the fixed text "Agent execution" with a duration of 0.
- The session analyzer behind `/mais-learn` matches whole words. Its patterns matched inside
  longer words ("no" in "another", "ole" in "console"), so neutral text produced findings.
- `.claude/Memory/auto-learn-events.json` and `metrics.json` are no longer versioned: the scripts
  rewrite them on every run, which left changes in `git status`. They are created on first use.
- `.claude/Memory/CLAUDE.md` and `README.md` describe the memory system as it works now (limits,
  formats, hooks and commands).

### Removed

- Desktop Commander is no longer installed or required: Claude Code has its own terminal and file
  tools and nothing in the framework used it. `claude mcp remove desktopCommander` drops it.
- WebOS: backend code that nothing mounted (about 2,200 lines of TypeScript, plus their tests and READMEs):
  the OAuth 2.1 router and PKCE helpers (`capabilities/oauth`, except `token-store`, which the health check uses),
  `middleware/oauth-resource-guard.ts`, `middleware/rate-limiter.ts` and `timeout-middleware.ts`. The demo endpoint
  `POST /api/users` (in-memory store, no client called it) is gone too. First step of moving the WebOS backend out
  of the Vite plugins.
- WebOS, last step of that move: `/api/health/detailed`, which never answered (`/api/health` is mounted first and
  took its requests), and the OAuth `token-store` only it used; `src/middleware/auth-middleware.ts`, its example and
  its tests, which nothing mounted; `server-registry.ts`, whose references nobody read; and the `node-pty` and `ws`
  entries of `vite.config.ts`, since Vite no longer loads server code. The `jsonwebtoken` dependency and the
  `supertest` dev dependency of `webos` go with them. The JWT check of the `/api` guard has its own code and stays.
- `.claude/Framework/docs/MEMORY-MAINTENANCE-AUTOPILOT.md`: it described a "100% automatic" memory
  maintenance built on four scripts that do not exist (`memory-maintenance-hook.js`,
  `auto-memory-save.js`, ...), with limits (50 entries, 75%) the writer never used.

- Four memory writers whose output nothing read: `incremental-updater.js` (its `append` was never
  called, so the `SessionEnd` compact merged nothing) and `mws.js --compact`; the `executor_memory`
  loop (`pattern-extractor.js` on `PreCompact`, which exited 1 on a fresh install, `memory-sync.js`,
  `.claude/hooks/post-execution.js` and the `executor-memory.v1` schema; nothing read
  `failure_patterns` or `maisMemory.learning`); `learning-prd-engine.js`, which kept its own
  `Knowledge` list; and the `TaskCompleted`/`SubagentStop` auto-capture (`mais-learn-auto.js`,
  `session-metrics.js`), which stored closing messages as "Auto-captured" rules. Lessons are saved
  on purpose with `/mais-learn`. `/mais_start` removes the retired hooks from an existing
  `settings.local.json`. Suites `automation` and `learning` go with them (69 suites).
- Four scripts nothing called: `assets/export-tokens.js`, `shared/state-bridge.js` and the last two
  `forensic/` scripts (`observability-blueprint.js`, `reliability-forensics.js`), which only a playbook
  named. `quality-pipeline-complete.md` no longer lists them as tools.
- Skill `mais-critical-memory`, one more memory store next to the three framework memories, the
  agents' `memory: project` and Claude Code's own memory. Nothing read it at session start, its
  versioned index held a single sample node whose file was git-ignored, and its rules belong in
  `CLAUDE.md`, `.claude/rules/` or `/mais-learn`. The repository now has 32 skills.
- Agents `mais_rag_explorer`, `mais_rag_validator`, `mais_rag_verifier` and `mais_rag_updater`.
  Since the `mais-rag` skill was repaired nothing dispatched them: checking that files and line
  ranges exist, looking entries up and detecting stale ones are scripts (`build.js`, `query.cjs`,
  `health-scanner.js`). `mais_rag_analyst` stays; the repository now has 10 agents.
- `maisrag/.claude/` (a second, diverged copy of the MaisRag skills and agents in the old agent
  format) and `core/scripts/setup/mais-maisrag-installer.js`, which copied it into `.claude/`.
  `ragOutputPath` and `sourcePaths` leave `settings.template.json`: nothing read them.
- `core/scripts/changelog/release-notes.js`: a 61-line stub that printed two fixed lines
  ("Release notes generated automatically", "See CHANGELOG.md for detailed changes") whatever
  the arguments; the skill and the scripts README documented flags it never read.
- `mais-game-changing-features/modules/` (five prompt files, one of them never referenced),
  `references/output-template.md`, `workspace/` and `evals/evals.json` (it asserted the
  guaranteed 4/6/10 output and carried a local absolute path).
- `mais-deepresearch/modules/` (six files, about 55 KB), `data/` and `PLAYBOOK.md`: the modules
  only exported functions, had no CLI and no caller, so the "knowledge graph" phase could not be
  run by following the skill; the playbook pointed to a command file and a memory path that do
  not exist. With them go `.claude/Memory/researchGraph.json` and `researchGraphLD.json`: the
  graph held only sample and test nodes with placeholder hashes and unsourced figures, versioned as if
  they were prior research.
- The tier-based behavioural benchmark for agents: `agent-grader.js`, `agent-benchmark-runner.js`
  and `grade-report-bridge.js` in `core/scripts/hardening/`, their five test suites, the runner
  groups `benchmark-v2` and `mais-agent-studio`, and `detectTier` with its per-tier weights in
  `agent-eval-lib`. Its scores were written by an LLM reading a prose protocol, and it chose
  tasks and weights by the four tiers that no longer exist: after the consolidation it treated
  13 of the 14 agents as `emerald`. Behaviour is measured with the Agent Lab scenarios
  (`agent-lab/benchmark-runner.js`), which score with executable checks.
- Skill `mais-agent-studiov2` and the references, dashboard scripts and tests of
  `mais-agent-studio` (about 15,000 lines, including a third copy of the old evaluator).
- WebOS: the Agent Studio and Benchmark panels of the MAIS dashboard (Quality tab), the
  endpoints `/api/agent-studio/summary` and `/api/agent-eval/summary` and the `agent-studio`
  server capability. They read workspaces and reports nothing produces any more.
- Skills `mais-backend-mastery` and `mais-frontend-design-patterns`. Both were generic textbook
  material (Express, pg, React and Next.js snippets, several of them wrong) for stacks this
  repository does not use, and they contradicted the rule files: the frontend one allowed the
  Inter typeface, which the brandbook forbids, and used different complexity and bundle limits.
  The normative part already lives in `.claude/rules/backend.md`, `security.md` and
  `frontend.md`; the brandbook contract moves to `mais-design-system-intelligence`.
- `senior-architect/scripts/` (three Python files built from one empty template that always
  reported success) and `senior-architect/references/` (three skeleton documents), plus
  `mais-playwright/REFERENCES.md` (815 lines nobody linked to).
- Skill `mais-quality-tools`: its nine "tools" were TypeScript snippets inside the markdown, with
  nothing to execute, and its quality score filled unmeasured dimensions with invented defaults.
  The pipeline part lives in `mais-prod-ready`. Also removed `mais-prod-ready/references/`
  `phase-matrix.md` and `gap-workarounds.md` (phases with no tool behind them).

- Skills `mais-typescript`, `mais-tailwind-complete`, `mais-dispatching-parallel-agents` and
  `mais-deepresearchmicro`. The first was a generic TypeScript tutorial; the second advertised
  nine `/tw-*` commands that never existed; the third told the model to "run" scoring and retry
  functions that were pseudo-code; the fourth forbade WebSearch in favour of a skill whose only
  tool was WebSearch. What was specific to this repo moved to rules: two TypeScript lines in
  `rules/security.md`, the parallel-dispatch criteria in `rules/behaviour.md` (which also names
  the current agents), and a `quick` depth in `mais-deepresearch`. Migration: for a quick fact
  use `/mais-deepresearch <topic> depth quick` or plain WebSearch; for Tailwind v4 migration use
  the official `npx @tailwindcss/upgrade`.

- MCP `mais_agent_lookup`: the `escalation` operation and its `from`/`to` arguments. The file it
  read (`escalation-matrix.json`) was deleted with the agent hierarchy, so it could only answer
  `null`. The call is now rejected with a validation error (`MCP_ERR_004`); `query` is unchanged.

- Agent Lab: the "Operations" bar of the agent detail pane and the `op` field of `AgentScore`.
  The static evaluator stopped producing that score, so the bar was always empty.
- Agent Lab: the old scenario format, where a scenario was a `scenario-<name>.json` file and the
  score was the share of its `expected_patterns` found in the text of the answer. Removed with it:
  `output-evaluator.js` (the word matcher, which also ran eslint through a shell),
  `create-scenario.js` and `scenarios/scenarios-schema.json` (they produced and described
  templates in that format), four scenario files that never had a task or a target agent
  (`front/scenario-a11y-fix`, `front/scenario-state-management`, `qa/scenario-coverage-gap`,
  `qa/scenario-mock-isolation`), the four half-filled `scenarios/custom/SCENARIO-CUSTOM-*`
  templates and the `task-harness.js` command line. To add a scenario, copy an existing folder.
  `rsi-eval-pipeline.js`, which matched those word patterns against the agent definition, now
  finds no scenarios.
- `.claude/templates/executor/tui_dashboard.md`: a design note (Python `rich`/`textual`) that
  no command or script read; the dashboard is `tui-dashboard.js`.
- The `mais_dev_team` pipeline scripts (`.claude/core/scripts/script_dev_team/`, 7 files) and
  their three test suites. `pipeline-verify.js`, the "until it works" gate, never ran a build
  or a test: it drew the result with `Math.random()` and reported a fixed 75 % coverage. The
  command also passed `pipeline-convergence.js` and `pipeline-artifacts.js` arguments they
  rejected, and named five orchestrator scripts that never existed. Also removed:
  `.claude/templates/pipeline/` and `.claude/templates/executor/verify.md`, which only that
  command used. The runner has 74 suites.
- `agent-lab/routes/__tests__/oauth.test.js`: an older copy of `test/routes/oauth.test.js` that no
  runner executed.
- `.claude/agents/front_master_ext.md`, a sidecar document without agent frontmatter that
  nothing referenced. Claude Code treats every `.md` in that folder as an agent definition.
- The `/mais_council` command. The `mais-council` skill (`/mais-council`) replaces it and now
  carries its delivery gate: install, build, start and tests must run with evidence before a
  council that wrote code can end as done. The command file did not contain the debate it
  announced and called two `batch-runner.js` modes that do not exist.
- The `/mais_plan_mode` command; use Claude Code's native plan mode. Its 16 scripts under
  `.claude/core/scripts/plan-mode/`, their 8 test suites, `.claude/templates/plan-mode/` and
  `.claude/core/data/dbz_words.json` had no other caller and are removed with it. Run history
  under `.claude/Framework/commands/mais_plan_mode/` is no longer read by anything.
- `.claude/commands/README.md`, a duplicate of `.claude/commands/CLAUDE.md`.
- `context/compressor.js` and the `mws.js --compress` option. The compressor read the memory files
  without their versioned envelope, so it saw no entries and did nothing; made to work, it would
  have summarized the newest entries instead of the oldest. Memory size is bounded by the writers'
  own compaction. `mws.js --status` no longer shows compression stats, and the `mais-context`
  skill no longer documents `compress`.
- `.claude/CHANGELOG.md` (a generated copy of this file) and the pre-push hook installers
  `changelog/install-hook.js` and `changelog/install-pre-push-hook.js`, which committed a
  generated changelog automatically.
- npm lockfiles and npm `overrides` (replaced by the pnpm workspace).
- WebOS dead code: unused manifests, widgets, the legacy text terminal and seed scripts.
- The `dependency-review` workflow.
- 25 framework scripts that nothing referenced (no command, skill, hook, workflow, test or other
  script): the eleven `forensic/` scanners, nine unused `shared/` helpers,
  `build/fix-agent-frontmatter.js`, `hardening/evidence-collector-cli.js`,
  `maintenance/auto-cleanup.js`, `maintenance/persistence-compat-check.js` and
  `skills/trigger-audit.js`.
- The product census pipeline (`scripts/run-product-census.mjs` and its helpers, plus the five
  census package scripts), which never ran in CI and had been broken since the move to pnpm,
  and the March 2026 audit dossier under `docs/audits/enterprise-repo/`. Its four ADRs are kept
  in `docs/adr/`.
- Agent Lab: the sample users API (`/api/users`, `/api/v2/users`, its models and tests) and the
  demonstration event bus. `GET /api/health` and `GET /api/v2/health` are kept, now served by
  `server/capabilities/health-api`. The `supertest` dev dependency goes with them.
- The five skill eval workspaces under `.claude/skills/` (`mais-agent-studio-workspace`,
  `mais-agent-studio-workspacev2`, `mais-docs-workspace`, `mais-git-sync-workspace` and
  `mais-quality-tools-workspace`: 240 files of iteration outputs and snapshots, none of them a
  skill) and 15 generated command outputs and agent notes that `.gitignore` already listed. The
  workspaces are now git-ignored, so running the studio or the test suite no longer leaves
  changes in `git status`. `.claude/agent-memory/` stays as an empty folder, because the WebOS
  Memory tab lists it.
- WebOS: six ad-hoc Playwright probes at the package root (`dashboard-audit.cjs`,
  `dashboard-audit-v2.cjs`, `verify-deep.cjs`, `verify-test.cjs`, `test-dashboard.js`,
  `gen-contract-test.mjs`), superseded by the `e2e/` suite, and a stray audit report under
  `webos/.claude/`.
- `.claude/core/manual-tests/legacy/`: five archived test harnesses that failed on start. The
  `mais-prod-ready` skill and the quality pipeline playbook now point to
  `runner.js --suite=integration` instead.
- Eight template runbooks under `docs/runbooks/` (HTTP 500 and SLO breach procedures for
  services this repository does not have, plus their summary and delivery report). The three
  that apply stay: `test-failure-triage.md`, `security-incident.md` and `memory-leak-debug.md`.
  The SLO guide and the incident report template now point to
  `.claude/Framework/runbooks/slo-breach-response.md`.
- Generated output under `.claude/Framework/` is no longer versioned: 133 files written by
  framework commands (`commands/`, `research/`, `agents/`, `dispatches/`, `DocContratos/`,
  `Documentacion/`, `logs/`, `monitoring/`, `projects/`). The folder is git-ignored except for
  its documentation (`CLAUDE.md`, `README.md`, `LICENSE`, `docs/`, `inventario/`, `runbooks/`),
  so running a framework command no longer changes `git status`. Pulling this change deletes
  those files from a working copy: keep a copy first if you still use any of them.
- 12 more framework scripts with no consumer: five `shared/pipeline-*` helpers nothing imported,
  the `monitoring/` scripts (they only worked against a private server and its stored history
  file), `token-audit/autonomous/` (exercised only by its own test, removed with it) and
  `maintenance/cleanup-orphans.js`.

### Security

- `domutils` overridden to 4.1.2 under `css-select` (`.claude/core` > `svgo` 4.1.0 > `css-select` 6,
  which still asks for `^3.2.2`): closes GHSA-42h4-gpjh-8xhf (high) and four moderate advisories, all
  fixed only in 4.1.0. svgo passes its own tree adapter to css-select, and its output is unchanged.
- Agent Lab server (HF-SEC-2b-01b): listens only on `127.0.0.1`, requires the exact `Host` on
  every route, and accepts privileged requests only with the exact `Origin` or a local token.
  `X-Forwarded-For` is not trusted, and `AGENT_LAB_ALLOWED_ORIGINS` only accepts loopback origins
  with a port. The environment passed to Agent Lab shell processes is filtered with an
  allowlist and a denylist.
- WebOS (W.1.0a): exact `Origin` check on the terminal and audit WebSockets, canonical `/api`
  routes, and a documented local token that is kept out of Playwright traces and test results.
- The Output Filter test suite aborts when credentials are present in the environment.
- Dependency advisories closed: `vite`, `dompurify`, `ws`, `cross-spawn` and `qs`. `pnpm audit`
  reports no critical or high vulnerabilities as of 2026-12-10.
- `trivy-action` pinned to a commit SHA.
- Internal infrastructure details removed from the GitHub playbook and from the git history.
  **The history was rewritten on 2026-12-09 and every commit hash changed: clones and forks
  made before that date must be cloned again.**
- CI: every GitHub Action is pinned to a commit SHA (seven were referenced by a mutable tag), and
  Dependabot now proposes weekly, grouped updates for actions and for the pnpm workspace.

## [10.3.2] - 2026-03-11

### Added

- **WebOS** (`webos/`): a desktop-in-browser environment built with Vite, TypeScript and
  Svelte 5. Window manager with snap zones, virtual file system with server-backed storage,
  EventBus IPC, and the apps Terminal (xterm.js with a `node-pty` PTY), Editor, File Explorer,
  Image Viewer, Calculator, System Monitor and Preferences. Launched with `/mais_webOS`.
- **MAIS dashboard** app in WebOS: plan list, agent roster and benchmark panel, memory
  explorer, CleanCode panel and a GitHub panel (CI runs, issues, DORA metrics, analytics
  export).
- **Agent hierarchy v2.1**: 34 agents in four tiers (Challenger, Masters, Diamonds, Emeralds)
  with an escalation matrix, replacing the v1 agents.
- **Agent Lab** (`agent-lab/`): RSI loop, eval engine, benchmark runner, task harness, pipeline
  history and a PTY terminal, with a Playwright E2E suite.
- **Rules engine**: domain rule files under `.claude/rules/` (behaviour, security, frontend,
  backend, QA testing, documentation, playbooks, actualization) and the hard rule
  SEC-TOKEN-001 against exposing tokens.
- GitHub integration: modular CLI (`github-actions.js`) with issue, PR, release, workflow and
  analytics commands, PR checklist, reusable workflow generator, issue templates, a health
  workflow, an auto-labeler and status badges.
- Design system: `tokens.json` as source of truth with a token build, a Svelte 5 icon
  library and an asset optimization pipeline (SVGO and sharp).
- Commands `/mais_token_audit` and `/mais_webOS`, and an AI provider switcher between Claude
  and GLM.
- Plan mode: confidence badge, progress bar and an autonomy engine.
- Skill `mais-gitlab-actions` with a GitLab API playbook, and the `framework-context-sync`
  playbook.
- Cascade: the context tree navigation map is injected into the agent context by a hook.
- `/mais_start`: health score, self-healing, diagnose and repair modes, and a setup wizard.
- CleanCode gate with per-function cyclomatic complexity and silent-catch detection.
- Prompt library expanded, including the WebOS design specification and the forensic audit
  prompts.
- Status line with progress bar, token usage, cache efficiency and git status.

### Changed

- Agent specifications and framework documentation translated from Spanish to English.
- Shared scripts refactored: oversized modules split, cyclomatic complexity reduced, settings
  accessor and Pino logging introduced.
- Brandbook restructured, with a catalog of pre-built components for AI agents.
- GitHub playbook condensed and verified against the real CI.

### Fixed

- Explicit timeouts on HTTP calls, `spawnSync`/`execSync` and the Telegram Bot API client.
- Test suites that depended on the local environment (hardcoded `/tmp`, missing IPC directory,
  CI clock skew).
- CJS scripts under `.claude/` failing inside ESM host projects.
- Cascade audit findings: line drift, scoring coverage and keyword gaps.

### Removed

- The v1 notification stack and unused shared utilities.
- Orphan scripts and auto-generated runtime artifacts that were tracked by mistake.

### Security

- XSS fixes in the WebOS window manager, top panel and search overlay.

## [10.2.1] - 2026-02-27

### Added

- **Telegram notifications**: one-way notifications from Claude Code lifecycle hooks
  (SubagentStart/Stop, TaskCompleted, SessionStart/End).
- **Telegram control**: bidirectional bridge between Telegram and Claude through the Agent SDK
  (`sdk-bridge.js`, `bot-daemon.js`), a gateway that shares one session across Telegram and
  HTTP, session handoff between the CLI and Telegram (SH-001), and the `mais-telegram` skill.
- Rule for dispatching heavy commands through the Agent tool to stay within output token
  limits.

### Fixed

- Findings from the post-implementation audits of the notification bot and of Telegram
  control, including a rate limiter crash.
- `/mais_executor`: missing frontmatter and execution directive.

### Security

- Telegram gateway: HTTP API hardening, input sanitization, file permissions, tmux target
  validation, log rotation and a path traversal fix.

## [10.1.1] - 2026-02-26

### Added

- Auto-commit rule for verified change sets.
- Hard rules HR-PRD-001 to HR-PRD-004 for the PRD generator output format.
- Context tree audit v2: routing and a navigation index for the Claude Cascade, which now
  includes the Templates module.

### Changed

- Prompt library reorganized into `generation/` and `operational/` domains.

### Fixed

- `/mais_prd_gen`: execution directive that prevents bypassing agent routing.

## [10.1.0] - 2026-02-25

First tagged version of the framework.

### Added

- Claude Code configuration under `.claude/`: agents, commands, skills, rules and templates,
  documented through cascading `CLAUDE.md` files.
- CleanCode profiles and the Scope Matrix (PoC, MVP, MVP+, Production, Enterprise).
- Three-tier memory bank (`agentMemory`, `frameworkMemory`, `maisMemory`) with session
  analysis.
- Agent preflight centralized in a SubagentStart hook, with mandatory validation gates.
- Planning and execution commands with ATDD templates, QA gates and a TUI dashboard.
- Changelog scripts, brand assets (`assetsGraficos`) and the first README.
- Temporary files centralized in `.claude/Framework/temp/`.

[Unreleased]: https://github.com/Ghenwy/M.A.I.S/compare/v10.3.2...HEAD
[10.3.2]: https://github.com/Ghenwy/M.A.I.S/compare/v10.2.1...v10.3.2
[10.2.1]: https://github.com/Ghenwy/M.A.I.S/compare/v10.1.1...v10.2.1
[10.1.1]: https://github.com/Ghenwy/M.A.I.S/compare/v10.1.0...v10.1.1
[10.1.0]: https://github.com/Ghenwy/M.A.I.S/releases/tag/v10.1.0
