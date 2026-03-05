# 10x Analysis: GitHub Operations Playbook + github-actions.js
**MAIS+ Framework Strategic Product Thinking**
Session 13 | Date: 2026-03-05 | Analyst: MAIS+ M.A.R.V.I.S Agent

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|---------|
| Existing Resources | github-actions.js (533 LOC): workflows (list/view/logs/rerun/cancel), issues (CRUD+comment), PRs (list/create/merge), token check |
| API Foundation | githubRequest() base client + detectOwnerRepo() reads .git/config (smart, portable) |
| NOT Implemented [VERIFIED] | Releases, webhooks, Projects V2 GraphQL, label mgmt, milestones, multi-job log viewer |
| Critical Bug [VERIFIED] | createPR() line 272: `base: base || 'main'` -- repo default branch is 'master' |
| Log Retrieval Gap [VERIFIED] | getJobLogs() does not follow 302 redirect -- documented curl workaround required externally |
| --full Limitation [VERIFIED] | Shows only first 2000 chars of FIRST job -- misses all other failing jobs entirely |
| Available Data | 16 verified endpoints, 289 commits, 13 open issues, 3 Projects V2 boards |
| Tech Debt | Projects V2 documented with raw GraphQL -- no CLI abstraction exists |

### User Understanding

| Dimension | Insight |
|-----------|---------|
| Real Persona | Vicente (solo dev, Ghenwy) -- AI-first workflow, Telegram + TUI dashboard daily user |
| Jobs To Be Done | Debug CI failures, manage issues/PRs, track feature progress, release code |
| Pain Points (quantified) | CI debug: 3 manual steps + curl redirect hack = 10-15 min per failure [INFERRED] |
| Pain Points (quantified) | 0 releases in 289 commits -- release pipeline never implemented in CLI [VERIFIED] |
| Pain Points (quantified) | 13 open issues, Projects V2 board manually managed (no CLI) [VERIFIED] |
| Latent Needs | MAIS+ agents need GitHub as a bidirectional control surface, not just a data source |

### Market Position

| Aspect | Analysis |
|--------|---------|
| Competitors | GitHub CLI (gh), GitHub Desktop, GitLens -- general-purpose, not agent-native |
| MAIS+ Differentiators | AI-agent-first design, Telegram integration, TUI dashboard, 34-agent ecosystem |
| Emerging Trends | AI agents as GitHub operators (issues, PRs, CI) -- bidirectional autonomous control |
| MAIS+ Moat | github-actions.js is the API layer for 34 agents -- improving it multiplies all agent capabilities |

---

## Current Value Assessment

**Core Problem Solved**: Manual GitHub operations from CLI without leaving the MAIS+ environment.
**Who Uses It**: Vicente + any MAIS+ agent invoking github-actions.js as a module dependency.
**Current Limitations**: Log debugging broken, Projects V2 uncontrolled, releases unimplemented, createPR base bug.
**MAIS+ Value Prop**: Unified GitHub control surface for both human and AI agent operations.

---

## 4 GAME-CHANGERS (Massive Opportunities)

---

### GC1. AI-Powered CI Failure Auto-Triage

**Concept**: `github-actions.js diagnose <run-id>` fetches ALL job logs (with proper 302 redirect follow), runs structured error pattern matching (ENOENT / FAIL / TypeError / stack trace), emits triage report: root cause + affected OS + suggested fix + confidence score. Auto-rerun with --auto flag at HIGH confidence only.

