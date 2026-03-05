# 10x Analysis: GitHub Operations Playbook
**MAIS+ Framework Strategic Product Thinking**
Session 15 | Date: 2026-03-05 | Analyst: M.A.R.V.I.S / MAIS+ Agent

> Sessions 1 & 2 covered: webhooks->Telegram, release automation, board sync, CI triage, PR review agent, branch lifecycle, label automation, multi-repo support. Session 15 explores orthogonal angles: Security, Temporal Analytics, Institutional Memory, Platform Distribution.

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|----------|
| Existing Resources | `github-actions.js` (16 functions), `release-gate.js` (production quality verdict), `framework-health.js` (26-check health score), `maisMemory.json`/`frameworkMemory.json`/`agentMemory.json` (3-tier memory), `self_correction/metrics_2026-03-05.jsonl` (behavioral telemetry), 22 test suites, 289 commits. |
| Available Data | Full git log (289 commits, 23+ days), commit type distribution (feat/fix/chore/refactor), CI run history (2-OS matrix), issue lifecycle data (13 open, unknown closed count), 3 Projects v2 boards with field schemas, dependency tree (JS/Python/PowerShell). |
| Patterns | 289 commits but 0 CVE checks, 0 SBOM, 0 secret scanning. Rich commit/issue dataset unused for analytics. Memory system stores session learnings but git history encodes architectural decisions not captured in memory. |
| Tech Debt | 0 security scanning (CodeQL/Dependabot/secret scanning). Dependency versions unpinned in package.json (inferred). No SBOM. No SAST. PAT stored in settings.local.json (single secret, not rotated automatically). No SHA-pinned GitHub Actions (using @v4, not @sha). No issue-to-commit traceability report. `workflow dispatch` not implemented. |

### User Understanding

| Dimension | Insight |
|-----------|----------|
| Real Personas | Solo developer (Ghenwy) building an enterprise-grade AI framework. References to future team (Juan, Maria in git-sync skill). Framework positioned as production-ready (certifications/production-ready-2026-03-05.json exists). |
| Jobs To Be Done | Prove production-readiness credibly. Recover decisions made weeks ago. Know when security risks enter. Understand framework evolution trajectory. Eventually: distribute framework to others. |
| Pain Points | 289 commits contain architectural decisions invisible to agents starting new sessions. Security posture unknown (no scanning). Development velocity trends unknown. No way to query "why was this changed?" without manual git archaeology. Framework is claimed v10.3.2 but not distributed anywhere. |
| Latent Needs | "Security clearance" for each release. Analytics proving framework health trend upward. Queryable commit history as institutional memory. PAT rotation automation. MAIS+ as installable artifact for other projects. |

### Market Position

| Aspect | Analysis |
|---------|----------|
| Competitors | Semgrep (SAST), GitHub Advanced Security (secret scanning + CodeQL), Snyk (CVE), FOSSA (SBOM), Renovate (dependency updates), Release Please (release automation already covered). None integrate with AI agent hierarchies. |
| MAIS+ Differentiators | Framework produces quality verdicts (release-gate.js PASS/BLOCK) but does not produce security verdicts. Adding security posture as a first-class framework output would be unique. 289 commits + 3-tier memory = unique institutional knowledge corpus no generic tool has. |
| Emerging Trends | SBOM mandates (Executive Order 14028, NTIA). SLSA framework (supply chain security levels). OIDC tokens replacing PATs (GitHub, GitLab). AI-assisted security triage. Dependency drift detection as CI check. |

---

## Current Value Assessment

**Core Problem Solved**: Framework-aware GitHub CLI interface protecting safe git operations and CI visibility.
**Current Limitations**: Zero security posture awareness. 289 commits worth of institutional knowledge is dark (not queryable). Development velocity entirely unmeasured. Framework v10.3.2 cannot be installed by anyone else. No SHA-pinning on Actions (supply chain risk).
**MAIS+ Value Prop**: The combination of AI agents + quality gates + memory = unique basis for security-aware, analytics-rich, distributable framework tooling that no generic DevOps tool matches.

---

## 4 GAME-CHANGERS (Massive Opportunities)

---

### GC1. MAIS+ Security Posture Automation

**Concept**: A first-class security layer integrated into the GitHub playbook stack. Four pillars: (1) CVE tracking via `npm audit --json` + `pip-audit` parsed and severity-scored by MAIS+ agent, (2) Secret scanning with custom patterns (PAT format, settings.local.json keys) enforced as pre-push git hook, (3) SBOM generation on every release, (4) Security posture score (0-100) tracked over time in `frameworkMemory.json` and gated in `release-gate.js`. The release gate already produces PASS/BLOCK -- this adds a `security_score >= 80` condition to that verdict.

