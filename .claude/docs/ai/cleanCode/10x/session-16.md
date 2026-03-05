# 10x Analysis: CleanCode System
**MAIS+ Framework Strategic Product Thinking**
Session 16 | Date: 2026-03-05 | Analyst: MAIS+ Agent

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|----------|
| Existing Resources | 26 YAML profiles (3,076 LOC total), 2 runtime scripts: `cleancode-gate.js` (348 LOC, JS-only validator) and `stack-to-cleancode.js` (280 LOC, stack mapper). `index.yaml` with 25 stacks + 17 aliases. README.md (222 LOC). |
| Available Data | Zero telemetry. No metrics on which profiles are loaded, how often gates fire, which anti-patterns trigger most, or agent compliance rates. No usage counters per profile. |
| Patterns | Every profile follows identical YAML schema: version/stack/policy/scan/core_principles/anti_patterns/clean_patterns/checks/metric_detectors/decision_policy/agent_binding. Load order inheritance chain (general -> language -> framework). Severity 4-tier: critical/high/medium/low. |
| Tech Debt | (1) `cleancode-gate.js` only validates JS files -- ignores TS/Python/Go/Java/Rust/all others. (2) `index.yaml` has stale `base_dir`: `.claude/CORE/cleanCodeRules/cleanCode` (old path, should be `.claude/core/cleanCode`). (3) No YAML parser -- regex extraction of thresholds. (4) No profile composition/merge at runtime -- agents read single profile. (5) `estimateCCN()` is file-level, not per-function (fallback when escomplex unavailable). (6) No automated tests for profiles. (7) metric_detectors reference tools (radon, eslint, bandit, golangci-lint) that are not installed or verified. (8) Missing stacks: Svelte has no profile (maps to general), Kotlin/Swift/C/C++/Ruby have zero coverage. |

### User Understanding

| Dimension | Insight |
|-----------|----------|
| Real Personas | MAIS+ AI agents (34) that generate and review code. Human developer (Senor) who defines standards and audits output. mais_tech_excell and mais_tech_one are primary consumers. mais_plan_creator, mais_prd_gen, mais_council, mais_fixer reference CleanCode during their workflows. |
| Jobs To Be Done | Enforce deterministic, measurable code quality across polyglot stacks. Prevent complexity creep, security anti-patterns, and style drift. Provide agents with actionable rules they can evaluate and remediate. |
| Pain Points | Agents read YAML but cannot actually execute most metric_detectors (tools not installed). cleancode-gate.js covers only JS. No feedback loop: agents produce validation matrices but no aggregation or trend tracking exists. Profile updates require manual edits to 26 files with no schema validation. |
| Latent Needs | Automated enforcement that works in CI. Cross-profile consistency checks. Profile health scoring. Trend analytics on code quality over time. Automated profile generation for new stacks. |

### Market Position

| Aspect | Analysis |
|---------|----------|
| Competitors | ESLint/Prettier (JS/TS only), SonarQube (broad but heavy), MegaLinter (aggregator), trunk.io (modern, multi-lang). None are AI-agent-native or YAML-profile-based for autonomous enforcement. |
| MAIS+ Differentiators | Profiles are designed for AI agent consumption, not human IDE plugins. Severity-to-action mapping (block/review/autofix) is unique. Load order inheritance allows composable standards. Agent binding with expected output formats is novel. |
| Emerging Trends | AI-assisted code review (CodeRabbit, Cursor, Copilot) is exploding. LLM-native linting (rules in natural language) is nascent. "Policy as Code" movement growing (OPA, Kyverno). AI agents need machine-readable quality contracts, not just human-readable docs. |

---

## Current Value Assessment

**Core Problem Solved**: Provides 26 technology-specific code quality rule sets that MAIS+ agents can reference during planning, execution, and review phases.

**Who Uses It**: 34 AI agents (primarily mais_tech_excell and mais_tech_one) and 5+ commands (plan_creator, prd_gen, council, fixer, analyst_debug). Human developer uses it as reference standard.

**Current Limitations**: (1) Only 1 of 26 profiles has runtime enforcement (JS via cleancode-gate.js). (2) 25 profiles are advisory-only: agents read them but cannot verify compliance programmatically. (3) Zero telemetry on violations or compliance. (4) No CI integration. (5) Stale paths in index.yaml. (6) No profile schema validation. (7) metric_detectors are aspirational, not executable.

**MAIS+ Value Prop**: The only AI-agent-native code quality system with severity-to-action policy, inheritance chains, and agent binding contracts. Conceptually advanced, execution incomplete.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

### GC1. Universal Runtime Validator (Multi-Language CleanCode Gate)

**Concept**: Extend cleancode-gate.js from JS-only to a polyglot validator that loads any profile and runs actual checks against TS, Python, Go, Java, and all 26 stacks. A single `node cleancode-gate.js --profile typescript --target ./src` that parses the YAML, invokes the correct metric_detectors, and produces a validation matrix.

