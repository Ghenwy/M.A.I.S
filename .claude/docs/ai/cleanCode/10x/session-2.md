# 10x Analysis: CleanCode System
**MAIS+ Framework Strategic Product Thinking**
Session 2 | Date: 2026-03-05 | Analyst: MAIS+ Agent

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|---------|
| Existing Resources | 26 YAML profiles + index.yaml + README.md (28 files). Profiles range from v1 (stub) to v5.0 (general, fully developed). 8-section schema: version/stack/policy/scan/core_principles/anti_patterns/clean_patterns/checks/metric_detectors/decision_policy/agent_binding/logging |
| Available Data | Violations logged to `.claude/Framework/logs/` in JSONL format (agent + category + rule_id + result + evidence). Matrix JSON per session. Retention: 30 days |
| Patterns | Every profile has `relation_to_general: { load_order, gates_inherit: true }`. All severity_actions are identical copy across profiles. Anti-pattern IDs follow stack prefix: GEN-*, TS-*, RCT-*, TST-* |
| Tech Debt | [VERIFIED] Path inconsistency: general.yaml `agent_binding.read_index` -> `.claude/CORE/cleanCodeRules/cleanCode/index.yaml` (wrong). Correct: `.claude/core/cleanCode/index.yaml`. v1 profiles (dart, django, dotnet, express, flask, flutter, go, php, rust) likely missing checks/metric_detectors/decision_policy sections. No actual CLI runner exists. No JSON Schema for profiles. Missing stacks: Svelte, Bun, Deno, SvelteKit, Next.js |

### User Understanding

| Dimension | Insight |
|-----------|---------|
| Real Personas | 34 MAIS+ agents (automated consumers at runtime) + human developers writing/editing profiles + mais_analyst_debug invoking rules during code review |
| Jobs To Be Done | "Enforce quality gates across 26 stacks without manual review" + "Guide agents toward clean code patterns" + "Block releases with CRITICAL violations" |
| Pain Points | [VERIFIED] Rules are defined but no tool RUNS them automatically. Agents read YAML but actual linter execution depends on agent initiative. No aggregated violation view. No way to see which rules actually fire in practice vs which are dead |
| Latent Needs | "Show me my project's compliance score" + "Fix what you can automatically" + "Tell me which rules are most violated in my codebase" + "Alert me when my profile is outdated vs the stack's official version" |

### Market Position

| Aspect | Analysis |
|--------|---------|
| Competitors | ESLint (rules only, no AI), SonarQube (enterprise, not agent-native), DeepSource (cloud, external), Semgrep (pattern-only, no AI guidance), CodeClimate (SaaS, no MAIS+ integration) |
| MAIS+ Differentiators | AI-integrated (agents consume profiles at runtime), agent-aware violation matrix format, full dev pipeline integration (PRD -> Plan -> Executor -> Analyst -> Fixer), deterministic evidence-driven output |
| Emerging Trends | AI-powered code review (Copilot, Cursor 2025), real-time enforcement in IDE, auto-fix via LLM, profile-as-code movement (similar to Renovate config, OpenAPI specs), mutation testing as standard QA gate |

---

## Current Value Assessment

**Core Problem Solved**: Provides 26 technology-specific code quality specs that MAIS+ agents reference at runtime to detect anti-patterns, enforce complexity limits, and generate structured violation matrices.

**Who Uses It**: 34 MAIS+ agents (automated) referencing profiles during code analysis + human developers reading profiles to understand expected standards + mais_analyst_debug applying profiles during QA gates.

**Current Limitations**: [VERIFIED] The 26 profiles are documentation-as-spec, not executable enforcement. No CLI runner. No compliance score. No feedback loop from violations to profile improvements. At least 9 "v1" profiles are likely incomplete (missing metric_detectors and decision_policy). Path inconsistency in general.yaml agent_binding.

**MAIS+ Value Prop**: Deterministic, language-aware quality standards that integrate natively with the 34-agent hierarchy and 5-scope QA matrix. Unique in that profiles include `agent_binding` contracts — no competitor links quality rules directly to AI agent execution contracts.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

---

### GC1. MAIS+ CleanCode Runner — Zero-Configuration Enforcement

**Concept**: A CLI tool `node .claude/core/scripts/cleanCode/runner.js` that auto-detects the project stack, loads the matching profile, runs the configured ESLint rules and structural metrics, and outputs a structured violation matrix. Today, profiles define what to detect — nothing actually runs them.