**Why 10x**: The framework claims production-readiness (production-ready-2026-03-05.json). Production-ready without security posture tracking is a hollow claim. One critical CVE in a JS dependency silently entering the codebase invalidates every "production-ready" certification. Adding security posture automation makes the certification verifiable, not just asserted.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0 CVE checks across 85% JS codebase + 14% Python. 0 secret scanning (PAT in settings.local.json is gitignored but no enforcement). 0 SBOM. Production-ready certification exists but has no security dimension. Framework has `production-ready-2026-03-05.json` with 0 security checks. |
| Target Persona | Ghenwy operating framework for enterprise use. Future: external teams adopting MAIS+ who need security guarantees. |
| Why Now | Executive Order 14028 mandates SBOM for software used in US government. SLSA framework gaining adoption. `release-gate.js` is the perfect injection point. `npm audit` is a one-command call. The most expensive part (integration point) already exists. |
| Must-Be-True | 1) `npm audit --json` parseable into severity-scored report. 2) `release-gate.js` extensible (it is -- modular check design). 3) Custom secret patterns catchable via pre-push hook (git hooks exist via Husky or manual). [RISKIEST: npm audit false positives blocking legitimate releases] |
| Metric Delta | CVE detection: 0% -> 100% of known CVEs. Secret scan coverage: 0% -> pre-push enforcement. Release security score: undefined -> quantified 0-100. SBOM: absent -> generated on every release. |
| MAIS+ Alignment | `production-ready-2026-03-05.json` + `release-gate.js` = quality architecture. Security posture completes the triad: quality + correctness + security. |
| Fallback Plan | If false positives block releases: `--ignore-audit` flag with documented justification required. Advisory-only mode for first 30 days. Still 80% value (visibility without enforcement). |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Automate security scanning as release gate |
| Why 1 | No CVE checks exist despite production-ready claim |
| Why 2 | Production-ready without security verification is unverifiable |
| Why 3 | Security scanning was never added because it felt optional |
| Why 4 | No business driver made security urgent for a solo dev |
| **ROOT PROBLEM** | **The framework certifies itself without security evidence. Certification is asserted, not proven.** |
| Best Solution? | Yes. Automated security posture score tied to release gate is the canonical solution. |
| Alternative? | GitHub Dependabot (free, automatic). Gets dependency updates but not CVE scoring or SBOM. Covers 40% of the need. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | npm audit false positives from dev-only dependencies. Python pip-audit misses transitive deps. Secret scanning pattern too broad -> too many false positives. |
| Killer Threats | GitHub Advanced Security (GHAS) is free for public repos, covers secret scanning + CodeQL. Private repos need paid plan. M.A.I.S is private. |
| Worst Case | Aggressive CVE policy blocks release for a dev-dependency vulnerability with no production impact. Mitigation: separate dev/prod dependency scoring with different thresholds. |
| Validation Path | Run `npm audit --json` now. Count CRITICAL/HIGH findings. If 0: baseline established. If >0: prioritization data gathered. Zero-cost validation. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Add `npm audit` call to release-gate.js, fail on CRITICAL |
| R2 Refined | Parse JSON output, score by severity (CRITICAL=-30/HIGH=-10/MEDIUM=-3). Add pip-audit for Python. Secret pattern pre-push hook. Security score added to `frameworkMemory.json` trend. |
| R3 Mature | Security posture score (0-100) as release-gate condition (threshold: 70). SBOM generated on release. Advisory-only mode for first cycle. Custom ignore list for acceptable dev-dep CVEs with documented rationale. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **[Fire] 86/100 MUST DO**
- **Confidence**: High -- npm audit is one command, release-gate.js is extensible
- **Effort**: 2-3 days
- **Unlocks**: Verifiable production-readiness, SBOM for enterprise adoption, credible security certification
- **Remaining Risks**: False positives blocking releases -> Advisory-only mode for 30-day calibration period

---

### GC2. Development Intelligence Engine (Temporal Analytics)

**Concept**: Transform 289 commits of raw git history + CI runs + issue data into a living analytics dashboard. Tracks: commit velocity trends (commits/day, feat:fix ratio), CI green rate over time (is CI getting healthier or more fragile?), issue cycle time (open-to-close days), PR throughput, and a composite "Framework Health Trajectory Score." Output: JSON report in `.claude/Framework/reports/` + TUI panel + weekly Telegram summary. Answers: "Is MAIS+ getting better or worse over time?"