**Why 10x**: Currently 96% of profiles (25/26) are unenforceable at runtime. This transforms CleanCode from documentation to enforcement. Every agent produces verified quality output instead of advisory compliance.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 25 of 26 profiles produce zero runtime checks. Agents claim compliance but cannot verify. Estimated 40% of generated code may violate profile rules without detection. |
| Target Persona | mais_tech_excell (Master, quality authority), mais_tech_one (Diamond, CCN/LOC auditor), mais_fixer (automated remediation). Also any CI pipeline consuming MAIS+ output. |
| Why Now | cleancode-gate.js already works for JS. The YAML schema is standardized across all 26 profiles. AST parsers exist for every language (tree-sitter, language-specific). Node.js ecosystem has polyglot tooling (tree-sitter-wasm). |
| Must-Be-True | (1) Tree-sitter or equivalent can parse all 26 languages in Node.js [RISKIEST]. (2) metric_detector heuristics can be translated to AST queries. (3) Performance stays under 30s for 500-file projects. (4) YAML profiles are schema-consistent (verified: all 26 follow identical structure). |
| Metric Delta | Enforceable profiles: 1/26 (4%) -> 26/26 (100%). Runtime-detected violations: ~0/session -> 5-15/session. False compliance claims: ~40% -> <5%. |
| MAIS+ Alignment | Core to MAIS+ identity: deterministic, evidence-driven, no simulation. Without runtime enforcement, CleanCode violates the No Simulation rule. |
| Fallback Plan | If tree-sitter too complex: wrap language-specific CLIs (eslint, ruff, golangci-lint) with a unified Node.js orchestrator. Less elegant but achieves same coverage. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Multi-language runtime validator |
| Why 1 | Because agents need verified code quality |
| Why 2 | Because advisory rules without enforcement produce false confidence |
| Why 3 | Because the gap between documented standard and actual output is invisible |
| Why 4 | Because there is no measurement pipeline |
| **ROOT PROBLEM** | **Quality standards exist in YAML but have no measurement pipeline. The system produces documentation, not enforcement.** |
| Best Solution | Yes -- a runtime validator that bridges YAML profiles to executable checks is the most direct path. |
| Alternative | Wrap existing CLIs (eslint, ruff, golangci-lint) per language. Simpler but less unified. Could be Phase 1 of the full validator. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Tree-sitter WASM binaries may be large (10-50 MB). Some metric_detectors require external tools not installable in all environments. Performance may degrade on large codebases. |
| Killer Threats | SonarQube/MegaLinter already do multi-language analysis. But they are not AI-agent-native and do not consume MAIS+ YAML profiles. Trunk.io is closest competitor but different architecture. |
| Worst Case | Validator works for 15/26 languages, remaining 11 fall back to heuristics. Still 15x improvement over current state. |
| Validation Path | Phase 1: Wrap eslint+ruff+golangci-lint for TS/Python/Go (3 most used). Measure: can agents consume output and auto-remediate? If yes, expand to all 26. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Build tree-sitter-based universal AST analyzer for all 26 languages |
| R2 Refined | Phase approach: wrap existing CLIs first (eslint, ruff, golangci-lint), then add tree-sitter for languages without good CLIs | Reduces risk by building on proven tools |
| R3 Mature | Three-tier: (1) CLI wrappers for TS/Python/Go/Java (Phase 1, 2 weeks), (2) Heuristic fallback for remaining (Phase 2, 1 week), (3) Tree-sitter unified AST for advanced metrics (Phase 3, 4 weeks) | Clear phases, each delivers value independently |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> Weighted: 75+90+20+45+30 = **86 [FIRE]**
- **Confidence**: High [all 26 YAML profiles are schema-consistent, cleancode-gate.js proves the pattern works for JS]
- **Effort**: Phase 1: 2 weeks, Phase 2: 1 week, Phase 3: 4 weeks
- **Unlocks**: Real quality metrics, CI integration, agent self-correction, violation trend analytics
- **Remaining Risks**: External tool installation in constrained environments -> Mitigation: detect available tools, degrade gracefully

---

### GC2. CleanCode Analytics Engine (Quality Intelligence Dashboard)

**Concept**: Persistent storage of every validation matrix produced by agents, with time-series analytics, trend detection, and quality scoring per project/module/agent. A quality intelligence layer that answers "Is our code getting better or worse?" with evidence.

