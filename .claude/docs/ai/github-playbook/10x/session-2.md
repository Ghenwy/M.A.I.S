# 10x Analysis: GitHub Operations Playbook (MAIS+ Framework)
**MAIS+ Framework Strategic Product Thinking**
Session 2 | Date: 2026-03-05 | Analyst: MAIS+ Agent (M.A.R.V.I.S)

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|----------|
| Existing Resources | `github-actions.js` (533 LOC): 16 API functions (workflows, issues, PRs). Skills: `mais-git-sync` (safe commit/push/issue-sync), `mais-github-actions` (CLI helper wrapper). Playbook: `github.md` (485 LOC, 11 sections). |
| Available Data | GitHub API v3 access with PAT (repo + workflow scopes). 16 verified endpoints. GraphQL for Projects v2. 289 commits, 13 open issues, 3 Projects v2 boards. 1 CI workflow (Tests, 2-OS matrix). |
| Patterns | Manual CLI invocations for all operations. No event-driven automation. Issue-to-branch linking via naming convention only. No release tagging history (0 releases, 0 tags). No webhooks configured. |
| Tech Debt | No timeout on `https.request` calls (violates backend rules). `getJobLogs` does not follow 302 redirects (documented workaround with curl). No retry/backoff on API calls. No rate-limit awareness. No pagination support beyond `per_page`. Base branch defaults to `main` in PR creation but repo default is `master`. |

### User Understanding