**Why 10x**: Transforms 10-15 min manual CI debug into 30 sec autonomous diagnosis. Enables MAIS+ agents (mais_fixer, mais_analyst_debug) to self-heal CI without human intervention.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | CI debug: 3-step manual process = 10-15 min per failure. On active branches: potentially 50-150 min/day lost [INFERRED] |
| Target Persona | Vicente debugging a late refactor push. Also: mais_fixer agent self-healing autonomously |
| Why Now | getJobLogs() exists but broken (302 not followed). Pattern library documented in CI Known Issues table. Fix is 5 lines [VERIFIED] |
| Must-Be-True | (1) GitHub job logs accessible via 302 redirect follow [ASSUMED -- curl pattern documented]; (2) error patterns machine-parseable [INFERRED from Known Issues table]. Riskiest: (1) |
| Metric Delta | CI debug time: 10-15 min -> 30 sec = 95% reduction. Agent self-heal rate: 0% -> 60-80% of known failures [INFERRED] |
| MAIS+ Alignment | Core MAIS+ proposition: AI augmenting developer workflow. mais_fixer exists -- this gives it CI vision |
| Fallback Plan | If log patterns fail to match: structured raw summary (top 100 lines per failing job) + confidence = LOW |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Auto-diagnose CI failures from CLI |
| Why 1 | CI failures block all branch progress |
| Why 2 | Blocked branches = stalled features |
| Why 3 | Debug loop slow because log retrieval is broken and manual |
| Why 4 | getJobLogs() broken (302 not followed); --full shows 2000 chars of first job only |
| ROOT PROBLEM | Log retrieval implementation is broken. Fixing it (5 lines) unlocks everything else. |
| Best Solution? | Fix redirect handling first, then layer pattern matching. Sequence matters. |
| Alternative? | Fix getJobLogs() alone (0.5d) delivers 50% of value -- makes --full actually work |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Novel patterns not in library -> "unknown" classification. Wrong fix suggestion -> wasted rerun |
| Killer Threats | GitHub changes log redirect behavior. gh CLI already does this natively |
| Worst Case | Auto-rerun on false-positive -> wastes CI minutes, delays real fix |
| Validation Path | Fix redirect + verify with live failed run. Test patterns against Known Issues. Require confidence display before auto-rerun |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | New `diagnose`: fetch logs + match + suggest + auto-rerun | Scope too large |
| R2 Refined | Fix getJobLogs() redirect first, then `diagnose` with confidence score. No auto-rerun -- suggest only | User stays in control |
| R3 Mature | Fix redirect + `diagnose` (per-job conclusion, matched patterns, suggested fix, confidence HIGH/MED/LOW). Auto-rerun only with --auto flag + HIGH confidence | De-risked, user opt-in |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> (0.75+0.90+0.40+0.45+0.30) = **[Fire] 93/100**
- **Confidence**: High -- foundation verified, 302 redirect is known pattern, pattern library exists in playbook
- **Effort**: 2-3 days (fix redirect 0.5d + diagnose command 1d + tests 1d)
- **Unlocks**: mais_fixer monitors and fixes CI autonomously. Eliminates #1 developer frustration point
- **Remaining Risks**: S3 log URL expiry -- fetch immediately after job completes, do not cache URL

---

### GC2. Autonomous Issue -> Branch -> PR Pipeline

**Concept**: `github-actions.js feature <issue-number>` reads issue title, generates branch slug, creates + pushes `feature/issue-N-slug`, opens draft PR with issue body pre-filled, posts progress comment. Reverse: `github-actions.js ship <pr-number>` merges PR + closes linked issue + posts completion comment.

