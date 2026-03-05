# 10x Analysis: GitHub Operations Playbook
**MAIS+ Framework Strategic Product Thinking**
Session 11 | Date: 2026-03-05 | Analyst: M.A.R.V.I.S / MAIS+ Agent

> Sessions 1-2 covered: Webhook Bus / CI Triage Agent / Release Pipeline / Projects v2 Bidirectional Sync
> / Cross-Branch Awareness / Issue Triage AI / 302 Fix / Structured Reporter / PR Templates / Pagination Layer.
> Session 11 explores new territory: Platform shift, Code Provenance, Security Intelligence, GitHub App architecture.

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|---------|
| Existing Resources | `github-actions.js` (PAT-authenticated, single-repo, REST + GraphQL read). 16 verified REST endpoints. 1 CI workflow (2-OS matrix). 3 Projects v2 boards. 34-agent MAIS+ hierarchy. |
| Available Data | 289 commits / 13 open issues / 0 releases / 0 tags / 0 webhooks / 0 branch protection rules. Language: 85% JS, 14% Python. |
| Patterns | All ops imperative (command -> response). No security scanning. No dependency graph awareness. No code ownership model. No analytics export. |
| Tech Debt | PAT-based auth limits multi-user scenarios. No CODEOWNERS file. No dependency vulnerability scan. No repo health composite score. No GitHub Packages integration. |

### User Understanding

| Dimension | Insight |
|-----------|---------|
| Real Personas | Solo developer (Ghenwy) + 34 MAIS+ agents operating autonomously on the codebase |
| Jobs To Be Done | Know the health of the repo at a glance / prevent security regressions / understand code risk before modifying a file / eventually onboard collaborators |
| Pain Points | No security advisory awareness (0 scans ever run). No CODEOWNERS = no blame routing. No composite health score = "is the repo in good shape?" requires 5 manual checks. |
| Latent Needs | "Before I touch this file, has it been stable or constantly changed?" / "Are any of my dependencies compromised?" / "What is the real quality score of this repo?" |

### Market Position

| Aspect | Analysis |
|--------|---------|
| Competitors | Snyk (dependency security), Codecov (coverage), SonarQube (code health), GitHub Advanced Security (built-in but expensive), Dependabot (limited automation) |
| MAIS+ Differentiators | All competitors operate as external dashboards or CI steps. MAIS+ integrates health scoring directly into the agent decision loop -- agents choose WHICH files to modify based on provenance data. |
| Emerging Trends | AI-native security tooling, SBOM (Software Bill of Materials) requirements, GitHub App ecosystem growth, code attribution for AI-generated code auditing |

---

## Current Value Assessment

**Core Problem Solved**: PAT-based CLI that surfaces GitHub state (CI, issues, PRs) for a MAIS+ solo-developer workflow.
**Who Uses It**: MAIS+ agents (34) + terminal operations by Ghenwy.
**Current Limitations**: Zero security awareness / no code provenance / no composite health score / PAT-only auth blocks multi-user / no dependency graph integration / no analytics persistence.
**MAIS+ Value Prop**: Agent-native GitHub operations that understand MAIS+ conventions -- but currently limited to operational tasks (create/read/update) with no strategic intelligence layer.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework -- Transformative Moves*

---

### GC1. Repository Health Intelligence Score (MAIS+ Vitality Index)

**Concept**: A composite `mais-health` score (0-100) computed from 8 signals: CI pass rate (last 30 runs), PR merge velocity (days open before merge), issue close rate (resolved/opened ratio), test coverage trend (delta over 30 days), security advisory count (open CVEs), documentation coverage (% of modules with docs), branch hygiene (stale branches), and commit frequency (commits/day rolling 7-day). Score surfaced in TUI dashboard, Telegram digest, and as a GitHub commit status check on every PR.