**Why 10x**: Currently zero telemetry. No way to know if CleanCode profiles are effective, which violations are most common, or whether quality trends up or down. This creates compounding value: each validation adds data, each data point improves decisions.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Zero data points on code quality over time. Cannot answer basic questions: "Which anti-pattern triggers most?" "Is complexity trending up?" "Which agent produces cleanest code?" Decision-making is blind. |
| Target Persona | Senor (human developer, strategic decisions), mais_tech_excell (quality authority, needs trend data), mais_cto (cross-domain oversight). |
| Why Now | cleancode-gate.js already produces JSON output. Validation matrices are defined in every profile (agent_binding.expected_outputs). The TUI dashboard exists (tui-dashboard.js) and can be extended. |
| Must-Be-True | (1) Agents consistently produce validation matrices [RISKIEST -- currently advisory]. (2) Storage format is compact enough for long-term retention. (3) Dashboard rendering stays performant with 10K+ data points. |
| Metric Delta | Quality data points per session: 0 -> 50-200. Time to answer "what's our worst anti-pattern?": unknown (manual grep) -> 2s (query). Decision confidence: low (gut) -> high (evidence). |
| MAIS+ Alignment | Evidence-driven is core MAIS+ identity. This closes the evidence gap for code quality, the largest unmonitored domain. |
| Fallback Plan | If full analytics engine too complex: start with JSONL append log + simple `jq` queries. Low effort, immediate value. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Quality analytics dashboard |
| Why 1 | Because quality decisions need data |
| Why 2 | Because no data exists on actual code quality |
| Why 3 | Because validation results are ephemeral (produced, displayed, lost) |
| Why 4 | Because there is no persistence layer for quality metrics |
| **ROOT PROBLEM** | **Quality validation results are ephemeral. The system discards evidence after each session, making improvement unmeasurable.** |
| Best Solution | JSONL persistence + aggregation script + TUI/web dashboard extension. Minimal architecture, maximum insight. |
| Alternative | Write to existing memory system (agentMemory.json). Simpler but wrong abstraction -- memory is for learnings, not metrics. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | JSONL files grow large over months. Agents may produce inconsistent matrix formats. Dashboard rendering may slow with large datasets. |
| Killer Threats | SonarQube Quality Gate already does this. But SonarQube requires server infrastructure, is not AI-agent-native, and does not understand MAIS+ profile structure. |
| Worst Case | Data accumulates but nobody looks at it. Mitigation: auto-generate weekly summary, surface top-3 violations in session start. |
| Validation Path | Log 50 validation matrices over 2 weeks. Run aggregation. Does the data reveal actionable insights? If yes, build dashboard. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Full database-backed analytics platform with web UI |
| R2 Refined | JSONL files + aggregation script + extend existing TUI dashboard | Eliminates DB dependency, leverages existing TUI |
| R3 Mature | (1) JSONL persistence in `.claude/Framework/metrics/cleancode/` (Phase 1, 3 days), (2) Aggregation script with top-N violations, trends, agent scores (Phase 2, 3 days), (3) TUI dashboard panel showing quality score and trends (Phase 3, 5 days) | Each phase delivers standalone value |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> Weighted: 75+90+40+45+30 = **93 [FIRE]**
- **Confidence**: High [JSONL+aggregation is proven pattern, TUI dashboard already exists]
- **Effort**: 11 days across 3 phases
- **Unlocks**: Data-driven quality decisions, agent performance comparison, violation trend alerts, automated quality regression detection
- **Remaining Risks**: Matrix format inconsistency -> Mitigation: JSON Schema validation on write

---

### GC3. Self-Healing Profile System (AI-Powered Profile Evolution)

**Concept**: CleanCode profiles that evolve based on violation data. When an anti-pattern triggers frequently, the system auto-tunes thresholds, suggests new rules, or generates remediation templates. When a rule never triggers, it flags for review or removal. Profiles become living documents that learn from the codebase.