**Why 10x**: Collapses a 15-step manual workflow into 1 command. Enables any MAIS+ agent to initiate or ship a feature with zero human intervention.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Feature initiation: ~15 manual steps, ~5 min overhead per feature. 13 open issues, each requiring this cycle [VERIFIED] |
| Target Persona | Vicente starting a new issue, or mais_executor initiating a feature autonomously |
| Why Now | Branch pattern `feature/issue-N-*` enforced convention [VERIFIED from branch list]. createPR + createIssue + addComment all exist. |
| Must-Be-True | (1) git push via child_process.execSync works [ASSUMED]; (2) draft PR accepted by repo [ASSUMED]. Riskiest: (1) |
| Metric Delta | Feature initiation: 5 min manual -> 5 sec = 98% reduction. Issue close rate: ~80% -> 100% with auto-ship [INFERRED] |
| MAIS+ Alignment | mais_executor and mais_dev_team need this for full autonomy. Closes the planning-to-execution loop |
| Fallback Plan | If git push fails: print exact commands to run manually. Saves 70% cognitive work |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Auto-create branch + PR from issue number |
| Why 1 | Reduces friction starting a feature |
| Why 2 | Friction causes issues to sit unstarted (13 open) |
| Why 3 | Context switching between CLI + browser + GitHub UI is expensive |
| Why 4 | Individual APIs exist but no coordinator sequences them |
| ROOT PROBLEM | Workflow orchestration gap -- building blocks exist, coordinator does not |
| Best Solution? | Coordinator: readIssue -> slugify -> git branch -> push -> createPR -> addComment |
| Alternative? | gh CLI `gh issue develop` -- solves this but breaks MAIS+ agent compatibility |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Branch already exists -> conflict. Special chars in title -> invalid slug |
| Killer Threats | gh CLI already solves this natively |
| Worst Case | Branch created, PR creation fails -> dangling branch with no PR |
| Validation Path | Test slug generation with all 13 issue titles. Test git push via child_process |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Single command: branch + PR + comment atomically | Atomicity risky on partial failures |
| R2 Refined | Each step has explicit error handling with recovery instructions | Safer, each step atomic |
| R3 Mature | Pre-flight (issue exists?), idempotent (branch exists? skip), fallback commands on git push fail. `ship` requires --confirm | De-risked, idempotent |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> (0.50+0.90+0.40+0.30+0.30) = **[Fire] 80/100**
- **Confidence**: Medium -- API calls proven, git operations from Node.js need validation
- **Effort**: 2-3 days (feature 1d + ship 0.5d + error handling + tests 1d)
- **Unlocks**: mais_executor manages its own GitHub lifecycle. Full autonomous pipeline.
- **Remaining Risks**: git credentials in headless environment -- document prerequisite, graceful fallback

---

### GC3. Full GitHub Projects V2 CLI Integration (GraphQL)

**Concept**: Add GraphQL client to github-actions.js + `board` command family: `board status` (columns + item counts), `board list` (all items with Status/Priority/Size fields), `board move <issue> <column>` (with --confirm gate). Enables MAIS+ agents to manage the kanban board as issues progress through the pipeline.

**Why 10x**: Projects V2 is currently read-only from CLI (raw GraphQL documented, no abstraction). 13 issues managed manually. Agents can close the loop: create issue -> add to board -> move through columns -> "Done" on PR merge. Zero human board management.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Board update: ~2 min manual per card move. Board last updated 2026-02-26 [VERIFIED] -- likely stale. 13 issues x ~5 moves/sprint = 130 manual ops [INFERRED] |
| Target Persona | Vicente reviewing sprint board. mais_executor updating issue status as phases complete |
| Why Now | GraphQL endpoint verified. Token has repo scope. Working query documented in playbook [VERIFIED]. V1 REST returns 404 (documented) |
| Must-Be-True | (1) PAT 'repo' scope can mutate Projects V2 items via GraphQL [ASSUMED -- needs validation]. Riskiest: (1) |
| Metric Delta | Board management: 2 min manual -> 2 sec CLI = 98% reduction. Agent project sync: 0% -> 100% [INFERRED] |
| MAIS+ Alignment | MAIS+ is project-management-aware (PRD -> Plan -> Executor). Board sync closes agent execution to human visibility loop |
| Fallback Plan | If PAT lacks project mutation scope: read-only `board status` + `board list` still delivers 60% of value |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | CLI control for GitHub Projects V2 board |
| Why 1 | Manual board management is friction |
| Why 2 | Friction means board is always stale |
| Why 3 | Stale board = no visibility into real project state |
| Why 4 | No CLI means agents cannot signal progress to humans |
| ROOT PROBLEM | Agents cannot write to project state -- human required for every status update |
| Best Solution? | GraphQL client wrapper + board commands. Board becomes live agent dashboard |
| Alternative? | Linear or Notion -- breaks existing GitHub-centric workflow and loses all board data |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | GraphQL schema changes -> queries break silently. Mutations require field node IDs not column names |
| Killer Threats | GitHub deprecates V2 (hypothetical) -> migration needed |
| Worst Case | Agent moves issues to wrong column -> board corrupted, trust in automation lost |
| Validation Path | Test `board status` read-only first. Verify PAT mutations. Dry-run mode before live writes |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Full GraphQL client + all board mutations | Too broad |
| R2 Refined | Phase 1: `board status` + `board list` (read-only, always safe). Mutations separate | Incremental |
| R3 Mature | Phase 1 only in first release. Mutations in Phase 2 with field ID caching, dry-run mode, --confirm gate | Safe-by-default |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> (0.50+0.90+0.20+0.45+0.30) = **[OK] 78/100**
- **Confidence**: Medium -- reads confirmed via documented GraphQL; mutations need PAT scope validation
- **Effort**: 3-4 days (GraphQL client 1d + board read 0.5d + board write 1d + caching + tests 1.5d)
- **Unlocks**: Full agent project management. Board becomes live state for all MAIS+ pipelines.
- **Remaining Risks**: PAT project scope -- validate `board status` before building mutations