**Why 10x**: Currently there is no single answer to "is the repo in good shape?". Requires manual checking across 5+ surfaces. The Vitality Index collapses 8 signals into one actionable number that MAIS+ agents can consume when prioritizing work ("health < 60 -> mais_analyst_debug fires automatically").

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Repo health assessment requires: CI check (2min) + issue scan (2min) + branch audit (2min) + security check (3min) + coverage delta (5min) = 14min/week minimum. Zero automation today. |
| Target Persona | Ghenwy at session start needing "is it safe to work?" / MAIS+ executor deciding whether to open a PR or run mais_analyst_debug first |
| Why Now | All raw data already accessible via existing 16 verified endpoints. Aggregation is the missing layer. TUI dashboard exists as display surface. |
| Must-Be-True | 1) Coverage data accessible (MAIS+ test runner outputs results -- RISKIEST: coverage format not confirmed). 2) Score weights remain meaningful over time. 3) Developer acts on score. |
| Metric Delta | Repo health assessment time: 14min/week manual -> 0s (always visible in TUI). Health-triggered automation: 0 events -> agent auto-fires on threshold breach. |
| MAIS+ Alignment | Highest MAIS+ expression: the system knows its own health and self-regulates. Unique -- no competitor offers an AI-agent-aware health score. |
| Fallback Plan | If coverage data unavailable, exclude that signal. 7-signal score still provides 85% of the value. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Composite repo health score |
| Why 1 | Need to know if repo is safe to build on |
| Why 2 | Multiple quality signals diverge independently |
| Why 3 | No single surface aggregates them |
| Why 4 | Each signal requires a different tool/API |
| ROOT PROBLEM | Repo quality is multi-dimensional but decision-making needs a scalar signal |
| Best Solution | Weighted composite index (correct -- collapses complexity into actionable number) |
| Alternative | Per-dimension badges in README (static, not agent-consumable, not real-time) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Weight tuning: wrong weights make score misleading (e.g., 90 score with 3 open CVEs) |
| Killer Threats | GitHub repository insights page exists -- but read-only UI, not agent-consumable |
| Worst Case | Developer ignores score, treats it as noise. Mitigation: tie score to concrete agent triggers, not just display |
| Validation Path | Compute score manually for current state. Verify output matches intuition ("repo is in moderate health"). Tune weights. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Sum of 8 normalized signals, equal weights |
| R2 Refined | Security signal weighted 2x (CVE = automatic score cap at 50). Branch hygiene weighted 0.5x. Add trend arrow (improving / stable / degrading). |
| R3 Mature | Score persisted to `frameworkMemory.json` daily. Threshold triggers: <60 fires mais_analyst_debug / <40 blocks PR creation / >85 enables auto-release suggestion. Agent-consumable JSON endpoint at startup. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **Score 90 [Fire] MUST DO**
- **Confidence**: High -- all raw data accessible, implementation is aggregation logic
- **Effort**: 1-2 weeks (signal collectors + weighting engine + TUI widget + threshold triggers)
- **Unlocks**: Self-regulating repo, health-driven agent prioritization, professional project visibility
- **Remaining Risks**: Coverage signal format -> Mitigation: ship without coverage first, add when confirmed

---

### GC2. MAIS+ GitHub App (PAT -> OAuth App Architecture)

**Concept**: Transform `github-actions.js` from a PAT-authenticated single-repo CLI into a proper GitHub App with: OAuth installation flow, webhook subscriptions built-in (no manual ngrok), granular permissions per repo, multi-org support, and a MAIS+ App identity (custom name + avatar in GitHub UI). Any repo installs the MAIS+ App via GitHub Marketplace. Webhooks fire automatically to the registered endpoint. No PAT management.

**Why 10x**: The current PAT architecture is a ceiling. It blocks multi-user collaboration (PATs are personal), requires manual webhook configuration, and has no GitHub UI identity. A GitHub App is the correct architecture for any tool that aspires to be used beyond a single developer. This is the platform shift from "personal script" to "installable product".

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | PAT requires manual rotation (~30min/event), blocks collaborator onboarding, has no GitHub identity, requires manual webhook URL management. Current multi-repo support requires new PAT configuration per repo. |
| Target Persona | Ghenwy + future MAIS+ framework adopters who want to install MAIS+ GitHub operations on any repo in 1 click |
| Why Now | MAIS+ Framework matures toward enterprise adoption (stated goal). GitHub App is the professional distribution channel. GitHub Marketplace has 500M+ developer reach. |
| Must-Be-True | 1) A persistent HTTPS endpoint exists for webhook delivery (server or serverless function) -- RISKIEST. 2) `@octokit/app` or similar handles App authentication. 3) Developer willing to maintain App registration. |
| Metric Delta | Onboarding new repo: 15min (PAT setup + manual webhook) -> 1 click (App install). Multi-user support: 0 -> unlimited. GitHub identity: anonymous PAT -> named MAIS+ App. |
| MAIS+ Alignment | Brand identity: MAIS+ App appears in GitHub UI on every PR, commit status, issue comment. Network effects: each install is a distribution point. |
| Fallback Plan | If persistent endpoint unavailable: ship as GitHub Actions reusable workflow instead. Different distribution model, same reach. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | GitHub App instead of PAT |
| Why 1 | PAT limits multi-user and distribution |
| Why 2 | Can't share PAT safely across collaborators |
| Why 3 | Authentication model wrong for multi-user tool |
| Why 4 | PAT was designed for personal automation, not distributed tools |
| ROOT PROBLEM | MAIS+ GitHub integration is architected as a personal script, not a product |
| Best Solution | GitHub App architecture (correct -- purpose-built for this) |
| Alternative | OAuth App (simpler but no webhook subscriptions built-in) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | App registration requires HTTPS endpoint. Development without public URL is blocked. |
| Killer Threats | GitHub Actions + Copilot cover significant overlap for most developers. But neither offers MAIS+ agent integration. |
| Worst Case | Maintaining GitHub App registration adds operational overhead. App credentials must be secured differently from PAT. |
| Validation Path | Register a private GitHub App (free). Test installation on M.A.I.S repo. Verify webhook delivery to local smee.io proxy. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | GitHub App registered, installs on repo, receives webhooks, replaces PAT for API calls |
| R2 Refined | App permissions scoped minimally. Installation token auto-rotation (JWT -> installation token, 1h TTL). Webhook event routing preserved from existing webhook work. |
| R3 Mature | MAIS+ App on GitHub Marketplace (free tier). Installation flow documented. `mais-start.js` supports App + PAT modes. Multi-repo support native. App identity visible on all MAIS+ operations. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **Score 82 [OK] STRONG**
- **Confidence**: Medium -- requires persistent endpoint and App registration overhead
- **Effort**: 3-4 weeks (App registration + auth layer + installation flow + migration path)
- **Unlocks**: Multi-user support, GitHub identity, Marketplace distribution, webhooks built-in
- **Remaining Risks**: Persistent endpoint -> Mitigation: Cloudflare Worker / Vercel function as minimal webhook relay