**Why 10x**: 26 profiles transform from aspirational documentation into executable enforcement. Every agent claim of "code quality verified" becomes backed by actual linter output. This is the single biggest gap in the CleanCode system.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 26 profiles define 100+ anti-patterns. 0 of them are enforced automatically. Agents must manually invoke external tools with no guaranteed alignment to profile rules. RUNNABILITY_GAP declared on every quality check |
| Target Persona | mais_analyst_debug + mais_fixer consuming profile checks during QA gates at Production/Enterprise scope |
| Why Now | MAIS+ has 34 agents with consistent agent_binding contracts already defined in each profile. The `metric_detectors` section specifies EXACT tools and configs (eslint_ts with rules, code_metrics algorithms). Infrastructure is ready — only the runner glue is missing |
| Must-Be-True | [RISKIEST] agents can install required ESLint plugins without internet in constrained envs. ESLint plugin version compatibility across 26 stacks. `metric_detectors` algorithms are implementable without native code |
| Metric Delta | Quality gate coverage: 0% automated -> 100% automated. Time per quality check: 15min manual -> 30s automated. False-negative violations: unknown -> measurable |
| MAIS+ Alignment | Direct: release-gate.js already exists as a gate. CleanCode runner becomes a sub-gate. Integrates with `framework-health.js --check all`. Closes the loop on the MAIS+ "evidence required" rule |
| Fallback Plan | If ESLint plugin installation fails: runner outputs partial matrix (structural metrics only: CCN, LOC, nesting) via AST walker. Partial enforcement beats zero enforcement |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | CLI runner that executes CleanCode profiles |
| Why 1 | Because profiles exist but nothing runs them |
| Why 2 | Because agents claim quality without proof |
| Why 3 | Because "evidence required" rule cannot be satisfied without tooling |
| Why 4 | Because MAIS+ is evidence-driven by design but has a quality enforcement gap |
| ROOT PROBLEM | MAIS+ produces "RUNNABILITY_GAP" on every quality claim because execution tooling is missing |
| Best Solution? | Yes — runner closes the gap directly. Profiles already have execution specs in metric_detectors |
| Alternative? | Direct ESLint invocation per-agent (simpler but loses profile abstraction). Less: run only structural metrics (LOC/CCN/nesting) via AST, skip ESLint. More: full SonarQube integration (overkill) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | ESLint plugin version conflicts across 26 profiles. Stack detection ambiguous in monorepos (react + nodejs + typescript all present). Slow: running all checks takes >12 min on large codebases (hits testing.yaml TST-DUR-001) |
| Killer Threats | Agents bypass runner and keep doing manual checks (habit). Node.js version incompatibility with plugins. CI env has no npm access |
| Worst Case | Runner exits 0 (pass) due to plugin failure but violations exist silently. Agent treats exit 0 as verified quality |
| Validation Path | Build runner for 3 profiles only (general, typescript, react) — validate against known-violating files. Measure: correct detection rate >= 90%. Test in CI sandbox before all 26 profiles |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Full 26-profile runner with ESLint + structural metrics, auto-detects stack, outputs matrix JSON | Single process, all or nothing |
| R2 Refined | Modular: structural metrics (fast, native AST) + ESLint layer (optional, per-profile). Exit codes: 0=pass, 1=violations, 2=tool_error (distinguishes quality fail from runner fail) | Separate exit codes prevent silent false-pass |
| R3 Mature | Layered runner: always runs structural (CCN/LOC/nesting via AST) + conditionally runs ESLint if plugins available. `--profile` flag for explicit override. `--json` flag for matrix output. Integrates with release-gate.js as sub-check. Partial results labeled as PARTIAL_ENFORCEMENT, not PASS |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **[Fire] 89**
- **Confidence**: High — metric_detectors already specify tool + config. AST-based structural metrics are stack-independent.
- **Effort**: 3-4 weeks (structural metrics: 1 week; ESLint layer: 2 weeks; integration: 1 week)
- **Unlocks**: Automated QA gates, CI/CD quality blocking, accurate release-gate evidence, RUNNABILITY_GAP elimination
- **Remaining Risks**: ESLint plugin compatibility -> Mitigation: pin plugin versions in runner package.json per profile

---

### GC2. Self-Improving Profile Engine — AI Learns From Real Violations

**Concept**: Violations are already logged to `.claude/Framework/logs/` in JSONL format with `rule_id + result + evidence`. No system reads this data. A Profile Evolution Engine analyzes violation logs across sessions, identifies patterns (most-fired rules, dead rules, systematic false positives), and generates PR-ready YAML patches to improve profiles based on real evidence.

**Why 10x**: CleanCode profiles currently evolve by human intuition. With this engine, profiles evolve based on thousands of real violation data points. Dead rules get removed. Thresholds calibrate to real project patterns. New anti-patterns emerge from recurring violations not yet captured in specs.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0% of profile updates are evidence-based. Unknown number of dead rules (never fire). Unknown false-positive rate per rule. Profile evolution currently requires human reading every YAML + manual threshold adjustment |
| Target Persona | MAIS+ framework maintainer (human) + mais_cto (Challenger agent) that oversees framework quality |
| Why Now | Violation logs exist and are structured (JSONL with required fields). Rule IDs are stable across profiles. 30-day retention means enough data for pattern detection. LLM-native pattern extraction is now trivial |
| Must-Be-True | [RISKIEST] Enough violation data exists in logs (requires runner from GC1 to generate at scale). Rule IDs are consistent across log entries. Proposed profile changes are syntactically valid YAML |
| Metric Delta | Profile accuracy: subjective -> evidence-calibrated. Dead rules: unknown -> identified and pruned. New anti-patterns discovered: 0/session -> N/session from real data |
| MAIS+ Alignment | Aligns with `/mais-learn` philosophy: evidence -> memory -> improvement. Closes the feedback loop that MAIS+ requires. Profiles become a living knowledge base, not static YAML |
| Fallback Plan | If insufficient violation data (runner not yet adopted): run engine against test fixtures with intentional violations. Produces calibration data even before production adoption |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | AI engine that learns from violation logs and improves profiles |
| Why 1 | Because profiles are static but code quality evolves |
| Why 2 | Because static profiles accumulate technical debt (dead rules, wrong thresholds) |
| Why 3 | Because no feedback loop exists between "what violations actually fire" and "what rules say" |
| Why 4 | Because profiles are authored by humans with intuition, not by data |
| ROOT PROBLEM | Quality rules disconnect from reality over time without a feedback mechanism |
| Best Solution? | Yes — logs already capture the signal. The missing piece is analysis + profile patch generation |
| Alternative? | Manual quarterly profile review (cheaper but slow and bias-prone). Simpler: just report violation frequencies without patch generation |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | AI suggests removing a rule that "never fires" but the rule is a critical security check that fires rarely and correctly (low volume ≠ useless). Patches change rule IDs breaking existing violation references in docs |
| Killer Threats | Requires GC1 runner first (dependency). If logs are sparse (low adoption), engine has no data to learn from |
| Worst Case | Engine prunes critical security rule (GEN-CONFIG-001) because it has 0 fires in 30 days — but it should fire rarely and correctly |
| Validation Path | Test on test fixtures with known violations. Require human review gate before any profile patch is applied. Mark suggested patches as DRAFT, never auto-apply |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Engine reads all logs, groups by rule_id, computes fire_rate, suggests removals for 0-fire rules and threshold adjustments | No safety gate, auto-applies patches |
| R2 Refined | Add safety classification: security/critical rules NEVER removed automatically. Threshold changes require fire_rate data from >= 100 executions. All patches require human approval via GitHub PR | Removes auto-apply risk |
| R3 Mature | Engine generates structured report (`.claude/Framework/reports/cleancode-evolution.json`): fire_rates + zero-fire rules flagged (not removed) + threshold drift analysis + new pattern candidates from repeated evidence strings. Human reviews report -> manually applies validated patches. Monthly cadence |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **[OK] 78**
- **Confidence**: Med — depends on GC1 for data. Pattern extraction from JSONL logs is high-confidence. Auto-patch generation is lower-confidence.
- **Effort**: 2-3 weeks (log aggregator: 3 days; pattern extractor: 1 week; patch generator: 1 week; safety gates: 3 days)
- **Unlocks**: Evidence-based profile evolution, dead rule elimination, threshold calibration, new pattern discovery
- **Remaining Risks**: Dependency on GC1 for data volume -> Mitigation: use existing agent logs as seed data even before full runner adoption