**Why 10x**: Every sprint produces output but nobody can answer "are we accelerating or decelerating?" or "when did CI health start degrading?" The 289-commit dataset is a rich signal nobody is reading. Development intelligence turns retrospective guessing into forward-looking data-driven decisions.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 289 commits span 23+ days with 0 velocity metrics. CI history exists via API (run results per commit) but never aggregated. Issue cycle time: unknown. feat:fix ratio: unknown. Are agents introducing more bugs than features? Unknown. `framework-health.js` scores a snapshot but not a trend. |
| Target Persona | Ghenwy during sprint retrospectives. MAIS+ agents that need to self-assess framework evolution trajectory. |
| Why Now | `git log --pretty=format:...` is instantly queryable. GitHub API `/actions/runs` returns per-run results. `aggregate_daily_2026-03-05.json` already tracks self-correction metrics -- the infrastructure pattern exists. 289 commits = statistically significant dataset. |
| Must-Be-True | 1) Git log parseable into structured commit objects (type, date, files changed). 2) API rate limits allow fetching N runs without hitting ceiling. 3) Trend data meaningful even with single contributor. [RISKIEST: rate limits on run history fetch -- 289 runs of history requires pagination] |
| Metric Delta | Development trajectory visibility: 0% -> quantified score with trend. Sprint-level decision quality: gut feeling -> data-backed. CI health trend: unknown -> graphed over time. |
| MAIS+ Alignment | MAIS+ already tracks self-correction metrics daily. Extending this to full development intelligence is a natural evolution. The metrics infrastructure (aggregate_daily, metrics_YYYY-MM-DD.jsonl) is the exact pattern to replicate for git analytics. |
| Fallback Plan | If API rate limits are hit: local-only analytics from `git log` (no CI data). Still 70% value -- commit velocity and feat:fix ratio are computable without API calls. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Temporal analytics over git history and CI data |
| Why 1 | 289 commits of development signal is completely dark |
| Why 2 | Without trends, framework health is a snapshot not a trajectory |
| Why 3 | Nobody reads the data because no tool collects it |
| Why 4 | Data existed since day 1 but collection never prioritized |
| **ROOT PROBLEM** | **MAIS+ can tell you framework health NOW but cannot tell you if it is improving or declining. Trajectory is invisible.** |
| Best Solution? | Yes. Temporal metrics pipeline is the canonical solution. Already partially built (aggregate_daily pattern). |
| Alternative? | GitHub Insights (built-in). Shows contributor stats but no custom metrics, no AI-aware dimensions. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Commit message non-conformance skews feat:fix ratio. Single contributor stats are inherently narrow. CI history pagination expensive on rate limits. |
| Killer Threats | GitHub repository insights (free, built-in). Misses MAIS+-specific metrics (agent usage, skill invocations, memory entries). |
| Worst Case | Metrics show negative trend -> discouraging rather than actionable. Mitigation: always pair trend with specific "what changed when" context, not just the number. |
| Validation Path | Run `git log --pretty=format:"%H|%ae|%ai|%s" --all > commits.json` locally. Parse with JS script. Compute feat/fix/chore distribution. 1 hour to validate signal quality. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | `git log` parser -> commit type distribution + velocity per week |
| R2 Refined | Add CI green rate from API runs. Add issue cycle time from issues API. Composite health trajectory score (0-100). Store in `aggregate_weekly.json` alongside existing `aggregate_daily`. |
| R3 Mature | Weekly Telegram report: "Week 9: velocity +12%, CI green rate 87%, avg issue cycle 3.2d, trajectory: IMPROVING." TUI panel showing 4-week trend sparkline. Agent-queryable via frameworkMemory. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **[Fire] 84/100 MUST DO**
- **Confidence**: High -- git log is always available, CI data from existing API
- **Effort**: 2-3 days
- **Unlocks**: Data-driven sprint decisions, trajectory visibility, agent self-assessment of framework evolution
- **Remaining Risks**: API rate limits on CI history -> local-git-only fallback preserves 70% value

---

### GC3. Institutional Memory Recovery via Git Intelligence

**Concept**: A queryable layer over commit history, issues, and PRs that answers "why was X changed?" and "what was decided about Y?" in natural language. Triggered via `/mais-git-query "why did we remove the cascade module?"` or from agent sessions at startup. The system correlates: commit hash -> commit message -> linked issue (via `#N` reference) -> issue body/comments -> PR description. Stores extracted architectural decisions as `K-XXXXXX` entries in `frameworkMemory.json` automatically after each query, building a self-populating ADR (Architecture Decision Record) database from existing git history.

**Why 10x**: Every MAIS+ session starts cold despite 289 commits of accumulated decisions. The 3-tier memory system stores what agents learned -- but the WHY behind every code change is buried in git log and GitHub issues. This makes institutional knowledge recoverable without manual archaeology. For an AI-first framework where agents operate autonomously, queryable decision history eliminates context loss between sessions.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 289 commits contain architectural decisions invisible to new sessions. `frameworkMemory.json` and `maisMemory.json` capture session learnings but not git history decisions. `.claude/Memory/` requires human curation. At 289 commits, manually reviewing history takes hours. New agents starting a session have no access to "why we chose X over Y" in commit 47. |
| Target Persona | MAIS+ agents at session start. Ghenwy when investigating "who changed what and why." Future contributors onboarding to the codebase. |
| Why Now | `git log --grep`, `git show`, `git blame` are all CLI-accessible. GitHub API returns issue bodies and PR descriptions. The missing piece is a structured query layer + K-XXXXXX storage. `frameworkMemory.json` schema is already defined. This is a bridge between git history and the memory system. |
| Must-Be-True | 1) Commit messages follow Conventional Commits consistently enough to parse intent. 2) Issue references (`#N` in commits) are reliably present. 3) `frameworkMemory.json` schema accepts auto-generated K-XXXXXX entries without conflicts. [RISKIEST: commit message quality -- some commits may be too terse to extract meaningful decisions] |
| Metric Delta | Architectural decision recovery time: 15-60 min manual -> 5-10 seconds automated. K-XXXXXX entries per session: ~3-5 manual -> 10-20 auto-populated from git history queries. Context loss between sessions: HIGH -> LOW (decisions are queryable, not buried). |
| MAIS+ Alignment | MAIS+ Memory is a 3-tier system explicitly for preserving knowledge. Git history is the largest and richest knowledge store the framework has -- yet completely disconnected from the memory system. Bridging them is the most natural MAIS+ evolution possible. |
| Fallback Plan | If commit message quality is too low for decision extraction: store commits as raw references (hash + message + date) without interpretation. Still enables exact-match search. 60% value. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Query git history for architectural decisions in natural language |
| Why 1 | 289 commits of decisions are invisible to new agent sessions |
| Why 2 | Context loss between sessions is a recurring pain (MAIS+ memory exists to solve this) |
| Why 3 | Memory is manually curated but git history is automatic and complete |
| Why 4 | Git is a structured database of changes -- nobody treats it as a knowledge base |
| **ROOT PROBLEM** | **The richest knowledge store in the project (git history + issues + PRs) is completely disconnected from the AI memory system designed to preserve knowledge. 289 decisions are dark.** |
| Best Solution? | Yes. A query layer + auto-K-XXXXXX writer is the canonical bridge. |
| Alternative? | Manual ADR documents in `Framework/docs/`. Requires human discipline. Already de-facto failing (ADRs not written). |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Terse commit messages ("fix typo", "update") produce low-quality K-XXXXXX entries. Issue bodies may be minimal. No cross-PR conversation context. |
| Killer Threats | GitHub Copilot "explain this PR" feature (exists in GitHub.com). Misses MAIS+ agent integration and frameworkMemory persistence. |
| Worst Case | Auto-generated K-XXXXXX entries pollute frameworkMemory with low-quality data -> agents trained on noise. Mitigation: confidence threshold for storage (only store if commit + issue body exceed N tokens of context). |
| Validation Path | Query `git log --grep="#" --oneline` to count commits with issue references. If >20 commits reference issues, extraction is viable. Run immediately, zero cost. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | CLI tool: `git-query "keyword"` -> returns matching commits + linked issues |
| R2 Refined | Structured output: commit hash + message + issue body + PR description. Confidence scoring per result. Claude agent summarizes into decision statement. |
| R3 Mature | Auto-populate K-XXXXXX on query hit. Session startup hook reads last 50 commits for architectural decisions and warm-loads frameworkMemory. `/mais-git-query` skill exposed to all agents. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **[Fire] 84/100 MUST DO**
- **Confidence**: Medium -- depends on commit message quality; validated by running `git log --grep="#"` first
- **Effort**: 3-4 days
- **Unlocks**: Zero context loss between sessions, auto-populated ADR database, agent institutional memory from day 1 of any new session
- **Remaining Risks**: Commit message quality too low -> confidence-threshold filter + raw-reference fallback