---

### GC3. Code Provenance Intelligence (File Risk Scoring Before Modification)

**Concept**: Before any MAIS+ agent modifies a file, a provenance query answers: "How many commits touched this file in the last 90 days? What was the most recent breaking change? What is the cyclomatic complexity trend? Is this file owned by a specific agent/skill domain? What is the test coverage for this module?" Surfaced as a pre-edit risk assessment. Agents with access to this data make dramatically better decisions about what to change and how carefully.

**Why 10x**: Currently MAIS+ agents modify files with zero awareness of file history or risk. A file with 50 commits in 30 days is a hotspot -- high churn, high risk. A file with 0 test coverage + 200 LOC is a landmine. This intelligence layer prevents "I fixed one bug, broke three others" scenarios by surfacing risk before action.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Agents modify ~10-30 files per session. Zero risk assessment before modification. Known CI Known Issues list has 5 documented patterns -- all discovered reactively after breakage. Proactive risk: 0%. |
| Target Persona | MAIS+ executor / fixer / dev_team pipeline -- any agent that writes code needs to understand the risk surface of each file before touching it |
| Why Now | GitHub commits API + file history already verified. Git blame available locally. Existing cleanCode gates (CCN, LOC) provide risk thresholds already defined in rules. |
| Must-Be-True | 1) File history lookup is fast enough for pre-edit (<1s per file). 2) Risk signals correlate with actual breakage (RISKIEST -- must validate). 3) Agents can consume risk score in their decision flow. |
| Metric Delta | Reactive breakage discovery: after CI (5-15min delay) -> before edit (0s). Agent-caused CI failures per session: unknown baseline -> target -50% reduction. |
| MAIS+ Alignment | Proactive intelligence is the highest MAIS+ principle (anticipate needs). Unique: no tool gives per-file AI agent risk assessment integrated into edit decisions. |
| Fallback Plan | If real-time lookup too slow, pre-compute nightly risk index for all files and cache. 24h staleness acceptable for strategic risk signals. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Risk score each file before modification |
| Why 1 | Agents break things they modify |
| Why 2 | Agents lack awareness of file history and complexity |
| Why 3 | No pre-edit intelligence layer exists |
| Why 4 | File modification is treated as atomic with no context |
| ROOT PROBLEM | Agent edit decisions are made without historical and structural context of the target file |
| Best Solution | Per-file risk index (churn + complexity + coverage + owner) consumed at pre-edit hook (correct) |
| Alternative | Code review post-edit (reactive, catches but doesn't prevent) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Risk score computed incorrectly -> agent avoids a safe file or edits a dangerous one |
| Killer Threats | No direct competitor offers this at the agent layer. Novel capability. |
| Worst Case | Over-cautious agents refuse to edit anything scoring above threshold. Mitigation: risk score is advisory, not blocking (always show score, never prevent edit) |
| Validation Path | Compute risk for the 5 known problematic files (ENOENT patterns, agent frontmatter). If high-churn files score HIGH RISK, model is valid. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Commit count per file (last 90 days) + LOC as risk signals |
| R2 Refined | Add: test coverage (if available), CCN from cleanCode gates, ownership from domain mapping, last-breaking-commit detection via CI correlation |
| R3 Mature | Risk index persisted daily to `.claude/Framework/cache/file-risk-index.json`. Pre-edit hook in mais-git-sync. Risk surfaced in agent task context. CRITICAL/HIGH/MEDIUM/LOW classification. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **Score 90 [Fire] MUST DO**
- **Confidence**: Medium -- signal correlation with actual breakage needs empirical validation
- **Effort**: 2-3 weeks (history collector + risk model + agent hook integration + cache layer)
- **Unlocks**: Proactive breakage prevention, smarter agent edit decisions, technical debt visibility
- **Remaining Risks**: Signal noise -> Mitigation: start with commit churn only (strongest signal), add complexity in v2

---

### GC4. Dependency Security Radar (SBOM + Advisory Alerting)

**Concept**: Integrate GitHub's Dependency Graph API + Security Advisory Database (GHSA) to: (1) generate a real-time SBOM (Software Bill of Materials) for the project, (2) detect CVEs in transitive dependencies, (3) surface severity-classified vulnerabilities in the TUI dashboard, (4) auto-create GitHub issues for CRITICAL/HIGH CVEs with affected version + patched version + upgrade command, and (5) optionally create automated fix PRs for patch-version upgrades.

**Why 10x**: Zero security scanning has ever been run on this project (VERIFIED from playbook: no Dependabot, no security advisories section, no GHSA awareness). With 169K bytes of JS and 28K bytes of Python, transitive dependencies exist. One compromised dependency can compromise the entire framework. This is a zero-awareness security gap that could silently exist for months.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0 security scans in 289 commits (23+ days). Unknown transitive dependency count. Framework handles PAT tokens, file system, network -- high blast radius if compromised. CVE exposure window: potentially months. |
| Target Persona | Ghenwy as sole maintainer responsible for framework security. Future enterprise adopters who require SBOM for compliance. |
| Why Now | GitHub Advisory Database is free, REST-accessible, and comprehensive. `npm audit` / `pip-audit` exist locally. GitHub Dependency Graph API available on private repos. Security rules in rules.md mandate CVE monitoring -- but no tooling enforces it. |
| Must-Be-True | 1) GitHub Dependency Graph API returns data for private repos (requires "Dependency graph" setting enabled). 2) PAT `repo` scope sufficient (RISKIEST -- may need additional security scope). 3) npm / Python package manifests exist and are current. |
| Metric Delta | Security exposure window: infinite (no scanning) -> 24h (daily advisory check). CRITICAL CVE response time: unknown (never detected) -> same-day issue + fix PR. SBOM availability: 0 -> continuous. |
| MAIS+ Alignment | Security rules in `rules.md` are explicit. `dependency security` is a stated rule (security.md). This operationalizes a documented but unenforced rule. Enterprise compliance readiness. |
| Fallback Plan | If GitHub Dependency Graph API unavailable: run `npm audit --json` + `pip-audit --json` locally and push findings to GitHub issues. Same outcome, different data source. |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Automated dependency vulnerability scanning |
| Why 1 | Unknown security exposure in dependencies |
| Why 2 | No mechanism monitors advisories over time |
| Why 3 | Reactive security: only checked when something breaks publicly |
| Why 4 | Security is treated as a manual, infrequent concern |
| ROOT PROBLEM | Security is documented as a rule but has zero automated enforcement -- compliance theater |
| Best Solution | Automated daily SBOM + advisory check with issue creation for findings (correct) |
| Alternative | GitHub Dependabot (built-in, but limited to known fix patterns and no MAIS+ integration) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Dependency Graph API returns stale data if graph not rebuilt after package changes |
| Killer Threats | Dependabot does this natively. But it lacks MAIS+ integration (no issue formatting, no Telegram alert, no risk scoring). |
| Worst Case | False positive advisory (package version range mismatch). Mitigation: always include advisory URL for human verification. |
| Validation Path | Enable Dependency Graph in repo settings. Run one GraphQL query for advisory alerts. If any CVEs returned, validate accuracy against `npm audit` output. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Run npm audit + pip-audit, parse JSON output, create issues for CRITICAL/HIGH |
| R2 Refined | Add GitHub Advisory Database lookup for GHSA cross-reference. Group by severity. Add TUI widget showing open advisory count. |
| R3 Mature | Daily cron via MAIS+ hook. SBOM generated as CycloneDX JSON to `.claude/Framework/reports/security/sbom-YYYY-MM-DD.json`. Auto-PR for patch upgrades. Telegram alert on CRITICAL discovery. Score input to GC1 Vitality Index. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> **Score 87 [Fire] MUST DO**
- **Confidence**: High -- `npm audit` baseline works today regardless of GitHub API availability
- **Effort**: 1-2 weeks (audit runner + advisory parser + issue creation + TUI widget + daily hook)
- **Unlocks**: Continuous security posture, SBOM compliance, enterprise adoption readiness, CVE SLA
- **Remaining Risks**: Dependency Graph API scope -> Mitigation: `npm audit` fallback ships Day 1; Graph API adds in v2

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework -- High-Leverage Enhancements*