---

### GC3. Universal Compliance Score — Continuous Quality Signal

**Concept**: A compliance scoring system that scans a project against all applicable CleanCode profiles and produces a composite score (0-100) per file, module, and project. Score integrates with release-gate.js (block deploy if score < threshold), GitHub PR comments, and a trend dashboard. No such aggregate view exists today.

**Why 10x**: Transforms CleanCode from "we have rules" to "we track and enforce quality continuously." Quality debt becomes visible and quantified. Teams can see if they are improving or degrading. Release gates get a data-driven quality signal.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0 unified quality view across projects. release-gate.js has no CleanCode integration today. Quality claims in PRs are narrative, not quantified. Trend data: nonexistent |
| Target Persona | mais_cto (framework overseer) + human developer reviewing PR quality + release pipeline checking if deploy is safe |
| Why Now | release-gate.js already exists and has PASS/BLOCK decision logic. CleanCode profiles already have `decision_policy` with FAIL criteria. Wiring them together is additive, not disruptive |
| Must-Be-True | [RISKIEST] Score formula is meaningful (not gameable). Score is stable across runs (deterministic). Projects have consistent enough structure for stack detection |
| Metric Delta | Quality visibility: 0% -> 100% of projects scored. Deploy quality incidents: unknown baseline -> trackable. Time to detect quality regression: days -> PR-time (immediate) |
| MAIS+ Alignment | Direct extension of existing release-gate.js and framework-health.js. Score persists to frameworkMemory (K-XXXXXX) as project quality baseline. Aligns with evidence-required rule |
| Fallback Plan | If score formula is disputed: decouple score from blocking — use as informational only. Teams can opt-in to blocking gate per project |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Aggregate compliance score from all profile checks |
| Why 1 | Because quality is currently invisible without drilling into per-file violations |
| Why 2 | Because invisible quality debt accumulates silently until release |
| Why 3 | Because "evidence required" rule is satisfied per-check but not at project level |
| Why 4 | Because no one can answer "is this project's quality improving or degrading?" |
| ROOT PROBLEM | Quality has no single signal — decisions are made without quality data |
| Best Solution? | Yes — score is composable from existing decision_policy FAIL/WARN signals in each profile |
| Alternative? | Per-profile report without aggregation (simpler, lower risk). No single score — just violation count per severity |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Score gameable: developers fix low-effort violations to boost score while ignoring high-severity ones. Different profiles have different rule counts making cross-project comparison unfair |
| Killer Threats | Score threshold set wrong: too strict blocks all releases, too loose gives false confidence. Legacy projects score 20/100 on day-1 causing team revolt |
| Worst Case | Team ignores score as "yet another metric" — compliance theater without behavior change |
| Validation Path | Run score against 3 real project files. Manually verify score matches human assessment. A/B: teams with score vs without — measure violation rate in PRs |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Score = (passed_checks / total_checks) * 100. Applied to all profiles detected. Single number. Blocks release if < 70 |
| R2 Refined | Severity-weighted score: critical violations -20pts each, high -5pts, medium -2pts. Score starts at 100. No blocking on day-1: 30-day grace period to establish baseline. Score exported to PR comment via github-actions.js |
| R3 Mature | Score formula: `100 - (critical_fails * 20) - (high_fails * 5) - (medium_fails * 2)`, floor 0. Trend tracking in `.claude/Framework/reports/compliance-trend.json`. Release gate: block if score < 60 OR any CRITICAL fail. Informational warning if score < 80. PR comment with top-3 violations and fix suggestions |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> **[Fire] 87**
- **Confidence**: High — formula is deterministic. release-gate.js integration is additive. PR comment via github-actions.js already exists.
- **Effort**: 2-3 weeks (score calculator: 1 week; release-gate integration: 3 days; PR comment: 3 days; trend tracking: 1 week)
- **Unlocks**: Data-driven release decisions, quality trend tracking, quantified technical debt, PR-time quality feedback
- **Remaining Risks**: Score threshold calibration -> Mitigation: start informational (no blocking), establish baselines over 30 days, then enable blocking