---

### GC4. MAIS+ Framework Distribution via GitHub Packages

**Concept**: Package the MAIS+ Framework as a publishable npm package (`@mais-plus/framework`) distributed via GitHub Packages. A consumer runs `npx @mais-plus/framework init` to scaffold the complete `.claude/` directory (agents, skills, commands, rules, core scripts) in any project. Versioned GitHub Releases become installable artifacts. `framework-health.js` becomes `npx @mais-plus/health`. This transforms MAIS+ from "a config folder in one repo" into "a distributable enterprise framework."

**Why 10x**: Currently MAIS+ is locked inside `M.A.I.S` repo. The framework has 34 agents, 38 skills, 12 commands, 18 shared utilities -- but they can only be used by cloning this specific repo. Packaging enables: (1) other projects to adopt MAIS+ without copying, (2) version-pinned framework dependencies, (3) update propagation (`npm update @mais-plus/framework`), (4) an ecosystem play. This is the platform shift from tool to framework-as-a-product.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | MAIS+ is described as "Enterprise autonomous software development framework" but cannot be installed in any enterprise project. 0 external consumers possible without forking the entire repo. Framework v10.3.2 has no installable artifact. The gap between "framework" claim and "distributable framework" reality is 100%. |
| Target Persona | Other developers who want AI-first development tooling. Teams at examplecorp or other organizations using MAIS+ methodology. Future: companies adopting MAIS+ as their dev standard. |
| Why Now | GitHub Packages supports npm packages for private repos with repo-scope PAT (VERIFIED). Releases API is next to be implemented. Package.json already exists. The primary missing element is the `scripts/init.js` scaffolder and a `package.json` configured for publishing. |
| Must-Be-True | 1) GitHub Packages supports private package distribution with current token scopes. 2) `.claude/` scaffold is modular enough to be templated (not hardcoded to M.A.I.S repo). 3) Consumers have GitHub Package registry access. [RISKIEST: secrets/PAT patterns in scaffold must be replaced with placeholders on publish] |
| Metric Delta | External adoptability: 0 projects -> installable in any Node.js project. Time to onboard new project to MAIS+: days (manual copy) -> minutes (`npx init`). Framework version propagation: impossible -> `npm update`. |
| MAIS+ Alignment | "Enterprise autonomous software development framework" requires enterprise distribution mechanics. Packaging is the minimum viable distribution. Makes MAIS+ a product, not a personal tool. |
| Fallback Plan | If GitHub Packages complexity is high: publish init script as standalone GitHub Release asset (`.tar.gz`). Still enables distribution. 60% value. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | secrets in scaffold accidentally published (SEC-TOKEN-001 violation). Repo-specific paths hardcoded in scripts (not portable). Package too large (169KB of scripts vs npm etiquette). |
| Killer Threats | GitHub Copilot Workspace (provides project scaffolding). Misses MAIS+ agent hierarchy and memory system. |
| Worst Case | Published package contains real PAT references or hardcoded paths -> security incident. Mitigation: automated scan of package contents before publish (grep for known patterns). |
| Validation Path | Create minimal `package.json` with `private: false` and `name: "@mais-plus/framework"`. Attempt `npm publish --dry-run --registry https://npm.pkg.github.com`. Validates publish pipeline in 30 minutes. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Package `.claude/` directory as npm artifact. `scripts/init.js` copies scaffold to target project. |
| R2 Refined | Template variables replace hardcoded paths/owner/repo. Secret patterns scrubbed from scaffold. Postinstall script verifies Node version and creates `.env.example`. Add `@mais-plus/framework update` command. |
| R3 Mature | Versioned GitHub Releases = npm package versions. `npx @mais-plus/framework init [--tier poc/mvp/production]` scaffolds scoped config. Private registry via GitHub Packages. Public CLI docs in GitHub Pages. |