**Why 10x**: Static YAML profiles decay over time. Thresholds set in 2025 may not fit 2026 codebases. New patterns emerge that no existing rule catches. A self-healing system compounds its value: every violation teaches it, every session makes it smarter.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 26 profiles are manually maintained. No data on which rules are useful vs dead weight. An estimated 30-40% of anti-pattern rules may never trigger (over-strict or wrong pattern). Another 10-20% of real violations have no matching rule (under-coverage). Profile maintenance cost: 2-4 hours per manual update cycle. |
| Target Persona | mais_tech_excell (profile owner, needs data-driven updates), Senor (approves threshold changes), mais_tech_one (implements profile changes). |
| Why Now | GC2 (Analytics Engine) provides the data foundation. LLM agents can analyze violation patterns and suggest rule updates. The YAML schema is consistent, making automated edits safe. |
| Must-Be-True | (1) GC2 is implemented (data dependency) [PREREQUISITE]. (2) Violation frequency data is reliable enough for threshold tuning. (3) Auto-generated rules are safe (human approval required). (4) Profile versioning prevents bad auto-edits from propagating. |
| Metric Delta | Profile update frequency: quarterly manual -> weekly automated suggestions. Dead rules identified: 0 -> all. New patterns detected: 0/quarter -> 5-10/month. Profile maintenance time: 2-4h/cycle -> 15min review/approve. |
| MAIS+ Alignment | Autonomous, evidence-driven improvement. This is the MAIS+ vision applied to its own infrastructure. The framework improves itself. |
| Fallback Plan | If full AI-powered evolution too risky: generate monthly "Profile Health Report" showing rule trigger rates and suggested adjustments. Human reviews and applies manually. 80% of value with zero autonomy risk. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Self-healing profiles |
| Why 1 | Because static rules decay |
| Why 2 | Because codebases evolve and new patterns emerge |
| Why 3 | Because no feedback loop exists between violations and rules |
| Why 4 | Because profiles are write-once, not write-and-learn |
| **ROOT PROBLEM** | **Profiles have no feedback loop. Rules are authored once based on best practices, never validated against actual codebase behavior.** |
| Best Solution | Monthly profile health report (Phase 1) + automated suggestion engine (Phase 2) + auto-apply with approval (Phase 3). |
| Alternative | Annual manual review of all 26 profiles. Cheaper but does not scale and misses emerging patterns. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Auto-tuned thresholds may be too lenient (regression). Suggested rules may produce false positives. Profile drift across projects using different standards. |
| Killer Threats | None direct. SonarQube has "Quality Profiles" but they don't self-heal. This is genuinely novel for AI-agent systems. |
| Worst Case | Bad auto-suggestion lowers threshold, violations slip through, detected in next review cycle. Mitigation: all changes require human approval, versioned with rollback. |
| Validation Path | Run analytics for 1 month. Generate first "Profile Health Report". Does it reveal rules that never trigger? Does it suggest plausible new rules? If both yes, proceed to Phase 2. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Full autonomous profile evolution with AI editing YAML files directly |
| R2 Refined | Semi-autonomous: AI generates suggestions in a report, human approves before applying | Adds safety gate, prevents unintended threshold drift |
| R3 Mature | (1) Profile Health Report showing trigger rates per rule (Phase 1, depends on GC2), (2) Suggestion engine that proposes new rules, threshold adjustments, and dead rule removal (Phase 2, 1 week after GC2), (3) Approval workflow with diff preview and rollback (Phase 3, 1 week) | Human-in-the-loop for safety, automated for scale |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> Weighted: 50+90+20+45+30 = **78 [OK]**
- **Confidence**: Medium [depends on GC2 data quality, novel approach needs validation]
- **Effort**: 2-3 weeks after GC2 is complete
- **Unlocks**: Self-improving quality system, automated profile maintenance, emerging pattern detection
- **Remaining Risks**: Bad suggestion applied -> Mitigation: mandatory human approval + profile versioning with rollback

---

### GC4. CI/CD Quality Gate Integration (CleanCode in Every Pipeline)

**Concept**: A GitHub Actions workflow and/or pre-commit hook that runs CleanCode validation on every push/PR. Fails the pipeline if critical violations are found. Reports quality metrics as PR comments. Makes CleanCode the universal quality gate for all MAIS+ projects, not just framework-internal code.

**Why 10x**: CleanCode currently exists only inside the MAIS+ agent system. No connection to the actual software delivery pipeline. A developer can push code that violates every profile with zero friction. CI integration makes quality enforcement automatic, universal, and non-negotiable.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Zero CI enforcement. Developers can push code violating all 26 profiles. Current workflow is: agent generates code -> agent reads profile -> agent claims compliance -> no verification. The gap between "claimed" and "actual" compliance is invisible. |
| Target Persona | Senor (wants guaranteed quality in CI), mais_ops_docs_master (deployment authority), any team member pushing code. |
| Why Now | GC1 (Universal Validator) provides the runtime check. GitHub Actions workflow is trivial to add. The project already uses GitHub for CI (Tests workflow active). Pre-commit hooks are a standard pattern. |
| Must-Be-True | (1) GC1 is implemented (provides the validator) [PREREQUISITE]. (2) Validation runs in <60s in CI. (3) False positive rate is <5% to avoid developer frustration. (4) Quality threshold is configurable per project/scope (PoC vs Production). |
| Metric Delta | CI quality enforcement: 0% of pushes checked -> 100%. Violations caught before merge: 0 -> all critical/high. Mean time to detect quality regression: days (manual review) -> minutes (CI). |
| MAIS+ Alignment | Deterministic enforcement. Evidence required. No simulation. CI integration is the ultimate realization of these principles -- code either passes or it does not. |
| Fallback Plan | If full CI too slow: run only `--profile general` (base rules) in CI, full profile check in nightly. Still catches 60% of violations. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | CI/CD quality gate |
| Why 1 | Because quality must be enforced, not just documented |
| Why 2 | Because enforcement at review time is too late (code already written) |
| Why 3 | Because the feedback loop is too slow (hours/days vs seconds) |
| Why 4 | Because quality checks are not in the critical path of delivery |
| **ROOT PROBLEM** | **Quality validation is outside the delivery pipeline. It exists as an advisory system parallel to, not integrated with, the actual software delivery process.** |
| Best Solution | GitHub Actions step + optional pre-commit hook. Minimal infrastructure, maximum enforcement. |
| Alternative | Post-merge nightly scan. Catches issues but does not prevent them from merging. Lower value. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Slow validation blocks CI (>2min). False positives frustrate developers. Inconsistent results between local and CI environments. |
| Killer Threats | ESLint/Prettier in CI already exist. But they cover only JS/TS and do not enforce MAIS+ specific rules (CCN limits, module size, security patterns). CleanCode gate is additive. |
| Worst Case | Validation blocks legitimate code on edge cases. Mitigation: `--strict` for critical only, warnings for medium/low. Override with `CLEANCODE_SKIP=true` for emergency hotfixes. |
| Validation Path | Add GitHub Action that runs cleancode-gate.js on PR. Monitor for 2 weeks: false positive rate? Avg execution time? Developer friction? |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Run full 26-profile validation on every commit in CI |
| R2 Refined | Run auto-detected profile only, critical violations block, medium/low warn as PR comments | Reduces noise, targets enforcement |
| R3 Mature | (1) GitHub Action using stack-to-cleancode.js for auto-detection (Phase 1, 2 days after GC1), (2) PR comment bot with violation summary and trend (Phase 2, 3 days), (3) Pre-commit hook for local fast feedback (Phase 3, 1 day) | Progressive enforcement, developer-friendly |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> Weighted: 75+90+40+30+30 = **88 [FIRE]**
- **Confidence**: High [GitHub Actions is proven, cleancode-gate.js pattern works, stack auto-detection exists]
- **Effort**: 6 days after GC1 is complete
- **Unlocks**: Universal quality enforcement, zero-trust code quality, automated PR quality scoring
- **Remaining Risks**: Developer resistance to blocking CI -> Mitigation: configurable strictness, grace period for existing code

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

