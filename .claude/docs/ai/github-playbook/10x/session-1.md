# 10x Analysis: GitHub Playbook Operations Layer
**MAIS+ Framework Strategic Product Thinking**
Session 1 | Date: 2026-03-05 | Analyst: M.A.R.V.I.S / MAIS+ Agent

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|---------|
| Existing Resources | github-actions.js CLI (6 command domains: workflows, issues, PRs, branches, releases-documented-not-wired, webhooks-documented-not-wired). 16 verified API endpoints. |
| Available Data | CI run history, issue board (3 Projects v2), contributor stats (289 commits), language breakdown (JS 85%, Py 14%, PS 1%). |
| Patterns | 4-step manual CI debug loop. Issue triage fully manual. No release automation. Projects v2 read-only (GraphQL ref not wired into CLI). |
| Tech Debt | 0 releases / 0 tags / 0 webhooks. `releases` and `webhooks` documented but no implementation in github-actions.js. Projects v2 GraphQL present but not callable via CLI. 5 stale remote-only feature branches. |

### User Understanding

| Dimension | Insight |
|-----------|---------|
| Real Personas | Solo developer (Ghenwy) + Claude Code agents operating autonomously via MAIS+ Framework. |
| Jobs To Be Done | Trigger CI, triage issues, create PRs, monitor runs -- all from within an AI agent session. |
| Pain Points | CI failure diagnosis = 4 manual steps (runs -> logs -> curl with redirect -> grep). Issue labeling/sizing done by hand. No release pipeline. |
| Latent Needs | Self-healing CI. Proactive notifications when CI breaks. Auto-triage new issues. Zero-click releases. |

### Market Position

| Aspect | Analysis |
|--------|---------|
| Competitors | gh CLI (broader, not AI-native). GitHub Actions built-in UI (manual). |
| MAIS+ Differentiators | Tight integration with MAIS+ memory, agents, Telegram bridge, executor pipeline. |
| Emerging Trends | AI-native devops. Autonomous agents as GitHub collaborators. Event-driven agent triggers. |

---

## Current Value Assessment

**Core Problem Solved**: Programmatic GitHub operations for Claude Code agents during MAIS+ sessions.
**Who Uses It**: Claude Code (autonomous) + Ghenwy (manual). CI monitoring, issue tracking, PR management.
**Current Limitations**: Manual CI debug (4 steps), no release factory, no webhooks, no auto-triage, Projects v2 read-only, branch hygiene manual.
**MAIS+ Value Prop**: Single CLI entry point for all GitHub ops, token-safe, AI-agent-ready interface.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

---

### GC1. Autonomous CI Healer Agent

**Concept**: A MAIS+ agent that monitors CI runs, diagnoses failure root cause from the known-issues table, patches the fix autonomously, and opens a self-healing PR -- zero human steps.