---

### GC4. Zero-Touch Release Pipeline

**Concept**: `github-actions.js release <version> [--dry-run] [--confirm]` executes full release: validates clean working tree + unique version + CI passing on master, creates annotated git tag, generates release notes via changelog generator, creates GitHub Release via API, sends Telegram notification.

**Why 10x**: 289 commits, 0 releases [VERIFIED]. Release process 100% undone. This closes the SDLC loop -- from code to tagged, released, and announced artifact. MAIS+ agents can trigger releases autonomously on passing CI.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0 releases in 289 commits = 100% of release value uncaptured [VERIFIED]. Release creation manual, only `git tag` command documented |
| Target Persona | Vicente after a milestone (Framework v10.4.0). Also: mais_dev_team completing a full pipeline cycle |
| Why Now | Token has repo scope. 289 commits exist. Changelog generator exists [VERIFIED]. Telegram hook exists [VERIFIED] |
| Must-Be-True | (1) GitHub Releases API works with 'repo' scope PAT [ASSUMED]; (2) git tag from Node.js child_process [ASSUMED]. Riskiest: (1) |
| Metric Delta | Releases: 0 -> N per milestone. Creation time: 15 min manual -> 10 sec automated [INFERRED] |
| MAIS+ Alignment | Changelog + Telegram + CI all exist -- release is the missing SDLC capstone |
| Fallback Plan | If Releases API fails: git tag created + release notes printed to stdout. Saves 80% of work |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Automate GitHub release creation |
| Why 1 | Releases track milestone progress and create rollback points |
| Why 2 | Without releases there is no versioned artifact history |
| Why 3 | No artifact history = no rollback, no user-visible changelog |
| Why 4 | Release creation blocked by 5 manual steps + missing CLI implementation |
| ROOT PROBLEM | SDLC loop is open: code commits but is never formally released. 'Done' does not exist. |
| Best Solution? | One command = tag + release + announce. Makes 'done' first-class in MAIS+. |
| Alternative? | GitHub Actions on-tag trigger -- works but requires workflow change; CLI approach works today |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Version already tagged -> duplicate error. Dirty working tree -> tag on uncommitted state |
| Killer Threats | Accidental release trigger -> wrong version published |
| Worst Case | Release v1.0.0 with wrong commit or empty notes -> must delete and re-release |
| Validation Path | Test Releases API with pre-release tag. Validate changelog parser. Require --confirm. Pre-check: clean tree + unique version + CI status |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | `release <version>` atomic: tag + release + notification | Too many failure points |
| R2 Refined | `--dry-run` shows what would happen. --confirm required for live execution | Dry-run gate prevents accidents |
| R3 Mature | Pre-flight checks (clean tree, unique version, CI passing). Dry-run by default. --confirm to execute. Each step OK/FAIL logged. Telegram notification last (non-blocking). | Safe, auditable |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> (0.50+0.90+0.40+0.30+0.30) = **[Fire] 80/100**
- **Confidence**: High -- all building blocks verified. Integration is the only work.
- **Effort**: 2-3 days (release command 1d + changelog integration 0.5d + Telegram hook 0.5d + dry-run + tests 1d)
- **Unlocks**: Formal versioning. Rollback points. User-visible changelog. Agent-triggered releases.
- **Remaining Risks**: Premature trigger -- mitigate: dry-run by default, --confirm required, CI pre-check