**Final Assessment**:
- **Scoring**: Reach[1]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **[OK] 73/100 STRONG**
- **Confidence**: Low-Medium -- path portability and secret scrubbing require significant work
- **Effort**: 1 week
- **Unlocks**: External adoption, ecosystem play, commercial viability, framework-as-a-product identity
- **Remaining Risks**: Secret scrubbing must be automated and verified -> Pre-publish CI check mandatory

---

## 6 MID-RANGE IMPROVEMENTS

---

### MR1. OIDC Token Authentication (Replacing PAT)

**What**: GitHub Actions OIDC tokens replace the manually managed PAT in settings.local.json. For CI workflows: zero PAT needed, zero expiry risk. For local CLI: GitHub Apps token with automatic 1-hour rotation. Documents migration path in playbook.
**Why Powerful**: PAT in settings.local.json has no expiry check, no rotation automation, and is a single point of credential failure. OIDC is the modern standard (GitHub, GitLab, Hashicorp all pushing it). Eliminates the most common CI failure cause across teams: expired PATs.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| PAT in settings.local.json has no expiry automation. CI could fail silently with expired token. OIDC token: 0 expiry risk, 0 rotation burden. | Ghenwy + future CI contributors | GitHub OIDC provider supported in Actions since 2021. `secrets.GITHUB_TOKEN` available in all Actions runs for free. | OIDC requires permissions block in workflow YAML. Local CLI still needs PAT (OIDC is server-side only). | PAT rotation incidents: potential -> 0 for CI. Secret exposure surface: 1 file -> 0 for CI operations. | SEC-TOKEN-001 is a hard MAIS+ rule. OIDC is the canonical SEC-TOKEN-001 compliance path for CI. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| OIDC misconfiguration causes all CI to fail on first run | None | All workflows broken until rollback. Mitigation: test in separate `notify-oidc-test.yml` before migrating main workflow | Add `permissions: { contents: write, id-token: write }` to existing test.yml and verify GITHUB_TOKEN scopes. |

**Refinement**: R1: document OIDC in playbook section 1 -> R2: add `permissions` block to test.yml, use `GITHUB_TOKEN` for all read operations -> R3: GitHub App token for local CLI (1-hour TTL, automatic refresh).

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 73/100**
**Effort**: 1 day | **Unlocks**: Zero PAT rotation burden for CI, SEC-TOKEN-001 compliance, zero secret exposure in CI logs

---

### MR2. Repository Health Score Dashboard

**What**: Aggregate metric computed weekly: issues age (avg days open), PR cycle time (hours from open to merge), CI green rate (% of runs passing), branch staleness count, documentation coverage. Composite score 0-100. Stored in `.claude/Framework/reports/repo-health/`. Displayed in TUI sidebar and weekly Telegram message.
**Why Powerful**: `framework-health.js` scores framework code health. `release-gate.js` scores release readiness. Neither scores repository operational health. This completes the triad. Three health signals: code quality + release readiness + repo operations.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| CI green rate, issue age, PR cycle time are undefined. No operational health metric. | Ghenwy during retrospectives | 3 health scripts exist. TUI displays health data. Weekly aggregate_daily pattern exists. | GitHub API accessible. git log local. Issues API returns updated_at. | Operational health visibility: 0% -> weekly scored report. Response to degradation: reactive -> proactive. | MAIS+ Framework is committed to measurable quality at every level. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Low issue-close rate makes score pessimistic, discouraging work | None | Score creates anxiety rather than insight. Mitigation: frame as "trajectory" not "grade" -- arrows (improving/stable/declining) matter more than absolute score | Compute score once manually from current data before building automation. |

**Refinement**: R1: script computing 5 metrics from git + API -> R2: composite score + trend vs last week -> R3: TUI panel + weekly Telegram message + store in `aggregate_weekly.json`.

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 72/100**
**Effort**: 1-2 days | **Unlocks**: Operational health visibility, proactive degradation detection, third health pillar alongside code + release

---

### MR3. `workflow dispatch` Command

**What**: `github-actions.js workflow trigger <workflow-name> [--branch master] [--inputs key=value]` triggers any GitHub Actions workflow manually via `POST /repos/{owner}/{repo}/actions/workflows/{id}/dispatches`. Currently the CLI can only watch, cancel, and rerun -- cannot trigger fresh runs.
**Why Powerful**: `workflow_dispatch` trigger exists in `test.yml` but is only accessible via GitHub UI. CLI trigger enables agents to run CI on-demand without pushing code, useful for verifying a fix before committing or triggering auxiliary workflows (release, notify).

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| No CLI trigger for workflow_dispatch. Agents cannot trigger CI runs without a code push. | MAIS+ agents in automated pipelines. Ghenwy verifying fixes. | `workflow_dispatch` already defined in test.yml. API endpoint documented. `workflow` scope on PAT already present. | One API call. No new infrastructure. | CI trigger friction: push required -> one CLI command. Agent ability to verify: 0% -> on-demand. | Determinism requires full control over CI triggers. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Agent triggers workflow in a loop (unintentional rapid-fire runs) | None | Rate limit hit + unnecessary Actions minutes consumed | Add `--confirm` flag for non-interactive use. Log all dispatches to .claude/Framework/temp/. |

**Refinement**: R1: `workflow trigger <id> [--branch] [--ref]` -> R2: name-based lookup (not just ID) -> R3: `--wait` flag that polls until completion and returns result inline.

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 70/100**
**Effort**: 0.5 days | **Unlocks**: On-demand CI from agents, pre-push verification, auxiliary workflow triggers