---

### MR1. CODEOWNERS Generator from Commit History

**What**: `github-actions.js codeowners generate` analyzes git blame + file commit history to identify the agent domain or developer who most frequently modifies each path. Outputs a `CODEOWNERS` file with path -> owner mappings based on empirical evidence, not manual declaration.

**Why Powerful**: No CODEOWNERS file exists (verified from branch listing -- not present in repo). Without CODEOWNERS, PR review assignment is random, branch protection "required reviewers" cannot be configured per domain, and agents have no ownership map to route issues.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| No CODEOWNERS = no domain-aware PR routing | 34-agent MAIS+ hierarchy needs file ownership to route tasks correctly | `git log --follow --diff-filter=M -- <path>` provides history; domain mapping exists in agents.json | MAIS+ agent domains correlate with file paths (e.g., frontend agents own `webos/src/`) -- RISKIEST | PR routing accuracy: 0% -> domain-aware. Agent task assignment: manual -> ownership-guided | High -- completes agents.json domain model with file-level evidence |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| All files show 1 contributor (solo dev) -- ownership map is trivial | GitHub has CODEOWNERS syntax docs | Wrong ownership misleads PR routing | Generate draft CODEOWNERS and verify ~10 paths manually |

**Refinement**: R1: top committer per path -> R2: path patterns (globs) not individual files -> R3: MAIS+ agent domain overlay (path `webos/src/` -> `@mais_front_master`) + PR review assignment rule. | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] -> **Score 68 [INTERESTING]** | **Effort**: 2-3 days