---

### GC4. Profile-as-Code Platform — Typed Profiles with Schema + IDE Integration

**Concept**: Currently, profiles are unvalidated YAML. Agents could load malformed profiles silently and produce incorrect quality decisions. A Profile-as-Code Platform adds: (1) JSON Schema for all 8 profile sections, (2) pre-commit profile validator, (3) VS Code extension with autocomplete for rule IDs and severity levels, (4) auto-generated HTML/Markdown documentation from profiles.

**Why 10x**: Profile authoring transforms from "edit YAML and hope agents handle it correctly" to "type-safe spec development with instant feedback." Profile errors are caught before agents ever read them. New stack profiles can be created in minutes with scaffolding.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0 of 26 profiles are schema-validated. Path inconsistency in general.yaml undetected until manual audit. v1 profiles missing sections: unknown how many fields are absent. Agent silently fails or falls back to general.yaml when profile is malformed |
| Target Persona | Human developer authoring new profiles + agent that loads profiles (benefits from validation at authoring time rather than runtime) |
| Why Now | JSON Schema tooling is mature (ajv, VS Code native support). Profile structure is stable enough to formalize. 26 profiles provide enough pattern data to derive schema. MAIS+ already uses schema validation in other areas (spec-validator.js in shared/) |
| Must-Be-True | [RISKIEST] Profile schema must be permissive enough for all 26 existing profiles to pass validation. v1 profiles may need sections added or schema must allow optional sections |
| Metric Delta | Profile errors caught at authoring: 0% -> 100%. Time to create new stack profile: 2h (guessing structure) -> 30min (scaffolding + schema guidance). Profile silently-wrong incidents: unknown -> 0 |
| MAIS+ Alignment | Directly aligns with "Contract Integrity" rule: never invent contracts. Schema formalizes the contract for profiles themselves. Extends existing spec-validator.js in shared/ utilities |
| Fallback Plan | If full JSON Schema is too strict: use partial validation — validate required fields only (version, stack, policy.gates, anti_patterns[].id/severity). Better than zero validation |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | JSON Schema + IDE tooling for profile files |
| Why 1 | Because malformed profiles cause silent agent failures |
| Why 2 | Because agents trust profile content without verifying structure |
| Why 3 | Because profile authoring has no feedback mechanism |
| Why 4 | Because quality of the quality system itself is not enforced |
| ROOT PROBLEM | The system that enforces quality has no quality enforcement on itself |
| Best Solution? | Yes — JSON Schema closes the meta-quality gap. IDE tooling makes it productive |
| Alternative? | Simpler: lint profiles with a custom script (faster, no IDE integration). More: generate TypeScript types from schema for type-safe profile access in runner |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Schema too strict: existing v1 profiles fail validation, creating mass fix burden. Schema too loose: doesn't catch the errors it should |
| Killer Threats | Schema maintenance burden: stack profiles evolve, schema must follow. VS Code extension becomes stale as profile structure changes |
| Worst Case | Schema introduced, 9 v1 profiles fail validation, fix burden blocks adoption |
| Validation Path | Write schema. Run against all 26 existing profiles. Measure pass rate. If < 20/26 pass: loosen optional sections. Target: 26/26 pass with zero false-negatives |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Full strict JSON Schema for all 12 sections. VS Code extension with autocomplete. All profiles must pass |
| R2 Refined | Schema has required sections (version, stack, policy, anti_patterns) and optional sections (clean_patterns, checks, metric_detectors, decision_policy, agent_binding). v1 profiles pass without change. Schema version-pinned |
| R3 Mature | Schema as source of truth generates: (a) VS Code extension autocomplete, (b) Markdown documentation template, (c) profile scaffolding script `mais-cleancode --new-profile <stack>`. Pre-commit hook validates on every YAML edit. CI validates all profiles on PR |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 73**
- **Confidence**: High — JSON Schema is well-understood tooling. 26 profiles provide complete input data.
- **Effort**: 2 weeks (schema authoring: 1 week; validator script: 3 days; scaffolding CLI: 2 days; VS Code extension: optional, deferred)
- **Unlocks**: Error-free profile authoring, new stack onboarding in 30min, profile CI gate, meta-quality enforcement
- **Remaining Risks**: v1 profile breakage -> Mitigation: draft schema with optional sections first, validate all 26 before hardening

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

---

### MR1. Cross-Stack Rule Taxonomy

**What**: Map equivalent anti-pattern rules across stacks into a unified taxonomy. TS-DOMXSS-001 and RCT-DOMXSS-001 and JS-DOMXSS-001 are the same security rule expressed in three different profiles. A cross-stack taxonomy enables: "fix in one stack, check equivalents in all others."

**Why Powerful**: Currently, a security fix in TypeScript profile does not propagate to React or Node.js profiles. The same vulnerability exists in 3 profiles independently. Cross-stack taxonomy eliminates maintenance divergence and enables unified violation reporting.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Equivalent rules maintained independently across 26 profiles diverge over time | Profile maintainer + agents reporting violations | 26 profiles exist with stable ID schemes. Pattern is visible: DOMXSS appears in TS, RCT, JS profiles independently | All equivalent rules are identifiable by pattern/detection heuristic similarity. Mapping is stable once done | Profile maintenance updates: N*3 -> N (one update propagates) | High: directly supports contract integrity rule. No invented equivalences |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| False equivalences: two rules with similar names but different semantics declared equivalent | Over-generalization destroys stack-specific nuance | TS-DOMXSS-001 and RCT-DOMXSS-001 mapped as equivalent but have different detection patterns (innerHTML= vs dangerouslySetInnerHTML) — fix in one does not fix the other | Manual review: for each proposed equivalence, verify detection pattern AND remediation are identical. Start with security rules only (highest value) |