---

### MR4. SHA-Pinned Actions Security Hardening

**What**: Audit current workflow YAML for `uses: action@v4` patterns and replace with `uses: action@{sha}` (specific commit SHA). Add workflow to monthly-check if SHAs need updating. Documents rationale in playbook security section.
**Why Powerful**: Using `@v4` means any malicious update to the action repository is automatically pulled into CI. `actions/checkout@v4` is particularly sensitive -- it has write access to the workspace. SHA pinning is SLSA Level 1 compliance and a supply chain security best practice. GitHub itself recommends it.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| test.yml uses `actions/checkout@v4` and `actions/setup-node@v4` -- both unpinned. Supply chain attack vector open. | Framework targeting enterprise production use. | SLSA adoption accelerating. GitHub recommends SHA pinning in official docs. MAIS+ claims production-ready. | SHA values fetchable via `gh api repos/actions/{action}/git/refs/tags/{version}`. 2 actions to pin = minimal effort. | Supply chain attack surface: open -> closed. SLSA compliance: 0 -> Level 1. | production-ready-2026-03-05.json should include supply chain security verification. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| SHA pinned to vulnerable version and not updated for months | None | CI runs vulnerable action. Mitigation: Dependabot for Actions (free, auto-creates PRs when actions have new versions) | Fetch current SHA for checkout@v4 and setup-node@v4 via GitHub API. Verify in test.yml update. |

**Refinement**: R1: pin 2 actions in test.yml to current SHAs -> R2: add Dependabot for Actions (`dependabot.yml` with `package-ecosystem: github-actions`) -> R3: add SHA verification to `framework-health.js` checks.

**Scoring**: Reach[1]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **[OK] 67/100**
**Effort**: 2-3 hours | **Unlocks**: Supply chain hardening, SLSA Level 1, credible security posture

---

### MR5. Issue-to-Commit Traceability Matrix

**What**: Script generating a traceability report: for each closed issue, list commits referencing `#N`. For each commit with `#N` reference, list linked issue title/status. Output: `.claude/Framework/reports/traceability/YYYY-MM-DD.json`. Queryable: "what code changes closed issue #5?" in 1 command.
**Why Powerful**: Development auditing requires connecting business requirements (issues) to code changes (commits). Currently zero traceability. When a bug is reported, identifying which commits introduced it requires manual git archaeology. Automated matrix enables impact analysis and audit evidence.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| No systematic mapping from issues to commits. Post-facto bug investigation requires manual git blame. | Ghenwy during bug investigation. Future: compliance audits. | `git log --grep="#"` finds referenced commits. Issues API returns state. 289 commits = immediate corpus. | At least 20% of commits reference issue numbers (estimate; `git log --grep="#" --oneline` will verify). | Issue investigation time: 15-30 min manual -> 5 seconds automated. Audit evidence: none -> exportable JSON report. | Contract Integrity rule: all changes should be traceable. This enforces traceability automatically. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Low issue-reference rate in commits makes matrix sparse | None | Matrix shows 10 commits linked vs 289 total -- reveals convention gap not tool gap. Mitigation: use output to drive commit discipline, not hide it | Run `git log --oneline --grep="#" | wc -l` to count referenced commits. Immediate signal. |

**Refinement**: R1: parse git log for `#N` references, cross-reference with issues API -> R2: bidirectional index (issue->commits AND commit->issues) -> R3: store in reports/traceability/, expose via `github-actions.js trace issue <N>` and `trace commit <sha>`.

**Scoring**: Reach[1]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 68/100**
**Effort**: 1 day | **Unlocks**: Audit evidence, fast bug investigation, convention compliance visibility

---

### MR6. `pr diff` and `pr files` Commands

**What**: `github-actions.js pr diff <number>` shows files changed in a PR without checkout. `pr files <number>` lists changed file paths with addition/deletion counts. Both use `/repos/{owner}/{repo}/pulls/{pull}/files` endpoint.
**Why Powerful**: Currently reviewing a PR requires either checking out the branch or navigating to GitHub.com. For agents operating in CI pipeline context, being able to inspect PR changes programmatically enables domain-aware routing (which agent handles this diff?) and scope estimation (how large is this PR?).

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| PR file inspection requires branch checkout or GitHub.com. Agents cannot inspect PR diff programmatically. | MAIS+ agents routing PR reviews. Ghenwy assessing PR scope before review. | PR files API is stable and documented. Token scope sufficient (`repo`). Enables GC4 AI PR review from session 1 & 2. | PR files API returns patch data suitable for agent consumption. | PR scope assessment time: branch checkout (2-5 min) -> API call (2 seconds). Agent PR review capability: 0% -> on-demand. | Determinism: agents need programmatic access to what they're reviewing. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Large PR (1000+ file changes) returns truncated patch data | None | Agent reviews incomplete diff, misses critical changes. Mitigation: `pr files` returns counts first; agent decides whether to fetch full patch. | Test against current open PRs (0 currently) -- test against last merged PR. |

**Refinement**: R1: `pr files <N>` -> list of changed files with counts -> R2: `pr diff <N>` -> full patch in unified diff format -> R3: `pr diff <N> --agent` -> structured JSON consumed by mais_reviewer agent.

**Scoring**: Reach[1]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 66/100**
**Effort**: 2-3 hours | **Unlocks**: Agent PR review capability, scope estimation, domain routing for review assignments

---

## 10 GEMS (Quick Wins)

---

### Gem 1. `commits` Command