---

### MR2. GitHub Repository Analytics Export to Framework Memory

**What**: `github-actions.js analytics export` pulls commit frequency, file change hotspots, contributor activity, and PR velocity from the GitHub Stats API. Writes structured JSON to `.claude/Framework/reports/analytics/repo-analytics-YYYY-MM-DD.json`. Feeds into GC1 Vitality Index and GC3 File Risk Scoring.

**Why Powerful**: MAIS+ agents make decisions with zero awareness of historical patterns. "This file has been changed 40 times in 30 days" is critical context that changes what an agent does. Currently this data exists in GitHub but is never retrieved or persisted.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Agent decisions are context-free regarding repo history | All MAIS+ agents operating on the codebase | GitHub Stats API (`/repos/:owner/:repo/stats/*`) is verified as accessible | Stats API may return 202 (computing) on first call -- must retry | Historical context available to agents: 0% -> 100% of requests | High -- feeds GC1 and GC3; foundational data layer |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Stats API returns 202 on cold start (up to 5min compute delay) | GitHub Insights UI shows same data -- but not agent-consumable | Stale analytics used for decisions if update fails silently | Trigger export, handle 202 with retry (max 3x, 30s interval), verify output |

**Refinement**: R1: fetch commit frequency + contributors -> R2: file punch card (when files change most) + language stats -> R3: scheduled nightly export via MAIS+ startup hook + delta detection (only re-export if new commits since last run). | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[2]/Diff[1]/MAIS+[3] -> **Score 72 [OK]** | **Effort**: 2-3 days

---

### MR3. Automated Label Rules Engine

**What**: Define label automation rules in `.claude/settings.local.json` under `github.label_rules`: `[{"pattern": "crash|fatal|null pointer", "labels": ["bug", "P0"]}, {"path": "webos/", "labels": ["frontend"]}]`. `github-actions.js labels sync-rules` applies rules to all open issues on demand or via webhook on issue creation.

**Why Powerful**: 9 of 13 issues have no labels. Manual labeling is the #1 cause of board inaccuracy. This rule engine applies consistent, configurable labeling without requiring Claude API calls (unlike GC3 AI triage from session 1) -- faster, deterministic, and zero token cost.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| 9/13 issues unlabeled -- board priority tracking impossible | Developer creating issues at high velocity | Issue create/update webhook exists (from sessions 1-2 webhook work). Rule evaluation is pure JS regex -- trivial. | Rule patterns are expressible as title/body regex -- MEDIUM RISK (ambiguous issues need AI not regex) | Label coverage: 31% -> 85%+ for new issues | High -- operationalizes the 14 pre-defined label taxonomy |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Regex false positives label wrong issues | GitHub label suggestions feature exists (but manual) | Rules over-label issues, creating noise | Dry-run mode: show what labels would be applied, require `--execute` flag |

**Refinement**: R1: regex on title -> R2: regex on title + body + linked PR changes -> R3: confidence-weighted rules (regex score + AI fallback for low-confidence). Dry-run always on by default. | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **Score 72 [OK]** | **Effort**: 1-2 days

---

### MR4. Issue Relationship Graph (Blocks / Blocked-By Mapping)

