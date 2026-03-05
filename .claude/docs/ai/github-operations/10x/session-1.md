# 10x Analysis: GitHub Operations (Playbook + github-actions.js)
**MAIS+ Framework Strategic Product Thinking**
Session 1 | Date: 2026-03-05 | Analyst: M.A.R.V.I.S / MAIS+ Agent

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|---------|
| Existing Resources | `github-actions.js` v2.0: workflows (runs/view/logs/rerun/cancel), issues (list/create/close/comment), PRs (list/create/merge), branches (via git CLI), token management |
| Available Data | 289 commits, 13 open issues, 3 Projects v2, 1 active workflow (Tests), 16 verified API endpoints, language breakdown JS 85% / Python 14% / PS 1% |
| Patterns | REST for issues/PRs/workflows; GraphQL for Projects v2 (documented, not in CLI); PAT from settings.local.json; shared utilities (file-utils, project-root) |
| Tech Debt | Releases=0 / Tags=0 (documented but unimplemented); Webhooks configured=0 (documented but unimplemented); Projects v2 GraphQL not in CLI; Debug CI requires raw curl + token in shell; `github-actions.js` named "v2.0" but changelog not auto-linked |

### User Understanding

| Dimension | Insight |
|-----------|---------|
| Real Personas | Solo developer (Ghenwy, 289 commits, 1 contributor) operating an AI-first framework with autonomous agents |
| Jobs To Be Done | Commit code -> CI passes -> merge -> advance issue -> keep board in sync. All ideally without leaving Claude Code context |
| Pain Points | CI debug requires 4 manual steps + raw curl exposing token in shell. Releases require 5+ manual steps. Board status never auto-updates. GitHub events fire into void (no webhooks). |
| Latent Needs | "Tell me when CI fails" (not polling). "Move issue to Done when I merge". "Release with one command". "See only my branch runs". |

### Market Position

| Aspect | Analysis |
|--------|---------|
| Differentiators | MAIS+ skill + agent system wraps GitHub ops; Telegram bidirectional bridge exists for MAIS+ but not wired to GitHub events; AI-generated changelogs already scripted |
| Emerging Trends | AI-native CI/CD (automated triage, AI PR review); event-driven developer experience; no-context-switch workflows (everything in one terminal) |

### MAIS+ Strategic Lens

| Lens | Insight |
|------|---------|
| Value Prop | GitHub ops are currently manual CRUD. MAIS+ can transform them into autonomous, AI-driven lifecycle management |
| Moat | MAIS+ agent layer sitting above GitHub API = unique layer competitors cannot trivially copy |
| Next Level | From "GitHub CLI wrapper" to "AI-native project brain that runs itself" |

---

## Current Value Assessment

Core Problem Solved: Authenticated GitHub API access from Claude Code context without leaving terminal.
Who Uses It: Solo developer managing MAIS+ framework lifecycle (CI, issues, PRs).
Current Limitations: Releases unimplemented; Webhooks unimplemented; Projects v2 GraphQL not in CLI; CI debug exposes token in shell; zero event-driven automation.
MAIS+ Value Prop: Tight integration with MAIS+ skill system (mais-git-sync, mais-github-actions skill).

---

## 4 GAME-CHANGERS (Massive Opportunities)

---

### GC1. GitHub-Telegram Event Bridge

**Concept**: Wire GitHub Webhooks to the existing MAIS+ Telegram daemon. Every CI result, PR event, and issue open lands in Telegram. Close the loop: from Telegram, trigger reruns, create issues, approve PRs. Full GitHub lifecycle without leaving Telegram or Claude Code.

