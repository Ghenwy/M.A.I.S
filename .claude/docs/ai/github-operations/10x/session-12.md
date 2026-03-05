# 10x Analysis: GitHub Operations (Playbook + github-actions.js)
**MAIS+ Framework Strategic Product Thinking**
Session 12 | Date: 2026-03-05 | Analyst: M.A.R.V.I.S / MAIS+ Agent

> Session 1 covered: Telegram bridge, AI issue triage, Release pipeline, Projects v2 board, CI log debugger, Branch protection, Templates, Milestone bridge, Security scan, Runs filter + 10 CLI gems.
> Session 12 explores entirely new angles: platform identity, AI code review, codebase intelligence, narrative memory, and execution quality.

---

## MAIS+ Context Analysis

### Codebase Deep Dive (Session 12 Lens)

| Dimension | Finding |
|-----------|---------|
| Auth Architecture | PAT (Personal Access Token) in settings.local.json. Rate limit: 5000 req/hr shared with GitHub user account. No webhook secret per-repo. Expiry risk unmanaged. |
| CI Quality | 1 workflow, 2-OS matrix. Runs ~every push. No caching (npm install every run). No parallelism beyond OS matrix. No timing benchmarks tracked. |
| Code Review | Zero automated review. PRs merged without MAIS+ CleanCode gate validation (CCN, LOC, nesting, security rules). |
| Commit History | 289 commits, 1 contributor, ~23 days history. Conventional commits in use. No machine-readable commit metadata. Institutional knowledge locked in git log. |
| GitHub Search | API endpoint unused. Codebase search requires local filesystem (Grep/Glob). No remote cross-session search capability. |
| Debt Visibility | No churn analysis. No file-age map. No "which files change most together" (coupling). Technical debt invisible. |

### User Understanding

| Dimension | Insight |
|-----------|---------|
| Real Personas | Solo AI-framework developer operating 34 agents, 38 skills, 12 commands. Cognitive load is high -- any intelligence that reduces "what to do next" friction is massively valuable |
| Jobs To Be Done | Ship quality code, know it works, understand what was built, keep the system coherent across sessions |
| Pain Points | No AI code review before merge; PAT expiry risk is silent; no visibility into CI performance trends; institutional knowledge (why was this decision made?) lives only in commit messages; no cross-session codebase search |
| Latent Needs | "Was the code I just wrote MAIS+ quality?" (before merge). "What has changed in the last week?" (project pulse). "Why was this file changed so many times?" (churn signal). |

### Market Position

| Aspect | Analysis |
|--------|---------|
| Competitors | GitHub Copilot (PR review), CodeClimate (quality), GitGuardian (secrets), Sentry (errors) -- all external services requiring additional accounts |
| MAIS+ Differentiators | Deep MAIS+ rule integration (CleanCode gates, security rules, DevFamily trio); zero external service dependency; operates within existing Claude Code session |
| Emerging Trends | AI-native code review (2025-2026 wave); GitHub App over PAT (GitHub deprecating some PAT capabilities); codebase-as-knowledge-graph |

### MAIS+ Strategic Lens

| Lens | Insight |
|------|---------|
| Value Prop | MAIS+ knows the rules (CleanCode, security, frontend, backend). Applying those rules automatically at PR time closes the quality loop. |
| Moat | No external tool knows MAIS+ rules. The integration is unique and uncopyable without the full MAIS+ framework. |
| Next Level | From "GitHub CLI helper" to "AI quality guardian that enforces MAIS+ standards on every commit" |

---

## Current Value Assessment

Core Problem Solved: Authenticated GitHub CRUD operations from Claude Code context.
Who Uses It: Solo developer managing MAIS+ framework lifecycle.
Current Limitations: PAT auth fragility; zero automated code review; no codebase intelligence; no CI performance tracking; institutional knowledge (commit rationale) inaccessible in structured form.
MAIS+ Value Prop: Integrates GitHub ops with MAIS+ skill/agent system. Session 12 target: make MAIS+ the quality enforcement layer on top of GitHub.

---

## 4 GAME-CHANGERS (Massive Opportunities)

---

### GC1. GitHub App Migration (PAT -> App Installation Identity)

**Concept**: Replace the Personal Access Token with a GitHub App installation. MAIS+ registers as a GitHub App (private, installed on M.A.I.S repo only). Authentication switches from `token <PAT>` to JWT-signed installation tokens. Higher rate limits, fine-grained permissions, no expiry, per-repo webhook secret, app-level identity in GitHub audit logs.