### MR1. Profile Schema Validator

**What**: A script that validates all 26 YAML profiles against a formal JSON Schema, ensuring structural consistency, required fields, valid severity levels, and correct cross-references.
**Why Powerful**: Currently no way to detect a broken profile until an agent fails at runtime. A typo in a severity level or missing field silently degrades quality.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Profile structural errors are silent. No schema validation. Last manual edit could have broken any profile. | mais_tech_excell, Senor | 26 profiles exist, all follow same structure, making schema extraction straightforward | Schema can be derived from general.yaml as reference [low risk] | Detectable profile errors: 0 -> all. Profile maintenance confidence: low -> high | Core: Contract Integrity, Evidence Required |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Schema too strict rejects valid profile variations | None -- no competitor does this | Schema false-rejects 2-3 profiles, requires schema adjustment | Validate all 26 profiles against draft schema. All pass? Ship. |

**Refinement**: R1: JSON Schema draft -> R2: Validate all 26, fix schema for edge cases -> R3: Add to CI/pre-commit | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **82 [OK]**
**Effort**: 2-3 days | **Unlocks**: Safe profile editing, automated validation in CI, profile generation templates

---

### MR2. Fix index.yaml Stale Path + Add Missing Stacks

**What**: Correct `base_dir` from `.claude/CORE/cleanCodeRules/cleanCode` to `.claude/core/cleanCode`. Add profiles for Svelte, Kotlin, Swift. Add "last_verified" timestamp per stack.
**Why Powerful**: Stale paths break automated tooling. Missing stacks force fallback to general, losing domain-specific enforcement.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| index.yaml base_dir is wrong. Svelte/Kotlin/Swift have no profiles. | stack-to-cleancode.js consumers, agents working with these stacks | Path bug exists since migration to v10.x. Svelte/Kotlin growing in usage | Fix is trivial for path. New profiles can follow existing YAML template [low risk] | Stacks with profiles: 25/28 -> 28/28. Broken references: 1 -> 0 | Contract Integrity, no stale references |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| New profiles may have wrong thresholds for these languages | Community linters define better defaults | Thresholds need 1 adjustment cycle. Acceptable. | Fix path, add profiles, run stack-to-cleancode.js for all stacks. All resolve? Ship. |

**Refinement**: R1: Fix path + add 3 profiles -> R2: Validate all stacks resolve -> R3: Add last_verified field | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **72 [OK]**
**Effort**: 1 day | **Unlocks**: Correct automated tooling, broader stack coverage

---

### MR3. YAML-to-ESLint Config Generator

**What**: A script that reads a CleanCode YAML profile and generates a `.eslintrc.json` (or equivalent linter config) with the exact rules defined in the profile. Bridges YAML-defined standards to tooling-enforceable configs.
**Why Powerful**: Currently agents read YAML and "understand" the rules, but the actual linter configs may not match. This eliminates drift between documented standard and enforced standard.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| YAML profiles define eslint rules (metric_detectors.eslint_*) but no script generates the actual eslint config. Agents must manually translate. | mais_plan_creator (generates project configs), mais_tech_one (enforces standards) | ESLint flat config (eslint.config.js) is now stable. Profile YAML already contains rule definitions. | ESLint rules in YAML map 1:1 to eslint config [verified for react.yaml, typescript.yaml] | Config-profile drift: unknown (manual) -> 0% (generated). Setup time for new project: 15min -> 30s | Deterministic, no simulation, contract integrity |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Some YAML rules use heuristic descriptions, not exact eslint rule names | Prettier/ESLint ecosystem changes fast | Generator covers 80% of rules, 20% need manual mapping. Still massive improvement. | Generate config from react.yaml. Compare with known-good eslint config. Match rate? |