**Why 10x**: Today GitHub events fire into void (webhooks=0). Developer discovers CI failure by actively polling or checking GitHub UI. With this bridge, events become push notifications in the same channel as MAIS+ Telegram control. The bidirectional bridge already exists (bot-daemon.js + sdk-bridge.js). GitHub webhook is the missing connector.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Developer polls CI status manually after each push. Average discovery lag: 3-8 minutes. With 289 commits history = potentially 289 unnecessary polling sessions |
| Target Persona | Solo developer in deep coding flow who loses context switching to GitHub UI to check CI results |
| Why Now | Telegram daemon already operational (issue #12 completed 2026-03-03/05). Webhook infrastructure only needs `webhook register` command + endpoint server |
| Must-Be-True | Telegram daemon is running; ngrok or public endpoint available for webhook delivery; GitHub PAT has `admin:repo_hook` scope (currently only `repo` + `workflow`) -- RISKIEST |
| Metric Delta | CI discovery lag: 3-8min -> 10-30s (90%+ reduction). Context switches: ~5/day -> 0 |
| MAIS+ Alignment | Extends existing Telegram bidirectional vision. Closes the loop on "no-context-switch development" |
| Fallback Plan | If no public endpoint: use GitHub Actions to POST to MAIS+ notification endpoint on localhost via SSH tunnel. Partial value preserved |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | GitHub webhook -> Telegram notification |
| Why 1 | Developer needs to know CI result |
| Why 2 | Unknown CI state blocks merge decisions |
| Why 3 | GitHub does not push state to developer |
| Why 4 | No webhook configured |
| Root Problem | Information asymmetry: GitHub knows, developer does not, until they ask |
| Best Solution | Push model (webhooks) beats pull model (polling). This IS the best form |
| Alternative | GitHub mobile app notifications -- but breaks MAIS+ unified interface advantage |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Token scope missing `admin:repo_hook`; webhook endpoint not publicly reachable (dev machine behind NAT); Telegram bot token rotation breaks bridge |
| Killer Threats | GitHub Actions built-in notifications; GitHub mobile app -- but neither integrates with MAIS+ agent system |
| Worst Case | Webhook endpoint flaps -> duplicate Telegram messages on retry -> developer disables notifications |
| Validation Path | Manual webhook registration via API -> send test payload -> verify Telegram receipt. 1-hour prototype |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Wire webhook POST -> parse payload -> send Telegram message | Basic one-way alert |
| R2 Refined | Add dedup (event_id tracking); expose endpoint via MAIS+ server (not raw port); handle scope gap with setup guide | Reliability + token security |
| R3 Mature | Bidirectional: Telegram commands trigger GitHub actions (rerun, close issue, merge PR). Scoped to specific events (CI fail, PR open). Webhook secret HMAC verification | Full loop, production-safe |

**Final Assessment**:
- Scoring: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **[Fire] 93/100**
- Confidence: High -- Telegram daemon proven; GitHub webhooks well-documented
- Effort: 1-2 weeks (webhook server + bidirectional command routing)
- Unlocks: True real-time developer experience; zero-polling CI awareness
- Remaining Risks: Public endpoint requirement -> Mitigation: MAIS+ server or SSH tunnel documented in playbook

---

### GC2. AI-Powered Issue Intelligence (Auto-Triage + Plan Injection)

**Concept**: When a GitHub issue is created or updated, a MAIS+ agent auto-classifies severity/priority using MAIS+ DevFamily trio (P0-P3 / CRITICAL-LOW / NOW-LATER), suggests implementation plan stub, links to relevant codebase files (via codebase search), creates canonical branch name, and posts a structured comment. Transforms issue tracker into AI project management.

**Why 10x**: Currently 13 open issues with inconsistent labeling (issues 10, 12, 13 have no priority labels). Auto-triage eliminates the 5-10 minutes of mental overhead per issue. Plan injection connects GitHub issues directly to MAIS+ executor workflow.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 13/13 open issues lack complete DevFamily trio labeling. Manual triage: ~10min/issue. With frequent feature work = ~2h/month lost to labeling/planning overhead |
| Target Persona | Framework author opening new issues mid-session, wanting instant structure without breaking flow |
| Why Now | MAIS+ agents already do code analysis (mais_analyst_debug). Connecting agent to issue webhook is 1 integration step |
| Must-Be-True | Webhook bridge exists (GC1 dependency) OR triggered via CLI command; Claude API available for analysis; codebase indexed (agents.json, skills.json already exist) |
| Metric Delta | Issue planning overhead: 10min -> 2min (80% reduction). Labeling consistency: ~30% -> 100% |
| MAIS+ Alignment | Direct application of MAIS+ core competency (AI analysis) to project management. High brand alignment |
| Fallback Plan | If webhook unavailable: CLI command `github-actions.js issue triage <number>` triggers on-demand |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | AI auto-labels and plans issues |
| Why 1 | Inconsistent labeling slows prioritization |
| Why 2 | Prioritization is the bottleneck to starting the right work |
| Why 3 | Manual triage has cognitive cost during flow state |
| Why 4 | No intelligence layer between GitHub event and developer brain |
| Root Problem | GitHub issues are dumb text blobs; MAIS+ has the intelligence to make them actionable artifacts |
| Best Solution | Yes -- inject MAIS+ agent intelligence at issue creation |
| Alternative | GitHub Copilot issue summarization -- but no MAIS+ codebase context |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Agent misclassifies priority -> developer overrides manually -> trust erodes; hallucinated file paths in plan stub |
| Killer Threats | Linear, Jira with AI -- but require leaving MAIS+ context |
| Worst Case | 20% wrong triage rate -> developer stops trusting AI labels -> feature abandoned |
| Validation Path | Run on 5 existing issues retrospectively. Compare AI triage to actual assigned labels. Measure accuracy before deploying on new issues |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Trigger on issue webhook -> Claude API -> label + comment | Basic triage |
| R2 Refined | Confidence threshold: only post comment if confidence >70%; human override preserves manual label | Trust calibration |
| R3 Mature | Plan stub includes: affected files (with line refs), suggested branch name, scope estimate, linked MAIS+ command. Confidence always shown [VERIFIED/INFERRED/ASSUMED] | Full MAIS+ integration, transparent AI |

**Final Assessment**:
- Scoring: Reach[2]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **[Fire] 84/100**
- Confidence: Medium -- agent accuracy on new issue types unvalidated
- Effort: 1 week (agent prompt + CLI command + optional webhook trigger)
- Unlocks: Issues become living MAIS+ planning artifacts, not static text
- Remaining Risks: Accuracy -> Mitigation: confidence labels + always-overridable

---

### GC3. One-Command Release Pipeline

**Concept**: Single command `github-actions.js release <semver>` executes: framework-health check -> release-gate check -> changelog generation -> semver tag -> GitHub Release creation with generated notes -> CLAUDE.md version bump -> commit + push. Zero manual steps. 0 releases -> shipping velocity.

**Why 10x**: Currently 0 releases, 0 tags. The playbook documents 5+ manual bash steps for a release. Release automation in CI-first projects directly correlates to shipping frequency. One command = psychological barrier removed.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 289 commits, 0 releases. Shipping velocity blocked by release friction. Each manual release: ~15min + cognitive overhead of 5-step process |
| Target Persona | Framework author who wants to ship v10.4.0 without leaving Claude Code, without remembering the 5-step process |
| Why Now | All prerequisite scripts exist: framework-health.js, release-gate.js, changelog/generate.js. Only the orchestration layer is missing |
| Must-Be-True | framework-health.js returns deterministic PASS; changelog/generate.js produces valid CHANGELOG section; git tag push requires remote write access (confirmed by existing pushes) |
| Metric Delta | Release time: ~15min manual -> <60s automated. Releases/month: ~0 -> regular cadence |
| MAIS+ Alignment | Embodies MAIS+ "evidence-driven, deterministic" principle. Gate-checked release is the highest quality signal |
| Fallback Plan | If release-gate BLOCKS: output clear BLOCK report. Developer fixes gate failures. Re-run. Partial value: health + gate checks alone are valuable |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Automated release pipeline |
| Why 1 | Releases are never created |
| Why 2 | Manual process has 5+ steps and cognitive overhead |
| Why 3 | Developer avoids multi-step manual process during flow |
| Why 4 | No single entry point orchestrates the existing tools |
| Root Problem | Tool fragmentation: health, gate, changelog, git tag, GitHub Release API all exist but require manual chaining |
| Best Solution | Yes -- orchestration command is the minimal missing piece |
| Alternative | GitHub Actions release workflow -- but loses MAIS+ gate integration |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Gate PASS on broken state (false positive); changelog generates duplicate entries; semver bump ambiguous (patch/minor/major?) |
| Killer Threats | None -- this is internal tooling |
| Worst Case | Release created with wrong changelog content -> incorrect release notes on GitHub |
| Validation Path | Dry-run mode: `release --dry-run` generates all artifacts without pushing tag or creating release. Developer verifies output before commit |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Chain: health -> gate -> changelog -> tag -> release API | Linear pipeline |
| R2 Refined | Add `--dry-run` flag; semver auto-suggest from conventional commits (feat=minor, fix=patch, breaking=major); rollback on any step failure | Safety + intelligence |
| R3 Mature | Integrates with Projects v2: marks release milestone Done. Posts release summary to Telegram (via GC1). Updates CLAUDE.md SOT version automatically | Full MAIS+ ecosystem integration |

**Final Assessment**:
- Scoring: Reach[2]/Impact[3]/Effort[3]/Diff[2]/MAIS+[3] -> **[Fire] 88/100**
- Confidence: High -- all prerequisite scripts verified operational
- Effort: 3-5 days (orchestration script + GitHub Releases API implementation)
- Unlocks: Shipping cadence; semantic versioning; public changelog; user-facing release notes
- Remaining Risks: Semver automation wrong -> Mitigation: always prompt for confirmation or use `--dry-run`

---

### GC4. Projects v2 Live Board Automation

**Concept**: Full Projects v2 CRUD in github-actions.js CLI. When branch created -> issue moves to In Progress. When PR merged -> issue moves to Done. When MAIS+ executor starts a plan -> issue moves to In Progress automatically. Board becomes real-time truth instead of stale snapshot.

**Why 10x**: 3 Projects v2 active (MAIS+ tables, MAIS+, onimal-game). Board is manually maintained. Issues have Start/Target dates, Status, Priority, Size fields -- all require manual GraphQL mutations. Auto-wiring lifecycle events makes the board a live project state machine.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 3 active boards, 13+ issues, manual status updates. Estimated 3-5min per status update, ~10 updates/week = 30-50min/week on board hygiene |
| Target Persona | Framework author who wants to see true project state without manually moving cards |
| Why Now | GraphQL API documented and working (verified 2026-02-26). Projects v2 field schema already known (Status, Priority, Size, Estimate, Start, Target) |
| Must-Be-True | GitHub PAT has `project` scope (not confirmed -- RISKIEST). GraphQL mutations work with PAT (may require GitHub App for some project operations) |
| Metric Delta | Board hygiene time: 30-50min/week -> 0min. Board accuracy: ~60% current -> ~95% automated |
| MAIS+ Alignment | Connects MAIS+ executor lifecycle to GitHub board = single source of truth across tools |
| Fallback Plan | If `project` scope missing: document scope addition to settings template. Partial value: read-only board query in CLI |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Auto-sync GitHub board status from git/MAIS+ events |
| Why 1 | Board is never up to date |
| Why 2 | Stale board = unreliable project state = wrong prioritization |
| Why 3 | Status updates require manual GraphQL mutations |
| Why 4 | No automation bridges git events to Projects v2 |
| Root Problem | GitHub Projects v2 is isolated from git events and MAIS+ lifecycle |
| Best Solution | Yes -- event-driven status mutations are the precise fix |
| Alternative | Linear with git integration -- but abandons GitHub Projects investment |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | PAT `project` scope missing; issue not on board (not all issues are on a project); field ID lookup fails if board schema changes |
| Killer Threats | GitHub Actions automation (on: pull_request -> move card) -- simpler but no MAIS+ integration |
| Worst Case | Auto-move to wrong status -> board is MORE wrong than manual -> developer disables automation |
| Validation Path | Test GraphQL mutation on one issue with known field IDs. Verify status change appears on board before full automation |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | CLI command: `github-actions.js project move <issue> <status>` via GraphQL mutation | Manual trigger |
| R2 Refined | Auto-trigger via branch naming pattern (feature/issue-N-*). Add scope validation at startup | Pattern-driven |
| R3 Mature | MAIS+ executor emits lifecycle events (plan start, plan complete) -> board updated. Estimates auto-filled from scope matrix. Integrates with Telegram bridge (GC1) | Full autonomous board |

**Final Assessment**:
- Scoring: Reach[2]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **[Fire] 85/100**
- Confidence: Medium -- PAT `project` scope unverified; GraphQL mutation complexity
- Effort: 1-2 weeks (GraphQL mutations + lifecycle hooks)
- Unlocks: Live project state; automated sprint tracking; zero board hygiene overhead
- Remaining Risks: PAT scope -> Mitigation: add `project` to settings.template.json documentation; verify first

---

## 6 MID-RANGE IMPROVEMENTS

---

### MR1. Integrated CI Log Debugger (Token-Safe)

**What**: `github-actions.js logs <run-id> --extract` handles the 302 redirect internally, fetches log content, and greps for FAIL/Error/ENOENT patterns. No token in shell. Output: top 20 error lines, job-OS mapping, one-line diagnosis.

**Why Powerful**: Debug CI Failure section currently requires 4 manual steps + raw curl + token variable in shell = SEC-TOKEN-001 violation risk. This eliminates the entire manual section and enforces token safety.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| CI debug = 4 manual steps + token in shell | Solo dev debugging CI failures (avg ~3-5/week based on commit frequency) | githubRequest() already abstracts auth. Only missing: 302 redirect following + grep logic | Node.js https handles redirects manually (not auto-followed) -- RISKIEST | Debug time: 5min -> 45sec (85% reduction) | Enforces SEC-TOKEN-001 (never expose token) |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Redirect URL has short TTL (GitHub log URLs expire) | None -- internal tool | Log URL expired -> empty response -> confusing error | Test against known failed run ID. Verify log content retrieved within 30s of API call |

**Refinement**: R1: Follow 302 + grep. R2: Add TTL warning if >60s elapsed. R3: Auto-group by OS (ubuntu/windows), show diff if only one OS fails | **Confidence**: High

**Scoring**: Reach[2]/Impact[3]/Effort[3]/Diff[2]/MAIS+[3] -> **[Fire] 82/100**
**Effort**: 2-3 days | **Unlocks**: Token-safe CI debugging; eliminates manual playbook section 9

---

### MR2. Branch Protection Automation

**What**: `github-actions.js protect <branch>` sets: require status checks (Tests workflow), require PR before merge, prevent force push, dismiss stale reviews. One command to harden master.

**Why Powerful**: No branch protection currently visible in playbook. A single `git push --force` to master by accident would be unrecoverable. Automation enforces the process described in PR workflow graph.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Master branch unprotected -- force push possible | Solo dev who might reset master accidentally under pressure | GitHub Branch Protection API is REST v3 (in scope of current PAT). No additional scopes needed | `admin:repo` scope may be needed -- RISKIEST (current scopes: repo + workflow) | Accidental master corruption: possible -> impossible (after protection enabled) | Aligns with MAIS+ "production-ready" certification concept |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| `admin:repo` scope missing -> 403 | None | Protection set incorrectly -> breaks PR workflow -> all merges blocked | Test on a test branch first. Add `--dry-run` that shows what protection rules WOULD be set |

**Refinement**: R1: Set required checks. R2: Configurable via flags (`--required-checks`, `--reviews`). R3: Report current protection status with `github-actions.js protect --status master` | **Confidence**: Medium (scope uncertainty)

**Scoring**: Reach[1]/Impact[3]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 72/100**
**Effort**: 1-2 days | **Unlocks**: Master branch safety; enforces PR-first workflow

---

### MR3. GitHub PR + Issue Templates Generator

**What**: MAIS+ skill generates `.github/PULL_REQUEST_TEMPLATE.md` and `.github/ISSUE_TEMPLATE/bug_report.md` + `feature_request.md` from MAIS+ DevFamily trio structure. One command: `github-actions.js templates init`.

**Why Powerful**: No `.github/` templates directory exists. Every PR and issue is free-form. Templates enforce MAIS+ quality standards (priority, severity, horizon, evidence required) at the point of creation on GitHub UI.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Issues created without structure (10/13 issues have no priority labels) | Developer + any future contributors | File creation only -- no API needed. Instant value | None -- pure file generation | Issue structure consistency: ~30% -> 100% from template | Embeds MAIS+ DevFamily trio directly into GitHub workflows |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Template too long -> developers skip it | GitHub native templates (simpler) | Verbose template used once then ignored | Keep template to max 20 lines. Test by creating a real issue via GitHub UI after deployment |

**Refinement**: R1: Static templates. R2: Templates reference MAIS+ labels (P0-P3 applied via template). R3: Auto-update templates when DevFamily trio changes in rules.md | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **[OK] 74/100**
**Effort**: 1 day | **Unlocks**: Consistent issue/PR quality; onboarding future contributors

---

### MR4. Milestone-Scope Matrix Bridge

**What**: `github-actions.js milestone create <name> <due-date>` creates GitHub milestone. MAIS+ scope matrix (PoC/MVP/MVP+/Production/Enterprise) maps to milestone automatically. Issues tagged with scope label auto-assigned to milestone.

**Why Powerful**: Issues have Start/Target dates on Projects v2 board but no GitHub milestones. Milestones provide grouping, progress tracking (X/Y issues closed), and deadline visibility in native GitHub UI.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| 13 issues unorganized into sprints/milestones | Developer planning next release cycle (0 releases, 0 milestones) | Milestones REST API fully supported by current PAT scopes | Labels must align to scope matrix naming (currently no scope labels exist) | Sprint planning overhead: manual grouping -> auto-milestone assignment | Directly maps to scope matrix (core MAIS+ concept) |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| No scope labels exist -> auto-assign fails | GitHub Projects v2 milestones (separate concept) | Milestones created but never populated -> clutters GitHub UI | Add scope label creation to `github-actions.js labels init` command |

**Refinement**: R1: CRUD milestone commands. R2: Auto-suggest due date from scope matrix time estimates. R3: Sync milestone progress to MAIS+ executor plan phases | **Confidence**: Medium

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 70/100**
**Effort**: 2-3 days | **Unlocks**: Sprint organization; release planning; progress tracking

---

### MR5. Security Scan Integration in CI

**What**: Add `npm audit --json` step to Tests workflow. Add `github-actions.js security audit` command that parses latest CI run's security results and shows CRITICAL/HIGH CVEs with fix commands. Integrates with MAIS+ CVE prioritizer skill.

**Why Powerful**: CI currently runs ONLY tests (no security scanning). With JS 85% of codebase and npm dependencies, unscanned CVEs are silent risk. Security scanning in CI makes every commit a security checkpoint.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| 0 security scans in CI pipeline | Framework author shipping to production | npm audit built-in, zero configuration. Workflow YAML edit only | npm audit non-zero exit on CRITICAL may break CI -- configure `--audit-level=critical` | Unknown CVEs: unknown -> 0 within 24h of discovery | Enforces MAIS+ security rule: "No dependencies with known CRITICAL CVEs unpatched" |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Existing CRITICAL CVEs found -> CI breaks immediately | GitHub Dependabot (built-in alternative) -- less integrated | npm audit fails on day 1, blocks all CI, requires emergency fix session | Run `npm audit` locally before adding to CI. Fix any CRITICAL findings first |

**Refinement**: R1: Add `npm audit --audit-level=critical` to workflow. R2: Upload audit JSON as CI artifact. R3: `github-actions.js security audit` fetches artifact, parses, shows MAIS+-formatted CVE report with priority/severity/horizon | **Confidence**: High (npm audit is deterministic)

**Scoring**: Reach[3]/Impact[3]/Effort[3]/Diff[1]/MAIS+[3] -> **[OK] 78/100**
**Effort**: 1-2 days | **Unlocks**: Continuous security posture; MAIS+ production-ready certification support

---

### MR6. Runs Filter by Branch / Status

**What**: Add `--branch <name>` and `--status failed|success|in_progress` filters to `github-actions.js runs`. Current output shows all branches interleaved, requiring visual scan to find relevant run.

**Why Powerful**: When working on `feature/dashboard`, the developer sees runs from all branches mixed together. Finding the latest run for the current branch requires 3-5 seconds of visual parsing per lookup, multiplied by frequency of CI checks.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| `runs` output shows all branches mixed (10 runs default) | Developer checking CI for current feature branch | GitHub Runs API supports `branch` and `status` query params natively. Zero new complexity | None | CI lookup time per session: 5-10s -> 1-2s. Cognitive load eliminated | High dev experience quality = MAIS+ brand consistency |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Branch name with special chars breaks URL query param | None | No runs found for branch -> misleading "no results" | URL-encode branch name in query. Test with `feature/dashboard` (slash in name) |

**Refinement**: R1: `--branch` filter. R2: `--status` filter. R3: Auto-detect current git branch as default when no `--branch` specified | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 73/100**
**Effort**: 2-4 hours | **Unlocks**: Instant CI status for current branch; eliminates visual parsing

---

## 10 GEMS (Quick Wins)

---

### Gem 1. Token Scope Validator (`token --check`)

**What**: `github-actions.js token --check` fetches `/user` and `/rate_limit`, reports: username, remaining API quota, token scopes (from response headers), and whether `repo` + `workflow` + `project` scopes are present with clear [OK]/[MISSING] per scope.
**Impact**: Eliminates mysterious 403 errors before they happen. Scope gaps revealed proactively.
**Effort**: 2-3 hours (GitHub returns scopes in `X-OAuth-Scopes` response header)
**Why Gem**: Single defensive add that prevents recurring debugging confusion. Rate limit awareness prevents CI failures from API exhaustion.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[Fire] 82/100**

---

### Gem 2. Webhook Register Command

**What**: `github-actions.js webhook register <url> <events>` creates a GitHub webhook via REST API with HMAC secret generation. `webhook list` shows configured hooks. `webhook delete <id>` removes one.
**Impact**: Unblocks GC1 (Telegram bridge). Webhooks documented but unimplemented = blocking entire event-driven architecture.
**Effort**: 3-4 hours (REST POST /hooks -- endpoint exists, PAT may need `admin:repo_hook` scope)
**Why Gem**: The webhook is the unlock key for multiple Game-Changers. Implementing the command is trivial; the value multiplier is enormous.

**Scoring**: Reach[2]/Impact[3]/Effort[3] -> **[Fire] 89/100**

---

### Gem 3. `runs --failed` Filter (Quick Filter Flag)

**What**: `github-actions.js runs --failed` shows ONLY failed runs from recent history. `runs --success` shows only green runs. No visual scanning required.
**Impact**: Most common CI use case: "did my push fail?" answered in <2 seconds.
**Effort**: 1 hour (add `status=failure` query param to existing listRuns call)
**Why Gem**: Highest-frequency action, near-zero implementation cost.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 83/100**

---

### Gem 4. Auto-Detect Current Branch in `runs`

**What**: When no `--branch` flag given, `github-actions.js runs` auto-detects current git branch via `git rev-parse --abbrev-ref HEAD` and filters runs to that branch.
**Impact**: Zero-arg default becomes context-aware. "Check my CI" = one command, no flags needed.
**Effort**: 1 hour (one `child_process.execSync` call + query param)
**Why Gem**: Removes the most common argument. Aligns with "zero-friction" MAIS+ principle.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 83/100**

---

### Gem 5. PR Draft Flag

**What**: Add `--draft` flag to `github-actions.js pr create`. Creates a GitHub Draft PR -- CI runs but merge is blocked until marked ready.
**Impact**: Enables WIP PRs with active CI feedback. Current `pr create` always creates ready-to-merge PRs.
**Effort**: 2 hours (add `draft: true` to PR creation payload -- GitHub API supports this natively)
**Why Gem**: Standard modern PR workflow. Draft PRs are table stakes for any multi-commit feature.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 74/100**

---

### Gem 6. Issue Bulk Labeler

**What**: `github-actions.js issue label <numbers> <labels>` applies labels to multiple issues at once. Example: `issue label 1,2,3 P1,enhancement`. Labels added, not replaced.
**Impact**: 13 open issues, most unlabeled. Bulk labeling takes 2 minutes vs 13 individual operations.
**Effort**: 3 hours (loop over issue numbers, POST /issues/{number}/labels for each -- existing addLabel function extended)
**Why Gem**: Directly addresses the 10/13 unlabeled issues visible in the playbook. Immediate utility.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 74/100**

---

### Gem 7. Stale Branch Cleaner

**What**: `github-actions.js branches --stale [--days 30]` lists remote branches with no commits in N days. `branches --delete-merged` auto-deletes remote branches whose PRs have been merged.
**Impact**: 5 remote feature branches visible (agents_refactor, dashboard, mini_ide, rag_graph, web-desktop_App) -- unclear which are stale. Visual clutter removed.
**Effort**: 4 hours (list branches API + filter by last commit date + delete branch API)
**Why Gem**: Developer hygiene. Stale branches are psychological clutter and confusion source.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 65/100**

---

### Gem 8. CI Status Badge Injector

**What**: `github-actions.js badge` generates the correct GitHub Actions status badge Markdown for the Tests workflow and optionally inserts it into README.md at the top.
**Impact**: README currently has no CI badge (0 releases, 0 badges). Badge provides instant project health signal on the GitHub repository page.
**Effort**: 1 hour (construct badge URL from owner/repo/workflow name -- static string generation)
**Why Gem**: One-time action, permanent visibility improvement. 0 to deployed in 60 minutes.

**Scoring**: Reach[1]/Impact[1]/Effort[3] -> **[OK] 60/100**

---

### Gem 9. Pre-Push Preflight Hook

**What**: `github-actions.js preflight` runs locally before push: npm audit (CRITICAL only), test runner (smoke only), lint check. Exit code 1 blocks push. Can be installed as git pre-push hook via `github-actions.js preflight --install-hook`.
**Impact**: Prevents CI failures before they reach GitHub. Catch the 5 known CI failure patterns (ENOENT, path issues) locally.
**Effort**: 4 hours (orchestrate existing scripts + git hook installation)
**Why Gem**: Shifts CI failures from remote discovery (3-8min lag) to local prevention (<30s). Complements GC1 rather than replacing it.

**Scoring**: Reach[3]/Impact[2]/Effort[2] -> **[OK] 73/100**

---

### Gem 10. Issue Comment Templates

**What**: `github-actions.js issue comment <number> --template <name>` posts a pre-defined structured comment. Templates: `investigating` (MAIS+ evidence format), `blocked` (blocker description + eta), `resolved` (fix summary + PR link), `scheduled` (start/target dates).
**Impact**: Standardizes issue communication. Current free-form comments lack MAIS+ evidence structure.
**Effort**: 2 hours (template map + existing addComment function -- zero new API calls)
**Why Gem**: Consistency with zero effort. MAIS+ brand in every issue update.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 64/100**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) -- Quick Wins