**Why 10x**: The PAT is a single point of failure. One expiry, one scope change, one accidental exposure = full GitHub access broken. A GitHub App installation token is self-refreshing (1hr TTL, auto-renewed), scoped exactly to the permissions needed, and creates a named app identity ("MAIS+ Framework") visible in GitHub audit logs. This is the infrastructure shift that makes all other GitHub integrations production-safe.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | PAT: one credential for all access, silent expiry risk, no per-repo webhook secret, shared rate limit with user account (5000/hr). Framework has 289 commits -- one auth failure mid-session blocks all GitHub ops |
| Target Persona | Solo developer running MAIS+ autonomously where human is not watching every CLI call |
| Why Now | GitHub announced enhanced fine-grained PAT requirements for organizations (2025). GitHub Apps are the recommended migration path. App API is stable and well-documented. |
| Must-Be-True | Developer can register a GitHub App on their account (free, no org required); private key stored in settings.local.json (gitignored); `github-actions.js` refactors auth layer -- RISKIEST (breaking change to current consumers) |
| Metric Delta | Auth failure risk: silently possible today -> proactively refreshed (0 unexpected auth failures). Rate limit: 5000/hr (shared) -> 5000/hr (dedicated installation) |
| MAIS+ Alignment | Aligns with SEC-TOKEN-001 (never expose token). Installation tokens auto-expire -- nothing to accidentally log. MAIS+ becomes a named actor in GitHub audit trail. |
| Fallback Plan | PAT as fallback: if App registration fails, settings.local.json PAT still works. Migration is additive, not destructive. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Use GitHub App instead of PAT |
| Why 1 | PATs are fragile (expiry, scope drift, exposure risk) |
| Why 2 | Auth fragility threatens all automated GitHub ops |
| Why 3 | PAT is a user credential -- not designed for automated systems |
| Why 4 | GitHub's auth model distinguishes user vs app for exactly this reason |
| Root Problem | MAIS+ is an automated system using user credentials -- a category mismatch |
| Best Solution | Yes -- GitHub App is the designed solution for automated system auth |
| Alternative | Fine-grained PAT (GitHub 2024 feature) -- easier to implement, similar scope control, still expires |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Private key file missing/corrupted -> auth fails; JWT generation library dependency needed (currently pure Node.js, no jwt module); App registration requires GitHub account access |
| Killer Threats | None -- this is an internal auth infrastructure improvement |
| Worst Case | App registration UI confuses developer -> wrong permissions set -> 403 on all calls -> regression to PAT |
| Validation Path | Register App with minimal scope (contents: read) -> test one API call -> expand scopes incrementally. Total setup: 2-3 hours with docs |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Replace PAT auth with GitHub App JWT + installation token | Breaking change to getToken() |
| R2 Refined | Dual-mode: App if private key present, PAT fallback if not. Migration guide in playbook. Token refresh cached with 55-min TTL | Non-breaking, gradual migration |
| R3 Mature | `github-actions.js app setup` wizard: guides through App registration, stores private key to settings.local.json, verifies permissions, confirms rate limit increase. Self-documenting migration. | Developer-friendly, zero-friction upgrade |

**Final Assessment**:
- Scoring: Reach[2]/Impact[3]/Effort[1]/Diff[2]/MAIS+[3] -> **[OK] 76/100**
- Confidence: Medium -- JWT generation adds a dependency; App registration UI has learning curve
- Effort: 1 week (auth refactor + App setup wizard + playbook update)
- Unlocks: Production-safe auth; named app identity in audit logs; self-refreshing tokens; webhook secrets per-repo
- Remaining Risks: JWT dependency -> Mitigation: use Node.js native `crypto` module for RS256 signing (no external dep needed)

---

### GC2. AI PR Code Review Bot (MAIS+ Quality Guardian)

**Concept**: When a PR is created or updated, trigger a MAIS+ agent (mais_analyst_debug) to fetch the diff via GitHub API, analyze it against MAIS+ CleanCode gates (CCN, LOC, nesting, security rules, frontend/backend rules), and post a structured review comment on the PR. The comment uses MAIS+ DevFamily trio (priority/severity/horizon) for each finding. Developers get MAIS+ quality enforcement before merge -- not after.

**Why 10x**: Currently 0 automated code review. Merge happens with no quality gate beyond CI tests (which test behavior, not code quality). CCN violations, eval() usage, innerHTML= assignments, missing error handling -- all invisible until `mais_analyst_debug` is manually invoked. Automating review at PR time catches issues when fixing is cheapest (before merge, not after).

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0 automated code review in 289 commits. MAIS+ has 15+ rules (CleanCode gates, security, frontend, backend) that are manually applied. Estimated 5-10 violations introduced per week undetected until manual audit |
| Target Persona | Developer merging code after 2h sessions, trusting tests but not actively checking CCN/LOC/nesting per-function |
| Why Now | mais_analyst_debug already exists and proven. GitHub PR diff API is REST v3 (no new auth). The only missing piece: trigger + comment posting |
| Must-Be-True | PR webhook delivery (requires GC1 from session 1 OR CLI trigger); diff is parseable for analysis (GitHub unified diff format); Claude API call from within github-actions.js (adds Anthropic SDK dependency) -- RISKIEST |
| Metric Delta | Code quality violations reaching master: unknown quantity -> 0 CRITICAL/HIGH (blocked by review). MAIS+ compliance: ~60% estimated -> 95%+ with automated gate |
| MAIS+ Alignment | Core MAIS+ mission: AI-first quality enforcement. This IS the MAIS+ quality loop closing on itself. |
| Fallback Plan | If webhook unavailable: `github-actions.js pr review <number>` CLI command. Manual trigger, same analysis. Still eliminates manual analyst invocation overhead. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | AI reviews PRs against MAIS+ rules |
| Why 1 | Code quality violations enter master undetected |
| Why 2 | Fixing violations after merge costs 3-5x more than before merge |
| Why 3 | No automated quality gate exists at merge point |
| Why 4 | Tests check behavior; no tool checks MAIS+ structural rules |
| Root Problem | MAIS+ has excellent rules but zero enforcement at the moment of code integration |
| Best Solution | Yes -- PR is the exact enforcement point. Review before merge is the canonical software quality pattern |
| Alternative | Pre-commit hook (but only local, not enforced remotely) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | False positive rate too high -> developer ignores all comments -> review fatigue; Claude API adds latency (5-15s) -> acceptable for PR events; diff too large for analysis window |
| Killer Threats | GitHub Copilot PR review (built-in); CodeRabbit, Qodo (AI review services) -- but none know MAIS+ rules |
| Worst Case | Bot posts 20 findings on first PR -> developer overwhelmed -> disables it. |
| Validation Path | Run retrospectively on last 5 merged PRs. Count findings. Assess precision (are findings real?). Calibrate before enabling live. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Fetch diff -> Claude API analysis -> post findings as PR comment | No filtering |
| R2 Refined | Show max 5 findings per PR (P0-P1 only). Show P2-P3 as collapsible summary. Confidence threshold: only post [VERIFIED] findings. | Prevent review fatigue |
| R3 Mature | Separate comment per file-section with inline line references. Summary comment: N findings (X CRITICAL, Y HIGH, Z MEDIUM). Auto-request-changes if CRITICAL found. Auto-approve if 0 CRITICAL/HIGH. | Native GitHub review UX, not just comment |