**What**: Parse issue bodies for cross-references (`blocks #N`, `blocked by #N`, `depends on #N`) and build a dependency graph. `github-actions.js issues graph` outputs a text-art or JSON graph showing issue relationships. Agents planning work sequence consult the graph before starting tasks.

**Why Powerful**: 13 open issues with complex dependencies (e.g., issue #3 Mini IDE likely blocks issue #4 Desktop App; issue #2 RAG Graph likely blocks issue #1 Context System). Without a dependency graph, agents execute in wrong order, creating rework.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Issue execution order is arbitrary -- dependencies invisible | mais_executor planning agent / Ghenwy sprint planning | Issue bodies are already stored in API response. Cross-reference parsing is regex. | Issues consistently use `blocks #N` / `blocked by #N` pattern -- RISKIEST (inconsistent language) | Wrong-order task execution: unknown % -> estimated <5% with graph guidance | High -- feeds mais_executor planning phase |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Inconsistent cross-reference language misses relationships | GitHub shows cross-references natively in issue timeline | Circular dependency in graph crashes agent planning | Detect cycles on graph build; output WARNING with cycle details |

**Refinement**: R1: parse "blocks #N" / "blocked by #N" -> R2: also parse GitHub native cross-references (API includes timeline events) -> R3: topological sort output + JSON for agent consumption + visual text-art graph in TUI. | **Confidence**: Medium (language inconsistency is real risk)

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **Score 68 [INTERESTING]** | **Effort**: 2-3 days

---

### MR5. GitHub Actions Reusable Workflow Generator

**What**: `github-actions.js workflow create --type test|release|security|notify` generates a GitHub Actions workflow YAML file tailored to MAIS+ conventions: MAIS+ test runner, Conventional Commits validation, Telegram notification on failure, 2-OS matrix, and proper Node version pinning. Writes to `.github/workflows/<name>.yml`.

**Why Powerful**: Currently 1 active workflow (Tests). MAIS+ needs at minimum: release workflow, security scan workflow, and PR validation workflow. Each requires knowing MAIS+ conventions. This generator encodes those conventions and makes new workflow creation a 30-second operation.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Creating new workflows requires knowing MAIS+ conventions + YAML syntax | Any new CI capability (security scanning, release, PR validation) | 1 workflow exists as reference template. MAIS+ scripts paths are stable. | Workflow YAML templates can be parameterized without complex templating engine -- LOW RISK | New workflow creation: 30min (manual YAML authoring) -> 2 minutes (generate + review) | High -- MAIS+ conventions baked in |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Generated YAML invalid syntax | GitHub Actions has own tooling (act, actionlint) | Wrong trigger conditions cause workflow never to fire | Always run `actionlint` validation on generated file before writing to disk |

**Refinement**: R1: static templates per type -> R2: parameterized (branch triggers, Node version, steps toggle) -> R3: `actionlint` validation + dry-run preview + MAIS+ hook to register new workflow in playbook. | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] -> **Score 68 [INTERESTING]** | **Effort**: 2 days

---

### MR6. Commit Signing Enforcement (GPG / SSH Sign + Verify)

**What**: Add `github-actions.js commits verify [n]` that checks last N commits for signature presence (using GitHub API `verification` field on commit objects). Reports unsigned commits. Add `mais-git-sync` option to enforce `git commit -S` via pre-commit hook. Surface signing status in PR body.

**Why Powerful**: AI-generated commits (from MAIS+ agents) have no verified authorship unless signed. As AI-generated code increases, signed commits become the audit trail that proves human oversight of each change. Enterprise adopters require signed commits for compliance.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| 0 of 289 commits are signed (no GPG/SSH key configured). AI-generated code has no audit trail. | Enterprise compliance / future collaborators verifying change authenticity | GitHub commit API returns `verification.verified` boolean for each commit -- already accessible | GPG key setup requires developer action (one-time, ~15min) -- LOW RISK once done | Signed commits: 0% -> 100% of new commits | High -- security rules + enterprise compliance |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| GPG passphrase prompts in headless CI -- breaks automation | Sigstore / Gitsign offer keyless signing alternatives | Signing adds friction, agents skip it | Use SSH signing (simpler than GPG, natively supported since git 2.34) |

**Refinement**: R1: verify endpoint checks existing commits for signatures -> R2: mais-git-sync adds `--gpg-sign` or SSH sign flag -> R3: PR body shows signing status. Keyless option via SSH signing. | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] -> **Score 65 [INTERESTING]** | **Effort**: 1-2 days

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework -- Small Changes, Massive Impact*

---

### Gem 1. `github-actions.js ping` -- API Connectivity + Scope Audit

**What**: Single command that tests connectivity, returns authenticated user, lists confirmed scopes, and reports rate limit remaining. Replaces manual token debugging.
**Impact**: "Is my setup working?" answered in 2 seconds with full diagnostic output.
**Effort**: 1 hour (call `/user` + parse response headers for X-OAuth-Scopes + X-RateLimit-Remaining).
**Why Gem**: Every debugging session starts here. Zero-cost diagnostic baseline.
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire]**