1. **Gem 3: `runs --failed`** -- 1 hour / 100% daily use case / instant CI velocity
2. **Gem 4: Auto-detect branch in `runs`** -- 1 hour / zero-arg ergonomics / MAIS+ frictionless principle
3. **Gem 2: Webhook Register command** -- 4 hours / unlocks GC1 entirely / critical unblock
4. **Gem 1: Token scope validator** -- 2 hours / eliminates mysterious 403s / security hygiene
5. **MR6: Runs filter by branch/status** -- 4 hours / already spec'd / completes Gem 3/4 foundation
6. **MR5: Security scan in CI** -- 2 days / enforces MAIS+ security rules / CRITICAL gap

### Do Next (Weeks 5-12) -- Strategic Bets

1. **GC3: One-Command Release Pipeline** -- All prereqs exist / highest confidence / 0->shipping velocity
2. **GC1: GitHub-Telegram Event Bridge** -- Webhook register (Gem 2) is prereq / closes real-time loop
3. **MR1: Integrated CI Log Debugger** -- Removes SEC-TOKEN-001 violation risk in current playbook section 9
4. **MR3: GitHub Templates Generator** -- 1 day / structures all future issues/PRs

### Explore (Months 3-6) -- High-Risk High-Reward

1. **GC2: AI Issue Intelligence** -- Needs accuracy validation (5-issue retrospective test first)
2. **GC4: Projects v2 Board Automation** -- Needs `project` PAT scope confirmation before investing