**Final Assessment**:
- Scoring: Reach[3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **[Fire] 86/100**
- Confidence: Medium -- false positive rate unvalidated; Anthropic SDK dependency to add
- Effort: 1-2 weeks (diff fetching + Claude API integration + PR review posting + calibration)
- Unlocks: Continuous MAIS+ quality enforcement; zero manual audit cost for standard PRs; MAIS+ as the quality layer, not just the build tool
- Remaining Risks: Review fatigue -> Mitigation: max 5 findings, P0/P1 only, built-in snooze ("# mais-ignore")

---

### GC3. Codebase Intelligence Graph (Churn + Coupling + Debt Map)

**Concept**: Use GitHub Commits API + Blame API to build a living technical debt map: file churn (most frequently changed), coupling (files always changed together), code age (oldest untouched files), and single-contributor risk (files only one person understands). Output: MAIS+ Debt Map JSON + human-readable report. Run on-demand or weekly via CI.

**Why 10x**: Every refactoring decision today is made by intuition. "This file seems messy" -- but which files are the actual drag on velocity? Churn analysis from 289 commits reveals which files change most (highest refactoring ROI), which files always change together (hidden coupling = architectural risk), and which files haven't been touched in weeks (stable or forgotten?). This converts 289 commits from audit log to strategic intelligence.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 289 commits, 0 churn analysis. Developer chooses refactoring targets by intuition. Coupling between files invisible until a change breaks something unexpected. Estimated 1-2h/week lost to refactoring wrong targets. |
| Target Persona | Framework author planning MAIS+ v11.0 refactoring sprint -- wants to know WHERE to invest, not just what feels messy |
| Why Now | 289 commits = statistically significant churn signal. GitHub Commits API supports filtering by path + date range. No new auth needed. |
| Must-Be-True | GitHub API rate limits allow bulk commit history fetch (289 commits = ~3-6 paginated requests); analysis script can process commit data locally (no external service); results are actionable (specific file names + metrics) |
| Metric Delta | Refactoring target accuracy: intuition-based -> data-driven (churn rank). Unexpected breakage from coupling: undetected -> visible before change |
| MAIS+ Alignment | Evidence-first principle: "Every claim needs command + output". Debt map provides the evidence for refactoring decisions. |
| Fallback Plan | If GitHub API too slow: run on local git log (100% offline, no API). Same analysis, same value. Git log is always available. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Build technical debt map from commit history |
| Why 1 | Need to prioritize refactoring targets objectively |
| Why 2 | Wrong refactoring wastes time; right refactoring compounds velocity |
| Why 3 | File quality is invisible without historical change data |
| Why 4 | No tool connects git history to MAIS+ planning decisions |
| Root Problem | Planning is disconnected from evidence. MAIS+ demands evidence-first decisions but has no evidence source for architectural choices |
| Best Solution | Yes -- commit history is the ground truth of where complexity lives |
| Alternative | Static analysis (CCN, LOC) -- complementary, not exclusive. Combine both. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Churn metric misleads: high-churn file may be config (expected to change) vs implementation (alarming); coupling false positives (changelog + CLAUDE.md always change together -- noise) |
| Killer Threats | CodeClimate, SonarQube -- but require external account and don't know MAIS+ context |
| Worst Case | Debt map says "refactor X" -> developer refactors -> was already planned for deletion -> wasted effort |
| Validation Path | Run analysis on local git log first. Manually inspect top-5 churn files. Assess whether findings match intuition. If yes, trust the data. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Count commits per file -> sort descending -> output top-20 churn list | Basic churn |
| R2 Refined | Exclude known-noise files (CHANGELOG.md, *.json metrics, *.toon). Add coupling: files co-changed in same commit. Add age: days since last commit. | Signal-to-noise improvement |
| R3 Mature | MAIS+ Debt Score per file: weighted(churn * 0.4 + coupling * 0.3 + size * 0.2 + age_inverse * 0.1). Output: JSON + Markdown report. Integrate with framework-health.js as `--check debt` gate. | Actionable prioritized debt backlog |

**Final Assessment**:
- Scoring: Reach[2]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> **[Fire] 80/100**
- Confidence: High -- git log always available as fallback; analysis is pure computation
- Effort: 1 week (commit fetcher + coupling analyzer + scoring + report generator)
- Unlocks: Evidence-based refactoring; architectural risk visibility; planning data for MAIS+ scope matrix
- Remaining Risks: Churn noise -> Mitigation: exclusion list in config; first-run calibration step

---

### GC4. Commit Narrative Intelligence (Institutional Memory Engine)

**Concept**: Process all 289 commits (conventional commit messages) through a MAIS+ agent to generate: (1) architectural decision log (which ADRs are implicit in commit history), (2) weekly project pulse (what changed this week and why), (3) "why was this built" explanations for any file on demand (`github-actions.js explain <file>`). Converts git history from audit log to searchable institutional knowledge.

**Why 10x**: The MAIS+ framework is complex (34 agents, 38 skills, 12 commands). After sessions, the developer loses context about WHY specific decisions were made. CLAUDE.md explains WHAT exists but not the evolution story. 289 commits contain the full decision history -- just unstructured. A narrative engine makes that history queryable: "Why does `cascade-cache.json` exist?", "What problem did `shared/` utilities solve?", "What was the scope of the Dashboard feature branch?"

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 289 commits, 23 days, 0 structured narrative. Context loss between sessions estimated at 10-15 min of re-orientation. With frequent sessions = 1-2h/week lost to re-establishing context |
| Target Persona | Developer starting a new session after 2-day break, wanting to understand what changed and why without reading 50 git log entries |
| Why Now | Conventional commits already in use -- structured input for AI parsing. Claude API proven for analysis. 289 commits is the right size: enough history, not overwhelming. |
| Must-Be-True | Commit messages are consistent enough for AI parsing (conventional commits enforced); GitHub Commits API returns full message bodies; Claude API can process 289 commits in batches |
| Metric Delta | Session re-orientation time: 10-15min -> 2-3min (80% reduction). ADR documentation: 0 formal ADRs -> implicit ADRs extracted from commits automatically |
| MAIS+ Alignment | Memory system (agentMemory, frameworkMemory, maisMemory) is the MAIS+ institutional memory layer. Commit narrative feeds directly into frameworkMemory as K-XXXXXX knowledge entries. |
| Fallback Plan | If Claude API unavailable: pure text summarization from commit messages (no AI, just structured aggregation by scope/type). Still 70% of the value. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | AI extracts institutional knowledge from commit history |
| Why 1 | Context loss between sessions costs orientation time |
| Why 2 | Framework complexity requires narrative to navigate |
| Why 3 | Commit history contains all decisions but is unstructured |
| Why 4 | No tool connects git history to MAIS+ Memory system |
| Root Problem | MAIS+ has a Memory system (3-tier) but it requires manual writing. Git history is automatic memory that goes unread. |
| Best Solution | Yes -- bridge git history to Memory system is the exact right connection |
| Alternative | Manual ADR writing (documentation.md rule) -- but never happens in practice. Automation is the only path to compliance. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | AI hallucinating "why" from commit messages (AI infers intent incorrectly); commit messages too terse for meaningful narrative (single-word commits) |
| Killer Threats | GitHub Copilot workspace understanding; git-blame.ai tools -- but none write to MAIS+ Memory format |
| Worst Case | Generated narrative contains fabricated architectural decisions -> developer trusts them -> wrong direction taken |
| Validation Path | Generate narrative for last 30 commits. Developer reads and annotates: accurate / inaccurate / misleading. Calibrate before trusting output. Mark all AI output [INFERRED] not [VERIFIED]. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Fetch all commits -> Claude API batch processing -> output narrative document | Unfiltered, unvalidated |
| R2 Refined | Mark all inferences [INFERRED]. Separate: facts (commit exists, file changed) vs interpretation (why it was done). Human-review checkpoint before Memory write. | Trust calibration |
| R3 Mature | Weekly pulse auto-generated: "This week: 12 commits across 3 features. Key decisions: [list]. Open questions: [list]". Written to frameworkMemory.json as K-XXXXXX entries. `explain <file>` fetches file-specific narrative on demand. | Integrated into MAIS+ Memory loop |

**Final Assessment**:
- Scoring: Reach[2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **[OK] 79/100**
- Confidence: Low-Medium -- AI accuracy on commit narrative unvalidated; hallucination risk is real
- Effort: 1-2 weeks (commit fetcher + batch AI processing + Memory writer integration)
- Unlocks: Zero-friction session re-orientation; automatic ADR extraction; MAIS+ Memory populated from real history
- Remaining Risks: Hallucination -> Mitigation: [INFERRED] labels mandatory; human review gate before Memory write; never [VERIFIED] without evidence

---

## 6 MID-RANGE IMPROVEMENTS

---

### MR1. PR Diff AI Summary (Pre-Merge Intelligence)

**What**: `github-actions.js pr summary <number>` fetches PR diff, sends to MAIS+ agent, returns: changed components, risk level (LOW/MEDIUM/HIGH based on files touched), test coverage assessment, one-line merge recommendation.

**Why Powerful**: PR merge decision currently requires opening GitHub UI, reading diff manually. AI summary in 10 seconds from CLI eliminates context switch. Risk signal prevents merging untested changes.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| PR merge is a blind decision without quick risk signal | Developer merging after coding session without reviewing full diff | PR diff API already in use (mergePR function). Only AI processing step missing | Claude API call from CLI (Anthropic SDK dependency) -- same risk as GC2 | Merge decision time: 3-5min manual diff read -> 30s AI summary | Evidence-first: summary IS the evidence for merge decision |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| AI summary misses critical change -> false LOW risk -> bad merge | GitHub Copilot PR summary (built-in) -- but CLI-only preferred | Wrong risk assessment -> developer trusts it -> production issue | Run on 5 historical PRs. Compare AI risk to actual impact. Calibrate risk model. |

**Refinement**: R1: Text summary. R2: Risk score (LOW/MEDIUM/HIGH) + affected file list. R3: Test coverage gap detection (files changed without corresponding test file change) | **Confidence**: Medium

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 72/100**
**Effort**: 3-4 days | **Unlocks**: Evidence-based merge decisions; test coverage awareness at merge point

---

### MR2. Commit Quality Gate

**What**: `github-actions.js commit-gate` validates a commit before push: conventional commit format check, no secrets in diff (SEC-TOKEN-001 pattern scan), no temp files in root (`.claude/Framework/temp/` rule), no files >1MB binary. Exit 0 = pass, exit 1 = block with specific violations.

**Why Powerful**: Currently enforced only by developer discipline. Commit quality degrades under time pressure. Automated gate at commit time (not CI time) catches violations in <1s locally, before any GitHub round-trip.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Rule violations committed and discovered only in CI (2-5min lag) or manual audit | Developer under deadline pressure who skips mental checklist | All rules already in `.claude/rules/`. Only enforcement automation is missing | `git diff --staged` accessible from Node.js; pattern matching sufficient for secrets scan (no false negatives on patterns like `ghp_`, `sk-ant-`, `xoxb-`) | Violations reaching CI: unknown -> 0. Fix cost: post-CI (5-10min) -> pre-commit (<30s) | Directly enforces MAIS+ rules (auto-commit-rules.md, security.md) |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| False positive on secrets pattern -> legitimate string blocked | Pre-commit hooks (git) -- complement, not replace | Over-sensitive gate -> developer uses --no-verify -> bypasses everything | Test patterns against known false positives. Exclude test fixture files from secrets scan. |

**Refinement**: R1: Conventional commit format check. R2: Add secrets pattern scan + temp file check. R3: Install as git pre-commit hook via `--install-hook`. Returns MAIS+-formatted violation report. | **Confidence**: High

**Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> **[Fire] 84/100**
**Effort**: 2-3 days | **Unlocks**: Zero violations reaching GitHub; local enforcement of all MAIS+ commit rules

---

### MR3. Repository Health Score (One-Command Diagnostic)

**What**: `github-actions.js health` computes and displays a single repository health report: open issues count + age, PR merge rate, CI success rate (last 30 days), stale branches, missing label coverage, documentation freshness. Output: Health Score 0-100 with OK/WARN/FAIL per dimension.

**Why Powerful**: Framework health is checked for MAIS+ internal state (framework-health.js) but never for GitHub repository state. A single command that answers "is my GitHub repo healthy?" without opening the browser.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Repository health is invisible. 13 open issues, 0 releases, 5 stale branches -- no single view | Developer wanting pre-release readiness check at GitHub layer | All data sources already implemented (issues, runs, branches APIs). Only aggregation layer missing | GitHub API rate limit supports ~10 calls for one health check | Health assessment time: 5min manual browsing -> 10s automated | Mirrors framework-health.js pattern (which developer already uses) |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Score gaming (closing issues before health check to inflate score) | GitHub Insights (built-in) -- broader but not CLI | Score misleads about true health -> false confidence before release | Cross-validate score against manual inspection on first 3 runs |

**Refinement**: R1: Data collection + display. R2: Score algorithm with weights. R3: Integrate as pre-release gate: `github-actions.js health --gate` blocks release if score <70. | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 72/100**
**Effort**: 2-3 days | **Unlocks**: Single-command repo health visibility; pre-release gate at GitHub layer

---

### MR4. GraphQL Batch Operations (N->1 Request Optimization)

**What**: Replace sequential REST calls in common operations with single GraphQL queries. Specifically: `github-actions.js issues` currently fetches list only. GraphQL version fetches list + labels + milestone + project status in one request. Reduces API calls 3-5x for dashboard-style views.

**Why Powerful**: Rate limit is 5000 req/hr. Every `runs + issues + prs` view = 3+ REST calls. At high frequency (executor polling), rate limit becomes a real ceiling. GraphQL eliminates the multiplier. Projects v2 already requires GraphQL -- consolidating to GraphQL reduces auth surface.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Multi-entity views require N REST calls. At scale (MAIS+ executor polling GitHub status), rate limit exhaustion possible | Automated MAIS+ workflows that query GitHub frequently | GraphQL already used for Projects v2 (documented). Endpoint + auth pattern known. | GraphQL query complexity limits apply (GitHub caps at 500,000 nodes). Current use cases well within limits | API calls per dashboard view: 5-8 REST -> 1 GraphQL. Rate limit runway: 5000 -> effectively unlimited for current use |
 | Efficiency principle: "less is more" -- fewer network round-trips = faster response, less failure surface |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| GraphQL query complexity error (too many nested fields) | None | Complex query times out (GitHub 10s limit) -> fallback to REST silently | Test GraphQL queries in GitHub Explorer first. Measure complexity score before deploying. |

**Refinement**: R1: GraphQL for issues+labels. R2: Unified query for issues+PRs+runs. R3: Auto-detect REST vs GraphQL per operation based on data needs. | **Confidence**: Medium (GraphQL complexity management)

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[1]/MAIS+[2] -> **[OK] 66/100**
**Effort**: 1 week | **Unlocks**: 5-8x API efficiency; Projects v2 parity; rate limit headroom for automation

---

### MR5. Issue-to-PR Workflow Converter

**What**: `github-actions.js issue to-pr <number>` in one command: creates branch named `feature/issue-N-<slug>`, creates draft PR linking the issue ("closes #N"), posts comment on issue "Branch created: feature/issue-N-*". The 4-step manual workflow (git checkout -b, push, pr create, issue comment) becomes 1 command.

**Why Powerful**: Every feature starts with an issue. The branch + draft PR creation is identical every time. Automating it: enforces branch naming convention (github-rules.md: `feature/issue-N-*` pattern for auto-detection), links issue to PR from the start (not just at merge), and posts progress comment (github-rules.md requirement).

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Issue-to-branch-to-draft-PR requires 4 manual steps, misses naming convention | Developer starting new issue implementation who risks naming branch incorrectly | All sub-operations already implemented (branch git CLI, pr create API, issue comment API). Pure orchestration | Current branch must be master or clean state; issue title is slug-able (mostly true for MAIS+ issue titles) | Workflow start time: 3-5min -> 30s. Branch naming compliance: ~80% -> 100% |
| Directly enforces github-rules.md Issue Sync Protocol (branch naming + progress comment) |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Issue title not slug-able (special chars) -> branch name invalid | GitHub CLI `gh issue develop` (similar, built-in) -- but less MAIS+ integrated | Branch created with malformed name -> CI pattern matching fails | Slug function: replace non-alphanum with `-`, lowercase, max 50 chars. Test with issue #13 "PROMPTS" -> `feature/issue-13-prompts` |

**Refinement**: R1: Branch + draft PR creation. R2: Issue comment + label "In Progress" applied. R3: Detect existing branch for same issue (idempotent). | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **[OK] 77/100**
**Effort**: 1-2 days | **Unlocks**: 100% naming convention compliance; automatic issue progress tracking; 4-step -> 1-step workflow

---

### MR6. CI Performance Trend Analyzer

**What**: `github-actions.js perf [--branch <name>]` fetches last 20 runs, extracts duration per job/OS, plots ASCII trend chart, and flags if duration increased >20% over baseline. Output: ubuntu avg Xs / windows avg Ys / trend: STABLE|IMPROVING|DEGRADING.

**Why Powerful**: CI runs every push. Duration is invisible unless manually checked. npm install without caching means every run is ~30-60s slower than necessary. If duration trend degrades (new dependency added, test suite grows), it goes unnoticed until the pain becomes acute.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| CI duration trend invisible. npm install uncached = baseline inefficiency. No alert when new code slows CI | Developer adding dependencies or tests without knowing CI impact | GitHub Runs API returns `run_started_at` and `updated_at` for duration calc. 20 runs = statistically significant trend | Duration data available in existing run objects (no new API needed) | CI duration awareness: 0 today -> trend visible within 20 runs. Regression detection: manual -> automated |
| MAIS+ quality gate: CI should be fast. Slow CI reduces iteration velocity. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Run duration includes queue time -> misleading variance | GitHub Actions own timing metrics (in UI) -- but not CLI-accessible | False DEGRADING signal -> developer investigates -> no real issue -> alert fatigue | Subtract queue time if available (run.run_started_at vs first job start). Use P50 not mean for trend. |

**Refinement**: R1: Duration per run list. R2: Moving average + trend direction. R3: ASCII bar chart + DEGRADING alert if last 5 runs avg > baseline avg + 20%. | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 68/100**
**Effort**: 2-3 days | **Unlocks**: CI performance visibility; regression detection before it becomes acute; data for caching ROI decision

---

## 10 GEMS (Quick Wins)

---

### Gem 1. `github-actions.js whoami`

**What**: Displays authenticated identity: GitHub username, account type, rate limit remaining/total/reset time, token type (PAT/App), and active scopes.
**Impact**: Instant "am I authenticated correctly?" diagnostic. Replaces guessing when a 401/403 appears.
**Effort**: 1 hour (GET /user + GET /rate_limit + parse X-OAuth-Scopes header)
**Why Gem**: Most common first debugging step. Zero-cost, maximum diagnostic value.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 82/100**

---

### Gem 2. Issue Depends-On Linking

**What**: `github-actions.js issue depends <N> on <M>` posts a structured comment on issue N: "Depends on: #M" with hyperlink. `issue blocks <N> <M>` posts reverse. Cross-issue dependency visible in GitHub thread.
**Impact**: 13 open issues likely have dependencies (e.g., Telegram control depends on Telegram bot). Dependencies now invisible -> visible in native GitHub thread.
**Effort**: 2 hours (issue comment with formatted body -- existing addComment API)
**Why Gem**: No API needed beyond comment. Pure UX improvement. Developer stops losing track of "can't start X until Y is done."

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 73/100**

---

### Gem 3. `github-actions.js search <query>`

**What**: `github-actions.js search "evalutation function"` queries GitHub Code Search API (`/search/code?q=<query>+repo:Ghenwy/M.A.I.S`) and returns top 10 matching files with line excerpts.
**Impact**: Cross-session remote code search without local filesystem access. Useful when reviewing from another machine or within a restricted context.
**Effort**: 3 hours (GitHub search API is REST v3, same auth, new endpoint)
**Why Gem**: Unlocks remote codebase exploration. "Where is this pattern used?" answered from anywhere.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 72/100**

---

### Gem 4. Commit Frequency ASCII Chart

**What**: `github-actions.js stats --chart` prints a 7-day or 30-day commit frequency chart using ASCII bar chars. Output: Mon|##### 5 / Tue|## 2 / etc. Shows shipping rhythm.
**Impact**: Instant project velocity visualization without GitHub Insights UI. Useful for weekly retrospective or planning.
**Effort**: 2 hours (commits API filtered by date range + group by day + ASCII render)
**Why Gem**: Zero external dependency, pure CLI delight. Makes 289 commits feel like a story.

**Scoring**: Reach[1]/Impact[1]/Effort[3] -> **INTERESTING 62/100**

---

### Gem 5. PR Review Checklist Comment Generator

**What**: When creating a PR with `pr create`, auto-post a checklist comment based on MAIS+ rules: `- [ ] Tests pass on both OS`, `- [ ] No CRITICAL/HIGH findings`, `- [ ] Changelog updated`, `- [ ] CLAUDE.md updated if new entity`. Checklist lives on the PR.
**Impact**: Removes "what do I need to check before merging?" cognitive load. Checklist is the merge contract.
**Effort**: 1 hour (post comment with fixed checklist body after pr create succeeds)
**Why Gem**: Zero API calls beyond the existing pr create flow. Immediate quality ritual enforcement.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 82/100**

---

### Gem 6. Auto-Stale Issue Commenter

**What**: `github-actions.js issues --stale [--days 30]` lists issues with no activity in N days and posts a standard comment: "This issue has been inactive for 30+ days. Still relevant? Update with current status or close." Applies "stale" label.
**Impact**: 13 open issues, some potentially stale (issue #1 "Context & Knowledge System" is Backlog). Stale detection keeps the issue tracker meaningful.
**Effort**: 3 hours (list issues with filter + date comparison + comment + label)
**Why Gem**: Automatic issue hygiene. No developer decision needed -- just run weekly.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 65/100**

---

### Gem 7. Branch Rename Helper

**What**: `github-actions.js branch rename <old-name> <new-name>` handles: `git checkout <old>` -> `git checkout -b <new>` -> `git push origin <new>` -> `git push origin --delete <old>` -> updates any open PRs pointing to `<old>` head via PR API.
**Impact**: Renaming branches is a multi-step error-prone operation. The PR update step (changing head branch) is commonly forgotten, leaving PR in broken state.
**Effort**: 4 hours (chain git commands + PR list filter by head + PR update API for base/head)
**Why Gem**: Rare but painful when needed. Each step individually is easy; together they're always forgotten in wrong order.

**Scoring**: Reach[1]/Impact[2]/Effort[3] -> **[OK] 67/100**

---

### Gem 8. `pr create --closes <issue>`

**What**: Add `--closes <number>` flag to `pr create`. Appends "Closes #N" to PR body automatically. PR auto-closes the issue on merge without manual body editing.
**Impact**: Issue closure on merge requires remembering to write "closes #N" in PR body. Forgetting = issue stays open after merge. This is the #1 GitHub workflow omission.
**Effort**: 1 hour (append "Closes #N" to body param in createPR call)
**Why Gem**: Highest-frequency oversight. One flag eliminates it permanently.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 82/100**

---

### Gem 9. CI Matrix OS Comparison

**What**: `github-actions.js logs <run-id> --compare` fetches both ubuntu and windows job results for a run and side-by-side displays: duration, status, and first failure line per OS. Immediately shows "ubuntu passed, windows failed at line X".
**Impact**: Current `logs` command shows jobs sequentially. Cross-OS comparison requires mental synthesis. The most common CI failure pattern (ENOENT on Windows paths) is detected instantly with side-by-side view.
**Effort**: 3 hours (fetch both job results + structured side-by-side output)
**Why Gem**: Directly addresses the CI Known Issues table in the playbook. Windows-specific failures are the #1 CI pain pattern.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 74/100**

---

### Gem 10. `github-actions.js sync`

**What**: `github-actions.js sync` runs: `git fetch origin`, lists remote branches ahead of local, and shows which local branches are behind remote (need pull). Output: LOCAL_AHEAD / REMOTE_AHEAD / IN_SYNC per branch. No git commands memorized.
**Impact**: Developer working across sessions loses track of remote state. `sync` is a single-command remote state diagnostic that replaces `git fetch && git status && git branch -v`.
**Effort**: 2 hours (execSync git commands + parse output + format table)
**Why Gem**: Zero GitHub API calls -- pure local git. Instant, always works, no auth needed.

**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] 70/100**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) -- Quick Wins

1. **Gem 8: `pr create --closes`** -- 1 hour / eliminates #1 GitHub workflow omission / zero dependencies
2. **Gem 5: PR Review Checklist** -- 1 hour / merge quality ritual / zero extra API calls
3. **Gem 1: `whoami`** -- 1 hour / auth diagnostic / eliminates mysterious 403 confusion
4. **MR2: Commit Quality Gate** -- 3 days / SEC-TOKEN-001 enforcement locally / highest rule compliance ROI
5. **MR5: Issue-to-PR Converter** -- 2 days / 4-step -> 1-step / 100% naming convention compliance
6. **Gem 9: CI Matrix OS Comparison** -- 3 hours / directly addresses known CI pain pattern / no new API

### Do Next (Weeks 5-12) -- Strategic Bets

1. **GC2: AI PR Code Review Bot** -- Closes quality loop / MAIS+ rules as enforcement layer / highest MAIS+ alignment
2. **MR3: Repository Health Score** -- Pre-release gate at GitHub layer / mirrors framework-health.js
3. **GC3: Codebase Intelligence Graph** -- Evidence-based refactoring / 289 commits -> strategic data / high confidence
4. **MR6: CI Performance Trend** -- Invisible CI regression -> detected early / caching ROI data

### Explore (Months 3-6) -- High-Risk High-Reward

1. **GC4: Commit Narrative Intelligence** -- Low-Medium confidence / hallucination risk / validate retrospectively on 30 commits first
2. **GC1: GitHub App Migration** -- High value / moderate complexity / tackle after PAT proves limiting

### Backlog -- Future Consideration

1. **MR4: GraphQL Batch Operations** -- Re-evaluate if rate limit becomes actual constraint (not yet hit)
2. **MR1: PR Diff AI Summary** -- Re-evaluate after GC2 (AI review bot) is proven; may be redundant

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Is the current PAT sufficient for all planned GitHub features? **A**: [INFERRED] PAT lacks `project` scope (GC4 session 1) and `admin:repo_hook` (GC1 session 1). GitHub App (GC1 this session) solves both definitively.
- **Q**: Why does code quality enforcement rely on developer discipline? **A**: [VERIFIED] No automated code review exists. Tests check behavior; zero structural quality gates. GC2 closes this gap.
- **Q**: Is 289 commits enough for meaningful churn analysis? **A**: [INFERRED] Yes -- statistically significant for top-10 churn files. 23 days of data across multiple feature branches.

### Need Validation

- **Q**: What is the false positive rate of AI code review on MAIS+ JS/Python code? **Validation**: Retrospective run on last 5 PRs. Count findings. Developer annotates accuracy.
- **Q**: Which files have highest churn in 289 commits? **Validation**: `git log --name-only --pretty=format: | sort | uniq -c | sort -rn | head 20` -- run locally, zero API needed.

### Blockers

- **Q**: Anthropic SDK dependency in `github-actions.js` (for GC2/MR1/GC4) -- acceptable? **Stakeholders**: Ghenwy -- adds `@anthropic-ai/sdk` to github helper dependencies.
- **Q**: GitHub App registration willingness -- more setup, much more robust. **Stakeholders**: Ghenwy -- 1-hour one-time setup decision.

---

## Next Steps -- MAIS+ Action Plan

- [ ] **Build**: Gem 8 (`--closes` flag) + Gem 5 (PR checklist) -- 2 hours total, zero dependencies, permanent improvement
- [ ] **Build**: Gem 1 (`whoami`) + MR2 (commit-gate) -- 4 hours, security enforcement + auth diagnostic
- [ ] **Validate**: Run `git log --name-only --pretty=format: | sort | uniq -c | sort -rn | head 20` locally -- get churn data for GC3 before building
- [ ] **Decide**: Anthropic SDK in github-actions.js (yes/no) -- gates GC2, GC4, MR1
- [ ] **Decide**: GitHub App vs Fine-grained PAT -- gates GC1 and all future webhook work

---

## MAIS+ Session Metadata

Analyst: M.A.R.V.I.S / MAIS+ Framework Agent
Date: 2026-03-05
Session ID: session-12
Output Path: .claude/docs/ai/github-operations/10x/session-12.md
Prior Session: session-1.md (covered: Telegram bridge, AI triage, Release pipeline, Projects v2, CI log debugger, Branch protection, Templates, Milestone bridge, Security scan, Runs filter)
MAIS+ Version: v3.0
Evidence: Context from session-1.md + github.md (485 LOC, verified 2026-03-05) + github-actions.js v2.0 analysis

---

*Powered by MAIS+ Framework -- Strategic Product Thinking v3.0*