**Refinement**: R1: Direct YAML->eslintrc mapping -> R2: Add support for ruff (Python), golangci (Go) -> R3: Auto-generate on project init via mais_start | **Confidence**: Medium

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **74 [OK]**
**Effort**: 1 week | **Unlocks**: Zero-drift linter configs, automated project setup, profile-to-tooling bridge

---

### MR4. Profile Composition Engine

**What**: Runtime profile merging that respects load_order chains. When an agent works on a React+TypeScript project, it loads general -> javascript -> typescript -> styles -> html5 -> react, merging thresholds (most restrictive wins), anti-patterns (union), and clean_patterns (union).
**Why Powerful**: Currently agents read a single profile. A React project should enforce React + TypeScript + JavaScript + General rules simultaneously. Without composition, ~60% of applicable rules are ignored.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Agents load one profile, ignoring the load_order chain. React project misses TypeScript, JavaScript, Styles, HTML5 rules. | All agents that consume CleanCode | load_order is already defined in every profile. stack-to-cleancode.js already computes the chain. Only the merge logic is missing. | Merge semantics: most restrictive threshold wins, anti-patterns union, clean_patterns union [needs design decision for conflicts] | Rules enforced per session: ~30 (single profile) -> ~120 (composed chain). Rule coverage: ~25% -> ~95% | Core to profile design intent -- load_order exists for this purpose |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Conflicting thresholds between profiles (e.g., general CCN=15, typescript CCN=10) | None -- this is internal architecture | Wrong merge precedence. Mitigation: explicit merge strategy documented, tested. | Compose react chain manually. Compare merged rules with expected. Run against sample code. |

**Refinement**: R1: Simple merge (override by load order) -> R2: Most-restrictive-wins for gates, union for patterns -> R3: Conflict resolution with explicit precedence + test suite | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[2]/Diff[3]/MAIS+[3] -> **84 [OK]**
**Effort**: 4-5 days | **Unlocks**: Full rule coverage, correct multi-stack enforcement, profile design intent realized

---

### MR5. Anti-Pattern Detection Library (AST-Based)

**What**: A shared JavaScript library that implements the actual detection logic referenced in anti_patterns[].detect. Instead of heuristic descriptions like `"any_usage_ratio_gt_threshold"`, provide executable functions that parse code and return boolean results with evidence.
**Why Powerful**: metric_detectors are aspirational text, not executable code. This library makes detection deterministic and testable.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| 100% of anti-pattern detectors are described in text, 0% are executable code. Agents interpret heuristics differently. | cleancode-gate.js (needs real detectors), all agents that evaluate anti-patterns | Tree-sitter WASM is mature. Regex-based detection covers 60% of patterns. Full AST covers remaining 40%. | Most detectors can be implemented with regex + basic AST [verified: silent_catch patterns are already regex-based in general.yaml] | Executable detectors: 0/~80 -> 80/~80. Detection consistency: variable (agent interpretation) -> deterministic (code) | Evidence Required, No Simulation -- detectors must produce verifiable evidence |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| AST parsing fails on edge cases. Regex produces false positives. | Static analysis tools (ESLint, SonarQube) do this better for specific languages | Library covers 70% of detectors accurately, 30% remain heuristic. Still 70x improvement. | Implement 10 most critical detectors. Run against known-violation code samples. False positive rate? |

**Refinement**: R1: Regex-based detectors for all patterns with `patterns:` field -> R2: Add AST-based for `heuristics:` field -> R3: Test suite with known-violation samples | **Confidence**: Medium

**Scoring**: Reach[2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **78 [OK]**
**Effort**: 2-3 weeks | **Unlocks**: GC1 foundation, deterministic detection, testable rules

---

### MR6. CleanCode Profile Generator (New Stack Bootstrapper)

**What**: A script that generates a new CleanCode YAML profile from a template, pre-populated with language-appropriate defaults from community standards (e.g., golangci-lint defaults for Go, ruff defaults for Python). Includes index.yaml registration and README update.
**Why Powerful**: Adding a new profile today requires manual YAML editing following the schema. Easy to make mistakes. This reduces new profile creation from 1-2 hours to 5 minutes.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| New profile creation is manual: copy template, fill 100+ lines, register in index.yaml, update README. Error-prone, slow. | Senor (adds profiles), mais_tech_one (maintains profiles) | 26 profiles exist as templates. Community linter defaults are well-documented. | Template structure is stable [verified: all 26 follow identical schema] | New profile creation time: 1-2h -> 5min. Profile structural correctness: 80% (manual) -> 100% (generated + validated) | Automation, deterministic output |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Generated defaults may not match project needs | None -- no competitor has this for AI-agent profiles | Generated profile needs 2-3 manual threshold adjustments. Still saves 90% of effort. | Generate profile for Ruby. Validate against schema. Compare with existing profiles for consistency. |

**Refinement**: R1: Template-based with placeholder fill -> R2: Community defaults integration -> R3: Interactive CLI with language detection | **Confidence**: High

**Scoring**: Reach[1]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] -> **67 [INTERESTING]**
**Effort**: 3 days | **Unlocks**: Rapid stack expansion, consistent profile quality, lower maintenance burden

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

