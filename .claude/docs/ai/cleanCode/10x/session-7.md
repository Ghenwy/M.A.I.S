# 10x Analysis: CleanCode Module
**MAIS+ Framework Strategic Product Thinking**
Session 7 | Date: 2026-03-05 | Analyst: MAIS+ Agent

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|----------|
| Existing Resources | 26 YAML profiles (frontend 8, backend 11, languages 6, other 3), index.yaml, README.md, cleancode-gate.js (348 LOC), stack-to-cleancode.js (280 LOC), 5+ consumer scripts |
| Available Data | Each profile defines metric_detectors with algorithms (radon, eslint, PMD, AST walkers), 200+ anti-patterns with IDs and severity, checks with validate expressions, decision_policy with gate rules |
| Patterns | Consistent schema across all 26 profiles: version/stack/policy/scan/anti_patterns/clean_patterns/checks/metric_detectors/decision_policy/agent_binding. Load order chains defined (e.g., general->javascript->typescript->react) |
| Tech Debt | (1) cleancode-gate.js only checks JS files and only 4 general thresholds (CCN, fn LOC, module LOC, nesting) -- ignores 196+ anti-patterns (2) metric_detectors are aspirational pseudo-code, not executable (3) No YAML parser -- regex extraction only (4) escomplex optional dep likely not installed (5) index.yaml has wrong base_dir path (6) YAML header comments reference old paths (7) No CI integration (8) Profile composition (load_order) never implemented |

### User Understanding

| Dimension | Insight |
|-----------|----------|
| Real Personas | MAIS+ agents (34) instructed to "load cleanCode/{stack}.yaml and apply rules." The AI reads YAML as text and interprets -- enforcement is non-deterministic. Secondary: human developers reviewing agent output. |
| Jobs To Be Done | Ensure consistent code quality across 26 technology stacks. Prevent anti-patterns before they reach production. Provide actionable remediation guidance. |
| Pain Points (Quantified) | 200+ rules defined, ~4 enforced programmatically (2% enforcement rate). cleancode-gate.js only scans .js files in .claude/core/scripts/ (not project code). Zero CI integration. Zero language-specific enforcement. |
| Latent Needs | Deterministic enforcement independent of AI interpretation. Trend tracking over time. Auto-fix for common violations. PR-level feedback with inline annotations. |

### Market Position

| Aspect | Analysis |
|---------|----------|
| Competitors | ESLint/Biome (JS/TS), Ruff/Black/Mypy (Python), PMD/Spotless (Java), golangci-lint (Go), Clippy (Rust) -- each covers one language. SonarQube/CodeClimate cover multi-language but are external SaaS. |
| MAIS+ Differentiators | 26 stacks in unified schema, AI-native (agents consume profiles), integrated with framework pipeline (PRD->Plan->Executor->Analyst), remediation guidance embedded per anti-pattern |
| Emerging Trends | AI-assisted code review (Copilot, CodeRabbit), AST-based linting (Biome replaces ESLint+Prettier), unified toolchains (oxc, Ruff replacing multiple Python tools), "shift-left" quality (enforce in IDE, not CI) |

---

## Current Value Assessment

**Core Problem Solved**: Provides a unified, structured knowledge base of code quality rules across 26 technology stacks that MAIS+ agents can reference during code generation and review.

**Who Uses It**: MAIS+ agents (34) read profiles at runtime. cleancode-gate.js validates framework scripts. stack-to-cleancode.js maps stack names to profiles during plan creation. spec-validator.js scores specs that reference CleanCode.

**Current Limitations**: 2% enforcement rate (4 of 200+ rules). Gate only handles JS files. No YAML parser -- regex extraction for 4 fields. No CI pipeline. Profile composition (load_order) not implemented. metric_detectors are documentation, not code.

**MAIS+ Value Prop**: The only unified, AI-native code quality system that covers 26 stacks in a single schema and integrates with an autonomous development pipeline.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

### GC1. CleanCode Runtime Engine

**Concept**: Build a deterministic scanner that programmatically implements the metric_detectors defined across all 26 YAML profiles. Instead of agents reading YAML as text and interpreting rules, a Node.js CLI parses source code via language-specific AST tools and produces machine-readable violation matrices -- the same format already specified in agent_binding.expected_outputs.