**Refinement**: R1 -> Manual taxonomy table in README. R2 -> Machine-readable `taxonomy.yaml` with `equivalent_ids` list per rule. R3 -> runner uses taxonomy to cross-check: if TS-DOMXSS-001 fires, check if equivalent rules also fire in co-located JS files.

**Confidence**: Med — Manual mapping of 100+ rules takes time. Automated similarity detection is imprecise.

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] -> **[OK] 70**
**Effort**: 1-2 weeks | **Unlocks**: Unified violation reporting, cross-stack fix propagation, maintenance N->1

---

### MR2. Per-Project Override Mechanism

**What**: Allow projects to configure per-project threshold overrides via `project.cleancode.yaml` that extends a base profile with documented rationale. Legacy projects can temporarily loosen CCN limits with a ticket reference and expiry date.

**Why Powerful**: Currently all projects must meet the same thresholds. Legacy codebases with CCN=25 functions fail immediately, creating a "all or nothing" adoption barrier. Per-project overrides with mandatory rationale and expiry enable gradual adoption without exceptions becoming permanent.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Legacy projects cannot adopt CleanCode without immediate mass violations that block all work | Teams migrating to MAIS+ with existing codebases | Runner (GC1) makes override mechanism immediately useful. Without runner, overrides have no effect | Overrides are always additive (loosen, never tighten). Expiry dates are respected by runner | CleanCode adoption rate: 0% (for legacy projects) -> potentially 100% with gradual path | High: deterministic, documented, evidence-driven. Override requires TICKET: reference |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Overrides become permanent: `expires: 2099-01-01`. Override rationale is copy-paste boilerplate with no real ticket | Override mechanism used to disable all checks on all projects (death by exception) | Every project has `complexity_limit: 100` with no expiry | Require `ticket_ref` + `expires` fields. Runner warns when override expires in < 30 days. Report counts active overrides per project |

**Refinement**: R1 -> Simple YAML file with gate overrides. R2 -> Require `ticket_ref + expires + rationale` fields. R3 -> Runner reports override inventory. Monthly override review script identifies expired or ticket-closed overrides.

**Confidence**: High | **Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **[OK] 72**
**Effort**: 1 week | **Unlocks**: Legacy project adoption, gradual migration path, documented technical debt

---

### MR3. Profile Completeness Audit Tool

**What**: Script that scans all 26 profiles against the full 8-section schema and generates a completeness matrix. v1 profiles (dart, django, dotnet, express, flask, flutter, go, php, rust) are suspected to be missing: checks, metric_detectors, decision_policy, agent_binding sections.

**Why Powerful**: Currently, the framework claims 26 profiles but their maturity is unknown. Agents loading a v1 profile may silently fall back to general.yaml without knowing the stack-specific rules are absent. A completeness audit creates a work queue for profile improvements.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| 9 v1 profiles have unknown section coverage. Agents may silently get general.yaml behavior when they expect stack-specific behavior | Profile maintainer + mais_analyst_debug agent | 26 profiles exist. Section names are standardized. Completeness check is a 2-hour script | v1 profiles are actually incomplete. Completeness correlates with quality enforcement accuracy | Profile coverage: unknown -> quantified (e.g., 17/26 have full agent_binding) | High: evidence-required rule. Audit produces verifiable output |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Audit shows all profiles are "complete" because schema is too loose | Results overwhelm team: 15 profiles need work, no one has capacity | Audit produces accurate results but no one acts on them | Run audit. Cross-validate 3 profiles manually. Ensure script detects known missing sections in a synthetic test profile |

**Refinement**: R1 -> Script reads each YAML, checks top-level keys. R2 -> Adds depth check (anti_patterns needs at least 1 item with id/severity/detect/remediation). R3 -> Generates `profile-maturity.json` with per-profile scores. Integrates with framework-health.js --check all.

**Confidence**: High | **Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 72**
**Effort**: 3-4 days | **Unlocks**: Quantified profile gap map, prioritized improvement work queue, health check integration

---

### MR4. Stack Auto-Detection Service

**What**: Service that auto-detects the applicable CleanCode profiles from project structure: reads package.json (dependencies map -> react/vue/angular/typescript/nodejs), requirements.txt/pyproject.toml (-> python/django/fastapi/flask), pom.xml (-> java/springboot), go.mod (-> go), Cargo.toml (-> rust), *.csproj (-> dotnet). Returns sorted list by confidence score.

**Why Powerful**: Currently, agents must manually specify which profile to load or guess from context. Auto-detection eliminates this friction and enables correct multi-profile loading for monorepos (react + typescript + nodejs all detected and all applied).

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Agents manually specify stack -> risk of wrong profile -> wrong quality enforcement. Monorepos receive single-profile enforcement when they need multi-profile | mais_analyst_debug + runner (GC1) needing correct profile | index.yaml already has stable stack->file mapping. Detection patterns (package.json deps) are well-known | Project has at least one standard dependency manifest. Detection is deterministic for common setups | Profile selection accuracy: manual (error-prone) -> auto (deterministic for standard projects) | High: determinism rule. Detection produces evidence (which files triggered which detection) |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Non-standard project structures produce wrong detections. Detection returns 5+ profiles for monorepo (too many to run efficiently) | Unusual build systems (Bazel, Buck) with no standard manifests | Detects react AND vue AND angular in a monorepo that only uses one | Cap at 3 profiles per run. Require --confirm for ambiguous detection. Log detection evidence: which file triggered which profile |