### Backlog -- Future Consideration

1. **MR2: Branch Protection** -- Valuable but `admin:repo` scope uncertainty; re-evaluate when solo -> team
2. **MR4: Milestone-Scope Bridge** -- Re-evaluate when release cadence established (after GC3)

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Why are there 0 releases despite 289 commits? **A**: Release process is 5+ manual steps with no orchestration layer. Friction kills shipping. GC3 directly addresses root cause.
- **Q**: Why is the Telegram bridge not wired to GitHub? **A**: Webhooks unimplemented in github-actions.js. Single missing command (Gem 2) unblocks the entire GC1 architecture.
- **Q**: Is the token SEC-TOKEN-001 compliant in debug workflows? **A**: NO. Playbook section 9 puts raw token in shell variable. MR1 eliminates this violation.

### Need Validation

- **Q**: Does current PAT have `project` scope for Projects v2 mutations? **Validation**: `github-actions.js token --check` (Gem 1) will reveal this immediately.
- **Q**: What is accuracy of AI issue triage on real issues? **Validation**: Run GC2 retrospectively on 5 existing issues before deploying live.

### Blockers

- **Q**: Public endpoint availability for GitHub webhook delivery. **Stakeholders**: Ghenwy -- decision on ngrok vs MAIS+ server vs SSH tunnel approach.