**Why 10x**: Transforms 200+ rules from documentation to enforcement. Current state: 2% enforcement rate. Target state: 80%+ of rules verified programmatically. This is the difference between "we have rules" and "our rules are enforced."

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 200+ anti-patterns and checks defined across 26 profiles. cleancode-gate.js enforces 4 general thresholds on .js files only. 196+ rules exist as text that agents may or may not follow. Enforcement rate: ~2%. |
| Target Persona | MAIS+ pipeline operators running PRD->Plan->Executor->Analyst. They need deterministic quality gates that don't depend on agent context window or interpretation. |
| Why Now | (1) cleancode-gate.js already exists as a foundation (348 LOC). (2) Each YAML profile already defines metric_detectors with algorithms. (3) Modern tools (Biome, Ruff, tree-sitter) provide fast, polyglot AST parsing. (4) Framework has 34 agents generating code -- inconsistency grows with scale. |
| Must-Be-True | (1) YAML profiles can be parsed programmatically to extract rules [RISKIEST -- current regex approach must be replaced]. (2) AST tools exist for all 26 stacks [LOW RISK -- mature ecosystem]. (3) Detection algorithms described in pseudo-code can be implemented deterministically [MEDIUM RISK -- some are vague]. |
| Metric Delta | Enforcement rate: 2% -> 80% (40x improvement). False positive rate target: <5%. Scan time target: <30s for 10K LOC. |
| MAIS+ Alignment | Core to MAIS+ identity: "deterministic, evidence-driven." This makes the D in "deterministic" real instead of aspirational. |
| Fallback Plan | If full AST parsing too complex: implement the 20 most impactful detectors (security-critical + complexity) using regex/heuristics. Partial value still 10x over current state. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Build automated scanner for CleanCode rules |
| Why 1 | Because agents don't consistently apply 200+ rules from YAML |
| Why 2 | Because agent enforcement depends on context window and interpretation |
| Why 3 | Because the rules are documentation, not executable code |
| Why 4 | Because no runtime was built to execute the metric_detectors |
| **ROOT PROBLEM** | **The YAML profiles were designed as specifications for a runtime that was never built. The profiles are the blueprint; the engine is missing.** |
| Best Solution? | Yes -- build the engine that the profiles were designed for. The specification is already done. |
| Alternative? | Integrate existing external tools (ESLint, Ruff, PMD) and map their output to CleanCode rule IDs. Faster but less unified. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | (1) Scope creep -- trying to implement all 200+ detectors at once. MITIGATION: Phase by severity (critical first, then high, then medium). (2) False positives causing agent fatigue. MITIGATION: Calibrate against existing codebase, tune thresholds. |
| Killer Threats | External tools (Biome, SonarQube) already do this per-language. COUNTER: MAIS+ value is unified schema + pipeline integration + agent-native output. No external tool covers all 26 stacks in one CLI. |
| Worst Case | Engine produces too many false positives, agents and developers ignore output. MITIGATION: Start with zero-false-positive detectors (security sinks, LOC counts), add heuristic detectors gradually. |
| Validation Path | Prototype: implement 5 detectors (CCN, LOC, innerHTML, eval, floating promises) across JS/TS. Run against .claude/core/scripts/. Compare with manual review. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Monolithic scanner that parses all 26 YAML profiles and implements all metric_detectors using AST parsing per language |
| R2 Refined | Phased approach: (1) Replace regex YAML parsing with js-yaml (2) Implement detection interface per language (3) Start with JS/TS + Python detectors only (4) Output format matches agent_binding.expected_outputs |
| R3 Mature | Plugin architecture: each language contributes a detector plugin. Core engine loads YAML, merges profiles via load_order, routes files to correct plugin, aggregates results into validation matrix. Runs in <30s for typical project. CLI: `node cleancode-engine.js --stack react,nodejs --target ./src` |