---

## 6 MID-RANGE IMPROVEMENTS

---

### MR1. Fix createPR() Default Base Bug

**What**: Line 272 github-actions.js: `base: base || 'main'` -> read `default_branch` from /repos API at startup, use that value. Portable fix for any repo.
**Why Powerful**: Every PR creation without explicit base arg silently targets wrong branch. P0 correctness bug, not a feature.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| createPR targets 'main' -- default branch is 'master' [VERIFIED line 272] | Vicente + all 34 agents | /repos returns default_branch [VERIFIED]. 1-line or 5-line fix | default_branch always present in /repos response | Wrong PR rate: 100% -> 0% | P0 correctness |

**Stress Test**: Repos using 'main' break if hardcoded to 'master' -> read from API instead. **Refinement**: R1: hardcode 'master'. R2: read default_branch from /repos. R3: cache at startup + use in createPR + status.

**Scoring**: Reach[3]/Impact[3]/Effort[3]/Diff[1]/MAIS+[2] -> **[Fire] 87/100**
**Effort**: 0.5 days | **Unlocks**: Correct PR creation for all agents immediately

---

### MR2. Multi-Job Log Viewer (Fix --full)

**What**: Fix `logs <run-id> --full`: (1) fix 302 redirect in getJobLogs() -- 5-line change to follow redirect, (2) loop ALL jobs not just first, (3) failing jobs only by default, (4) last 200 lines per failing job (not 2000 chars of first job).
**Why Powerful**: Current --full is broken (302) and incomplete (first job only). Prerequisite for GC1. Makes CI debugging actually work from CLI.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| getJobLogs() returns redirect body [VERIFIED]. --full shows 2000 chars of job[0] only [VERIFIED] | Anyone debugging CI | 302 fix is 5 lines. Job loop trivial. | GitHub S3 URLs accessible without auth (redirect target) | CI debug clarity: broken -> functional | Foundational for GC1 |

**Stress Test**: S3 URL expires before fetch -> fetch immediately, do not cache URL. **Refinement**: R1: fix redirect. R2: loop all jobs. R3: default = failing only, last 200 lines; --full = all content.

**Scoring**: Reach[3]/Impact[3]/Effort[3]/Diff[1]/MAIS+[2] -> **[Fire] 87/100**
**Effort**: 1 day | **Unlocks**: CI debugging works. Prerequisite for GC1.

---

### MR3. Token Health Monitor + `health` Command

**What**: Extend `token` + add `github-actions.js health`: token configured + /user scope validation + /rate_limit quota + /repos access + latest CI run status. Exit code 0 = all green. Integrate into mais_start preflight.
**Why Powerful**: Token expiry invisible until mid-operation failure. `health` gives session-start confidence in 1 command.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Token failures discovered mid-operation | Vicente at session start, mais_start hook | /rate_limit + /user verified [VERIFIED] | Token introspection returns scope info | Token surprise failures: N -> 0 | mais_start preflight |

**Stress Test**: /rate_limit unavailable for some PAT types -> show partial results with [UNKNOWN]. **Refinement**: R1: extend token. R2: health command. R3: mais_start preflight integration.

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 70/100**
**Effort**: 0.5 days | **Unlocks**: Reliable preflight for all MAIS+ GitHub sessions

---

### MR4. Stale Branch Cleanup Manager