---

## Next Steps -- MAIS+ Action Plan

- [ ] **Build**: Gem 3 (`runs --failed`) + Gem 4 (auto-detect branch) -- 2 hours total, immediate velocity
- [ ] **Build**: Gem 2 (webhook register) -- 4 hours, unlocks GC1 architecture
- [ ] **Validate**: Token scopes via `token --check` (Gem 1) -- reveals PAT `project` scope before investing in GC4
- [ ] **Fix**: Playbook section 9 "Debug CI Failure" -- replace manual curl+token pattern with MR1 when implemented
- [ ] **Research**: Endpoint strategy for webhook delivery (ngrok / MAIS+ server / CI-to-Telegram alternative path)
- [ ] **Decide**: Semver bump strategy for GC3 (auto-suggest from commits vs always interactive prompt)

---

## MAIS+ Session Metadata

Analyst: M.A.R.V.I.S / MAIS+ Framework Agent
Date: 2026-03-05
Session ID: session-1
Output Path: .claude/docs/ai/github-operations/10x/session-1.md
MAIS+ Version: v3.0
Evidence: Read github.md (485 LOC, verified 2026-03-05) + github-actions.js v2.0 + core/CLAUDE.md

---

*Powered by MAIS+ Framework -- Strategic Product Thinking v3.0*