**What**: `github-actions.js commits [n] [--branch name]` shows last N commits (hash, type, message, date, author) from GitHub API. Currently only accessible via local `git log`.
**Impact**: Agents in remote/CI contexts can query commit history without local git access. Used by development intelligence (GC2) and traceability (MR5).
**Effort**: 1-2 hours (GET `/repos/{owner}/{repo}/commits` with pagination)
**Why Gem**: The API endpoint exists, is verified, and is one of the most useful missing commands.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[Fire] 85/100**

---

### Gem 2. Branch Protection Quick-Enable

**What**: `github-actions.js protect master` calls `PUT /repos/{owner}/{repo}/branches/master/protection` with sensible defaults: require CI pass, no force push, no deletions. Currently master is completely unprotected.
**Impact**: Prevents accidental `git push --force master` from corrupting shared history. The most common catastrophic solo-dev mistake.
**Effort**: 1-2 hours (single API call, settings are well-defined)
**Why Gem**: High-stakes protection with minimal effort. One command prevents the worst possible git accident.

**Scoring**: Reach[2]/Impact[3]/Effort[3] -> **[Fire] 89/100**

---

### Gem 3. `npm audit` Health Check in `framework-health.js`

**What**: Add `npm audit --audit-level=critical` as a check in `framework-health.js`. Returns [OK] if no CRITICAL CVEs, [FAIL] if any. Zero new infrastructure -- one additional check function.
**Impact**: First security check added to framework health. CRITICAL CVE discovered before it becomes a release blocker.
**Effort**: 1 hour (child_process.execSync('npm audit --json'), parse, check severity)
**Why Gem**: Foundational security check. Maximum security impact per line of code.

**Scoring**: Reach[2]/Impact[3]/Effort[3] -> **[Fire] 88/100**

---

### Gem 4. Dependabot Configuration

**What**: Create `.github/dependabot.yml` configuring automated dependency updates for: `npm` (weekly, grouped), `pip` (weekly), `github-actions` (monthly). Creates PRs automatically when dependencies have updates.
**Impact**: Dependency freshness: 0% automated -> 100%. Security patches land automatically without manual monitoring.
**Effort**: 15 minutes (YAML file, no code)
**Why Gem**: 15-minute configuration enables permanent automated dependency hygiene.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[Fire] 85/100**

---

### Gem 5. `--json` Output Flag for All Commands

**What**: Add `--json` flag to `issues`, `prs`, `runs`, `workflows` commands. Returns structured JSON instead of formatted text. Enables agent consumption and piping to other tools.
**Impact**: Agent-consumable output: 0% -> 100% of read commands. MAIS+ agents can process GitHub state programmatically.
**Effort**: 2-3 hours (add JSON.stringify(result) branch when `--json` arg detected)
**Why Gem**: Enables entire agent ecosystem to consume GitHub data. Small flag, huge leverage.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 80/100**

---

### Gem 6. Issue Comment with Markdown Support

**What**: Extend `issue comment` command to support markdown template variables: `issue comment <N> --template ci-failure --data "{run_id: 123}"`. Pre-built templates: `ci-failure`, `pr-merged`, `analysis-complete`, `sprint-update`.
**Impact**: Consistent, professional issue comments from agents. Currently raw text only.
**Effort**: 2-3 hours (template map + string interpolation)
**Why Gem**: Every MAIS+ agent that comments on issues benefits immediately. Consistent brand voice in GitHub.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 76/100**

---

### Gem 7. `git log` vs `releases` Gap Alert

**What**: `github-actions.js status` output includes: "Commits since last release: N (last release: never)". Currently 289 commits, 0 releases -- this gap is invisible. Alert if gap > 50 commits.
**Impact**: Release pressure made visible. Every `status` call reminds that 289 commits have no release artifact.
**Effort**: 30 minutes (compare git commit count to last release tag)
**Why Gem**: Behavioral nudge. The number "289 commits unreleased" displayed daily will trigger action.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 80/100**

---

### Gem 8. CODEOWNERS File

**What**: Create `.github/CODEOWNERS` mapping: `/.claude/agents/ @Ghenwy`, `/.claude/skills/ @Ghenwy`, `/.claude/core/ @Ghenwy`, `* @Ghenwy`. When Juan/Maria join, update to route reviews by domain.
**Impact**: Foundation for team review routing. Zero effort, permanent infrastructure.
**Effort**: 5 minutes (text file)
**Why Gem**: CODEOWNERS takes 5 minutes and is required for any PR-based team workflow.

**Scoring**: Reach[1]/Impact[2]/Effort[3] -> **[OK] 72/100**

---

### Gem 9. `workflow lint` Command

**What**: `github-actions.js workflow lint` fetches workflow YAML via API and checks for: unpinned action versions (`@v4` without SHA), missing `timeout-minutes`, `shell: bash` not set, no cache steps. Returns [OK]/[WARN] per check.
**Impact**: Workflow best practices enforced without GitHub UI. Feeds directly into SHA-pinning (MR4) and framework-health.js (GC1).
**Effort**: 3-4 hours (YAML parse + pattern checks)
**Why Gem**: Detects known workflow anti-patterns in one command. Self-auditing CI configuration.

**Scoring**: Reach[1]/Impact[2]/Effort[2] -> **[OK] 68/100**

---

### Gem 10. Issue Closing Velocity Tracker