---

### Gem 2. `github-actions.js whoami` -- Identity + Org Memberships

**What**: Shows authenticated user login, name, public repos count, org memberships, and plan (free/pro). Cached for 24h.
**Impact**: Immediate identity confirmation when switching between PATs or accounts.
**Effort**: 1 hour (`/user` + `/user/orgs` API calls).
**Why Gem**: Security hygiene -- always know which identity is operating.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK]**

---

### Gem 3. Label Color Sync from MAIS+ BrandBook Tokens

**What**: `github-actions.js labels apply-brand` updates GitHub label colors to match MAIS+ design tokens: `bug` -> `#FF4444` (mais-error), `enhancement` -> `#1E90FF` (mais-blue), `research` -> `#A8B2C1` (mais-text-muted). Purely visual but reinforces MAIS+ identity in GitHub UI.
**Impact**: GitHub issue list becomes visually consistent with MAIS+ brand. Zero functional change.
**Effort**: 2 hours (label update API + color mapping from brandBook).
**Why Gem**: Costs nothing functionally; creates brand cohesion; zero risk.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK]**

---

### Gem 4. `github-actions.js diff v1.0.0..v1.1.0` -- Tag Range Comparison

**What**: Show commits between two tags/refs with title + author + date + files changed count. Uses `/repos/:owner/:repo/compare/:base...:head`.
**Impact**: "What changed between these two versions?" answered instantly without `git log` syntax.
**Effort**: 2 hours (compare endpoint + formatted output).
**Why Gem**: Critical for release notes, post-deploy audit, and regression investigation.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK]**

---

### Gem 5. Auto-Archive Stale Remote Branches (>90 days, no commits)

**What**: `github-actions.js branches stale [--archive]` lists branches with no commits in >90 days. With `--archive`, deletes them after user confirmation. Prevents branch sprawl.
**Impact**: Currently 5 remote branches including `feature/web-desktop_App` (likely stale from before WebOS branch). Cleanup reduces git noise and prevents accidental "I worked on the wrong branch" errors.
**Effort**: 3 hours (branch list + last commit date check + confirmation prompt + delete).
**Why Gem**: Addresses real current problem (5 remote branches, unclear which are active).
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK]**

---

### Gem 6. `issues --no-milestone` and `issues --no-labels` Quick Filters

**What**: Add `--no-milestone` and `--no-labels` filter flags to the `issues` command for instant unplanned/unlabeled work detection.
**Impact**: `github-actions.js issues --no-labels` immediately shows the 9 unlabeled issues that need triage. Zero ambiguity.
**Effort**: 30 minutes (filter on label array length == 0, milestone == null in response).
**Why Gem**: Solves a real daily pain (finding unplanned work) with a trivial implementation.
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[Fire]**

---

### Gem 7. `pr comment --review` -- Add Inline Review Comment

**What**: `github-actions.js pr comment 42 --review "LGTM, closes the issue" --approve` submits a review (APPROVE / REQUEST_CHANGES / COMMENT) on a PR. Currently only issue comments are supported.
**Impact**: Complete the PR review lifecycle from CLI. Useful when agents need to approve their own fix PRs or when cross-agent review is implemented.
**Effort**: 3 hours (PR review submit API vs issue comment API -- different endpoint).
**Why Gem**: Completes the PR API surface without requiring GitHub web UI for review submission.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK]**

---

### Gem 8. `github-actions.js clone-labels <source-repo>` -- Label Set Migration

**What**: Copy all labels (name + color + description) from one repo to another. `github-actions.js clone-labels Ghenwy/M.A.I.S --target Ghenwy/new-project`.
**Impact**: New projects get the MAIS+ label taxonomy (14 labels + custom colors) in 30 seconds instead of 15 minutes of manual creation.
**Effort**: 2 hours (list labels from source + batch create in target with conflict handling).
**Why Gem**: One-time value per project but 100% of new MAIS+ projects benefit.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK]**

---

### Gem 9. `workflows --schedule` -- View Next Scheduled Run Time

**What**: Parse workflow YAML `schedule` cron expressions and display human-readable "next run in: 4h 23min" for each scheduled workflow.
**Impact**: No visual feedback on when scheduled workflows will fire. Developer must remember cron syntax or check GitHub UI.
**Effort**: 3 hours (fetch workflow file + parse cron expression + compute next trigger using `cron-parser` npm).
**Why Gem**: Eliminates "why didn't the nightly run fire?" confusion.
**Scoring**: Reach[2]/Impact[1]/Effort[2] -> **[OK]**

---

### Gem 10. Webhook Delivery Audit Log (`webhooks audit`)