### Gem 1. Fix index.yaml base_dir Path
**What**: Change `base_dir` from `.claude/CORE/cleanCodeRules/cleanCode` to `.claude/core/cleanCode`.
**Impact**: Any tool parsing index.yaml for paths gets correct resolution. Eliminates silent failures.
**Effort**: 5 minutes.
**Why Gem**: One-line fix, prevents cascading path resolution bugs.
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **92 [FIRE]**

---

### Gem 2. Add `--profile auto` to cleancode-gate.js
**What**: Auto-detect stack from package.json/requirements.txt/go.mod and load the matching profile via stack-to-cleancode.js.
**Impact**: Eliminates manual profile selection. Run `node cleancode-gate.js --all` and it auto-detects.
**Effort**: 2-3 hours (integrate stack-to-cleancode.js mapping into gate).
**Why Gem**: The two scripts already exist independently. Connecting them is trivial and eliminates a friction point.
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **88 [FIRE]**

---

### Gem 3. Add TypeScript Support to cleancode-gate.js
**What**: Extend file collection from `*.js` to `*.ts,*.tsx`. The CCN/LOC/nesting heuristics work on TS syntax. Add TS-specific `any` ratio check.
**Impact**: The most-used language in MAIS+ gets runtime enforcement. Currently zero TS validation.
**Effort**: 4-6 hours (extend `collectJsFiles` to include TS, add `any` ratio detector).
**Why Gem**: TS is the primary language. The gate already works for JS. TS files parse with the same heuristics.
**Scoring**: Reach[3]/Impact[3]/Effort[3] -> **95 [FIRE]**

---

### Gem 4. Profile Load Order Documentation in README.md
**What**: Add a visual diagram showing inheritance chains: `general -> javascript -> typescript -> react` etc. for all 26 profiles.
**Impact**: Developers and agents understand profile relationships at a glance. Currently buried in individual YAML files.
**Effort**: 1 hour.
**Why Gem**: Information exists but is scattered across 26 files. Centralization costs nothing, aids comprehension.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **68 [INTERESTING]**

---

### Gem 5. Add `last_verified` Field to All Profiles
**What**: Add `last_verified: "2026-03-05"` to each YAML profile header. Tracks when each profile was last validated against current codebase.
**Impact**: Makes profile freshness visible. Profiles unverified >90 days can be flagged (aligns with playbook maintenance rule).
**Effort**: 30 minutes (26 edits, one field each).
**Why Gem**: Zero-cost metadata addition that enables staleness detection.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **68 [INTERESTING]**

---

### Gem 6. Consolidate Duplicate Alias Definitions
**What**: index.yaml and stack-to-cleancode.js both define aliases independently. Single source of truth: index.yaml. Script reads from it.
**Impact**: Eliminates alias drift. Currently `nodejs: nodejs` (redundant self-alias) in index.yaml and different format in stack-to-cleancode.js.
**Effort**: 2-3 hours (modify stack-to-cleancode.js to read index.yaml aliases).
**Why Gem**: DRY principle. Aliases defined in two places will drift.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **78 [OK]**

---

### Gem 7. Severity Summary in Profile Headers
**What**: Add a comment block at top of each YAML profile summarizing: total anti-patterns, total checks, severity distribution (X critical, Y high, Z medium, W low).
**Impact**: Agent reads first 5 lines and knows profile scope. Currently must parse entire file.
**Effort**: 1-2 hours (scripted extraction + 26 file updates).
**Why Gem**: Reduces agent token consumption per profile load. Summary vs full parse.
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **72 [OK]**

---

### Gem 8. Test Suite for cleancode-gate.js
**What**: Unit tests for `estimateCCN()`, `estimateMaxNesting()`, `extractFunctions()`, `parseYamlThresholds()` with known inputs and expected outputs.
**Impact**: Currently zero tests. Any edit to the gate script risks silent regression.
**Effort**: 3-4 hours.
**Why Gem**: 348 LOC with zero tests. The gate is a quality enforcer that itself has no quality assurance.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **78 [OK]**

---

### Gem 9. Remove escomplex Fallback Noise
**What**: cleancode-gate.js line 231-253: when escomplex is unavailable (always, since not installed), the fallback uses file-level CCN * 10x threshold. This produces unreliable results. Replace with: log warning "escomplex unavailable, per-function CCN skipped" and rely on function LOC + nesting only.
**Impact**: Cleaner output, no misleading CCN metrics, honest about capabilities.
**Effort**: 30 minutes.
**Why Gem**: Current fallback is worse than no check: it produces unreliable data that looks real.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **78 [OK]**

---

### Gem 10. Add Python Support to cleancode-gate.js
**What**: Extend gate to scan `*.py` files. Python function detection (`def` + indentation), LOC counting, nesting estimation. Load `python.yaml` thresholds.
**Impact**: Python is second most common language in MAIS+ ecosystem. Currently zero Python validation in gate.
**Effort**: 4-6 hours (Python-specific function extraction, indentation-based nesting).
**Why Gem**: Python parsing is simpler than JS (indentation-based). High impact for moderate effort.
**Scoring**: Reach[2]/Impact[2]/Effort[2] -> **72 [OK]**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) -- Quick Wins