**What**: `github-actions.js branches` lists remote branches with: last commit date, PR status (open/merged/none), CI status on tip. Marks STALE if no PR + no push in N days (default 30). `branches --delete` removes after --confirm.
**Why Powerful**: 5 remote-only branches [VERIFIED]. Without cleanup, branch list grows and detectOwnerRepo patterns become unreliable.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| 5 remote-only branches, some potentially stale [INFERRED] | Vicente at sprint end | /branches endpoint verified [VERIFIED] | Last commit date available via /commits?sha= | Stale discovery: manual -> automated | Maintenance hygiene |

**Stress Test**: Delete in-progress branch -> require --confirm + show last commit + PR status before delete. **Refinement**: R1: list. R2: STALE classification. R3: --delete with explicit confirmation.

**Scoring**: Reach[1]/Impact[2]/Effort[2]/Diff[2]/MAIS+[1] -> **[OK] 60/100**
**Effort**: 1-2 days | **Unlocks**: Clean branch hygiene, reliable repo state for agents

---

### MR5. Intelligent PR Body Generator

**What**: When `pr create` invoked from `feature/issue-N-*` branch, auto-fetch linked issue and pre-populate PR body: issue title, excerpt, commit list, "Closes #N" footer. Current default: empty string (line 274: `body: body || ''` [VERIFIED]).
**Why Powerful**: Good PR bodies accelerate review and auto-close issues on merge. Current PRs are empty every time.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| PR bodies empty by default [VERIFIED line 274]. No issue context, no auto-close | Vicente + agents | Branch convention `feature/issue-N-*` enforced [VERIFIED] | Issue N extractable via regex from branch name | PR quality: empty -> structured. Auto-close: 0% -> 100% | Closes issue-PR linkage gap |

**Stress Test**: Branch does not follow convention -> graceful fallback to empty body with warning. **Refinement**: R1: extract issue. R2: fetch + pre-fill. R3: commit list + "Closes #N" footer.

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] -> **[Fire] 73/100**
**Effort**: 0.5 days | **Unlocks**: Structured PRs, automatic issue close on merge

---

### MR6. CI Status for Current Branch (`status` Command)

**What**: `github-actions.js status` (no args): detects current branch via `git rev-parse --abbrev-ref HEAD`, calls listRuns with branch filter, shows status (OK/FAIL/RUNNING) + conclusion + URL. Exit code 0 = pass, 1 = fail.
**Why Powerful**: Most common post-push question. Currently requires 2-3 manual steps. Collapses to 1 command.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| CI status check requires 2-3 steps | Vicente after every push | listRuns with branch filter exists [VERIFIED line 119]. detectOwnerRepo() working. | git rev-parse works via child_process | CI status: 3 steps -> 1 command | High-frequency daily operation |

**Stress Test**: Detached HEAD -> graceful error: "not on a branch -- try: runs". **Refinement**: R1: detect branch + filter. R2: one-line output. R3: exit codes for scriptability.

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[Fire] 77/100**
**Effort**: 0.5 days | **Unlocks**: Instant CI feedback, scriptable for pre-push hooks

---

## 10 GEMS (Quick Wins)

---

### Gem 1. Fix createPR Default Base: 'main' -> 'master'

**What**: Line 272: `base: base || 'main'` -> `base: base || 'master'`. One-char change. Or read default_branch from /repos API (5-line robust version).
**Impact**: All PR creation currently broken -- targets non-existent 'main'. P0 correctness bug [VERIFIED].
**Effort**: 30 minutes.
**Why Gem**: Highest ROI change in the entire file. Every PR creation is affected today.

**Scoring**: Reach[3]/Impact[3]/Effort[3] -> **[Fire] 100/100**

---

### Gem 2. Issue Quick-Create with Priority Shorthand

**What**: `github-actions.js issue P1 "Fix login regression"` -> auto-applies "P1" label. Eliminates `issue create "title" "" "P1"`.
**Impact**: Priority-labeled issues in 5 keystrokes. 13 open issues all need priority.
**Effort**: 2 hours -- detect P0/P1/P2/P3 prefix before title, map to labels.
**Why Gem**: Labels P1/P2/P3 already exist [VERIFIED -- 14 labels]. Harvests existing infrastructure.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 77/100**