**What**: `github-actions.js webhooks audit` lists recent webhook delivery attempts with status (success/failure), event type, response code, and duration. Surfaces failed deliveries so dead webhooks are caught immediately.
**Impact**: When webhooks are configured (from sessions 1-2 work), delivery failures are currently invisible. This makes the webhook bus observable.
**Effort**: 2 hours (GitHub webhooks deliveries API endpoint).
**Why Gem**: Zero operational value without this -- webhook failures are silent without audit logs.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK]** (becomes [Fire] once webhooks are active)

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-2) -- Immediate Value

1. **Gem 1 (ping command)** -- 1h; diagnostic baseline; essential for all other work
2. **Gem 6 (--no-labels / --no-milestone filters)** -- 30min; solves current backlog blindness
3. **GC4 (Dependency Security Radar, npm audit path)** -- 3 days; `npm audit` requires zero GitHub API work; fills security gap from day 1
4. **Gem 5 (stale branch cleanup)** -- 3h; reduces current remote branch noise immediately
5. **MR3 (Label Rules Engine)** -- 2 days; deterministic labeling for 9 unlabeled issues

### Do Next (Weeks 3-8) -- Strategic Layer

1. **GC1 (Vitality Index)** -- 1-2 weeks; composite health score enables GC3 file risk and agent self-regulation
2. **GC3 (Code Provenance Intelligence)** -- 2-3 weeks; highest MAIS+ value (proactive agent decisions); requires GC1 for coverage signal
3. **MR2 (Analytics Export)** -- 3 days; foundational data for GC1 and GC3
4. **MR1 (CODEOWNERS Generator)** -- 3 days; domain routing for agents

### Explore (Months 2-4) -- Platform Shift

1. **GC2 (GitHub App)** -- Requires persistent endpoint decision. High value but architectural commitment. Validate endpoint strategy first.
2. **MR6 (Commit Signing)** -- Enterprise readiness milestone. Low urgency for solo dev; high urgency before first external collaborator.

### Backlog -- Future Consideration

1. **MR4 (Issue Relationship Graph)** -- Valuable with more issues; implement when issue count exceeds 30
2. **MR5 (Workflow Generator)** -- Useful when adding 3rd+ workflow; current 1-workflow repo doesn't need it yet

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Has any security scanning ever been done? **A**: No. 0 scans in 289 commits. CRITICAL gap. `npm audit` is the immediate fix (Gem: ships in session 11 Do Now).
- **Q**: What is the platform ceiling of the current PAT architecture? **A**: Single-user, single-repo, manual webhook, no GitHub identity. GC2 is the architectural escape hatch.
- **Q**: What data do MAIS+ agents lack that would most improve their decisions? **A**: Per-file risk history (GC3) -- agents currently edit with zero historical context.

### Need Validation

- **Q**: Does `npm audit` surface actual CVEs for this project? **Validation**: Run `npm audit --json` in project root. Count CRITICAL/HIGH findings.
- **Q**: Does GitHub Dependency Graph API work for this private repo? **Validation**: Enable in repo settings -> Security -> Dependency graph. Run one GraphQL query.
- **Q**: Is the Stats API responsive (vs returning 202 indefinitely)? **Validation**: Call `/repos/Ghenwy/M.A.I.S/stats/commit_activity`. If 202 after 3 retries, use local git log instead.

### Blockers

- **Q**: GitHub App vs continued PAT evolution -- which is the right long-term path? **Stakeholders**: Ghenwy -- decision determines architectural direction for sessions 12+.

---

## Next Steps -- MAIS+ Action Plan

- [ ] **Fix Now**: `github-actions.js ping` implementation (1h) -- establishes baseline health for all future sessions
- [ ] **Validate Security**: `npm audit --json > .claude/Framework/reports/security/npm-audit-$(date +%Y%m%d).json` -- 2 minutes, immediate CVE baseline
- [ ] **Decide**: GitHub App vs PAT long-term -- blocking decision for GC2 roadmap
- [ ] **Build**: GC4 npm audit path (3 days) + GC1 Vitality Index (1-2 weeks) as the dual priority

---

## MAIS+ Session Metadata

**Analyst**: M.A.R.V.I.S / MAIS+ Framework Agent
**Date**: 2026-03-05
**Session ID**: session-11
**Output Path**: .claude/docs/ai/github-playbook/10x/session-11.md
**MAIS+ Version**: v3.0
**Sessions Prior**: 1 (Webhook Bus / Projects v2 / AI Triage / Release Pipeline) + 2 (CI Triage Agent / Release Automation / Projects v2 Bidirectional / Cross-Branch Awareness)
**New Territory**: Security Intelligence / Code Provenance / Vitality Index / GitHub App Architecture

---

*Powered by MAIS+ Framework -- Strategic Product Thinking*