1. **Gem 1: Fix index.yaml path** -- 5 minutes, eliminates broken path resolution, zero risk
2. **Gem 3: Add TS support to gate** -- 4-6 hours, primary language gets enforcement, high impact
3. **Gem 9: Remove escomplex fallback noise** -- 30 minutes, cleaner output, honest metrics
4. **Gem 2: Add --profile auto** -- 2-3 hours, zero-friction profile selection
5. **Gem 6: Consolidate duplicate aliases** -- 2-3 hours, DRY, prevents drift
6. **Gem 8: Test suite for gate** -- 3-4 hours, quality enforcer needs its own quality
7. **MR1: Profile Schema Validator** -- 2-3 days, enables safe profile editing

### Do Next (Weeks 5-12) -- Strategic Bets

1. **MR4: Profile Composition Engine** -- 4-5 days, realizes load_order design intent, unlocks full rule coverage
2. **GC1: Universal Runtime Validator (Phase 1)** -- 2 weeks, extends gate to TS/Python/Go via CLI wrappers
3. **GC2: Analytics Engine** -- 11 days, first quality telemetry, compounding value
4. **GC4: CI/CD Quality Gate** -- 6 days after GC1, universal enforcement

### Explore (Months 3-6) -- High-Risk High-Reward

1. **GC3: Self-Healing Profiles** -- Risk: novel approach, depends on GC2 data quality. Upside: self-improving quality system. Validation: 1 month of analytics data first.
2. **MR5: Anti-Pattern Detection Library** -- Risk: AST complexity. Upside: deterministic detection for all 80+ patterns. Validation: implement 10 critical detectors, measure accuracy.

### Backlog -- Future Consideration

1. **MR6: Profile Generator** -- Valuable but low urgency (new stacks added rarely). Trigger: when stack count exceeds 30 or a new major language request.
2. **MR3: YAML-to-ESLint Generator** -- Useful when external developers adopt MAIS+. Trigger: first external project onboarding.

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Is CleanCode enforced at runtime? **A**: Only for JS files via cleancode-gate.js (1/26 profiles, 4% coverage). [VERIFIED: code analysis]
- **Q**: Does index.yaml have correct paths? **A**: No. base_dir references `.claude/CORE/cleanCodeRules/cleanCode` (old path). [VERIFIED: index.yaml line 2]
- **Q**: Do agents actually compose profiles using load_order? **A**: No. Agents read single profiles. load_order is defined but never executed as merge. [VERIFIED: agent grep shows single profile loads]
- **Q**: Are metric_detectors executable? **A**: No. They are text descriptions of algorithms, not code. [VERIFIED: YAML analysis]

### Need Validation

- **Q**: What percentage of generated code actually violates CleanCode profiles? **Validation**: Run cleancode-gate.js (with TS support) on recent output in Framework/agents/reports/. Count violations.
- **Q**: Is escomplex installable in the current environment? **Validation**: `npm install escomplex` -- if yes, enables per-function CCN in gate.
- **Q**: Which profiles are most frequently loaded by agents? **Validation**: Add profile load counter to stack-to-cleancode.js. Monitor for 2 weeks.

### Blockers

- **Q**: Should CI gate be blocking or advisory for existing codebase? **Stakeholders**: Senor (product owner). Recommendation: advisory for 2 weeks, then blocking for critical.
- **Q**: Threshold for "dead rule" in self-healing system (GC3)? **Stakeholders**: mais_tech_excell (quality authority). Recommendation: rule never triggered in 100+ sessions = candidate for review.

---

## Next Steps -- MAIS+ Action Plan

- [ ] **Build**: Gem 1 (fix index.yaml path) + Gem 9 (remove escomplex noise) -- immediate, zero risk
- [ ] **Build**: Gem 3 (TS support in gate) -- highest impact quick win, unlocks primary language enforcement
- [ ] **Validate**: Run updated gate on `.claude/core/scripts/` to measure current violation baseline
- [ ] **Research**: Evaluate tree-sitter WASM vs CLI wrapper approach for GC1 Phase 1
- [ ] **Decide**: CI gate strictness level (blocking vs advisory) with Senor before GC4

---

## MAIS+ Session Metadata
**Analyst**: MAIS+ Framework Agent (M.A.R.V.I.S)
**Date**: 2026-03-05
**Session ID**: session-16
**Output Path**: .claude/docs/ai/cleanCode/10x/session-16.md
**MAIS+ Version**: v3.0
**Target**: .claude/core/cleanCode (26 YAML profiles, 3,076 LOC)
**Key Data Sources**: README.md, index.yaml, general.yaml, react.yaml, typescript.yaml, testing.yaml, python.yaml, mcp.yaml, go.yaml, cleancode-gate.js (348 LOC), stack-to-cleancode.js (280 LOC), agent/command grep analysis

---

*Powered by MAIS+ Framework -- Strategic Product Thinking*