**Refinement**: R1 -> Static rules: if package.json has react -> react profile. R2 -> Weighted scoring: primary deps score higher than devDeps. Multiple signals increase confidence. R3 -> Returns `{stack, confidence, trigger_file}` list. Runner uses top-3 by confidence. Logs detection decision as evidence.

**Confidence**: High | **Scoring**: Reach[3]/Impact[2]/Effort[2]/Diff[1]/MAIS+[3] -> **[Fire] 82**
**Effort**: 1 week | **Unlocks**: Zero-config runner, correct monorepo enforcement, detection evidence for audit trail

---

### MR5. Profile Version Staleness Monitor

**What**: Service that maps profile versions (e.g., "2025.12-React-v4") to official stack release trackers and alerts when a major version gap is detected. React 19 released but react.yaml still at v4 -> create GitHub Issue with specific changes needed. Integrates with `/mais-git-sync` for automated issue creation.

**Why Powerful**: Technology stacks evolve. React 18 introduced concurrent features with new hook rules. React 19 changes server components behavior. Without staleness monitoring, profiles accumulate invisible drift relative to current best practices. Agents enforce outdated rules confidently.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Profiles can be 12+ months behind current stack version with no alert. Agents enforce outdated rules as if current | Profile maintainer + developers who trust CleanCode profiles | github-actions.js already supports GitHub Issues. MAIS+ has npm/pip/maven access for version checking | Stack official versions are queryable (npm registry, PyPI, Maven Central). Major version gaps signal meaningful rule changes | Profile currency: unknown -> tracked. Staleness alerts: 0 -> automated on major release | High: contract integrity rule. Outdated profiles produce incorrect enforcement decisions |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Too many minor version releases generate noise. Stack maintainers release major versions with no CleanCode-relevant changes | Version check requires network in constrained environments | Monitor creates 10 GitHub Issues per week for minor releases. Team ignores all of them | Filter: only major version bumps (React 18->19, not 19.0->19.1). Check monthly, not on every CI run. Issue template requires specific "what changed for CleanCode" analysis |

**Refinement**: R1 -> Cron script checks npm registry for react/vue/angular/typescript versions against profile version strings. R2 -> Major-version-only filtering. Monthly cadence. Creates GitHub Issue with link to official changelog. R3 -> Parses official changelogs for hook/rule-relevant changes. Flags "possibly impacting CleanCode" vs "UI change only."

**Confidence**: Med | **Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] -> **[OK] 68**
**Effort**: 1-2 weeks | **Unlocks**: Profile currency tracking, proactive maintenance, evidence that rules are current

---

### MR6. Anti-Pattern Auto-Fixer (Codemod Engine)

**What**: Analyzes anti_patterns with deterministic remediations and generates codemods for automatic fixing. Phase 1: `innerHTML= -> textContent` replacements (TS-DOMXSS-001, RCT-DOMXSS-001). Phase 2: `enum -> const enum | union literals` (TS-ENUM-001). Phase 3: `catch(e){}` -> structured error log (GEN-ERRORS-001). Runs as `mais-cleancode --fix`.

**Why Powerful**: Currently, violations require manual developer action. For high-volume, deterministic anti-patterns, automated codemods can fix 50-100 violations in seconds with zero developer attention.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Deterministic anti-patterns require manual developer fix even when the fix is mechanical. Developers spend 30+ min on violations that could be fixed in 1s automatically | mais_fixer agent + developers receiving violation reports | Anti-patterns with deterministic remediations already documented in profiles. AST-based codemods are mature (jscodeshift, libCST) | Deterministic remediations produce correct output in > 95% of cases. Codemods are safe to run without human review for low-risk patterns | Fix time for deterministic violations: 30min/violation -> 1s/violation. Violation backlog reduction rate: measurable |
| | | | | | High: fixer agent (mais_fixer) is designed for exactly this. Closes the mais_analyst_debug -> mais_fixer loop with concrete output |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Codemod produces syntactically correct but semantically wrong code (textContent replacement loses HTML formatting intentionally) | Codemod runs on generated files, test fixtures, or node_modules | Auto-fix applied to 50 files, 10 produce runtime errors. Difficult rollback | Always require git commit before running --fix. Apply to 1 file first with --dry-run. Require human review for CRITICAL severity patterns |

**Refinement**: R1 -> Simple find-replace codemods for 3 patterns (innerHTML, enum, empty catch). R2 -> AST-based codemods for structural accuracy. Dry-run mode. Git pre-check (dirty working tree blocked). R3 -> Confidence-scored codemods: HIGH confidence (e.g., innerHTML=x -> textContent=x) auto-apply. LOW confidence (e.g., empty catch) suggest only. Evidence log of all applied fixes.

**Confidence**: Med | **Scoring**: Reach[2]/Impact[2]/Effort[1]/Diff[2]/MAIS+[3] -> **[OK] 75**
**Effort**: 2-3 weeks | **Unlocks**: Automated violation resolution, mais_fixer empowerment, 10x faster remediation cycles

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

---

### Gem 1. Fix Path Inconsistency in general.yaml

**What**: `general.yaml:agent_binding.read_index` points to `.claude/CORE/cleanCodeRules/cleanCode/index.yaml`. Correct path is `.claude/core/cleanCode/index.yaml`. One-line fix.

**Impact**: Agents loading CleanCode currently either silently fail or fall back to a hardcoded path. Fixing ensures index.yaml is always found correctly. Zero-risk change.

**Effort**: 5 minutes — single line edit in general.yaml

**Why Gem**: [VERIFIED] confirmed inconsistency. Maximum impact (every agent using CleanCode is affected) for minimum effort (1 line change).

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 93**

---

### Gem 2. Add `last_verified` Field to Each Profile