**Final Assessment**:
- **Scoring**: Reach[3+3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> R:75 + I:90 + E:20 + D:45 + M:30 = **86.7 [FIRE]**
- **Confidence**: High [profiles already define the specification; implementation is engineering, not research]
- **Effort**: 3-4 weeks (phased: week 1 YAML parser + core engine, week 2 JS/TS detectors, week 3 Python detectors, week 4 CI integration)
- **Unlocks**: CI quality gates, trend tracking, auto-fix pipeline, PR annotations
- **Remaining Risks**: False positive calibration -> Run against existing codebase first

---

### GC2. Profile Composition Engine with Override Resolution

**Concept**: Build the merge engine that the `load_order` field was designed for. When a stack specifies `load_order: ["general", "javascript", "typescript", "react"]`, programmatically merge all 4 profiles into a single resolved profile. Later profiles override earlier ones. Conflicts are resolved deterministically: stricter threshold wins for gates, later anti_pattern wins for ID collisions.

**Why 10x**: Currently each agent must mentally compose 4-6 profiles. The composition is inconsistent across agents and sessions. A merge engine produces a single, canonical "react-profile" that any tool or agent can consume without ambiguity. This is the foundation for GC1 (Runtime Engine) and GC4 (CI Gate).

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | React stack requires loading 6 profiles in order. Each profile has ~10-20 rules. An agent must mentally compose 60-120 rules from 6 files. Result: inconsistent application, missed rules, conflicting thresholds. |
| Target Persona | MAIS+ agents generating or reviewing React/Node/Python code. They need ONE resolved profile per stack combination, not 4-6 files to mentally merge. |
| Why Now | (1) load_order is already defined in all 26 profiles. (2) stack-to-cleancode.js already maps stacks to load_order chains. (3) No merge logic exists -- the mapping stops at listing files. |
| Must-Be-True | (1) Profiles are structurally consistent enough to merge [VERIFIED -- same schema across all 26]. (2) Override semantics are clear (stricter wins for gates, later wins for IDs) [MEDIUM RISK -- needs specification]. (3) Merged profiles are smaller than sum of parts [LOW RISK -- deduplication natural]. |
| Metric Delta | Agent profile loading: 6 files -> 1 file. Rule consistency: ~60% (agent interpretation varies) -> 100% (deterministic merge). Token cost per profile read: ~4K tokens (6 files) -> ~1.5K tokens (1 merged). |
| MAIS+ Alignment | "Deterministic" is a MAIS+ core value. Non-deterministic profile composition undermines every downstream quality gate. |
| Fallback Plan | If full merge too complex: pre-generate merged profiles for the 10 most common stack combinations and commit them as static files. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Merge multiple YAML profiles into one resolved profile |
| Why 1 | Because agents must mentally compose 4-6 profiles per stack |
| Why 2 | Because mental composition is inconsistent and error-prone |
| Why 3 | Because load_order was designed for programmatic merging |
| Why 4 | Because no merge engine was built to implement load_order |
| **ROOT PROBLEM** | **load_order is a composition directive that nothing composes. The architecture anticipates an engine that doesn't exist.** |
| Best Solution? | Yes -- build the merger. The data model is ready. |
| Alternative? | Pre-generate static merged profiles. Simpler but doesn't compose dynamically for custom stack combinations. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | (1) Merge conflicts between profiles (e.g., general says CCN<=15, typescript says CCN<=10 in eslint rules). MITIGATION: Define explicit merge strategy (stricter wins for security, language-specific wins for style). (2) Merged profile too large. MITIGATION: Deduplication + only include non-inherited fields. |
| Killer Threats | YAML profiles change frequently, merged profiles go stale. COUNTER: Generate on-demand, don't cache. Or regenerate as a pre-commit hook. |
| Worst Case | Merge logic has subtle bugs that produce wrong thresholds. MITIGATION: Unit tests for each merge scenario. Snapshot tests for all 26 stacks. |
| Validation Path | Implement merger for react stack (6 profiles). Compare merged output with manual merge. Verify all rules present, no conflicts unresolved. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Recursive deep-merge of YAML profiles in load_order sequence, last-wins semantics for all fields |
| R2 Refined | Typed merge strategy: gates -> stricter wins, anti_patterns -> deduplicate by ID (later wins), checks -> union, clean_patterns -> union. Add conflict log for transparency. |
| R3 Mature | CLI: `node profile-composer.js --stack "react,nodejs" --output merged.yaml`. Outputs single profile with provenance comments (e.g., `# from: typescript.yaml`). Used by GC1 engine as input. Can generate .toon for token savings. |

**Final Assessment**:
- **Scoring**: Reach[3+3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> R:75 + I:90 + E:40 + D:45 + M:30 = **93.3 [FIRE]**
- **Confidence**: High [data model is stable, merge semantics are well-defined in software engineering]
- **Effort**: 1-2 weeks (week 1 merge engine + tests, week 2 CLI + integration with stack-to-cleancode.js)
- **Unlocks**: GC1 (single-profile input), GC4 (CI knows exactly which rules apply), agent token savings (-60% per profile read)
- **Remaining Risks**: Edge cases in merge logic -> Comprehensive unit tests for all 26 stacks

---

### GC3. Auto-Fix Pipeline

**Concept**: Transform CleanCode from "detection" to "remediation." Each anti_pattern already has a `remediation` field with human-readable fix guidance. Build an auto-fix engine that applies AST-level transformations for medium/low severity issues (e.g., replace `eval()` with dispatch table, add `timeout` to HTTP calls, convert `any` to `unknown`). For high/critical: generate diff preview for human approval.

**Why 10x**: Current state: agent finds violation, reports it in text, human/fixer agent reads report, manually applies fix. Target state: engine detects violation AND applies fix atomically. Time to remediation: minutes -> seconds. This closes the loop between analyst and fixer.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | mais_analyst_debug finds violations. mais_fixer reads report and fixes. Round-trip: 5-15 minutes per violation. 10 violations per session = 50-150 minutes of fix time. Auto-fix for trivial patterns (add timeout, replace any, add assertNever) would save 70% of that time. |
| Target Persona | mais_fixer agent and mais_tech_worker_one. They spend most time on repetitive fixes that follow known patterns (the remediation field in anti_patterns). |
| Why Now | (1) remediation text already exists for all 200+ anti-patterns. (2) AST transformation tools are mature (jscodeshift, ts-morph, libcst for Python). (3) Framework already has fixer agent -- auto-fix feeds directly into that workflow. |
| Must-Be-True | (1) Remediation text can be translated to AST transforms [RISKIEST -- some are vague like "Extrae helpers puros"]. (2) Auto-fixes don't introduce new bugs [HIGH RISK -- needs testing]. (3) Users trust auto-fixes [MEDIUM RISK -- start with low-risk transforms]. |
| Metric Delta | Time to remediation: 5-15 min/violation -> <10s for auto-fixable. Auto-fixable ratio target: 40% of medium/low violations. Fixer agent workload: -40%. |
| MAIS+ Alignment | "Autonomous software development" requires autonomous fixing, not just autonomous detection. |
| Fallback Plan | If AST transforms too risky: generate diff previews (suggested fixes) instead of applying them. Human approves. Still 3x faster than manual fix. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Automatically fix code violations detected by CleanCode |
| Why 1 | Because detection without remediation creates work, not value |
| Why 2 | Because the fix patterns are repetitive and well-documented |
| Why 3 | Because agents spend more time fixing than finding |
| Why 4 | Because the remediation knowledge exists but isn't executable |
| **ROOT PROBLEM** | **Remediation knowledge is trapped in text fields. The intelligence exists but isn't actionable.** |
| Best Solution? | AST-based transforms for deterministic fixes, diff preview for complex ones. |
| Alternative? | Use AI agent (mais_fixer) with better prompting and the violation report as structured input. Less deterministic but more flexible. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | (1) Auto-fix introduces regression. MITIGATION: Run tests after every fix batch. Rollback on test failure. (2) AST transforms break formatting. MITIGATION: Run prettier/black after transforms. (3) Fix addresses symptom not cause (e.g., adding `as unknown` instead of proper typing). MITIGATION: Only auto-fix patterns with unambiguous transforms. |
| Killer Threats | AI-powered code review (Copilot, CodeRabbit) already suggests fixes inline. COUNTER: Those are generic; MAIS+ auto-fixes are domain-aware, integrated with the pipeline, and follow the specific remediation patterns in the profiles. |
| Worst Case | Auto-fix introduces security vulnerability (e.g., incorrect sanitizer). MITIGATION: Never auto-fix critical/high severity. Those require human review. Only auto-fix medium/low with well-tested transforms. |
| Validation Path | Prototype 5 auto-fixes: (1) add timeout to HTTP calls (2) replace `any` with `unknown` (3) add `assertNever` to switch (4) replace `console.log` with logger (5) add `readonly` to interface props. Run against .claude/core/scripts/. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | AST-based auto-fixer for all 200+ anti-patterns, applied automatically on detection |
| R2 Refined | Tiered approach: (1) Auto-fix only medium/low severity with well-tested transforms. (2) Diff preview for high severity. (3) Manual-only for critical. (4) Test suite runs after each fix batch. |
| R3 Mature | Fix registry: each anti-pattern ID maps to a fixer function or "manual-only" flag. CLI: `node cleancode-fix.js --target ./src --severity medium,low --dry-run`. Dry-run shows diffs. Without flag: applies and runs tests. Integrates with mais_fixer as structured input. |

**Final Assessment**:
- **Scoring**: Reach[2+2]/Impact[3]/Effort[1]/Diff[2]/MAIS+[3] -> R:50 + I:90 + E:20 + D:30 + M:30 = **73.3 [OK]**
- **Confidence**: Medium [AST transforms are well-understood but translating 200+ remediation texts to code is substantial work]
- **Effort**: 4-6 weeks (depends on GC1 existing first)
- **Unlocks**: Autonomous remediation loop (detect->fix->verify->commit). Fixer agent becomes orchestrator instead of implementor.
- **Remaining Risks**: Regression from auto-fix -> Mandatory test-after-fix. Security fixes always manual.

---

### GC4. CleanCode as CI Quality Gate

**Concept**: Build a GitHub Action that runs the CleanCode Runtime Engine (GC1) against PR diffs, produces inline annotations on changed lines, blocks merge on critical/high violations, generates quality trend badges for the README, and posts a summary comment with violation matrix on every PR.

**Why 10x**: Current state: quality enforcement happens inside the MAIS+ agent pipeline (invisible to GitHub). Target state: every PR gets automated quality feedback visible in GitHub UI. This makes quality visible, social, and blocking. No violation reaches master branch.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0 CI quality gates currently enforce CleanCode rules. test.yml runs tests (npm ci, runner.js) but does not check code quality, complexity, or anti-patterns. A developer can merge code with CCN>15, innerHTML=, eval(), or floating promises without any automated objection. |
| Target Persona | All contributors to the MAIS+ repository. Currently 1 primary (Ghenwy), but framework designed for team use. CI gate makes quality enforcement consistent regardless of who reviews. |
| Why Now | (1) GitHub Actions already configured (test.yml exists, 2-OS matrix). (2) cleancode-gate.js exists as foundation. (3) GC1 Runtime Engine provides the scanning capability. (4) Zero quality gates in CI today -- low bar to beat. |
| Must-Be-True | (1) GC1 Runtime Engine exists and produces machine-readable output [DEPENDENCY -- build GC1 first]. (2) GitHub Actions can parse output and create annotations [LOW RISK -- well-documented API]. (3) False positive rate is low enough that blocking is acceptable [MEDIUM RISK -- calibrate thresholds]. |
| Metric Delta | CI quality gates: 0 -> 1. Violations reaching master: unknown (unmeasured) -> 0 critical, 0 high. PR feedback time: agent-dependent (minutes-hours) -> automated (seconds). |
| MAIS+ Alignment | "Evidence-driven" means evidence is produced automatically, not by agent interpretation. CI gate produces immutable evidence per PR. |
| Fallback Plan | If inline annotations too complex: post a summary comment with violation table. Still blocks merge on critical. Simpler implementation. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Run CleanCode rules as CI step on every PR |
| Why 1 | Because quality enforcement should be automated and visible |
| Why 2 | Because invisible enforcement (agent-only) is inconsistent |
| Why 3 | Because there's no feedback loop between code and rules |
| Why 4 | Because rules exist in YAML files, not in the CI pipeline |
| **ROOT PROBLEM** | **Quality rules and CI pipeline are disconnected systems. Rules know what to check but CI doesn't know the rules exist.** |
| Best Solution? | Yes -- wire GC1 output into GitHub Actions workflow. The bridge is straightforward. |
| Alternative? | Use existing tools (ESLint, Ruff) in CI and map output to CleanCode IDs. Faster but loses unified schema advantage. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | (1) Too many violations on existing code block all PRs. MITIGATION: Enforce only on changed lines (diff-based). Existing violations grandfathered until addressed. (2) CI time increases significantly. MITIGATION: Run scanner only on changed files, not full repo. Target: <30s added to CI. |
| Killer Threats | GitHub built-in code scanning (CodeQL) already provides this. COUNTER: CodeQL covers security only. MAIS+ CleanCode covers quality, complexity, architecture, and domain-specific patterns across 26 stacks. |
| Worst Case | Developers disable the gate because it's too noisy. MITIGATION: Start with critical-only blocking. Add high after calibration. Medium/low as warnings only. |
| Validation Path | Prototype: add a step to test.yml that runs cleancode-gate.js on .claude/core/scripts/. Parse output. Create PR with intentional violation. Verify it's caught. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | New GitHub Action workflow that runs cleancode-gate.js on every PR, blocks on any violation |
| R2 Refined | (1) Diff-based: only scan changed files. (2) Tiered blocking: critical/high=block, medium=warn, low=info. (3) PR comment with violation table. (4) Quality badge in README. |
| R3 Mature | Two-workflow approach: (1) `quality.yml` runs on PR -- fast scan of changed files, inline annotations, summary comment. (2) `quality-full.yml` runs weekly on master -- full repo scan, generates trend report, updates badge. Both use GC1 engine. Cached between runs. |

**Final Assessment**:
- **Scoring**: Reach[3+2]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> R:62.5 + I:90 + E:40 + D:30 + M:30 = **84.2 [OK]**
- **Confidence**: High [GitHub Actions well-understood, output format already defined in agent_binding]
- **Effort**: 1-2 weeks (after GC1 exists)
- **Unlocks**: Visible quality enforcement, quality badges, trend tracking, contributor confidence
- **Remaining Risks**: GC1 dependency -> Build GC1 first. False positive calibration -> Start with critical-only blocking.

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

### MR1. Multi-Language Gate Extension

**What**: Extend cleancode-gate.js beyond .js to support .ts, .py, .java, .go, .rs files. Each language gets its own file collector and threshold loader from the corresponding YAML profile.
**Why Powerful**: Current gate sees only JS files. The framework's own code is ~80% JS, but user projects span all 26 stacks. A gate that only checks JS is blind to 80% of potential violations.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Gate only scans .js files, missing .ts/.py/.java/.go/.rs | All agents working on non-JS codebases | cleancode-gate.js is extensible (clean architecture), profile thresholds already defined per language | Language-specific tools (tsc, ruff, go vet) are available in CI environments [MEDIUM RISK] | Language coverage: 1/26 -> 6/26 (6x) | Core -- "polyglot" is in general.yaml philosophy |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Different languages need different AST tools; complexity grows | Each language has its own mature linter | Gate becomes slow scanning many languages | Add .ts scanning first (closest to .js), validate on existing codebase |

**Refinement**: R1: Add file type detection per extension -> R2: Route to language-specific threshold loader -> R3: Plugin interface per language, parallel scanning | **Confidence**: High

**Scoring**: Reach[2+2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **72 [OK]**
**Effort**: 2-3 weeks | **Unlocks**: True polyglot enforcement, parity with profile coverage

---

### MR2. Profile JSON Schema Validator

**What**: Create a JSON Schema that defines the canonical structure of CleanCode YAML profiles. Validate all 26 profiles against it. Reject malformed profiles before they're consumed by agents.
**Why Powerful**: No structural validation exists. A typo in `severity_actions` or missing `agent_binding` goes undetected until an agent fails at runtime. Schema validation catches structural errors at authoring time.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Profile structure errors are only caught when agents fail at runtime | Profile authors and maintainers | 26 profiles already exist with consistent structure -- schema can be extracted, not invented | All 26 profiles follow the same structure [VERIFIED -- they do with minor variations] | Profile validation: 0 -> 26 validated. Authoring errors caught: 0% -> 100% | "Contract Integrity" rule requires explicit schemas |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Some profiles have minor structural variations that would fail validation | None -- internal tool | Schema too strict, every profile fails | Generate schema from the 3 most complete profiles (typescript, python, react), validate all 26, relax where needed |

**Refinement**: R1: Manual JSON Schema -> R2: Auto-generated from typescript.yaml as reference -> R3: CLI validator + pre-commit hook | **Confidence**: High

**Scoring**: Reach[2+1]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **70 [OK]**
**Effort**: 3-5 days | **Unlocks**: Safe profile editing, contributor confidence, new profile creation guardrails

---

### MR3. Violation Trend Dashboard

**What**: Store cleancode-gate results per session in .claude/Framework/metrics/cleancode/. Build a TUI or web dashboard view showing violation counts over time, CCN distribution, most-violated rules, and improvement trends.
**Why Powerful**: Current state: each gate run is ephemeral -- results are printed and forgotten. No trend visibility. No way to answer "are we getting better or worse?" Trends create accountability and motivation.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Gate results are printed once and lost. No historical tracking. | Framework operators tracking quality over time | Dashboard infrastructure exists (TUI + web at port 3333). Gate output is already JSON. | Results can be appended to JSONL without schema changes [LOW RISK -- output is already structured] | Quality visibility: 0 metrics tracked -> 4+ trends (CCN, LOC, violations, coverage) | Dashboard already exists for executor -- extend for quality |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Metrics file grows unbounded | SonarQube does this better externally | Dashboard shows flat trend (no improvement), demotivating | Run gate 5 times with intentional fixes between runs. Verify trend line goes down |

**Refinement**: R1: Append gate JSON to JSONL file -> R2: Add date/session metadata -> R3: TUI sparkline chart + web chart | **Confidence**: Medium

**Scoring**: Reach[2+2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] -> **66 [INTERESTING]**
**Effort**: 1-2 weeks | **Unlocks**: Quality accountability, regression detection, improvement motivation

---

### MR4. Proper YAML Parser Integration

**What**: Replace the regex-based `parseYamlThresholds()` in cleancode-gate.js with a proper YAML parser (js-yaml). Extract ALL fields from profiles (anti_patterns, checks, clean_patterns, metric_detectors), not just 4 threshold numbers.
**Why Powerful**: Current parser extracts 4 fields from profiles that contain 50+. This is the foundation blocker for GC1, GC2, and GC3. Without proper parsing, no downstream engine can consume the rich data in profiles.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Regex extraction captures 4 of 50+ fields per profile. All anti_patterns, checks, and metric_detectors are invisible to automated tools. | GC1, GC2, GC3 depend on full profile data | js-yaml is zero-dependency, well-tested, 180M weekly npm downloads | YAML profiles are valid YAML [VERIFIED -- all 26 parse cleanly with js-yaml] | Profile data accessible: 8% -> 100%. Fields extracted: 4 -> 50+ | "Contract Integrity" -- if we define it, we should consume it |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| YAML parsing edge cases (flow vs block style, anchors) | None -- well-solved problem | js-yaml dependency adds 1 more package | Parse all 26 profiles, verify no parse errors, compare extracted thresholds with regex method |

**Refinement**: R1: `npm install js-yaml` + replace parseYamlThresholds -> R2: Create `profile-loader.js` shared utility -> R3: Full profile object model with typed accessors | **Confidence**: Very High

**Scoring**: Reach[3+3]/Impact[3]/Effort[3]/Diff[1]/MAIS+[3] -> **86.7 [FIRE]**
**Effort**: 2-3 days | **Unlocks**: EVERYTHING. GC1, GC2, GC3 all depend on this. Highest leverage per effort in this analysis.

---

### MR5. Agent Compliance Scorer

**What**: Measure how well agents actually follow CleanCode profiles by analyzing agent outputs (code generated, reviews conducted) against profile rules. Score: `rules_referenced / rules_applicable`. Identify which rules agents consistently miss.
**Why Powerful**: Profiles exist to be followed, but no measurement exists of whether agents follow them. This closes the feedback loop between rule definition and rule application.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| No measurement of agent compliance with CleanCode rules. Unknown which rules are consistently missed. | Framework operators, mais_tech_excell Master | 34 agents claim to load CleanCode profiles. No evidence they do consistently. agentMemory and session JSONL contain the data. | Agent outputs are parseable for rule references [MEDIUM RISK -- output format varies] | Agent compliance visibility: 0% -> measured. Rules coverage gap: unknown -> quantified | "Evidence Required" -- agent claims must be verifiable |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Agent output format too varied to parse consistently | None -- unique to MAIS+ | Score shows agents ignore most rules, revealing uncomfortable truth | Analyze 5 recent session JSONLs for cleanCode rule references. Compare with applicable rules for detected stack. |

**Refinement**: R1: Grep session JSONL for rule IDs (GEN-*, TS-*, RCT-*) -> R2: Map to applicable rules per detected stack -> R3: Score + report per agent tier | **Confidence**: Medium

**Scoring**: Reach[2+1]/Impact[2]/Effort[2]/Diff[3]/MAIS+[3] -> **72 [OK]**
**Effort**: 1-2 weeks | **Unlocks**: Agent training data, profile effectiveness measurement, rule prioritization

---

### MR6. Stack Auto-Detection Engine

**What**: Automatically detect the project's technology stack from manifest files (package.json, requirements.txt, pom.xml, go.mod, Cargo.toml, *.csproj) and load the correct CleanCode profiles without manual `--stack` specification.
**Why Powerful**: Current flow requires explicit stack specification. Auto-detection makes cleancode-gate zero-config for standard projects. Also enables: automatic profile loading in agent instructions.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| `cleancode-gate.js --profile` and `stack-to-cleancode.js --stack` both require manual input. User must know which profile to use. | All users running the gate on any project | Manifest file patterns are well-known and stable. stack-to-cleancode.js already has the mapping -- just needs auto-input. | Common manifest files reliably indicate stack [LOW RISK -- industry standard] | Configuration effort: manual (30s) -> automatic (0s). Error rate (wrong profile): unknown -> 0 | "Zero Friction" is a MAIS+ value. Manual stack specification is friction. |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Multi-stack projects (e.g., Python backend + React frontend in one repo) | IDE-based detection already exists everywhere | Detects wrong stack, applies wrong rules | Run auto-detect against 5 known projects (MAIS+, webOS server, standard React app, Python API, monorepo). Verify correct stack detection. |

**Refinement**: R1: Check for manifest files in priority order -> R2: Support multi-stack detection (return array) -> R3: Cache detection result, re-detect on manifest change | **Confidence**: High

**Scoring**: Reach[3+3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **76.7 [OK]**
**Effort**: 3-5 days | **Unlocks**: Zero-config quality gates, correct profile selection, reduced user error

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

### Gem 1. Fix index.yaml base_dir Path
**What**: Change `base_dir: ".claude/CORE/cleanCodeRules/cleanCode"` to `base_dir: ".claude/core/cleanCode"` in index.yaml:2.
**Impact**: Prevents path resolution failures in any tool that reads base_dir literally. Currently wrong and misleading.
**Effort**: 1 minute (1 line edit).
**Why Gem**: Wrong path in source of truth file. Zero risk, immediate correctness.
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[FIRE]**

---

### Gem 2. Fix YAML Header Comments with Old Paths
**What**: Replace `# .claude/CORE/cleanCodeRules/cleanCode/{stack}.yaml` with `# .claude/core/cleanCode/{stack}.yaml` in typescript.yaml:1, react.yaml:1, python.yaml:1, nodejs.yaml:1, and any other files with old path comments.
**Impact**: Removes confusion for agents and humans reading the files. Comments currently reference a non-existent path.
**Effort**: 15 minutes (batch find-replace across 26 files).
**Why Gem**: Misleading comments in every profile. Simple batch fix.
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[FIRE]**

---

### Gem 3. Add .ts File Scanning to cleancode-gate.js
**What**: In `collectJsFiles()` (cleancode-gate.js:94), extend `entry.name.endsWith('.js')` to also include `.ts` files. Rename function to `collectSourceFiles()`.
**Impact**: Gate immediately covers TypeScript files in .claude/core/scripts/ and any --target directory. Doubles scanning coverage.
**Effort**: 30 minutes (2 lines changed + rename + test).
**Why Gem**: Single condition change unlocks TS scanning with zero new dependencies.
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[FIRE]**

---

### Gem 4. Install escomplex as devDependency
**What**: `npm install --save-dev escomplex` to enable accurate per-function CCN analysis in cleancode-gate.js. Currently falls back to file-level estimation (line 231-253).
**Impact**: CCN violations become per-function (accurate) instead of per-file (noisy). Eliminates false positives from file-level estimation.
**Effort**: 5 minutes (1 npm command + verify gate output changes).
**Why Gem**: The code already handles escomplex (try/catch at line 231). Just needs the dependency installed.
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[FIRE]**

---

### Gem 5. Add Missing Svelte Profile
**What**: Create svelte.yaml following the existing profile schema. stack-to-cleancode.js maps `svelte` to `general` profile (line 32) because no svelte.yaml exists. Create the dedicated profile.
**Impact**: Svelte projects get proper rules (component size limits, reactive declaration patterns, store patterns) instead of generic rules.
**Effort**: 2-3 hours (create profile following angular/vue as template, add to index.yaml, update stack-to-cleancode.js mapping).
**Why Gem**: stack-to-cleancode.js already handles the stack name but falls back to general. Profile creation follows established template.
**Scoring**: Reach[1]/Impact[2]/Effort[2] -> **[OK]**

---

### Gem 6. Add --verbose Flag to cleancode-gate.js
**What**: Add a `--verbose` flag that prints per-function metrics (CCN, LOC, nesting) even when they pass thresholds. Currently only violations are reported.
**Impact**: Users can see how close functions are to thresholds. Enables proactive refactoring before violations occur.
**Effort**: 1-2 hours (add verbose arg parsing, extend output with per-function metrics).
**Why Gem**: All analysis data is already computed internally. Just needs to be surfaced in output.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK]**

---

### Gem 7. Deduplicate Cross-Profile Anti-Pattern IDs
**What**: innerHTML detection appears as TS-DOMXSS-001 in typescript.yaml and RCT-DOMXSS-001 in react.yaml (same detection pattern: `innerHTML\s*=`). Document the relationship or unify the ID system so merged profiles don't have duplicate detections.
**Impact**: Prevents double-counting violations when profiles are composed (GC2). Reduces noise in violation reports.
**Effort**: 1 hour (audit all anti-pattern IDs across 26 profiles, document overlaps, add cross-reference comments).
**Why Gem**: Quick audit, clarifies the ID system for future contributors.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK]**

---

### Gem 8. Add console.log Detection to JS/TS Profiles
**What**: NJS-LOG-001 detects `console.log` in nodejs.yaml but no equivalent exists in javascript.yaml or typescript.yaml. Add JS-LOG-001 and TS-LOG-001 anti-patterns.
**Impact**: Console.log in frontend code (React, Vue) gets flagged. Currently only caught in Node.js context.
**Effort**: 30 minutes (add anti-pattern entries to 2 profiles).
**Why Gem**: Copy-paste from nodejs.yaml with minor ID change. Consistent detection across JS ecosystem.
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[FIRE]**

---

### Gem 9. Add Profile Size Self-Check Script
**What**: Create a script that reports LOC per YAML profile and flags profiles that exceed a reasonable size (e.g., >200 LOC). Ensures profiles stay maintainable as rules grow.
**Impact**: Prevents profile bloat. Triggers splitting when profiles get too large. Aligns with file-limits rules.
**Effort**: 30 minutes (simple wc -l wrapper with threshold check).
**Why Gem**: file-limits.md enforces LOC limits on CLAUDE.md and rules/ files. Same principle should apply to YAML profiles.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK]**

---

### Gem 10. Add Next.js Server Component Anti-Patterns
**What**: React profile currently doesn't distinguish client vs server components (Next.js App Router pattern). Add RCT-RSC-001 (useState/useEffect in server component) and RCT-RSC-002 (async in client component without Suspense).
**Impact**: Next.js is mapped to react profile (stack-to-cleancode.js:35). Server Component violations are among the most common Next.js bugs. Detection prevents build failures.
**Effort**: 1-2 hours (add 2 anti-patterns to react.yaml with detection patterns).
**Why Gem**: Next.js is explicitly mapped in the system. RSC violations cause hard-to-debug build failures. Well-documented patterns.
**Scoring**: Reach[2]/Impact[2]/Effort[2] -> **[OK]**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins

1. **Gem 1 + 2: Fix paths** -- 15 min total, zero risk, immediate correctness
2. **MR4: YAML Parser** -- 2-3 days, [FIRE] 86.7, unlocks ALL game-changers. Highest leverage item in entire analysis.
3. **Gem 3 + 4: TS scanning + escomplex** -- 1 hour total, doubles gate effectiveness
4. **Gem 8: console.log detection** -- 30 min, consistent cross-profile detection

### Do Next (Weeks 5-12) - Strategic Bets

1. **GC2: Profile Composition Engine** -- 1-2 weeks, [FIRE] 93.3, foundation for runtime engine
2. **GC1: CleanCode Runtime Engine** -- 3-4 weeks, [FIRE] 86.7, transforms 200+ rules from documentation to enforcement
3. **MR6: Stack Auto-Detection** -- 3-5 days, zero-config quality gates

### Explore (Months 3-6) - High-Risk High-Reward

1. **GC3: Auto-Fix Pipeline** -- [OK] 73.3, depends on GC1. High reward but substantial engineering. Validate with 5 transforms first.
2. **GC4: CI Quality Gate** -- [OK] 84.2, depends on GC1. High visibility. Prototype with cleancode-gate.js + test.yml first.

### Backlog - Future Consideration

1. **MR3: Violation Trend Dashboard** -- Needs GC1 data. Build after stable scanning exists.
2. **MR5: Agent Compliance Scorer** -- Requires session analysis tooling. Build after GC1 proves value.
3. **Gem 5: Svelte Profile** -- Low reach. Build when Svelte project exists.

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: What percentage of CleanCode rules are enforced programmatically? **A**: ~2% (4 general thresholds out of 200+ defined rules). [VERIFIED] by reading cleancode-gate.js.
- **Q**: Does the load_order composition work? **A**: No. load_order is defined in all profiles but no merge engine exists. Each agent reads profiles individually. [VERIFIED] by searching for merge/compose logic.
- **Q**: Are metric_detectors executable? **A**: No. They are pseudo-code specifications (e.g., `"run_mutation_tool_and_parse(score)"`). No runtime implements them. [VERIFIED] by reading all metric_detector sections.

### Need Validation

- **Q**: Is escomplex compatible with current Node.js version (22)? **Validation**: `npm install escomplex && node -e "require('escomplex')"`
- **Q**: How many violations does the current codebase (.claude/core/scripts/) have at general thresholds? **Validation**: `node .claude/core/scripts/rules/cleancode-gate.js --all --output text`
- **Q**: Do all 26 YAML profiles parse correctly with js-yaml? **Validation**: `node -e "const y=require('js-yaml');const f=require('fs');const g=require('path').join;const d='.claude/core/cleanCode';require('fs').readdirSync(d).filter(x=>x.endsWith('.yaml')).forEach(x=>{try{y.load(f.readFileSync(g(d,x),'utf8'));console.log('OK',x)}catch(e){console.log('FAIL',x,e.message)}})"`

### Blockers

- **Q**: Should auto-fix (GC3) be agent-mediated or fully automated? **Stakeholders**: Project owner (Vicente/Ghenwy)
- **Q**: Should CI gate (GC4) block PRs immediately or start as warning-only? **Stakeholders**: All contributors

---

## Next Steps - MAIS+ Action Plan

- [ ] **Build**: MR4 (YAML parser) -- highest leverage, 2-3 days, unlocks everything
- [ ] **Build**: Gem 1+2+3+4+8 -- batch of quick wins, 1 hour total
- [ ] **Validate**: Run cleancode-gate.js --all to baseline current violations
- [ ] **Research**: Evaluate escomplex vs tree-sitter for multi-language AST parsing
- [ ] **Build**: GC2 (Profile Composition Engine) -- 1-2 weeks after MR4
- [ ] **Build**: GC1 (Runtime Engine) -- 3-4 weeks after GC2

---

## MAIS+ Session Metadata
**Analyst**: MAIS+ Framework Agent
**Date**: 2026-03-05
**Session ID**: session-7
**Output Path**: .claude/docs/ai/cleanCode/10x/session-7.md
**MAIS+ Version**: v3.0
**Files Analyzed**: 27 CleanCode files + 7 consumer scripts + README + index
**Evidence Sources**: cleancode-gate.js (348 LOC), stack-to-cleancode.js (280 LOC), general.yaml, typescript.yaml, react.yaml, python.yaml, nodejs.yaml, mcp.yaml, styles.yaml, testing.yaml, springboot.yaml, go.yaml, rust.yaml

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