**What**: `github-actions.js metrics` computes: issues closed this week (vs last week), average days-to-close, backlog trend (growing/shrinking). Outputs 3-line summary + trend arrow.
**Impact**: Sprint-level performance signal in 1 command. Confirms whether the team is keeping up with or falling behind the backlog.
**Effort**: 2-3 hours (issues API with `state=closed&since=`, date math)
**Why Gem**: Pure signal. No new infrastructure. The questions it answers come up every sprint retrospective.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 80/100**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins

1. **Gem 2: Branch Protection** -- Master unprotected, 15-min catastrophe prevention / 1-2 hours / Zero risk
2. **Gem 3: npm audit in framework-health.js** -- First security check / 1 hour / Immediate CVE visibility
3. **Gem 4: Dependabot** -- 15-min file, permanent dependency hygiene / 15 min / Zero code
4. **Gem 7: Commits-since-release alert** -- Makes 289-unreleased gap visible daily / 30 min / Behavioral nudge
5. **MR3: `workflow dispatch` command** -- On-demand CI trigger for agents / 0.5d / Enables agent autonomy

### Do Next (Weeks 5-12) - Strategic Bets

1. **GC1: Security Posture Automation** -- Verifiable production-readiness / High confidence / All deps exist / 2-3 days
2. **GC2: Development Intelligence Engine** -- Trajectory visibility from 289-commit dataset / High confidence / 2-3 days
3. **MR1: OIDC Token Auth** -- Zero PAT rotation burden for CI / 1 day / SEC-TOKEN-001 compliance
4. **MR2: Repository Health Score** -- Third health pillar completing the triad / 1-2 days

### Explore (Months 3-6) - High-Risk High-Reward

1. **GC3: Institutional Memory Recovery** -- 289 decisions made queryable / Medium confidence (depends on commit quality) / Validate with `git log --grep="#"` first / 3-4 days
2. **GC4: MAIS+ Package Distribution** -- Platform shift from tool to distributable framework / Low-Medium confidence (secret scrubbing risk) / 1 week

### Backlog - Future Consideration

1. **MR5: Traceability Matrix** -- Re-evaluate when compliance audit is required or team expands
2. **MR6: `pr diff` Command** -- Re-evaluate when AI PR review agent (Sessions 1/2 GC4) is implemented (GC4 is a prerequisite consumer)

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Does MAIS+ security posture match its "production-ready" claim? **A**: No. `production-ready-2026-03-05.json` exists but contains 0 security checks. 0 CVE scans, 0 secret scanning, 0 SBOM, 0 SHA-pinned actions. The claim is asserted but not verified. [VERIFIED by examining production-ready JSON and test.yml]
- **Q**: Is the 289-commit dataset valuable for analytics? **A**: Yes -- it spans 23+ days with Conventional Commits enforced, giving feat/fix/chore distribution, velocity trends, and CI correlation potential. Value is high even without the GitHub API (local git log only). [INFERRED]
- **Q**: Can MAIS+ Framework be distributed to other projects? **A**: Not today. 0 packaging, 0 publishable artifact. GitHub Packages infrastructure accessible with current PAT scope. Effort: ~1 week to create installable scaffold. [INFERRED -- requires validation of portability]

### Need Validation

- **Q**: What is current CVE status of JS dependencies? **Validation**: Run `npm audit --json | jq '.metadata.vulnerabilities'` in project root. 5-second command.
- **Q**: How many commits reference issue numbers? **Validation**: `git log --oneline --grep="#" | wc -l`. Determines GC3 feasibility immediately.
- **Q**: Are `.claude/` paths hardcoded or configurable for packaging? **Validation**: `grep -r "\.claude" .claude/core/scripts/ | grep -v "\.json" | head -20`. Determines GC4 portability complexity.

### Blockers

- **Q**: Security posture enforcement threshold -- what CVE severity level blocks a release? **Stakeholders**: Ghenwy -- policy decision. Recommendation: CRITICAL blocks, HIGH warns, MEDIUM/LOW advisory.
- **Q**: MAIS+ distribution intent -- is framework intended for external adoption or staying internal? **Stakeholders**: Ghenwy -- strategic direction determines GC4 priority.

---

## Next Steps - MAIS+ Action Plan

- [ ] **Validate NOW**: `npm audit --json | jq '.metadata.vulnerabilities'` -- zero-cost security baseline
- [ ] **Validate NOW**: `git log --oneline --grep="#" | wc -l` -- determines GC3 feasibility
- [ ] **Build**: Gem 2 (branch protection) -- 15-min catastrophe prevention, zero risk
- [ ] **Build**: Gem 4 (Dependabot config) -- 15-min file, permanent automated hygiene
- [ ] **Build**: Gem 3 (npm audit in framework-health.js) -- 1 hour, first security check
- [ ] **Decide**: Security enforcement threshold (CRITICAL/HIGH/MEDIUM) for GC1 release gate condition
- [ ] **Decide**: External distribution intent -- determines whether GC4 is high or low priority

---

## MAIS+ Session Metadata

**Analyst**: M.A.R.V.I.S / MAIS+ Framework Agent
**Date**: 2026-03-05
**Session ID**: session-15
**Output Path**: .claude/docs/ai/github-playbook/10x/session-15.md
**Source Analyzed**: .claude/core/playBooks/github.md (485 lines, verified 2026-03-05)
**Prior Sessions**: session-1 (webhooks/releases/board/PR-AI), session-2 (CI-triage/release-pipeline/board-GraphQL/PR-reviewer)
**New Angles This Session**: Security Posture / Temporal Analytics / Institutional Memory / Package Distribution
**MAIS+ Version**: v3.0

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