| Dimension | Insight |
|-----------|----------|
| Real Personas | Solo developer (Ghenwy) operating a sophisticated AI framework. Works across 5+ feature branches simultaneously. Uses MAIS+ agents for autonomous dev pipeline (PRD -> Plan -> Execute -> Analyst -> Fixer). |
| Jobs To Be Done | 1) Keep CI green across 2-OS matrix. 2) Track work via issues + Projects v2 boards. 3) Safe multi-branch git operations without losing context. 4) Eventually ship releases when framework matures. |
| Pain Points | Manual CI debugging requires 3-step curl dance for logs (302 redirect). No automated issue lifecycle (open -> assign -> in-progress -> done). Projects v2 board status not synced from code. No release process exists. |
| Latent Needs | Automated CI failure triage (which OS? which test?). Cross-branch awareness (what changed on master while on feature/*?). Issue-to-code traceability. Release notes generation from conventional commits. |

### Market Position

| Aspect | Analysis |
|---------|----------|
| Competitors | GitHub CLI (`gh`), GitLens, GitHub Desktop, Conventional Changelog, Release Please, Semantic Release. |
| MAIS+ Differentiators | AI-first operations: agents understand commit context, issue relationships, and can act autonomously. Deep integration with 34-agent hierarchy. Skills-based composition (git-sync + github-actions + git-sync issue tracking). Framework-aware: CHANGELOG generation, JSON validation, memory health checks before commit. |
| Emerging Trends | AI-powered DevOps (GitHub Copilot Workspace, AI code review). Event-driven development workflows. Automated release management. Project board automation via GitHub Actions. |

---

## Current Value Assessment

**Core Problem Solved**: Provides a safe, framework-aware interface for GitHub operations (commits, pushes, CI monitoring, issue tracking) that prevents data loss in multi-branch AI-assisted development.

**Who Uses It**: Solo developer operating MAIS+ Framework via Claude Code agents. 34 agents performing autonomous git operations through `mais-git-sync` and `mais-github-actions` skills.

**Current Limitations**: All operations are imperative (run command -> get result). No event-driven reactions. No automated CI triage. No release pipeline. No Projects v2 write operations. No cross-branch intelligence. Log retrieval broken for job-level detail (302 redirect not handled in JS).

**MAIS+ Value Prop**: Framework-native GitHub integration that understands MAIS+ conventions (Conventional Commits, CHANGELOG generation, JSON health checks, issue-branch linking) and protects against destructive operations.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

### GC1. Autonomous CI Triage Agent (CI Failure -> Root Cause -> Fix PR)

**Concept**: An event-driven pipeline that detects CI failure, downloads and parses logs, identifies the failing test/OS/module, correlates with recent commits, generates a diagnosis, and optionally creates a fix branch with PR. The full loop: FAIL detected -> logs parsed -> root cause identified -> fix suggested or applied -> PR created.

**Why 10x**: Transforms CI from a passive red/green indicator into an autonomous self-healing system. Currently debugging CI requires 3+ manual steps including a curl workaround for log retrieval. This eliminates the entire manual triage cycle.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | CI failure debugging takes 5-15 minutes per incident: check runs (1min), identify failed job (1min), curl-dance for logs (3-5min), read logs (2-5min), locate source (2-5min). With 2-OS matrix, doubles when OS-specific. |
| Target Persona | Ghenwy operating multi-branch MAIS+ development. Agents pushing code that may break CI on windows while passing on linux (documented known issue pattern). |
| Why Now | 5 documented CI known issues already cataloged (ENOENT patterns, file watcher, agent frontmatter). Pattern recognition is ready. `mais_analyst_debug` agent already does codebase analysis -- extend to CI logs. |
| Must-Be-True | 1) GitHub API can deliver logs reliably (RISKIEST -- 302 redirect issue). 2) Test output is parseable. 3) Correlation between commit diff and test failure is deterministic. |
| Metric Delta | CI failure resolution: 5-15min manual -> 30s-2min automated = 85-97% reduction. |
| MAIS+ Alignment | Core MAIS+ value: autonomous AI development. Extends agent hierarchy into CI domain. Uses existing `mais_analyst_debug` capabilities. |
| Fallback Plan | If full auto-fix fails, degrade to "diagnosis-only" mode: parse logs, identify root cause, create issue with diagnosis. Still 80% value. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Auto-triage CI failures |
| Why 1 | Manual log retrieval is slow and fragile |
| Why 2 | CI logs are behind a redirect + multi-OS matrix complicates |
| Why 3 | No structured test output -- raw text logs |
| Why 4 | Test runner outputs unstructured text, not machine-readable results |
| **ROOT PROBLEM** | **Test results lack structured machine-readable output format** |
| Best Solution | Add JSON/JUnit reporter to test runner + structured log parser. Then triage is trivial. |
| Alternative | TAP output from runner.js -- already standard, parseable, minimal change. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Log retrieval 302 redirect not handled in JS (documented). Windows path differences in error messages. Flaky test false positives. |
| Killer Threats | GitHub Actions provides its own log analysis UX (but not integrated with MAIS+ agents). |
| Worst Case | Auto-fix creates incorrect PR that breaks more tests. Mitigation: require CI pass on fix branch before merge. |
| Validation Path | Prototype with 1 known failure pattern (ENOENT temp dir). If parser correctly identifies root cause, expand. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Poll `runs` endpoint, parse log text with regex, create issue with diagnosis | |
| R2 Refined | Add JUnit/JSON reporter to runner.js for structured output. Fix 302 redirect in getJobLogs. Add OS-specific pattern matching. | Address log retrieval and parsing reliability |
| R3 Mature | Event-driven via webhook or polling interval. Structured test output. Diagnosis -> fix suggestion -> PR with `[auto-fix]` label. CI must pass on fix branch. Fallback: diagnosis-only issue. | Clear implementation path, de-risked |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **[Fire] 88/100 MUST DO**
- **Confidence**: Medium -- depends on fixing 302 redirect and adding structured test output
- **Effort**: 2-3 weeks (structured reporter + log parser + triage agent + PR automation)
- **Unlocks**: Self-healing CI, autonomous development loop completion, agent-driven quality gate
- **Remaining Risks**: 302 redirect handling -> Mitigation: use `curl` subprocess as fallback

---

### GC2. Release Pipeline Automation (Tag -> Changelog -> GitHub Release -> Notifications)

**Concept**: End-to-end release pipeline that generates semantic version from conventional commits, creates annotated git tag, generates rich changelog (already have `generate.js`), creates GitHub Release with changelog body, and notifies via Telegram. Triggered by `/mais-release` command or automatically when master receives N commits since last tag.

**Why 10x**: Currently 0 releases, 0 tags. The framework is v10.3.2 conceptually but has never been formally released on GitHub. This transforms from "code in a repo" to "versioned, publishable software product" -- prerequisite for any external adoption.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Zero release history despite 289 commits across 23+ days. No way for anyone (including future collaborators) to reference a stable version point. No rollback targets. |
| Target Persona | Ghenwy as framework author. Future contributors who need stable reference points. MAIS+ agents that need version-aware behavior. |
| Why Now | Conventional Commits already enforced. CHANGELOG generator exists. Telegram notifications exist. All building blocks are in place -- just need orchestration. |
| Must-Be-True | 1) Conventional Commits are consistently applied (VERIFIED -- mais-git-sync enforces). 2) Semantic versioning rules are clear. 3) GitHub Release API works with current token scopes (VERIFIED -- `repo` scope covers it). |
| Metric Delta | Releases per month: 0 -> 2-4. Version traceability: none -> complete. Rollback targets: 0 -> N. |
| MAIS+ Alignment | Professional framework identity. Enables enterprise adoption narrative. Completes the development lifecycle. |
| Fallback Plan | If full automation too complex, semi-automated: suggest version + generate changelog + create draft release for manual review. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Automated release pipeline |
| Why 1 | No releases exist despite mature codebase |
| Why 2 | No process or tooling for releasing |
| Why 3 | Releasing is manual and error-prone |
| Why 4 | No one defined what constitutes a "release" |
| **ROOT PROBLEM** | **Missing release policy and automated enforcement** |
| Best Solution | Define release policy (what triggers release) + automate the mechanics. |
| Alternative | Use Release Please GitHub Action -- but loses MAIS+ integration and agent awareness. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Version bump logic wrong (patch vs minor vs major). Changelog generation misses commits. Tag points at wrong commit. |
| Killer Threats | Semantic Release / Release Please do this well. But they lack MAIS+ integration. |
| Worst Case | Accidental major version bump. Mitigation: always require manual confirmation for major versions. |
| Validation Path | Create v10.3.2 tag manually + generate release from existing changelog. Validate the output. Then automate. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | `/mais-release` -> bump version -> tag -> push tag -> create GH release with changelog | |
| R2 Refined | Add dry-run mode. Separate version-suggest from version-apply. Require confirmation for major bumps. Include Telegram notification on release. | Prevent accidental major bumps |
| R3 Mature | Full pipeline: analyze commits since last tag -> suggest semver bump -> generate changelog section -> create tag -> create GH Release -> notify Telegram -> update version references in CLAUDE.md SOT. Dry-run by default, `--execute` to apply. | Complete, de-risked, reversible |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[3]/Diff[2]/MAIS+[3] -> **[Fire] 85/100 MUST DO**
- **Confidence**: High -- all building blocks exist, pure orchestration task
- **Effort**: 1-2 weeks (version logic + tag + GH Release API + Telegram hook + command wiring)
- **Unlocks**: Versioned software, rollback points, professional project identity, enterprise adoption path
- **Remaining Risks**: Version in multiple places (CLAUDE.md, CHANGELOG, package.json?) -> Mitigation: single SOT, propagate on release

---

### GC3. GitHub Projects v2 Bidirectional Sync (Code State <-> Board Status)

**Concept**: Bidirectional synchronization between GitHub Projects v2 board and code state. When an agent starts working on issue #8, board status moves to "In progress". When PR merges, status moves to "Done". When `mais_analyst_debug` finds bugs, new items appear in "Backlog" with proper priority/size fields. The board becomes a live, autonomous project management surface.

**Why 10x**: Currently Projects v2 is read-only (GraphQL queries documented but no write operations). Board status is manually updated. This transforms project management from a separate manual activity into an emergent property of development activity.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Board status is manually updated. 13 open issues, many with stale board positions. Developer context-switches between code and board management. Estimated 10-15min/day maintaining board accuracy. |
| Target Persona | Ghenwy as project manager. MAIS+ agents that produce work artifacts (PRDs, plans, code, bug reports) with no board awareness. |
| Why Now | Projects v2 GraphQL API is mature. Board schema already documented (6 statuses, 3 priorities, sizes, dates). MAIS+ agents already create issues and PRs. Missing link: write-back to board. |
| Must-Be-True | 1) GraphQL mutations for Projects v2 work with current token (RISKIEST -- may need `project` scope). 2) Field IDs are stable. 3) Status transitions map cleanly to agent events. |
| Metric Delta | Board accuracy: estimated 60% -> 95%+. Manual board maintenance: 10-15min/day -> 0. Issue lifecycle visibility: delayed -> real-time. |
| MAIS+ Alignment | Autonomous framework operating autonomously at project management level. Unique differentiator: no competitor does AI-agent-to-board sync. |
| Fallback Plan | If bidirectional too complex, start with write-only: agent events -> board updates. Read direction (board -> agent priorities) as phase 2. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Sync board with code state |
| Why 1 | Board is always stale |
| Why 2 | Board updates are manual and disconnected from code |
| Why 3 | No event bridge between agent actions and board |
| Why 4 | GitHub Projects v2 has no native automation for non-GitHub-Actions events |
| **ROOT PROBLEM** | **Agent lifecycle events have no project management sink** |
| Best Solution | Event bus bridge: agent events (SubagentStart/Stop, TaskCompleted) -> GraphQL mutations -> board updates. |
| Alternative | Use GitHub Actions workflows triggered by issue/PR events. Covers some cases but misses agent-internal events. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | GraphQL mutation rate limits. Field ID changes if board restructured. Race conditions on concurrent agent updates. |
| Killer Threats | GitHub Projects built-in automation (auto-move on PR merge). Covers ~30% of use cases natively. |
| Worst Case | Stale field IDs cause silent failures. Board shows wrong status. Mitigation: field ID cache with TTL + validation. |
| Validation Path | Manual GraphQL mutation to move 1 issue status. If successful, automate. Test token scopes first. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | On commit/push, detect linked issue, update board status via GraphQL | |
| R2 Refined | Map agent lifecycle events to board transitions: SubagentStart -> "In progress", PR merge -> "Done", mais_analyst_debug finding -> new Backlog item. Cache field IDs. | Event-driven, not polling |
| R3 Mature | Full bidirectional: agent events -> board updates + board priority changes -> agent task ordering. GraphQL field ID auto-discovery. Idempotent updates. Audit trail in `agentMemory.json`. | Robust, self-maintaining |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **[OK] 78/100 STRONG**
- **Confidence**: Medium -- GraphQL mutations untested, token scope uncertain
- **Effort**: 3-4 weeks (GraphQL write layer + event mapping + field discovery + agent hooks)
- **Unlocks**: Autonomous project management, real-time visibility, zero-overhead board maintenance
- **Remaining Risks**: Token scope -> Mitigation: test `project` scope requirement early. Rate limits -> Mitigation: batch mutations, debounce rapid events

---

### GC4. Intelligent Cross-Branch Awareness Engine

**Concept**: A persistent service that monitors all active branches, detects potential merge conflicts before they happen, identifies divergence patterns, and proactively notifies when feature branches fall behind master. Integrates with `mais-git-sync` to provide "branch health" at every commit. When agent starts work, it sees: "master has 12 new commits since you branched, 3 files overlap with your changes, conflict probability: HIGH in `src/shell/Boot.ts`".

**Why 10x**: Currently 5+ remote branches with no cross-branch intelligence. The `mais-git-sync` skill only checks current branch vs its remote. No awareness of master evolution or inter-branch conflicts. This prevents the "merge day nightmare" where long-lived feature branches accumulate massive divergence.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 5 remote feature branches. No visibility into divergence until merge attempt. Current workflow: push to feature -> eventually PR to master -> discover conflicts. Merge conflicts cost 15-60min to resolve depending on divergence. |
| Target Persona | Ghenwy working on feature/dashboard while feature/agents_refactor and others evolve independently. MAIS+ agents that need to know if their target files have changed upstream. |
| Why Now | Multiple active branches documented. Framework maturing toward production. Branch proliferation will increase as more features are developed. Prevention is 10x cheaper than resolution. |
| Must-Be-True | 1) Git diff-tree can efficiently compare branches without checkout (VERIFIED). 2) File-level overlap detection is meaningful for conflict prediction. 3) Developer acts on early warnings. |
| Metric Delta | Merge conflicts discovered at: PR creation -> continuous. Conflict resolution time: 15-60min reactive -> 2-5min proactive (rebase early). Branch staleness visibility: none -> real-time. |
| MAIS+ Alignment | Proactive agent behavior -- anticipate needs before asked. Unique to MAIS+: no tool provides AI-aware branch intelligence with conflict probability scoring. |
| Fallback Plan | If real-time monitoring too heavy, daily digest: "Branch health report" showing divergence metrics for all active branches. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Cross-branch conflict prediction |
| Why 1 | Merge conflicts are expensive |
| Why 2 | Branches diverge silently |
| Why 3 | No mechanism signals divergence |
| Why 4 | Git only compares on explicit merge/rebase |
| **ROOT PROBLEM** | **Git is optimistically concurrent with no proactive divergence signaling** |
| Best Solution | Periodic diff analysis between all active branches + overlap scoring + notification when threshold exceeded. |
| Alternative | Shorter-lived branches + more frequent rebasing. Cultural fix, not tooling. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | False positive conflict warnings (files touched in both branches but different sections). Performance on large repos with many branches. |
| Killer Threats | GitLens in VS Code shows branch comparisons. But requires manual invocation and IDE presence -- not available in headless/CLI MAIS+ workflow. |
| Worst Case | Alert fatigue from too many low-probability warnings. Mitigation: configurable threshold, only alert on HIGH probability. |
| Validation Path | Compare feature/dashboard vs master file overlap manually. If prediction matches actual conflict areas, model is valid. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | `git diff --name-only master..feature/*` for each branch, intersect file sets, warn on overlap | |
| R2 Refined | Add hunk-level analysis (not just file-level). Score by: lines changed in overlapping region, time since last rebase, number of commits diverged. Threshold-based alerting. | Reduce false positives |
| R3 Mature | Integrated into `mais-git-sync` Phase 1. On every commit, show branch health summary. Weekly digest via Telegram. Conflict probability model: LOW/MEDIUM/HIGH based on file overlap + hunk proximity + change velocity. | Seamless, non-intrusive, actionable |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[3]/MAIS+[3] -> **[OK] 76/100 STRONG**
- **Confidence**: Medium -- effectiveness depends on branch management patterns
- **Effort**: 2-3 weeks (diff analysis engine + scoring model + mais-git-sync integration + Telegram digest)
- **Unlocks**: Proactive merge management, reduced conflict resolution time, healthier branch hygiene
- **Remaining Risks**: False positive fatigue -> Mitigation: start with file-level only, add hunk analysis if precision needed

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

### MR1. Fix 302 Redirect in getJobLogs + Add Request Timeouts

**What**: Fix the documented log retrieval bug (302 redirect not followed in `getJobLogs`) and add explicit timeouts to all `https.request` calls per backend rules.
**Why Powerful**: Unblocks CI log analysis (prerequisite for GC1). Brings `github-actions.js` into compliance with backend rules (mandatory timeouts, retry with backoff).

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| getJobLogs returns HTML redirect instead of logs | Any CI debugging workflow | Prerequisite for GC1 (CI Triage Agent) | GitHub API continues using 302 for log downloads | Log retrieval: broken -> working (100% fix) | Backend rules compliance |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| 302 target URL may change | None -- this is a bug fix | Logs still not retrievable if GitHub changes redirect behavior | `node github-actions.js logs <run-id> --full` returns actual log content |

**Refinement**: R1: follow Location header manually -> R2: add timeout (10s connect, 30s read) + retry 1x -> R3: add rate-limit header parsing + exponential backoff | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[Fire] 72/100 STRONG**
**Effort**: 1-2 days | **Unlocks**: Reliable CI log retrieval, enables GC1, backend rules compliance

---

### MR2. Structured Test Reporter (JUnit/JSON Output from runner.js)

**What**: Add a `--reporter json` and `--reporter junit` flag to `.claude/core/test/runner.js` that outputs machine-readable test results alongside human-readable output.
**Why Powerful**: Prerequisite for GC1 (CI Triage). Enables programmatic test result analysis. Standard JUnit format integrates with GitHub Actions test summary.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Test output is unstructured text, not machine-parseable | CI triage, test trend analysis | runner.js is the single test entry point for 22+ suites | runner.js can be extended without breaking existing output | Test result parsing: regex heuristics -> deterministic structured data | Core MAIS+ infrastructure |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Reporter adds overhead to test execution | TAP/JUnit are standards, no MAIS+ lock-in risk | Formatter bug corrupts output, masking real failures | Run all 22 suites with --reporter json, verify parse-ability |

**Refinement**: R1: JSON output to stdout -> R2: dual output (human + JSON file) -> R3: JUnit XML for GitHub Actions artifact upload + JSON for MAIS+ agent consumption | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **[Fire] 75/100 STRONG**
**Effort**: 2-3 days | **Unlocks**: CI triage automation (GC1), test trend tracking, GitHub Actions test summary

---

### MR3. Webhook Receiver for Event-Driven Operations

**What**: A lightweight Express/http server that receives GitHub webhook events (push, PR, issue, workflow_run) and triggers MAIS+ actions: CI failure -> triage, PR merged -> board update, issue labeled -> agent assignment.
**Why Powerful**: Transforms all GitHub operations from pull-based (polling) to push-based (event-driven). Enables real-time reactions. Foundation for GC1 and GC3.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| All GitHub awareness requires active polling | Event-driven automation | 0 webhooks configured (documented). Server infrastructure exists (webos dev server). | Machine is reachable from GitHub (or use smee.io proxy for dev) | Response time: next-poll-interval (minutes) -> <5 seconds | Core platform capability |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Machine not publicly reachable (NAT/firewall) | GitHub Actions events cover some cases natively | Webhook goes down silently, events lost | Use smee.io for dev, log all events, add health endpoint |

**Refinement**: R1: simple HTTP listener logging events -> R2: HMAC verification + event routing + action dispatch -> R3: reliable delivery (event queue, idempotent handlers, dead-letter for failed actions) | **Confidence**: Medium (network reachability uncertain)

**Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 77/100 STRONG**
**Effort**: 1-2 weeks | **Unlocks**: Real-time event-driven automation, foundation for GC1/GC3

---

### MR4. PR Template + Auto-Review Checklist Generator

**What**: When `mais-git-sync` or `mais-github-actions` creates a PR, auto-generate a rich PR body with: summary from conventional commits, files changed categorized by domain, checklist based on scope matrix QA gates, linked issues, and MAIS+ quality tags.
**Why Powerful**: PRs currently have manual or minimal descriptions. This ensures every PR has rich context, proper linking, and domain-appropriate QA checklist. Forces quality gate awareness at PR creation time.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| PRs have inconsistent/minimal descriptions | Code review quality, traceability | Conventional Commits and scope matrix already defined. Data exists, just not assembled. | Commit messages follow Conventional Commits (enforced by mais-git-sync) | PR quality: ad-hoc -> structured 100% of the time | Scope matrix QA integration |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Template too verbose for small changes | GitHub PR templates (static, not intelligent) | Checklist items irrelevant to change type | Generate for 3 recent PRs/branches, validate relevance |

**Refinement**: R1: static template with filled placeholders -> R2: dynamic checklist based on changed file domains (frontend -> a11y checks, backend -> API contract checks) -> R3: scope-matrix-aware (PoC -> minimal checklist, Production -> full QA gates) | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **[OK] 79/100 STRONG**
**Effort**: 3-5 days | **Unlocks**: Consistent PR quality, scope-aware QA checklists, traceability

---

### MR5. Pagination + Rate Limit Resilience Layer

**What**: Add proper pagination support (Link header parsing, cursor-based for GraphQL) and rate-limit awareness (X-RateLimit-* headers, exponential backoff, 429 handling) to `githubRequest`.
**Why Powerful**: Current implementation silently truncates results beyond `per_page` limit and has no rate-limit handling. As automation increases (GC1-GC4), API call volume will grow. One rate-limit hit with no handling = silent failure cascade.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| No pagination: max 20 items per request. No rate-limit handling. | All GitHub operations at scale | Automation growth (GC1-GC4) will increase API calls 5-10x | GitHub rate limits are 5000 req/hour for authenticated users | Data completeness: truncated -> complete. Reliability: fragile -> resilient | Backend rules: mandatory timeout + retry + backoff |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Pagination loop on malformed Link headers | GitHub API is well-documented, low risk | Infinite pagination loop on edge case | Paginate issues list (13 items across 2 pages with per_page=10), verify completeness |

**Refinement**: R1: parse Link header for `next` -> R2: add X-RateLimit-Remaining check, sleep when <100 remaining -> R3: cursor-based pagination for GraphQL, retry with jitter on 429/5xx | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 70/100 STRONG**
**Effort**: 2-3 days | **Unlocks**: Reliable automation at scale, complete data retrieval, backend rules compliance

---

### MR6. Multi-Repo Awareness (GitLab + GitHub Unified View)

**What**: Extend `github-actions.js` pattern to provide a unified interface across GitHub (M.A.I.S) and GitLab (examplecorp.com, documented in `mais-gitlab-actions` skill). Single command to check CI status, issues, and PRs/MRs across both platforms.
**Why Powerful**: The `mais-gitlab-actions` skill already exists. Two separate tools for two platforms creates cognitive overhead. A unified view means one command to see all project health.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| GitHub and GitLab operations are siloed in separate skills/scripts | Multi-platform developer workflow | Both skills exist independently, just need composition layer | gitlab.example.com accessible with stored token | Context switches between platforms: 2 tools -> 1 unified view | Multi-platform DevOps |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Different API semantics (PR vs MR, different CI models) | Each platform has its own rich CLI already | Abstraction too leaky, users still need platform-specific commands | Run unified `status` command showing both GitHub and GitLab health side by side |

**Refinement**: R1: wrapper that calls both scripts and merges output -> R2: normalized data model (CI Run, Issue, MergeRequest) across platforms -> R3: platform adapter pattern with pluggable backends (GitHub, GitLab, future: Bitbucket) | **Confidence**: Medium

**Scoring**: Reach[1]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] -> **[OK] 58/100 INTERESTING**
**Effort**: 1-2 weeks | **Unlocks**: Unified DevOps view, reduced platform context switching

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

### Gem 1. Fix `base` Branch Default (main -> master)

**What**: `createPR` defaults to `main` but repo default branch is `master`. One-line fix.
**Impact**: Prevents every PR creation from needing explicit base branch specification.
**Effort**: 5 minutes.
**Why Gem**: Silent bug that causes 422 errors or wrong target branch.

**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[Fire] 85/100**

---

### Gem 2. Add `--json` Output Flag to CLI Commands

**What**: Add `--json` flag to all `github-actions.js` CLI commands that outputs raw JSON instead of formatted text.
**Impact**: Enables piping output to other MAIS+ scripts and agents for programmatic consumption.
**Effort**: 2-3 hours (wrap each handler's console output in conditional).
**Why Gem**: Transforms CLI from human-only to human+machine usable.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 82/100**

---

### Gem 3. Add `status` Summary Command

**What**: Single `node github-actions.js status` command showing: last CI run status, open issues count, open PRs count, branch divergence from master.
**Impact**: One command for complete project health snapshot instead of 4 separate commands.
**Effort**: 3-4 hours.
**Why Gem**: Daily-use command that saves 2-3 minutes per check.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 82/100**

---

### Gem 4. Issue Template Generator

**What**: `node github-actions.js issue template "bug"` outputs a pre-filled issue body with MAIS+ standard sections (Steps to Reproduce, Expected Behavior, Actual Behavior, Environment, Priority/Severity/Horizon).
**Impact**: Consistent issue quality without remembering the format each time.
**Effort**: 2-3 hours.
**Why Gem**: Issue quality varies; template ensures DevFamily trio is always present.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 72/100**

---

### Gem 5. Token Scope Validator

**What**: Enhance `token` command to actually verify scopes by calling the GitHub API `/user` endpoint and checking `X-OAuth-Scopes` header. Report missing scopes.
**Impact**: Prevents cryptic 403 errors when a required scope is missing.
**Effort**: 1-2 hours.
**Why Gem**: Current `token` command only checks if token exists, not if it has correct permissions.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 68/100**

---

### Gem 6. Branch Cleanup Command

**What**: `node github-actions.js branches cleanup` lists merged remote branches and offers to delete them. Shows: branch name, last commit date, merged status.
**Impact**: Prevents branch proliferation (currently 5 remote branches, will grow).
**Effort**: 3-4 hours.
**Why Gem**: Branch hygiene with zero risk (only targets already-merged branches).

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 65/100**

---

### Gem 7. Commit-to-Issue Auto-Link in Playbook

**What**: Update playbook section 4 (Issues) to document the automatic Closes/Fixes/Refs patterns that GitHub natively supports, cross-referencing with `mais-git-sync` commit templates.
**Impact**: Documentation alignment ensures all agents use correct patterns for auto-closing issues.
**Effort**: 30 minutes.
**Why Gem**: Documentation fix that improves all future issue lifecycle operations.

**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] 70/100**

---

### Gem 8. CI Status Badge in README

**What**: Add GitHub Actions status badge to project README.md showing current CI state.
**Impact**: Instant visual project health for anyone viewing the repository.
**Effort**: 10 minutes (standard markdown badge syntax).
**Why Gem**: Professional project presentation with zero maintenance.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 65/100**

---

### Gem 9. Add `--branch` Filter to `runs` Command

**What**: `node github-actions.js runs 5 --branch=feature/dashboard` filters CI runs by branch.
**Impact**: When working on a feature branch, see only relevant CI runs instead of all 10.
**Effort**: 1 hour (parameter already supported in API, just needs CLI parsing).
**Why Gem**: The `listRuns` function already accepts `branch` option, just not wired to CLI.

**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] 72/100**

---

### Gem 10. Error Message Enhancement with Actionable Fix

**What**: Replace generic error messages ("GitHub API error: 403") with actionable messages ("GitHub API error: 403 - Token lacks required scope. Run: `node github-actions.js token` to verify, then regenerate at settings/tokens").
**Impact**: Self-service error resolution instead of consulting playbook section 10.
**Effort**: 2-3 hours (error handler enhancement).
**Why Gem**: Reduces support friction from "what does this mean?" to "I know what to do".

**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] 70/100**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins

1. **Gem 1: Fix base branch default** -- 5min fix, prevents silent PR bugs
2. **Gem 2: --json output flag** -- 2-3h, unlocks machine consumption of all commands
3. **Gem 3: status summary command** -- 3-4h, daily-use time saver
4. **MR1: Fix 302 redirect + timeouts** -- 1-2 days, prerequisite for GC1, backend compliance
5. **Gem 9: --branch filter for runs** -- 1h, wire existing API param to CLI

### Do Next (Weeks 5-12) - Strategic Bets

1. **MR2: Structured test reporter** -- 2-3 days, enables GC1 (CI triage)
2. **GC1: Autonomous CI Triage Agent** -- 2-3 weeks, self-healing CI, 85-97% time reduction
3. **GC2: Release Pipeline Automation** -- 1-2 weeks, versioned software, professional identity
4. **MR4: PR template generator** -- 3-5 days, consistent quality across all PRs
5. **MR5: Pagination + rate limit layer** -- 2-3 days, foundation for automation at scale

### Explore (Months 3-6) - High-Risk High-Reward

1. **GC3: Projects v2 Bidirectional Sync** -- 3-4 weeks, autonomous project management. Risk: GraphQL mutations + token scope. Validation: test one mutation manually first.
2. **GC4: Cross-Branch Awareness Engine** -- 2-3 weeks, proactive conflict prevention. Risk: false positive fatigue. Validation: compare feature/dashboard divergence metrics manually.
3. **MR3: Webhook Receiver** -- 1-2 weeks, event-driven foundation. Risk: network reachability. Validation: smee.io proxy test.

### Backlog - Future Consideration

1. **MR6: Multi-Repo Unified View** -- Trigger: when GitLab usage becomes daily alongside GitHub, or when a second GitHub repo is created.

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: What is the biggest gap in current GitHub operations? **A**: Event-driven automation is completely absent. All operations are imperative/manual. The infrastructure supports reactive workflows (polling) at best.
- **Q**: What is the single highest-ROI change? **A**: GC1 (CI Triage Agent) has the highest compound value because it: fixes a documented bug (302 redirect), adds structured test output (reusable foundation), and creates the first autonomous agent loop for operations.
- **Q**: Are there compliance gaps? **A**: [VERIFIED] `github-actions.js` violates backend rules: no timeout on requests, no retry/backoff, no rate-limit handling. MR1 and MR5 address this.

### Need Validation

- **Q**: Does the current PAT have `project` scope for Projects v2 GraphQL mutations? **Validation**: Run token scope check via API.
- **Q**: Is the development machine reachable from GitHub for webhook delivery? **Validation**: Set up smee.io proxy, configure test webhook, verify event receipt.

### Blockers

- **Q**: Should releases follow the framework version (v10.3.2) or start fresh (v1.0.0) for the GitHub repo? **Stakeholders**: Ghenwy (project owner decision).

---

## Next Steps - MAIS+ Action Plan

- [ ] **Build**: Fix base branch default in `createPR` (Gem 1) -- 5 minutes, zero risk
- [ ] **Build**: Add `--json` flag to CLI commands (Gem 2) -- prerequisite for machine consumption
- [ ] **Build**: Fix 302 redirect in `getJobLogs` + add timeouts (MR1) -- prerequisite for CI triage
- [ ] **Validate**: Test PAT scopes for Projects v2 GraphQL mutations (GC3 prerequisite)
- [ ] **Decide**: Release versioning strategy: continue v10.3.x or reset to v1.0.0 (GC2 prerequisite)

---

## MAIS+ Session Metadata
**Analyst**: MAIS+ Framework Agent (M.A.R.V.I.S)
**Date**: 2026-03-05
**Session ID**: session-2
**Output Path**: .claude/docs/ai/github-playbook/10x/session-2.md
**MAIS+ Version**: v3.0
**Target**: GitHub Operations Playbook (.claude/core/playBooks/github.md)
**Target LOC**: 485 lines | 11 sections | 16 verified API endpoints

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