**Why 10x**: Eliminates the 4-step manual debug loop entirely. CI failure goes from developer interrupt to background auto-resolution. Transforms CI from a gate into a self-correcting system.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | CI failure debug = 4 manual steps (runs -> logs -> curl 302-redirect -> grep). Each incident ~15 min + context switch. 5 known failure patterns already catalogued in playbook. |
| Target Persona | Claude Code agent or Ghenwy, interrupted mid-session by CI red. Frequency: any push to feature/* or master. |
| Why Now | 5 known CI failure patterns documented (ENOENT temp, /tmp hardcoded, file watcher, agent-v2 frontmatter, cascade-cache Windows). Patterns are deterministic -- auto-fix is tractable today. |
| Must-Be-True | Failure patterns remain stable (riskiest). Agent has write access to branch. Fix does not introduce new failures. |
| Metric Delta | CI resolution time: ~15 min manual -> <2 min autonomous. Intervention rate: 100% human -> <10% for known patterns. |
| MAIS+ Alignment | Core MAIS+ identity: AI-first, zero friction. Canonical application of mais_fixer to infrastructure. |
| Fallback Plan | If pattern unrecognised: open issue with diagnostic context + assign to human. Never block silently. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Auto-fix CI failures |
| Why 1 | CI failures interrupt developer flow |
| Why 2 | Interruptions destroy deep work and agent session continuity |
| Why 3 | CI failures require manual diagnosis (4 steps, context switch) |
| Why 4 | No automated feedback loop between failure detection and resolution |
| ROOT PROBLEM | Lack of closed-loop between CI signal and codebase repair |
| Best Solution? | Yes -- known-issues table already maps patterns to fixes. Automation is tractable. |
| Alternative? | Simpler: `fix-known-issues` command that applies all 5 patches in one shot (gem-level effort, partial value). |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Agent misidentifies pattern, applies wrong fix. Mitigation: dry-run mode + confidence threshold before auto-commit. |
| Killer Threats | Unknown failure patterns (table grows). Mitigation: graceful fallback to human-flagged issue. |
| Worst Case | Agent opens 3 fix PRs in a row, none merge, CI still red. Mitigation: max 1 auto-PR per event + escalation after 2 failures. |
| Validation Path | Implement dry-run first. Run against last 10 CI failures. Measure pattern-match rate before enabling auto-commit. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Agent watches CI, detects failure, applies fix, pushes. | No constraints on retries or confidence. |
| R2 Refined | Confidence threshold (>80% pattern match). Max 1 auto-PR per run. Dry-run mode. | Address worst-case retry loop. |
| R3 Mature | Confidence-gated auto-fix, dry-run validation, single-PR limit, escalation to issue on mismatch, Telegram notification. | De-risked, observable, fully logged. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> Weighted: 92/100 -- [Fire] MUST DO
- **Confidence**: High -- 5 known patterns are documented and deterministic.
- **Effort**: 1 week (agent spec + pattern matcher + PR automation).
- **Unlocks**: Truly autonomous CI. MAIS+ agents never blocked by known infra failures.
- **Remaining Risks**: Unknown failure patterns -> escalation fallback mitigates.

---

### GC2. GitHub Events -> MAIS+ Agent Trigger Pipeline (Webhook Bridge)

**Concept**: A webhook server that maps GitHub events (push, PR, issue, release) to MAIS+ agent invocations. Issue created -> auto-triage agent. PR opened -> code review agent. Push to master -> deployment verification agent. GitHub becomes the event bus for the autonomous system.

**Why 10x**: Currently 0 webhooks. Every MAIS+ operation is pull-based. This inverts the model: GitHub pushes events, agents react autonomously. Transforms MAIS+ from a tool into a living system.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | All MAIS+ GitHub ops are pull-based. Agents must be manually invoked for every event. Estimated: 5-10 manual triggers/day that could be automated. |
| Target Persona | Claude Code agents operating in background (daemon mode). MAIS+ Telegram bot as notification surface. |
| Why Now | Telegram bot daemon + Agent SDK already exist (bot-daemon.js). Webhook event routing is the missing piece. Infrastructure exists. |
| Must-Be-True | Webhook server runs persistently (process manager or systemd). Events arrive reliably. Agent invocations are idempotent (riskiest). |
| Metric Delta | Reactive latency: infinite (not possible today) -> <30s from event to agent action. Manual trigger rate: ~10/day -> 0 for automated events. |
| MAIS+ Alignment | Event-driven AI: the next layer of MAIS+ autonomy beyond command-driven. Aligns with Telegram bidirectional control pattern already established. |
| Fallback Plan | If agent invocation fails: log event to audit file, notify via Telegram, allow manual retry. Never drop events silently. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Webhook -> agent trigger |
| Why 1 | Agents need to react to GitHub events |
| Why 2 | Manual triggering breaks autonomous operation |
| Why 3 | No event bus between GitHub and MAIS+ |
| Why 4 | MAIS+ was designed command-driven, not event-driven |
| ROOT PROBLEM | MAIS+ lacks reactive (event-driven) capability -- all operations are imperative |
| Best Solution? | Yes -- webhook bridge is canonical for GitHub event ingestion. |
| Alternative? | GitHub Actions workflow calling MAIS+ scripts directly (avoids webhook server, limited to CI context only). |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Webhook server dies, events lost. Mitigation: persistent process + health check + GitHub delivery retry. |
| Killer Threats | Agent invocation storms (flood of events -> too many agents). Mitigation: event queue with rate limiting. |
| Worst Case | Infinite loop: agent action triggers GitHub event triggers agent. Mitigation: loop detection (sender == bot -> skip). |
| Validation Path | Start with single event type (issue created -> triage). Validate in staging before enabling all events. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Webhook server -> agent invocation directly. | No queue, no loop detection, no rate limit. |
| R2 Refined | Event queue, loop detection, rate limiter, HMAC verification for security. | Address storm + loop risks. |
| R3 Mature | Persistent server, HMAC-verified, queued, rate-limited, loop-safe, Telegram-notified. Event-to-agent mapping configurable via JSON. | Production-ready reactive system. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> Weighted: 91/100 -- [Fire] MUST DO
- **Confidence**: Medium-High -- infrastructure exists (Telegram daemon pattern). Webhook server is new component.
- **Effort**: 1-2 weeks (webhook server + event router + agent bridge + queue).
- **Unlocks**: Full autonomous reactive operation. Every GitHub event becomes an agent trigger.
- **Remaining Risks**: Loop detection complexity -> start single event type, expand incrementally.

---

### GC3. Automated Release Factory

**Concept**: Zero-click release pipeline: on merge to master, semantic version inferred from conventional commits, CHANGELOG generated, GitHub Release created with full notes. Currently: 0 releases, 0 tags.

**Why 10x**: 289 commits, 0 releases. All work is invisible externally. This transforms MAIS+ from "repo with commits" into "software with versioned releases" -- the fundamental unit of product delivery.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 289 commits, 0 releases. Release creation is entirely manual (git tag + push + GitHub UI). 0% of possible releases have been created. |
| Target Persona | Ghenwy + future MAIS+ users who need versioned, downloadable artifacts. |
| Why Now | generate.js (changelog) already exists. Conventional Commits already enforced. Semantic versioning inference is mechanical. The hardest parts are done. |
| Must-Be-True | Commit messages follow conventional commits (riskiest -- partially true today). Master branch is always releasable. Tag format is stable. |
| Metric Delta | Release cadence: 0/month -> 1+/month. Time-to-release: >1 hour manual -> <2 min automated. |
| MAIS+ Alignment | MAIS+ framework maturity signal. Versioned framework inspires confidence. Releases are the public face of quality. |
| Fallback Plan | If conventional commits not parseable: fallback to date-based version (YYYY.MM.DD). Never block release on message format. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Automated releases |
| Why 1 | Releases mark product milestones |
| Why 2 | Milestones signal trust and completeness |
| Why 3 | No automated path from commit to release |
| Why 4 | Release process is entirely manual and never triggered |
| ROOT PROBLEM | No closed loop between development activity and product versioning |
| Best Solution? | Yes -- automated semantic release is the industry standard. |
| Alternative? | Manual script: `node release.js` doing all steps in one command (gem-level, partial value). |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Wrong version bumped (patch when breaking change). Mitigation: BREAKING CHANGE detection from commit footers. |
| Killer Threats | Changelog generation fails on edge-case commit messages. Mitigation: fallback to raw git log summary. |
| Worst Case | Release created with wrong version, must be deleted and re-created. Mitigation: dry-run mode before publish. |
| Validation Path | Run generate.js on last 50 commits. Verify version inference. Test GitHub Release API with draft release before enabling auto-publish. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | On push to master: tag + release + notes. | No dry-run, no version validation. |
| R2 Refined | Dry-run mode. BREAKING CHANGE detection. Draft release before publish. | Address version accuracy risk. |
| R3 Mature | Conventional commits parser, semantic version engine, dry-run validation, draft->publish flow, Telegram notification on release. | Fully automated, observable, recoverable. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> Weighted: 81/100 -- [OK] STRONG
- **Confidence**: High -- generate.js exists, GitHub Releases API documented. Mechanical implementation.
- **Effort**: 3-5 days (version engine + GitHub Release API wiring + dry-run flow).
- **Unlocks**: MAIS+ as a versioned, distributable framework. External users can pin versions.
- **Remaining Risks**: Conventional commit adherence -- add commit-msg hook as prerequisite.

---

### GC4. Projects V2 Bidirectional Sync (Live Board State)

**Concept**: Wire the existing Projects V2 GraphQL reference into the CLI and executor pipeline. MAIS+ executor automatically updates board item status as issues progress (Backlog -> In progress -> Done). Eliminate manual board maintenance.

**Why 10x**: Projects V2 documented but not actionable from CLI. Board state is always stale. Every update requires manual GitHub UI interaction. Bidirectional sync makes the board a live mirror of actual execution state.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 3 Projects V2 boards. Board items updated manually. Estimated: 10-15 manual status updates per sprint. GraphQL query already in playbook -- implementation gap only. |
| Target Persona | Ghenwy monitoring project state. Claude Code agents needing current board status before planning. |
| Why Now | GraphQL mutation for item field update is well-documented. Playbook shows the read query. Token scopes (repo) support read; mutation scopes need verification. |
| Must-Be-True | Agent knows which board item maps to which issue (riskiest). GraphQL mutations work with current token scopes. |
| Metric Delta | Manual board updates: 10-15/sprint -> 0. Board accuracy: ~40% (stale) -> ~98% (auto-sync). |
| MAIS+ Alignment | MAIS+ executor already tracks phases. Surfacing state to GitHub Projects closes the observability loop for human stakeholders. |
| Fallback Plan | If GraphQL mutation fails: log warning, continue execution, notify via Telegram. Board stale is acceptable; broken execution is not. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Auto-sync executor state to Projects V2 |
| Why 1 | Board reflects project reality |
| Why 2 | Stale board reduces trust and coordination |
| Why 3 | Executor state is never published to external surfaces |
| Why 4 | No bridge between MAIS+ internal state and GitHub observable state |
| ROOT PROBLEM | MAIS+ execution is opaque to human stakeholders -- no live external state surface |
| Best Solution? | Yes -- Projects V2 is already the chosen board. Sync is the natural solution. |
| Alternative? | Telegram status messages (simpler, already partially done via notifications). Lower discoverability but zero new API surface. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Item ID mapping breaks if issues re-numbered or project items deleted. Mitigation: query item by issue number before update, never cache IDs. |
| Killer Threats | Projects V2 API rate limits on rapid executor phases. Mitigation: batch updates, respect 429 responses. |
| Worst Case | Board moves items to Done prematurely on executor false-positive. Mitigation: only move to Done on explicit task completion signal. |
| Validation Path | Implement read-first: CLI command to show board state. Validate item-to-issue mapping. Then add write. Incremental. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Executor calls GraphQL mutation on phase change. | No mapping validation, no rate limit handling. |
| R2 Refined | Query item by issue number before update. Rate limit handling (429 backoff). | Address mapping brittleness. |
| R3 Mature | Read-validate-write pattern. Configurable field mapping. Batch updates. Telegram sync confirmation. | Production-ready bidirectional sync. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> Weighted: 72/100 -- [OK] STRONG
- **Confidence**: Medium -- GraphQL read works (verified). Mutation requires additional testing.
- **Effort**: 1 week (GraphQL mutation + executor integration + item mapping).
- **Unlocks**: Live observable project state. Zero manual board maintenance.
- **Remaining Risks**: Token scopes for GraphQL mutations -- verify project write permission before building.

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

---

### MR1. Intelligent Issue Auto-Triager

**What**: On issue creation (via webhook or CLI post-create hook), analyse title+body, classify P0-P3 / CRITICAL-LOW / XS-XL, apply correct labels, assign to board column. One call, zero manual steps.

**Why Powerful**: 13 open issues, 5 without priority labels. Triage debt compounds. Auto-triage on create eliminates the debt permanently.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| 13 issues, 5 without P-labels. Manual triage = 3-5 min/issue. | Ghenwy + Claude Code agents parsing issue state. | DevFamily trio already canonical. Labels already exist in repo. | LLM classification accurate enough for draft triage (riskiest). Human review before P0. | Triage time: 3-5 min -> 0. Unlabelled issues: 38% -> <5%. | AI-first. Deterministic triage via known taxonomy. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Misclassification P2->P0 triggers wrong urgency. | Vague titles resist classification. | All issues default to P2 (safe fallback). | Run classifier against 13 existing issues. Measure accuracy vs actual labels. |

**Refinement**: R1: classify + label. R2: confidence threshold (low-confidence -> P2 default). R3: human-review flag for P0 suggestions. **Confidence**: High.

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **[Fire] 78/100**
**Effort**: 2-3 days | **Unlocks**: Zero-friction issue management. Consistent triage vocabulary.

---

### MR2. CI Status in MAIS+ TUI Dashboard

**What**: Integrate real-time CI run status into tui-dashboard.js. Current HEAD run status visible without leaving the dashboard or running CLI commands.

**Why Powerful**: CI status is the most critical operational signal. Currently requires a separate CLI call. This closes the feedback loop inside the primary monitoring surface.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| CI status requires manual poll: `github-actions.js runs`. Not visible in dashboard. | Claude Code agents + Ghenwy monitoring executor progress. | TUI dashboard is live. GitHub API wrapper is live. Integration is mechanical. | GitHub API rate limits allow 30s polling (5000 req/hr). | Time-to-CI-awareness: 30s manual -> 0 (live). Context switches for CI check: N/day -> 0. | Dashboard is MAIS+ observability hub. CI is a core signal. Natural fit. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Token not available in dashboard context. | Rate limit hit by frequent polling. | Polling fails silently, stale status shown. | Add [CI: unknown] state for failures. Test with 30s poll interval. |

**Refinement**: R1: add CI panel. R2: configurable poll interval + graceful degradation. R3: click-to-view-logs shortcut. **Confidence**: High.

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **[Fire] 78/100**
**Effort**: 1-2 days | **Unlocks**: Single-pane-of-glass for executor + CI status.

---

### MR3. Branch Hygiene Automator

**What**: Weekly scan of remote branches. Flags branches with no activity >30 days + no open PR. Generates cleanup report. Optional: auto-delete after Telegram confirmation.

**Why Powerful**: 5 remote-only branches visible right now. Branch sprawl is invisible debt.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| 5 remote-only branches, unknown age. Manual check required. | Ghenwy + CI (branch list grows with every feature). | Branch list and last-commit date available via GitHub API. | Branches without PR are safe to flag. Human confirms delete. | Stale branch backlog: 5 -> 0 maintained. Manual hygiene: 15 min/month -> 0. | Root Garbage Prevention rule applies to branches too. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Flags a WIP branch that looks stale. | Auto-delete without confirmation deletes active work. | Never auto-delete: always Telegram-confirm. | Read-only scan first. Validate flag accuracy. |

**Refinement**: R1: scan + report. R2: Telegram confirmation gate before delete. R3: configurable age threshold + PR-linked exclusion. **Confidence**: High.

**Scoring**: Reach[2]/Impact[1]/Effort[3]/Diff[2]/MAIS+[2] -> **[OK] 67/100**
**Effort**: 1 day | **Unlocks**: Clean branch namespace. Repo hygiene maintained automatically.

---

### MR4. Multi-Repo Configuration Support

**What**: Extend github-actions.js to accept `--repo owner/repo` flag. All commands work against any configured repo. Enables MAIS+ agents to operate on onimal-game and other repos without hardcoded constants.

**Why Powerful**: Currently hardcoded to Ghenwy/M.A.I.S. onimal-game project (#1 board) exists but is unreachable via CLI.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Every new repo requires code changes. onimal-game unreachable via CLI. | Claude Code agents operating across multiple projects. | Single flag addition. No architectural change. Default remains Ghenwy/M.A.I.S. | Same PAT scopes cover all repos (true for repo scope). | Repos reachable via CLI: 1 -> N. Code changes to support new repo: yes -> 0. | MAIS+ is multi-project. CLI should match. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Wrong repo targeted accidentally. | Token does not have access to target repo. | Operation fails with clear 403 error. | Add --repo flag to all commands. Test against onimal-game. |

**Refinement**: R1: --repo flag in all commands. R2: repo whitelist in settings.local.json. R3: default repo configurable per project. **Confidence**: High.

**Scoring**: Reach[1]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 61/100**
**Effort**: 4 hours | **Unlocks**: MAIS+ agents can manage any GitHub repo via unified CLI.

---

### MR5. PR Code Review Agent (Auto-Comment)

**What**: When a PR is opened, trigger a MAIS+ code review agent. Posts structured review comment with complexity delta, potential issues, suggested improvements. Adds `needs-review` label.

**Why Powerful**: 0 automated PR review. CI only checks tests. For a 1-person team with AI agents, automated review is the only review.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| PRs merged with no structured review. | Ghenwy reviewing own PRs (low objectivity). Claude Code agents opening PRs autonomously. | mais_analyst_debug exists. PR diff accessible via API. Webhook bridge (GC2) enables event trigger. | mais_analyst_debug can operate on a diff. Review quality is actionable. | PRs with structured review: 0% -> 100%. Pre-merge defect catch rate: baseline + >20%. | mais_analyst_debug is core MAIS+. Connecting to PR lifecycle is a natural extension. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Noisy reviews with false positives. | Agent reviews its own PRs (loop risk). | Review comment floods PR history. | Start with read-only comment. Filter: skip bot-authored PRs. |

**Refinement**: R1: agent reviews diff, posts comment. R2: loop prevention (skip bot-authored PRs). R3: structured MAIS+ review format with severity tags. **Confidence**: Medium (depends on GC2).

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 73/100**
**Effort**: 3-4 days (sequential dependency on GC2) | **Unlocks**: Automated quality gate on every PR.

---

### MR6. GitHub Actions Matrix Optimizer

**What**: Add path-based matrix filtering to CI workflow. Windows-specific paths trigger full matrix. Linux-only scripts trigger ubuntu-only. Reduces CI time for standard changes.

**Why Powerful**: Current 2-OS matrix always runs both. A comment change in a JS file runs Windows CI unnecessarily.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Every push runs full ubuntu+windows matrix. Known Windows-specific issues are localised to specific paths. | Ghenwy and agents waiting for CI feedback. | GitHub Actions paths filter and matrix include/exclude are mature features. | Path patterns accurately predict Windows relevance (riskiest). | Windows CI runs: 100% of pushes -> ~20-30%. CI feedback time: halved for most pushes. | Scope Matrix principle: right amount of testing, not maximum. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Cross-platform bug slips through on Linux-only run. | Path patterns miss a Windows-relevant file. | Windows regression undetected. | Always run full matrix on PRs to master. Optimize only feature/* pushes. |

**Refinement**: R1: path-based matrix filter on feature/* pushes. R2: always full matrix on PRs to master. R3: configurable path patterns. **Confidence**: High.

**Scoring**: Reach[2]/Impact[1]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 60/100**
**Effort**: 2-4 hours | **Unlocks**: Faster CI feedback on non-Windows-relevant changes.

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

---

### Gem 1. Token Health Check on Startup
**What**: Validate PAT validity + scopes at MAIS+ session start. Report [OK]/[FAIL] before any GitHub op is attempted.
**Impact**: Eliminates silent auth failures mid-session. Fail fast, clear error, actionable fix.
**Effort**: 2 hours (add to notification-hook.js session-start event).
**Why Gem**: Token expiry discovered mid-operation = 5-minute interruption. Discovered at startup = 30-second fix.
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 88/100**

---

### Gem 2. One-Command CI Status (`status` command)
**What**: `github-actions.js status` returns current HEAD run status + conclusion + URL in one line.
**Impact**: Current flow: `runs` -> parse output -> find HEAD run. New: `status` -> [OK] PASS #22181402984 | feature/dashboard.
**Effort**: 2 hours (filter listRuns by HEAD SHA).
**Why Gem**: The most frequent operation (check CI status) takes 3 steps. This makes it 1.
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 87/100**

---

### Gem 3. Issue Template Auto-Fill (DevFamily Trio Format)
**What**: `issue create` auto-injects MAIS+ DevFamily trio template into body: Priority/Severity/Horizon fields pre-populated.
**Impact**: Every issue created via CLI starts with correct MAIS+ vocabulary. Zero manual formatting.
**Effort**: 1 hour (template string injection in createIssue call).
**Why Gem**: Consistency at zero cost.
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] 74/100**

---

### Gem 4. Batch Issue Labelling (`issue label` command)
**What**: `github-actions.js issue label <number> <labels>` -- add/replace labels on existing issues.
**Impact**: 5 issues currently missing P-labels. Fix all 5 with 5 commands instead of 5 GitHub UI interactions.
**Effort**: 3 hours (add PATCH /issues/{number}/labels API call).
**Why Gem**: Gap in current API surface. Needed for triage workflows and retroactive cleanup.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 65/100**

---

### Gem 5. Workflow Manual Trigger (`trigger` command)
**What**: `github-actions.js trigger <workflow-id>` -- dispatches `workflow_dispatch` event. Run CI without a push.
**Impact**: Agents can re-validate after local fix without a dummy commit.
**Effort**: 3 hours (add POST /actions/workflows/{id}/dispatches).
**Why Gem**: Reduces dummy commits for CI trigger. Common agent pattern.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 71/100**

---

### Gem 6. Run URL in `runs` Output
**What**: `runs` output includes clickable URL to each run.
**Impact**: Currently shows only run ID. One-click navigation from terminal to GitHub Actions UI.
**Effort**: 30 minutes (append URL to output line).
**Why Gem**: Pure information density. Zero implementation risk.
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] 71/100**

---

### Gem 7. Issue Search (`issue search` command)
**What**: `github-actions.js issue search "query"` -- GitHub search API to find issues by keyword.
**Impact**: 13 issues manageable by search. Agents can locate relevant issues without full list parse.
**Effort**: 3 hours (add GET /search/issues?q=).
**Why Gem**: Scales naturally as issue count grows. Zero friction lookup for agents.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 64/100**

---

### Gem 8. Branch Protection Status (`branch protection` command)
**What**: `github-actions.js branch protection master` -- shows current protection rules: required reviews, status checks, push restrictions.
**Impact**: Diagnostic tool for agents hitting branch protection errors.
**Effort**: 2 hours (add GET /repos/{owner}/{repo}/branches/{branch}/protection).
**Why Gem**: Frequently needed diagnostic. Currently requires GitHub UI navigation.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 63/100**

---

### Gem 9. PR Draft Mode (`--draft` flag)
**What**: Add `--draft` flag to `pr create`. Creates WIP PR without triggering merge readiness.
**Impact**: Enables agents to open PRs for visibility without triggering merge workflow.
**Effort**: 1 hour (add `draft: true` to createPR body).
**Why Gem**: Single boolean field addition. Unblocks a common agent workflow pattern.
**Scoring**: Reach[1]/Impact[1]/Effort[3] -> **[OK] 57/100**

---

### Gem 10. Milestone Management (`milestone` commands)
**What**: `github-actions.js milestone list/create/close` -- basic milestone CRUD. Enables sprint planning via CLI.
**Impact**: 0 milestone support today. Milestones enable sprint velocity tracking and release bundling.
**Effort**: 4 hours (add /milestones CRUD endpoints).
**Why Gem**: Completes the GitHub project management surface.
**Scoring**: Reach[1]/Impact[2]/Effort[2] -> **[OK] 57/100**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins

1. **Gem 1: Token Health Check** -- Zero-risk startup validation. 2h. Eliminates silent auth failures.
2. **Gem 2: `status` command** -- Most frequent CI check reduced to 1 command. 2h.
3. **MR6: Matrix Optimizer** -- 2-4h. Immediate CI speed improvement on feature/* pushes.
4. **Gem 5: `trigger` command** -- Enables agent CI re-validation without dummy commits. 3h.
5. **Gem 6: Run URL in output** -- 30 min. Pure information gain. No risk.
6. **GC3: Release Factory (dry-run phase)** -- generate.js exists. Start with dry-run validation.

### Do Next (Weeks 5-12) - Strategic Bets

1. **GC1: Autonomous CI Healer** -- Highest scoring ([Fire] 92). 5 known patterns ready. Start with dry-run agent.
2. **MR1: Intelligent Issue Triager** -- Eliminates manual triage permanently. Integrates with GC2 when ready.
3. **MR2: CI Status in TUI Dashboard** -- Closes observability gap. 1-2 day effort.
4. **GC3: Release Factory (full)** -- After dry-run validated. Complete semantic release pipeline.

### Explore (Months 3-6) - High-Risk High-Reward

1. **GC2: Webhook -> Agent Trigger Pipeline** -- Transforms MAIS+ into reactive system. Validate single event type first.
2. **GC4: Projects V2 Bidirectional Sync** -- GraphQL mutation scopes need verification. Implement read-first.
3. **MR5: PR Code Review Agent** -- Depends on GC2 (webhook trigger). High value but sequential dependency.

### Backlog - Future Consideration

1. **MR4: Multi-Repo Support** -- Useful when onimal-game development accelerates. Low effort when needed.
2. **MR3: Branch Hygiene Automator** -- Valuable for team scale. Currently 1 contributor, 5 branches manageable manually.

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: What is the highest-ROI GitHub operation gap? **A**: [VERIFIED] CI failure debug loop (4 manual steps, 15 min/incident, 5 known fixable patterns). GC1 addresses root directly.
- **Q**: Why are there 0 releases with 289 commits? **A**: [INFERRED] No automated release path. Manual release requires git tag + push + GitHub UI. generate.js exists but not wired to release flow.
- **Q**: What infrastructure exists to build on? **A**: [VERIFIED] Telegram daemon (bot-daemon.js), Agent SDK bridge, generate.js (changelog), TUI dashboard, github-actions.js (16 verified endpoints).

### Need Validation

- **Q**: Do current token scopes support GraphQL mutations for Projects V2? **Validation**: Run `github-actions.js token` + test mutation against a draft item before building GC4.
- **Q**: What is the actual CI failure rate (incidents/week)? **Validation**: `github-actions.js runs 50` -> count failure conclusions.
- **Q**: Are the 5 remote-only branches safe to archive? **Validation**: Check last commit date + PR status for each.

### Blockers

- **Q**: Webhook server hosting -- persistent process required for GC2. Systemd/pm2 or GitHub Actions self-hosted runner? **Stakeholders**: Ghenwy (infrastructure decision).

---

## Next Steps - MAIS+ Action Plan

- [ ] Build Gem 2: `status` command in github-actions.js. 2 hours. Immediate daily use.
- [ ] Build Gem 1: Token health check in notification-hook.js session-start. 2 hours.
- [ ] Validate GC3: Run generate.js on last 50 commits. Verify version inference output.
- [ ] Research GC2: Test GitHub webhook delivery to local endpoint. Validate event routing before building server.
- [ ] Decide GC4: Run token scope check for GraphQL mutations. Go/no-go for Projects V2 write.

---

## MAIS+ Session Metadata

**Analyst**: M.A.R.V.I.S / MAIS+ Framework Agent
**Date**: 2026-03-05
**Session ID**: session-1
**Output Path**: .claude/docs/ai/github-playbook/10x/session-1.md
**MAIS+ Version**: v3.0
**Input**: .claude/core/playBooks/github.md (485 lines, verified 2026-03-05)
**Confidence**: [VERIFIED] codebase analysis direct from playbook | [INFERRED] effort estimates | [ASSUMED] user frequency data

---

*Powered by MAIS+ Framework - Strategic Product Thinking v3.0*