**What**: Add `last_verified: "2025-12-01"` to each profile's metadata section. Enables staleness detection: profiles unverified > 90 days marked DRAFT (matching playbooks.md staleness rule).

**Impact**: Framework health script can immediately report "8 profiles unverified > 90 days" — actionable maintenance queue. Zero schema change (metadata is freeform).

**Effort**: 30 minutes — add field to 26 profiles + update README table

**Why Gem**: Enables staleness detection with zero tooling. Field is human-readable. Same pattern already used in playbooks.md (`Verified YYYY-MM-DD`).

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 75**

---

### Gem 3. Anti-Pattern Quick-Reference Cheatsheet

**What**: Script reads all 26 profiles and generates `.claude/core/cleanCode/CHEATSHEET.md` — one table per stack: `ID | Name | Severity | Detection trigger`. Readable in 2 minutes vs parsing 26 YAML files.

**Impact**: Developers and agents can look up any rule ID in seconds. Useful during PR review ("what does TS-EXHAUST-001 mean exactly?"). Stays in sync if regenerated after profile changes.

**Effort**: 4 hours — script reads all YAML anti_patterns and generates Markdown table per stack

**Why Gem**: Information exists in profiles but is inaccessible without reading 26 YAML files. Single script unlocks instant rule lookup for all consumers.

**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] 74**

---

### Gem 4. Link `clean_patterns` to `anti_patterns`

**What**: Add `fixes: ["GEN-COMPLEXITY-001"]` field to each `clean_pattern` entry. Enables "this anti-pattern fires -> apply this clean pattern" automated guidance from agents and in violation reports.

**Impact**: Violation reports go from "you have GEN-COMPLEXITY-001" to "you have GEN-COMPLEXITY-001 — apply CLEAN-SRP-001 (Single Responsibility): extract helpers, divide responsibilities." Actionable, not just descriptive.

**Effort**: 1-2 hours — add `fixes` fields to existing clean_pattern entries across key profiles (general, typescript, react)

**Why Gem**: Data already exists (both anti_patterns and clean_patterns are in the same file). Linking them requires only adding a field. Zero structural change.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 85**

---

### Gem 5. Add `confidence_score` to Anti-Patterns

**What**: Add `confidence: 0.85` to each anti_pattern. Heuristic detectors have varying false-positive rates. `nesting_depth > 5` is near-zero false positives. `deep_inheritance` detection is more ambiguous. Confidence score helps agents decide: HIGH confidence -> block. LOW confidence -> warn only.

**Impact**: Agents can calibrate response to violation based on how reliable the detection is. Reduces false-positive blocking that erodes developer trust in CleanCode.

**Effort**: 2-3 hours — add confidence field to all anti_patterns across key profiles. Requires domain judgment for each.

**Why Gem**: One field per anti_pattern transforms binary FAIL/WARN into confidence-aware response. Reduces over-blocking without relaxing actual thresholds.

**Scoring**: Reach[3]/Impact[2]/Effort[2] -> **[OK] 79**

---

### Gem 6. Add Missing Stack Stubs

**What**: Create v1 stub profiles for: Svelte, Bun, Deno, SvelteKit, Next.js. Each stub: `relation_to_general: { load_order: ["general"], gates_inherit: true }` + minimal scan patterns. Better than no profile — agents at least get general.yaml rules applied.

**Impact**: Agents working on Svelte or Bun projects currently have no profile. They either get nothing or general.yaml by accident. Stubs make the fallback explicit and correct.

**Effort**: 2-3 hours — copy minimal template 5 times, adjust stack fields and scan patterns

**Why Gem**: Missing profiles mean zero enforcement for 5 growing stacks. Stubs with `gates_inherit: true` immediately apply general.yaml rules. Zero risk.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] 75**

---

### Gem 7. Add `changelog` Section to Each Profile

**What**: Add a `changelog` section documenting what changed between profile versions. Example for react.yaml: `v3->v4: max_component_loc 200->300, max_props 15->18, added RCT-BUNDLE-001`. Agents can communicate "this rule tightened in v4" in violation messages.

**Impact**: When developers receive a violation, they can understand if the rule is new (introduced in v4 upgrade) or long-standing. Reduces "why did this suddenly fail?" confusion during framework upgrades.

**Effort**: 1-2 hours — add changelog to 5 highest-maturity profiles (general, typescript, react, testing, python)

**Why Gem**: Change history exists in git commits but is not surfaced at point of use (profile file). Adding changelog section makes it immediately available to agents and developers.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 68**

---

### Gem 8. Profile Maturity Table in README.md

**What**: Add a table to README.md showing per-profile maturity: `Stack | Version | Anti-patterns | Checks | Sections Complete`. Makes visible which profiles need improvement work. Updates with each profile edit.

**Impact**: Framework maintainer can immediately see: "go.yaml has 2 anti_patterns and missing decision_policy — needs v2 upgrade." Without this table, maturity is invisible.

**Effort**: 1-2 hours — manually audit each profile for section presence + anti_pattern count. Add to README table.

**Why Gem**: Critical visibility gap: 26 profiles exist but no summary of their health. One table in README serves all maintainers and agents that read README on startup.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 68**

---

### Gem 9. `mais-cleancode --why <rule-id>` Lookup Command

**What**: CLI command that accepts any rule ID (e.g., `node .claude/core/scripts/cleanCode/why.js TS-ANY-001`) and outputs: rule name, severity, detection pattern, remediation steps, and clean pattern that fixes it. Searches across all profile YAML files.

**Impact**: Developers receiving violation reports can instantly look up "what does this mean and how do I fix it" without finding the right YAML file. Agents can use this in violation report generation for richer messages.