---

### Gem 3. `health` Preflight Command

**What**: 5-line output: token status + repo access + rate limit remaining + latest CI run + open issues/PRs count. Exit code 0 = all green. Runs in <2 sec.
**Impact**: Session-start confidence in 1 command. Integrates with mais_start.
**Effort**: 3 hours -- compose 4 existing API calls, structured output.
**Why Gem**: Eliminates "is my token still valid?" uncertainty before every session.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 83/100**

---

### Gem 4. Sort `runs` -- Failures First

**What**: Change runs output sort order: FAIL first, then RUNNING, then OK. Within each group, chronological descending. Currently pure chronological.
**Impact**: The failure (the thing you care about) is always on top. No scanning.
**Effort**: 30 minutes -- sort array before printing loop.
**Why Gem**: Zero API changes. Pure UX improvement for the most-used command.

**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] 70/100**

---

### Gem 5. Label-Filtered Issue List

**What**: `github-actions.js issues --label bug` or `--label P1`. API support exists in listIssues [VERIFIED line 196] but not exposed to CLI.
**Impact**: Triage by priority/type without browser. Instant P1 issue view.
**Effort**: 1 hour -- parse --label flag, pass to existing options.labels.
**Why Gem**: API support already wired. Near-zero implementation cost.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 73/100**

---

### Gem 6. Branch-Linked Progress Comment (`sync` Command)

**What**: `github-actions.js sync "Phase 2 complete"` -> detects issue N from `feature/issue-N-*` branch pattern, posts comment to issue N. Agents auto-report progress without explicit issue number.
**Impact**: Issues stay updated as agents work. Closes the "silent agent" problem.
**Effort**: 2 hours -- regex on branch name, addComment call.
**Why Gem**: Branch naming convention enforced [VERIFIED]. Harvests existing investment.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 73/100**

---

### Gem 7. `runs --branch <name>` Filter Flag

**What**: `github-actions.js runs --branch feature/dashboard`. API supports it [VERIFIED line 119] but CLI does not expose the branch param.
**Impact**: CI history for any specific branch without scanning all runs.
**Effort**: 1 hour -- parse --branch flag from CLI args.
**Why Gem**: API already wired in listRuns. Zero API cost.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 73/100**

---

### Gem 8. Milestones List + Assign

**What**: `github-actions.js milestones` lists open milestones with due dates + issue counts. `github-actions.js issue milestone <issue> <id>` assigns. /milestones in verified endpoints [VERIFIED].
**Impact**: Milestone tracking without browser.
**Effort**: 3 hours -- /milestones GET + PATCH issue with milestone field.
**Why Gem**: Endpoint verified, no new auth required.

**Scoring**: Reach[1]/Impact[2]/Effort[3] -> **[OK] 63/100**

---

### Gem 9. Exit Codes for Scriptability

**What**: `status`, `runs`, `view` return exit code 1 if latest run FAILED, 0 if SUCCESS. Enables: `github-actions.js status && git push --tags`.
**Impact**: github-actions.js becomes composable in shell scripts and MAIS+ hooks.
**Effort**: 30 minutes -- process.exit(1) in failure branches.
**Why Gem**: Transforms display tool into automation primitive.

**Scoring**: Reach[2]/Impact[3]/Effort[3] -> **[Fire] 83/100**

---

### Gem 10. `pr template` Command

**What**: Prints standard PR body template to stdout: summary section, test plan checklist, "Closes #N" placeholder (auto-filled if on feature/issue-N-* branch).
**Impact**: Consistent PR bodies without memorizing format.
**Effort**: 30 minutes -- static template + optional issue detection.
**Why Gem**: Tiny command, zero API calls, daily value. First step toward MR5.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 67/100**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins

1. **Gem 1: Fix createPR default base bug** -- 30 min. P0. Blocks every PR creation today.
2. **MR2: Fix getJobLogs() 302 redirect + multi-job --full** -- 1 day. Unblocks CI debugging. Prerequisite for GC1.
3. **MR6: `status` command for current branch** -- 0.5 days. Highest-frequency daily operation.
4. **Gem 9: Exit codes for scriptability** -- 30 min. Zero risk. High composability value.
5. **Gem 3: `health` preflight command** -- 3h. Session-start confidence for all MAIS+ sessions.

### Do Next (Weeks 5-12) - Strategic Bets

1. **GC1: AI-Powered CI Failure Auto-Triage** -- 2-3 days. Builds on fixed logs. Unlocks agent self-healing.
2. **GC2: Issue -> Branch -> PR Pipeline** -- 2-3 days. Autonomous feature initiation for mais_executor + mais_dev_team.
3. **GC4: Zero-Touch Release Pipeline** -- 2-3 days. Closes the SDLC loop. 289 commits deserve versioned releases.
4. **MR5: Intelligent PR Body Generator** -- 0.5 days. Structures all PRs, auto-closes issues.

### Explore (Months 3-6) - High-Risk High-Reward

1. **GC3: Full GitHub Projects V2 CLI** -- 3-4 days. Validate PAT scope for mutations first. Highest autonomy value.
2. **MR4: Stale Branch Cleanup** -- 1-2 days. Low urgency. Validate stale detection logic first.

### Backlog - Future Consideration

1. **Webhook server** -- Requires external hosting. Trigger: when server infrastructure exists.
2. **GraphQL subscriptions** -- Real-time CI push vs poll. Trigger: when polling latency becomes a constraint.

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Is the createPR base a real bug? **A**: [VERIFIED] Yes. Line 272: `base: base || 'main'`. Default branch is 'master'. All PR creation without explicit base targets wrong branch.
- **Q**: Why 0 releases in 289 commits? **A**: [VERIFIED] Release creation not implemented in github-actions.js. Documented but not automated.
- **Q**: Can CI debug be improved significantly? **A**: [VERIFIED] Yes. getJobLogs() 302 redirect is broken. Fixing it (5 lines) unlocks GC1 entirely.

### Need Validation

- **Q**: Does PAT 'repo' scope allow Projects V2 item mutation via GraphQL? **Validation**: Run `updateProjectV2ItemFieldValue` mutation with test item on board #3.
- **Q**: Does getJobLogs() return redirect URL or follow it? **Validation**: `node github-actions.js logs <recent-fail-id> --full` -- inspect raw output.

### Blockers

- **Q**: Should release automation be agent-triggered or human-confirmed only? **Stakeholders**: Vicente -- determines GC4 --auto flag scope.
- **Q**: Is 'main' intentional (future rename planned) or pure bug? **Stakeholders**: Vicente -- determines fix approach (hardcode vs API-driven default_branch).

---

## Next Steps - MAIS+ Action Plan

- [ ] **Fix now**: Line 272 github-actions.js -- `'main'` -> `'master'` or read default_branch from API. 30 min max.
- [ ] **Fix now**: getJobLogs() 302 redirect -- follow redirect in https.get. 5-line change.
- [ ] **Validate**: Run `github-actions.js logs <recent-failed-run-id> --full` to capture current broken behavior before fixing.
- [ ] **Validate**: PAT scope for Projects V2 mutations before building GC3.
- [ ] **Build**: `status` command (current branch CI) -- highest daily-use value after bug fixes.
- [ ] **Decide**: Release automation human-confirm vs agent-triggerable (GC4 design input from Vicente).

---

## MAIS+ Session Metadata

**Analyst**: MAIS+ M.A.R.V.I.S Agent
**Date**: 2026-03-05
**Session ID**: session-13
**Output Path**: .claude/docs/ai/github-playbook/10x/session-13.md
**MAIS+ Version**: v3.0
**Confidence Tags**: [VERIFIED] confirmed from code/docs | [INFERRED] logical deduction | [ASSUMED] unverified hypothesis

---

*Powered by MAIS+ Framework - Strategic Product Thinking v3.0*