**Effort**: 3-4 hours — script reads all profiles, indexes by rule_id, outputs formatted result for lookup

**Why Gem**: All information exists in profiles. A 1-command lookup replaces "search through 26 YAML files." Maximum developer experience improvement for minimum code.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 88**

---

### Gem 10. Aliases Reverse Map in index.yaml

**What**: Add `aliases_reverse` to index.yaml: maps canonical stack name to list of all accepted aliases. `javascript: [js, jsx]`. `typescript: [ts, tsx]`. Currently only forward map exists (js -> javascript).

**Impact**: Runner and agents can validate user-provided stack names, suggest correct alias if wrong name given ("did you mean 'ts' instead of 'typescript-v5'?"), and generate autocomplete lists for CLI flags.

**Effort**: 30 minutes — add reverse alias map to existing index.yaml. Trivially derived from existing aliases section.

**Why Gem**: Data already exists (aliases map). Reverse map enables input validation and user-friendly error messages. Zero risk, immediate value.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 65**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins

1. **Gem 1: Fix path inconsistency** — 5 minutes / affects all 34 agents / zero risk
2. **Gem 9: `--why <rule-id>` lookup** — 3-4 hours / immediate developer value / unblocks violation comprehension
3. **Gem 4: Link clean_patterns to anti_patterns** — 2 hours / makes violations actionable / zero structural change
4. **Gem 3: Anti-pattern cheatsheet** — 4 hours / reduces time-to-understand any rule from 5min to 5sec

### Do Next (Weeks 5-12) - Strategic Bets

1. **GC1: CleanCode Runner** [Fire 89] — Core missing piece. Transforms 26 profiles from documentation to enforcement. Enables all downstream tooling (GC3, MR4, MR6)
2. **MR4: Stack Auto-Detection** [Fire 82] — Dependency of runner. Enables zero-config enforcement. 1 week effort
3. **GC3: Compliance Score** [Fire 87] — After runner exists, score is additive integration. Closes the release-gate loop

### Explore (Months 3-6) - High-Risk High-Reward

1. **GC2: Self-Improving Profile Engine** [OK 78] — Requires GC1 for violation data. High upside (evidence-calibrated profiles). Requires human review gate to avoid removing critical rules
2. **GC4: Profile-as-Code Platform** [OK 73] — High quality gain. Risk: schema may be too strict for existing v1 profiles. Validate schema against all 26 before committing

### Backlog - Future Consideration

1. **MR5: Staleness Monitor** — Valuable but requires network access and release tracking infrastructure. Revisit when runner is stable
2. **MR1: Cross-Stack Taxonomy** — High intellectual value. Significant manual effort for mapping 100+ rules. Revisit when profiles are complete (v4+)

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Are the 26 profiles actually enforced automatically? **A**: [VERIFIED] No. Profiles define rules but no CLI runner executes them. Agents must manually invoke external tools with no guaranteed alignment to profile content.
- **Q**: Is the general.yaml path consistent? **A**: [VERIFIED] No. `agent_binding.read_index` points to `.claude/CORE/cleanCodeRules/cleanCode/index.yaml` — wrong path. Correct: `.claude/core/cleanCode/index.yaml`.
- **Q**: Which profiles are complete? **A**: [INFERRED] v4/v5 profiles (general, typescript, react, python, nodejs, testing, styles) are likely complete. v1 profiles (dart, django, dotnet, express, flask, flutter, go, php, rust) likely missing checks/metric_detectors/decision_policy/agent_binding sections.

### Need Validation

- **Q**: How many v1 profiles are actually missing key sections? **Validation**: Run `node audit-profiles.js` once built (MR3). Expected: 7-10 profiles incomplete.
- **Q**: Do agents actually load profiles at runtime or just reference them as documentation? **Validation**: Review mais_analyst_debug invocation code to confirm profile YAML is read and applied.
- **Q**: What is the current violation detection rate when agents use profiles? **Validation**: Run runner (GC1) against MAIS+ codebase itself. Measure violations found vs expected.

### Blockers

- **Q**: Should CleanCode runner be a standalone npm package or a MAIS+ script in `core/scripts/`? **Stakeholders**: Framework maintainer. Impacts: distribution, dependency management, update mechanism.
- **Q**: Who owns profile updates when stacks release major versions? **Stakeholders**: Ghenwy (sole contributor). Risk: single point of failure for 26 profiles.

---

## Next Steps - MAIS+ Action Plan

- [ ] **Build Now**: Fix general.yaml path inconsistency (Gem 1) — 5 minutes, zero risk, verified impact
- [ ] **Build Now**: Add `--why <rule-id>` lookup script (Gem 9) — 4 hours, unblocks violation comprehension for all consumers
- [ ] **Build Now**: Link clean_patterns to anti_patterns with `fixes` field (Gem 4) — 2 hours, makes every violation report actionable
- [ ] **Validate**: Run profile completeness audit (MR3) — confirms which v1 profiles need priority upgrade
- [ ] **Decide**: Runner architecture (standalone script vs integrated in framework-health.js chain) before starting GC1
- [ ] **Research**: Confirm agents actually read profile YAML at runtime — critical assumption underlying all GC value

---

## MAIS+ Session Metadata

**Analyst**: MAIS+ Framework Agent
**Date**: 2026-03-05 12:00
**Session ID**: session-2
**Output Path**: .claude/docs/ai/cleanCode/10x/session-2.md
**Target Analyzed**: .claude/core/cleanCode/ (26 YAML profiles + index + README)
**MAIS+ Version**: v3.0
**Key Finding**: [VERIFIED] CleanCode profiles are documentation-as-spec with zero automated enforcement. GC1 (runner) is the critical unlock for the entire ecosystem.

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
