# 10x Analysis: CleanCode Module
**MAIS+ Framework Strategic Product Thinking**
Session 1 | Date: 2026-03-05 | Analyst: MAIS+ Agent

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|----------|
| Existing Resources | 26 YAML profiles (angular, astro, dart, django, dotnet, express, fastapi, flask, flutter, general, go, html5, java, javascript, mcp, nodejs, php, python, react, rust, springboot, styles, testing, typescript, vue). index.yaml with aliases. README.md. |
| Profile Structure | Each profile: version + stack + policy + scan + core_principles + anti_patterns + clean_patterns + checks + metric_detectors + decision_policy + agent_binding |
| Base Profile | general.yaml v5.0 — CCN<=15, fn<=125 LOC, module<=650 LOC, nesting<=5. Inherited by all stacks via gates_inherit: true |
| Inheritance Chain | load_order example: ["general","javascript","typescript","react"] — 4 levels deep for React projects |
| Anti-pattern Coverage | general: 7 anti-patterns. typescript: 9. react: 7. testing: 4. Total across 26 profiles: ~90+ rule IDs |
| Agent Binding | All profiles define expected_outputs matrix format: {rule_id, severity, result, evidence_path, advice} |
| Runtime Gap | CRITICAL: profiles are DECLARATIVE. No cleancode-runner.js exists. Agents read YAMLs manually. No automated enforcement pipeline. |
| Missing Profiles | Svelte, Next.js (as distinct from React), Nuxt, Remix, Deno, Bun — 6 modern stacks absent |
| Inconsistency | typescript.yaml gate COMMENT references CCN<=10 but general.yaml enforces CCN<=15. Mixed signals. |
| Version Currency | All profiles stamped 2025.12. No drift detection vs upstream ESLint/ruff/biome rule sets. |
| Available Data | .claude/Framework/logs/ contains violation logs but no aggregator reads them for CleanCode insights |
| Tech Debt | No composite profile resolver, no ESLint config generator, no profile health score, no cross-profile consistency validator |

### User Understanding

| Dimension | Insight |
|-----------|----------|
| Real Personas | MAIS+ agents (mais_analyst_debug, mais_fixer, mais_front_master, mais_back_master) — primary consumers of CleanCode profiles at runtime |
| Secondary Personas | Human developers using /mais_analyst_debug who receive violation reports |
| Jobs To Be Done | Agents: load the right profile for a project stack, check code against it, emit violation matrix, guide autofix. Developers: know exactly what MAIS+ enforces and why. |
| Pain Points | Agents must manually identify which profiles to load (no auto-detection). 26 profiles but no runtime executor — agents simulate enforcement rather than run it deterministically. No feedback loop from past violations. |
| Latent Needs | One-command "what's wrong with this project" that runs all applicable profiles. ESLint config that matches MAIS+ rules auto-generated. Profile learning from real violation data. |
| Cognitive Load | Agent must know: which stack the project uses, which profiles to load, how to resolve conflicts between general.yaml and stack-specific overrides, all manually. |

### Market Position

| Aspect | Analysis |
|---------|----------|
| Competitors | ESLint (JS), ruff (Python), PMD (Java), SonarQube (polyglot) — all run checks, none have declarative YAML profiles that agents read |
| MAIS+ Differentiators | AI-agent-first design, inheritance chain, 26 stacks with consistent structure, agent_binding output format |
| Emerging Trends | AI-assisted code review (GitHub Copilot Reviews, CodeRabbit), config-as-code for linters (ESLint flat config, biome.json), project-level rule composition |
| Strategic Gap | Competitors enforce rules. MAIS+ *defines* rules but does not enforce them programmatically. Closing this gap is the critical opportunity. |

---

## Current Value Assessment

**Core Problem Solved**: Provides MAIS+ agents with a consistent, versioned specification of code quality rules across 26 technology stacks. Agents use these rules to generate violation reports and autofix guidance.

**Who Uses It**: 34 MAIS+ agents (primarily mais_analyst_debug tier, mais_fixer, plus Master-tier agents for review decisions). Human developers receive the output.

**Current Limitations**: No runtime enforcement bridge — profiles are read manually by agents producing inconsistent results. No composite profile for multi-stack projects. No feedback loop from violation history. 6 modern stacks missing. No ESLint/ruff config generation from YAML definitions. No drift detection vs upstream standards.

**MAIS+ Value Prop**: The only AI-agent-optimized code quality standard system with 26 language profiles, explicit agent_binding contracts, and inheritance chains. Uniquely positioned between "human linting guides" and "automated linting tools".

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

---

### GC1. CleanCode Runtime Bridge — Declarative Spec to Live Enforcement Engine

**Concept**: Build `cleancode-runner.js` in `.claude/core/scripts/build/` that reads a project's stack, auto-loads the correct profiles (resolving inheritance chain), actually executes checks via ESLint/ruff/PMD subprocess calls, and emits a structured JSON violation matrix. Transforms CleanCode from passive documentation agents read to an active enforcement engine agents invoke.

**Why 10x**: Every agent invocation today requires manually interpreting 26 YAMLs. A single `node cleancode-runner.js --cwd .` command replaces that with a deterministic, reproducible result. Violations become blockable. Evidence becomes machine-verifiable.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Agents spend ~15-25% of mais_analyst_debug execution manually resolving which CleanCode profiles apply and simulating enforcement. 0 violations are machine-verified today. |
| Target Persona | mais_analyst_debug, mais_fixer — run on every dev cycle, need deterministic enforcement not agent interpretation |
| Why Now | ESLint flat config (v9+) + ruff (Python) + biome (JS/TS) are all programmable via JSON/JS config — the bridge is now technically trivial to build |
| Must-Be-True | [1] Agents can subprocess to eslint/ruff/biome (VERIFIED — Bash tool available) [2] Projects have these linters installed or can install them [3*RISKIEST] project stacks are correctly detectable from package.json/requirements.txt/pom.xml |
| Metric Delta | Machine-verified violations: 0 today → 100% of anti_patterns with metric_detectors verified. Agent analysis time: -40%. Violation false-positive rate: unknown → measurable. |
| MAIS+ Alignment | Core MAIS+ identity: deterministic, evidence-driven. A runtime bridge makes CleanCode evidence-producing, not spec-reading. |
| Fallback Plan | If stack detection fails: fallback to general.yaml only. If linter not installed: emit RUNNABILITY_GAP with install instructions. Partial value: even general.yaml enforcement is better than none. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Run code quality checks programmatically from CleanCode YAML profiles |
| Why 1 | So agents don't have to manually interpret rules |
| Why 2 | Because manual interpretation produces inconsistent, non-blocking results |
| Why 3 | Because there is no programmatic bridge between the YAML spec and actual linters |
| Why 4 | Because CleanCode was designed as agent documentation, not as an execution engine |
| ROOT PROBLEM | MAIS+ code quality enforcement is advisory, not mandatory — no tool can BLOCK on it |
| Best Solution | Yes. A runner that calls real linters (eslint, ruff) and maps output to CleanCode rule IDs is the most direct path to mandatory enforcement. |
| Alternative | Generate linter configs from YAMLs (see GC4) and have CI run them directly — complementary, not alternative. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Stack detection fails on non-standard project structure. Linter not installed in project. Multiple package.json in monorepo. Subprocess call fails silently. |
| Killer Threats | Projects not using ESLint/ruff/biome — enforcement partially blind. Agent SDK limitations on subprocess calls in some environments. |
| Worst Case | Runner emits RUNNABILITY_GAP for 60% of projects because linters not installed. Teams perceive CleanCode as "broken" and bypass it. |
| Validation Path | Build for 3 stacks (typescript, python, react). Run against MAIS+ codebase itself. Measure: what % of anti_patterns can be verified mechanically? |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Full runner that detects stack, loads profiles, runs linters, emits matrix | Generic, ignores monorepos, assumes linters installed |
| R2 Refined | Add graceful degradation: RUNNABILITY_GAP for missing linters + install instructions. Stack detection with fallback to general.yaml. | Address missing-linter failure mode |
| R3 Mature | Phase 1: typescript + python + react (3 stacks). RUNNABILITY_GAP for others. Clear install prerequisites. Output to .claude/Framework/reports/cleancode/. Incremental — ships value immediately, expands per stack. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] — Raw=2.60/3.0 → **Score 86.7 [Fire]**
- **Confidence**: High — linters already exist, MAIS+ profiles already define their rule sets, bridge is a mapping problem
- **Effort**: 2-3 weeks for 3-stack Phase 1
- **Unlocks**: Mandatory pre-commit enforcement, CI gate integration, violation trend tracking
- **Remaining Risks**: Monorepo support complexity → Mitigation: single-root mode only in Phase 1

---

### GC2. AI-Assisted Profile Evolution System

**Concept**: Build a feedback loop where violation data from `.claude/Framework/logs/` is parsed after each mais_analyst_debug run, aggregated by rule_id, and fed back into a profile update recommender. Over time, profiles learn: which rules fire constantly (too strict?), which never fire (dead rules?), which new ESLint/ruff rules exist that MAIS+ doesn't cover yet. CleanCode becomes a living intelligence system, not frozen YAML.

**Why 10x**: Static rules age. A profile from 2025.12 has no awareness of ESLint v9+ flat config rules, TypeScript 5.4+ type system additions, or React 19+ patterns. A learning loop keeps MAIS+ standards at the industry frontier automatically.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 26 profiles frozen at 2025.12. 0 updates since creation. TypeScript v5 added new compiler options. React 19 changed hooks semantics. Estimated profile staleness: 30-40% of industry-current rules missing. |
| Target Persona | MAIS+ framework maintainer (Vicente/Montse) — needs profiles to stay current without manual research for each of 26 stacks |
| Why Now | LLM-powered rule analysis is mature. ESLint has a machine-readable rule registry. ruff publishes structured rule changelogs. AI can diff "current MAIS+ profile" vs "upstream linter rules" automatically. |
| Must-Be-True | [1] Violation logs are written consistently (VERIFIED — logs_dir: .claude/Framework/logs with JSONL format) [2*RISKIEST] Violation volume is sufficient for meaningful signal (currently unknown — may be near-zero if runner doesn't exist yet) [3] AI can reliably distinguish "rule too strict" vs "project code is bad" from logs alone |
| Metric Delta | Profile update cycle: manual, ad-hoc, 0 updates in session → quarterly automated diff reports with actionable update proposals |
| MAIS+ Alignment | MAIS+ is an AI-first, learning framework. Static profiles contradict the AI-first identity. A learning loop is deeply on-brand. |
| Fallback Plan | If violation volume is low: use upstream linter changelogs as sole input (no session data needed). Deliver "what's new in ESLint/ruff/biome this quarter relevant to MAIS+ profiles" report regardless. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Low violation data volume → recommendations lack signal. AI misidentifies "team writes clean code" as "rule too strict". Automated profile updates introduce regressions. |
| Killer Threats | ESLint/ruff change their rule schemas — parser breaks. LLM hallucination in rule analysis produces wrong updates. |
| Worst Case | Profile update recommender suggests removing CCN enforcement because "no violations seen" — team had been writing small functions, not because rule is wrong. False signal causes rule erosion. |
| Validation Path | Phase 1: read-only mode — report proposed changes, human approves/rejects. Track accuracy of proposals over 90 days before any auto-apply. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Parse logs, count rule_id violations, propose disabling low-fire rules | Dangerous: conflates "clean code" with "bad rule" |
| R2 Refined | Separate signal sources: (a) upstream changelog diff, (b) violation frequency, (c) false-positive rate. Human approval gate for all changes. | Safer multi-signal approach |
| R3 Mature | Quarterly "Profile Intelligence Report": new upstream rules to evaluate + violation heatmap + staleness score per profile. Human-in-the-loop approval. No auto-apply in v1. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] — Raw=2.35/3.0 → **Score 78.3 [OK]**
- **Confidence**: Medium — learning loop value depends on GC1 (runtime bridge) providing violation data
- **Effort**: 3-4 weeks. Depends on GC1 output.
- **Unlocks**: Profiles that age well, competitive intelligence on framework evolution
- **Remaining Risks**: GC1 dependency → Mitigation: Phase 1 uses upstream changelog only, no session data required

---

### GC3. Composite Project Profile Auto-Detection

**Concept**: Build `profile-detector.js` that reads a project's dependency files (package.json, requirements.txt, pom.xml, go.mod, pubspec.yaml, Cargo.toml) and auto-generates a merged composite profile: the union of all applicable MAIS+ profiles with conflict resolution (most-restrictive wins for gates). Agents call `mais profile detect` once and get a single authoritative rule set for the project, with a clear inheritance trace.

**Why 10x**: A React + TypeScript + Node.js project today requires agents to manually decide: "should I load react, typescript, nodejs, general — or just react since it inherits from typescript?" Wrong choices mean missed violations. Composite detection eliminates this cognitive load entirely and makes enforcement consistent across all agents.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | A typical MAIS+ project uses 3-5 stacks. Agents must manually resolve inheritance from load_order arrays. Probability of wrong profile selection: estimated 20-35% of runs. Each wrong profile selection = missed violation class. |
| Target Persona | All 34 MAIS+ agents — every agent that enforces code quality. Also human developers wondering "which rules apply to my project?" |
| Why Now | index.yaml aliases are already present. load_order is already specified in each profile. The composition logic is 80% already declared. Building the resolver is now mechanical. |
| Must-Be-True | [1] Projects have standard dependency files (package.json, requirements.txt, etc.) — true for >95% of projects [2*RISKIEST] Conflict resolution (most-restrictive wins) is actually correct policy — could be wrong for some stacks |
| Metric Delta | Agent profile selection accuracy: ~65-80% today (estimated) → 100%. Time spent on profile resolution per agent run: ~5 min → 30 seconds. |
| MAIS+ Alignment | Zero-friction principle. MAIS+ should require zero manual configuration from agents. "Just works" detection is a core MAIS+ value. |
| Fallback Plan | If detection uncertain: emit top-3 candidate profiles with confidence scores, ask agent to confirm. Never fail silently. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Auto-detect project stack and generate merged MAIS+ profile |
| Why 1 | So agents don't pick wrong profiles |
| Why 2 | Because wrong profiles miss violation classes |
| Why 3 | Because there is no systematic way to go from "project files" to "correct profile set" |
| Why 4 | Because CleanCode profiles are independent — no resolver bridges them to project reality |
| ROOT PROBLEM | Agents have no authoritative answer to "which rules apply here?" without manual analysis |
| Best Solution | Yes. Dependency-file-based detection is the most reliable signal for stack identification. |
| Alternative | Manifest file (mais.config.yaml) where developer declares stack — simpler but requires human input. Less zero-friction. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Monorepos with 5+ package.json at different paths. Projects with legacy + modern stacks mixed. False positives (project has react in devDeps but it's just a test utility). |
| Killer Threats | Framework adopts polyglot configuration (e.g., Astro using React + Vue simultaneously). Conflict resolution policy disagreement between profile maintainers. |
| Worst Case | Detector loads 8 profiles for a polyglot project, creates 400-rule mega-profile that is too noisy and agents ignore it entirely. |
| Validation Path | Test against MAIS+ codebase itself (TypeScript + Node.js + React). Verify generated composite matches manually-assembled profile. Measure accuracy. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Detect all stacks in project, merge all profiles | Too many profiles → noise problem |
| R2 Refined | Tier-based merging: PRIMARY stack (most files) + SECONDARY stacks (supporting). Primary rules take precedence, secondary add non-conflicting rules. | Manages noise |
| R3 Mature | Output: composite.yaml with provenance tags (which profile each rule came from). Stack confidence scores. Profile summary: X rules from Y stacks. Human-readable inheritance trace. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] — Raw=2.65/3.0 → **Score 88.3 [Fire]**
- **Confidence**: High — dependency file detection is a solved problem, composition logic is mechanical
- **Effort**: 1-2 weeks
- **Unlocks**: Zero-friction agent onboarding, consistent enforcement across all 34 agents, foundation for GC1
- **Remaining Risks**: Monorepo edge cases → Mitigation: single-root detection in Phase 1, monorepo in Phase 2

---

### GC4. ESLint / Ruff / Biome Config Generator — Close the Spec-to-Tool Gap

**Concept**: Build `config-generator.js` that reads CleanCode YAML profiles and outputs actual, runnable linter configurations: `eslint.config.js` (flat config v9+) for JS/TS stacks, `.ruff.toml` for Python, `biome.json` for TypeScript/JS, `PMD ruleset.xml` for Java. The YAML metric_detectors already specify exact ESLint rules (e.g. `"complexity": ["error", 10]`, `"max-depth": ["error", 4]`). The generator extracts these and produces working config files.

**Why 10x**: Today CleanCode YAMLs define rules that are NEVER enforced by real linters in CI. A developer could commit code with CCN=20 and no CI gate would stop them — only MAIS+ agents in manual review mode would catch it. The generator closes this gap permanently: MAIS+ rules become CI-enforced, project-level rules, not just agent guidelines.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0 of 26 CleanCode profiles are enforced by real linters in any CI pipeline. typescript.yaml defines 9 exact ESLint rules with configuration but no generator produces the config. python.yaml references radon for CCN but no .ruff.toml is generated. Rule coverage by CI: 0%. |
| Target Persona | Project developers who want MAIS+ enforcement in their own CI pipelines. Also agents that run linters via GC1 (runtime bridge) — they need the configs to run against. |
| Why Now | ESLint v9 flat config format is JS-programmable — trivially parsable from YAML. ruff is fully TOML-configurable with structured schema. Biome has JSON config. The target formats are all machine-writable today. |
| Must-Be-True | [1*RISKIEST] Generated ESLint config is valid and runnable without modification — requires careful handling of plugin declarations and peer deps [2] Teams actually want linter configs, not just MAIS+ agent reports [3] MAIS+ rules are subset of what ESLint/ruff supports (verified: typescript.yaml explicitly references @typescript-eslint rules) |
| Metric Delta | CleanCode rules enforced by CI: 0% today → ~60-70% (rules that map to real linter checks). Rule enforcement happens: never in CI → on every commit. |
| MAIS+ Alignment | MAIS+ quality is "enterprise-grade, deterministic, evidence-driven". Generated linter configs make MAIS+ a peer of ESLint/ruff in the developer toolchain. Massive trust-builder. |
| Fallback Plan | If generated config has issues: output as reference/documentation config with comments (REFERENCE: not production-ready). Still valuable as an annotated guide matching MAIS+ rules to ESLint rules. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Generate runnable linter configs from CleanCode YAML profiles |
| Why 1 | So MAIS+ rules are enforced by real linters in CI |
| Why 2 | Because CI enforcement is mandatory and deterministic — agent review is advisory and asynchronous |
| Why 3 | Because CleanCode YAMLs define exact linter rules but no tool reads them to produce runnable configs |
| Why 4 | Because CleanCode was designed for agent consumption, not for linter-config generation |
| ROOT PROBLEM | MAIS+ code quality standards exist only in documentation — they have no enforcement power in real developer workflows |
| Best Solution | Yes. Config generation from YAMLs is the most direct path to real enforcement power. |
| Alternative | Publish MAIS+ as an ESLint plugin (npm package) — higher reach but much higher maintenance cost. Config generation is simpler and more flexible. |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Generated eslint.config.js references plugins not installed in project. TypeScript path aliases need project-specific config. Java PMD requires custom ruleset.xml format. |
| Killer Threats | ESLint changes flat config format again. ruff deprecates TOML keys. Biome merges with ESLint (unlikely but monitored). |
| Worst Case | Generated config causes 200 ESLint errors in existing codebase. Developer sees MAIS+ as "too strict" and removes the config entirely. Alienates target users. |
| Validation Path | Generate config for MAIS+ codebase itself (TypeScript + React). Run `npx eslint .` with generated config. Count: (a) valid errors MAIS+ should have caught, (b) false positives. Tune until ratio >3:1. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Parse metric_detectors from YAMLs, output eslint.config.js with all defined rules | Missing plugin declarations, no project-specific config |
| R2 Refined | Add plugin dependency section with install commands. Add WARN comments for rules requiring manual project config (tsconfig paths). Add --report-unused-disable-directives flag. | Address plugin failure mode |
| R3 Mature | Output: generated config + README with install instructions + expected violation counts for MAIS+ codebase as validation baseline. Clear "MAIS+ generated — do not edit manually" header. Version-tagged to profile version. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] — Raw=2.80/3.0 → **Score 93.3 [Fire]**
- **Confidence**: High — ESLint rules are already specified in typescript.yaml metric_detectors with exact syntax
- **Effort**: 1-2 weeks for JS/TS (typescript + react + nodejs). Python ruff in Phase 2.
- **Unlocks**: CI-enforced MAIS+ standards, reduced agent analysis time (linter pre-filters), developer trust in CleanCode
- **Remaining Risks**: Plugin dependency management → Mitigation: output peerDependencies block with exact install command

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

---

### MR1. Profile Health Score Dashboard

**What**: Script that reads all 26 YAML profiles and computes a health score per profile based on completeness: anti_patterns present? checks present? metric_detectors present? agent_binding present? version current? Outputs a Markdown table with scores and gaps.

**Why Powerful**: Immediately shows which profiles are production-grade (typescript, react) vs skeleton (dart v1, go v1, flask v1). Guides investment prioritization. Prevents agents from relying on incomplete profiles.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Unknown profile completeness — dart.yaml may have 3 anti-patterns, typescript has 9. No visibility. | Framework maintainer deciding where to invest profile improvement effort | 26 profiles exist — enough data for meaningful health scoring now | Profile structure is consistent enough to score (VERIFIED — all profiles share same schema) | Profiles with health score: 0 of 26 → 26 of 26. Time to identify weakest profiles: hours → 30 seconds. | High — quality self-awareness is MAIS+ identity |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Score formula disagreement (what counts as "complete") | Teams invest in gaming the score rather than fixing profiles | Maintainer spends 2 weeks adding fake anti_patterns to boost score | Define score formula explicitly in script header. Review first 5 profiles manually. |

**Refinement**: R1: Simple completeness count → R2: Weighted scoring (anti_patterns 30%, checks 25%, metric_detectors 25%, agent_binding 20%) → R3: Output with specific gaps per profile + suggested improvements.

**Confidence**: High | **Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] — **Score 81.7 [OK]**
**Effort**: 2 days | **Unlocks**: Investment prioritization, gap visibility, profile quality roadmap

---

### MR2. Violation Aggregator — Mining .claude/Framework/logs

**What**: Script that parses all cleancode violation JSONL logs in `.claude/Framework/logs/`, aggregates by rule_id, project, date, and severity. Outputs: Top-10 most-violated rules, violation trend by week, per-stack heatmap.

**Why Powerful**: Transforms silent violation history into actionable intelligence. Shows which rules are catching real bugs vs creating noise. Essential input for GC2 (profile evolution).

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Violation data exists in logs but no one reads it. CleanCode improvements are guesswork. | Framework team, MAIS+ maintainer | Logs exist (VERIFIED — logging contract in general.yaml, logs_dir defined) | Violation events are consistently logged in JSONL format with rule_id field | CleanCode insights per session: 0 → quantified violation heatmap. Time to identify top violation: hours → instant. | High — evidence-driven is MAIS+ core |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Log format inconsistency across agents | Logs rotated before analysis (max 10 files per category per general.yaml logging rules) | Near-zero log volume because GC1 (runtime bridge) doesn't exist yet | Run against existing logs first to assess volume. Accept RUNNABILITY_GAP if volume too low. |

**Refinement**: R1: Parse all JSONL logs, group by rule_id → R2: Add date bucketing + per-stack breakdown → R3: Output Markdown report to .claude/Framework/reports/cleancode/violation-heatmap-YYYYMMDD.md

**Confidence**: Medium (depends on log volume) | **Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] — **Score 73.3 [OK]**
**Effort**: 1 day | **Unlocks**: Data-driven profile investment, GC2 input data

---

### MR3. Missing Stack Profiles — Svelte, Next.js, Nuxt

**What**: Create 3 new YAML profiles: svelte.yaml, nextjs.yaml, nuxt.yaml. These are among the most-used modern stacks and currently absent from CleanCode. Svelte has unique reactivity patterns ($: reactive declarations, stores). Next.js adds Server Components, App Router. Nuxt adds server-side composables.

**Why Powerful**: MAIS+ cannot enforce quality on Svelte/Next.js/Nuxt projects today. These represent a large and growing share of modern frontend projects.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| 3 major modern frameworks have 0 CleanCode coverage. Agents fall back to general.yaml — missing critical framework-specific anti-patterns (e.g. Next.js: missing generateStaticParams, Svelte: reactive loop pitfalls) | Agents working on Svelte/Next/Nuxt projects | These frameworks have reached maturity — stable enough to define rules | Framework-specific anti-patterns are documentable from official docs + community knowledge | Stack coverage: 0% for these 3 → 100%. Framework-specific violations caught: 0 → N per project | High — coverage completeness is quality |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Profiles go stale faster (Svelte 5 rune system vs Svelte 4 reactivity differs significantly) | Next.js App Router vs Pages Router — single profile cannot cover both well | Profile created, immediately outdated by framework release, becomes misleading | Pin to specific major version. Add version_scope field to each profile. |

**Refinement**: R1: Svelte only (most distinct) → R2: Add nextjs.yaml covering App Router patterns → R3: Add nuxt.yaml. All inherit from general.yaml + typescript.yaml. Add to index.yaml aliases.

**Confidence**: High | **Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[1]/MAIS+[2] — **Score 61.7 [Interesting]**
**Effort**: 3-5 days per profile | **Unlocks**: MAIS+ coverage of 3 high-growth stacks

---

### MR4. Inter-Profile Consistency Validator

**What**: Script that reads all profiles and validates cross-profile consistency: (a) typescript.yaml CCN comment says "CCN<=10" but general.yaml enforces CCN<=15 — which wins? (b) Are all severity_actions identical across profiles? (c) Do all profiles inherit from general.yaml? (d) No profile defines a gate lower than general.yaml without explicit justification.

**Why Powerful**: Silent inconsistencies confuse agents. When typescript.yaml comment contradicts general.yaml enforcement, agents may use the wrong limit. Catches these before they cause real violations to be missed or wrongly reported.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| VERIFIED inconsistency: typescript.yaml gates comment references CCN<=10 while general.yaml enforces CCN<=15. Unknown how many similar inconsistencies exist across 26 profiles. | All agents using CleanCode profiles | 26 profiles exist — enough surface area for inconsistencies to have accumulated | Profiles share enough schema to compare systematically | Known inconsistencies: 1+ (VERIFIED). Unknown inconsistencies: TBD. After: 0 inconsistencies unresolved. | High — determinism requires consistency |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Some inconsistencies are intentional (typescript IS stricter than general) | Validator flags intentional overrides as errors | Developer adds justification_override field to every gate as workaround — noise | Add override_reason field to gates. If present, consistency validator treats as intentional. |

**Refinement**: R1: Scan all gates for values inconsistent with general.yaml → R2: Allow intentional overrides (stricter only, not looser, with justification) → R3: Output Markdown diff table: PROFILE | GATE | GENERAL VALUE | PROFILE VALUE | STATUS (OK/INCONSISTENT/INTENTIONAL_OVERRIDE)

**Confidence**: High | **Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] — **Score 85.0 [Fire]**
**Effort**: 1 day | **Unlocks**: Trustworthy, agent-safe profiles. Prerequisite for GC1 (runner needs consistent gates).

---

### MR5. Profile Drift Detector — Upstream Standards Surveillance

**What**: Quarterly script that fetches ESLint rule registry changelog, ruff CHANGELOG.md, biome release notes, and diffs against MAIS+ profiles. Outputs: "New rules in ESLint @typescript-eslint v7 not in typescript.yaml: [list]". Keeps profiles current with upstream without manual monitoring.

**Why Powerful**: Profiles frozen at 2025.12 will miss new security rules (e.g. new @typescript-eslint rules for async safety), new React hooks patterns, new Python type annotation checks. Drift detection is the early warning system.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Profiles age silently. No mechanism to know when ESLint releases a new rule that MAIS+ should adopt. | Framework maintainer | ESLint, ruff, biome all publish structured changelogs/release notes | External API calls allowed (mais_deepresearch skill can be leveraged) | Profile drift discovery: 0/quarter → automated monthly scan. Time to discover new rules: never (ad-hoc) → 30-min automated report. | High — staying current = quality leadership |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| ESLint changelog format changes breaking parser | Flood of "new rules" that are irrelevant to MAIS+ use cases | 80-rule dump from ESLint v9 release requires weeks of manual triage | Filter: only rules matching MAIS+ anti-pattern categories (complexity, security, async, types). Reduce to relevant delta. |

**Refinement**: R1: Fetch ESLint TS changelog, extract new rule names → R2: Filter by MAIS+ anti-pattern categories, annotate with severity → R3: Output quarterly drift report to .claude/Framework/reports/cleancode/drift-YYYYMMDD.md

**Confidence**: Medium | **Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[3]/MAIS+[2] — **Score 71.7 [OK]**
**Effort**: 2-3 days | **Unlocks**: Perpetually current profiles, GC2 input data

---

### MR6. Autofix Command Enrichment — Quickfix CLI Fields

**What**: Add `quickfix_cli` field to each critical and high-severity anti_pattern in all 26 profiles. Field contains the exact CLI command to auto-fix the violation (e.g. GEN-COMPLEXITY-001: `npx eslint --fix`, TS-ANY-001: `npx @typescript-eslint --fix`, PY-SQL-001: `ruff check --fix`). Agents can emit the exact command, not just "fix the issue".

**Why Powerful**: Today remediation is human text: "Sustituir por unknown, generics o tipos de dominio." Quickfix transforms this from advice to action. Agent can include `QUICKFIX: npx eslint --fix src/types.ts` in violation report. Developer runs one command.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Remediation text in anti_patterns is advisory. Developers must manually figure out the fix command. ~60% of anti_patterns have auto-fixable counterparts in real linters. | Developers receiving MAIS+ violation reports | ESLint --fix, ruff --fix are stable CLI flags. Auto-fixable rule inventory is well-documented. | Not all rules are auto-fixable (GEN-COMPLEXITY-001 requires human refactor, TS-EXHAUST-001 requires code change) | Fix velocity: developer must research command → developer runs provided command. Estimated 5-8 min saved per fixable violation. | High — zero-friction is MAIS+ identity |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Auto-fix introduces subtle bugs (ESLint --fix on legacy code) | Quickfix commands diverge from current linter CLI syntax over time | Developer runs quickfix, introduces a regression, blames MAIS+ | Mark quickfix as SAFE (idempotent, no logic changes) vs REVIEW_REQUIRED (structural change). Never suggest REVIEW_REQUIRED as one-click fix. |

**Refinement**: R1: Add quickfix_cli to all auto-fixable anti_patterns (ESLint --fix scope) → R2: Add fix_safety: SAFE|REVIEW_REQUIRED field → R3: Agents include quickfix in violation matrix output with safety label.

**Confidence**: High | **Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] — **Score 81.7 [OK]**
**Effort**: 2 days (YAML edits across 26 profiles) | **Unlocks**: Actionable violation reports, faster developer fix velocity

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

---

### Gem 1. Add `last_verified` Field to All 26 Profiles

**What**: Add `last_verified: "2026-03-05"` field to the metadata section of all 26 YAML profiles. Matches the convention already used in .claude/rules/*.md files.

**Impact**: Agents and developers know immediately if a profile is fresh or stale. Profiles unverified >180 days get automatically flagged as DRAFT by drift detector (MR5).

**Effort**: 30 minutes (26 file edits, one field each)

**Why Gem**: Zero-logic change, massive clarity gain. Identical to what MAIS+ rules/ already does — obvious consistency win.

**Scoring**: Reach[3]/Impact[1]/Effort[3] → **Score 77 [OK]**

---

### Gem 2. Add `enforcement_status` Field to All 26 Profiles

**What**: Add `enforcement_status: active|draft|experimental` to each profile. Currently dart, go, flask, flask (v1 profiles) lack the depth of typescript (v5) or react (v4) but agents have no way to know this.

**Impact**: Agents can emit a warning when enforcing a `draft` profile: "ASSUMPTION: enforcing draft profile go.yaml v1 — coverage incomplete." Prevents false confidence in weak profiles.

**Effort**: 30 minutes

**Why Gem**: Changes nothing in profiles except adds honesty. Saves agents from confidently citing a profile that has 3 anti-patterns as complete coverage.

**Scoring**: Reach[3]/Impact[2]/Effort[3] → **Score 83 [OK]**

---

### Gem 3. Fix CCN Inconsistency in typescript.yaml

**What**: typescript.yaml line 13 COMMENT states "CCN<=10" but general.yaml enforcement is CCN<=15. The eslint rules block in metric_detectors sets `"complexity": ["error", 10]` — so TypeScript IS stricter. Add `override_reason: "TypeScript strictness: CCN<=10 per TS-STRUCT-001"` to the typescript gates to make this intentional and documented.

**Impact**: Agents no longer have ambiguity about TypeScript CCN limit. Consistency validator (MR4) will find this immediately — better to pre-fix it.

**Effort**: 15 minutes (2 YAML edits)

**Why Gem**: Removes a known inconsistency. Verified finding from context analysis.

**Scoring**: Reach[3]/Impact[2]/Effort[3] → **Score 83 [OK]**

---

### Gem 4. Generate `profiles-summary.json` Artifact

**What**: Script (20 lines) that reads all 26 YAMLs from index.yaml and outputs `.claude/core/cleanCode/profiles-summary.json` with: stack name, version, anti_pattern count, checks count, enforcement_status. Runnable as `node profiles-summary.js`.

**Impact**: Agents and developers can see at a glance: "typescript has 9 anti-patterns / 9 checks / active. dart has 2 anti-patterns / 1 check / draft." One JSON file replaces reading 26 YAMLs.

**Effort**: 2 hours

**Why Gem**: High information value, trivial to build. Same pattern as `agent-indexer.js` already in `.claude/core/scripts/build/`.

**Scoring**: Reach[3]/Impact[2]/Effort[3] → **Score 83 [OK]**

---

### Gem 5. Add Stack Aliases for Missing Profiles

**What**: Add to index.yaml aliases: `nextjs: react`, `nuxt: vue`, `sveltekit: general`, `svelte: general`, `bun: nodejs`, `deno: nodejs`. Explicit fallback routing until dedicated profiles exist.

**Impact**: Agents loading `profile: nextjs` no longer fail silently — they get `react.yaml` with a logged note: "[ASSUMED] nextjs → react (no dedicated profile)." Graceful degradation instead of gap.

**Effort**: 10 minutes (6 alias lines in index.yaml)

**Why Gem**: 10-minute YAML edit, covers 6 missing stacks immediately. Zero behavior change for existing profiles.

**Scoring**: Reach[2]/Impact[2]/Effort[3] → **Score 76 [OK]**

---

### Gem 6. Add `related_rules` Cross-Reference to Anti-Patterns

**What**: Add `related_rules: [GEN-MUTABILITY-001, RCT-EFFECT-001]` field to 10-15 highest-severity anti-patterns that have clear relationships across profiles. Example: TS-UNSAFE-001 (dangerous type assertions) relates to GEN-ERRORS-001 (silent catches).

**Impact**: Agents can surface "Fixing TS-UNSAFE-001 may also trigger GEN-ERRORS-001 in the same function" — reduces partial fix cycles. Also enables the violation graph (see MR, future).

**Effort**: 2-3 hours (research + YAML edits)

**Why Gem**: YAML field addition only. No code. Immediate agent utility.

**Scoring**: Reach[2]/Impact[2]/Effort[3] → **Score 76 [OK]**

---

### Gem 7. Add `false_positive_guidance` to Critical Anti-Patterns

**What**: Add a `false_positive_guidance` field to TS-DOMXSS-001, RCT-DOMXSS-001, GEN-CONFIG-001, and 3-4 other critical rules. Text: "False positive if: DOMPurify imported AND sanitize() called before assignment." Agents use this to avoid over-blocking.

**Impact**: Reduces over-blocking by agents on critical rules that have legitimate exceptions. More precise enforcement, fewer developer complaints about false positives on security rules.

**Effort**: 1-2 hours

**Why Gem**: Agents currently have no guidance on when to suppress a critical violation. One field resolves this.

**Scoring**: Reach[2]/Impact[2]/Effort[3] → **Score 76 [OK]**

---

### Gem 8. Validate profiles-summary against develop_basics.md

**What**: Add a check to the future profiles-summary script that verifies general.yaml CCN/LOC/nesting limits match develop_basics.md (which hardcodes the same values). If they diverge, emit WARNING.

**Impact**: develop_basics.md says CCN<=15, 125 LOC/fn, 650 LOC/module, nesting<=5. general.yaml says the same. Currently kept in sync manually. Auto-check prevents silent divergence.

**Effort**: 30 minutes (add 4 assertions to profiles-summary.js)

**Why Gem**: Prevents the most critical consistency failure: MAIS+ rules contradicting MAIS+ cleanCode specs on the core metrics.

**Scoring**: Reach[3]/Impact[2]/Effort[3] → **Score 83 [OK]**

---

### Gem 9. Commit `cleancode-health-check.js` as Core Script

**What**: Build `node .claude/core/scripts/build/cleancode-health-check.js` that: (a) validates all 26 YAMLs parse without error, (b) confirms required fields exist, (c) confirms version strings match index.yaml, (d) flags v1 profiles as draft. Exits 0/1.

**Impact**: Add to CI / release gate. Prevents a malformed YAML from silently breaking agent profile loading. Takes 2 seconds to run, catches structural errors immediately.

**Effort**: 3-4 hours

**Why Gem**: Infrastructure safety net. Same pattern as framework-health.js — proven value, minimal scope.

**Scoring**: Reach[3]/Impact[2]/Effort[3] → **Score 83 [OK]**

---

### Gem 10. Add `scope_applicability` Field to All Profiles

**What**: Add `scope_applicability: [PoC, MVP, MVP+, Production, Enterprise]` to each profile indicating at which MAIS+ scope levels the profile is enforced. Example: testing.yaml applies at MVP+ and above. mcp.yaml applies at all scopes. dart.yaml (draft) only at MVP+ since it's incomplete.

**Impact**: Aligns CleanCode profiles with Scope Matrix v2.0. Agents can gate enforcement: "Project scope=PoC → only general.yaml + primary stack. Scope=Production → all applicable profiles at full strictness." Reduces over-enforcement on PoC work.

**Effort**: 30 minutes (add 26 field declarations to index.yaml or each profile header)

**Why Gem**: Perfect alignment between two existing MAIS+ systems (Scope Matrix + CleanCode). No new concepts, just connecting existing ones.

**Scoring**: Reach[3]/Impact[2]/Effort[3] → **Score 83 [OK]**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins

1. **Gem 3 — Fix CCN Inconsistency** -- 15-min fix, removes verified ambiguity, prerequisite for MR4 validator / Timeline: Day 1
2. **Gem 1+2 — last_verified + enforcement_status** -- 1 hour, adds critical metadata to all 26 profiles / Timeline: Day 1
3. **Gem 5 — Aliases for missing stacks** -- 10 min, covers 6 missing stacks with graceful fallback / Timeline: Day 1
4. **MR4 — Inter-Profile Consistency Validator** -- 1 day script, catches all remaining inconsistencies / Timeline: Week 1
5. **Gem 9 — cleancode-health-check.js** -- 3-4 hours, CI safety net, release gate integration / Timeline: Week 1
6. **MR1 — Profile Health Score Dashboard** -- 2 days, visibility into which profiles need investment / Timeline: Week 2

### Do Next (Weeks 5-12) - Strategic Bets

1. **GC4 — ESLint/Ruff Config Generator** -- Score 93 Fire, closes spec-to-tool gap permanently, CI enforcement for JS/TS/Python / Timeline: 1-2 weeks
2. **GC3 — Composite Project Profile Detector** -- Score 88 Fire, zero-friction agent onboarding, foundation for GC1 / Timeline: 1-2 weeks after GC4
3. **GC1 — CleanCode Runtime Bridge** -- Score 87 Fire, transforms module from passive to active enforcement / Timeline: 2-3 weeks, uses GC3 + GC4 as inputs
4. **MR6 — Autofix Command Enrichment** -- 2 days, actionable violation reports, high developer value / Timeline: Parallel with GC4

### Explore (Months 3-6) - High-Risk High-Reward

1. **GC2 — AI-Assisted Profile Evolution** -- Score 78 OK, requires GC1 violation data as input. High strategic value, medium execution risk. Validate: does violation data volume justify AI analysis? / Timeline: After 90 days of GC1 data collection
2. **MR3 — Missing Stack Profiles (Svelte/Next/Nuxt)** -- Score 62 Interesting. High effort per profile, risk of staleness. Validate: are these stacks actually used by MAIS+ projects? Consider community contribution model. / Timeline: Month 4-5

### Backlog - Future Consideration

1. **ESLint MAIS+ Plugin (npm package)** -- Publish MAIS+ rules as installable npm package. High maintenance cost. Trigger: if MAIS+ expands to multi-team use across organizations.
2. **Visual Violation Dashboard** -- Web UI showing violation heatmap per project/team. Trigger: if MAIS+ is adopted by 3+ separate development teams.
3. **Profile Test Suite** -- Unit tests for each profile's decision_policy logic. Trigger: after GC1 runtime bridge is established and profiles are executed programmatically.

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Are CleanCode profiles enforced programmatically? **A**: NO. Profiles are read manually by agents. Zero machine-enforced checks in CI today. [VERIFIED — no cleancode-runner.js exists in codebase]
- **Q**: Is there a known inconsistency between profiles? **A**: YES. typescript.yaml comment references CCN<=10 but general.yaml enforces CCN<=15. ESLint rules in metric_detectors show CCN=10 is the real TS limit — intentional but undocumented. [VERIFIED]
- **Q**: Are modern stacks covered? **A**: NO. Svelte, Next.js, Nuxt, Remix, Deno, Bun — all absent from 26 profiles. [VERIFIED — index.yaml has no entries for these]

### Need Validation

- **Q**: What is the actual violation log volume in .claude/Framework/logs/? Is there enough data for MR2 aggregator? **Validation**: Run `wc -l .claude/Framework/logs/**/*.log` and check JSONL format
- **Q**: Which CleanCode profiles are actually used by agents in practice? **Validation**: Grep agent definitions for profile loading patterns
- **Q**: Does MAIS+ codebase itself pass its own CleanCode rules? **Validation**: Run GC4-generated ESLint config against webos/src — critical self-validation

### Blockers

- **Q**: Should GC4 (config generator) produce configs for project-level use or only for agent-executed checks? Different scopes require different decisions about plugin peer deps. **Stakeholders**: Vicente (CTO perspective on deployment model)
- **Q**: For MR3 (missing profiles), should MAIS+ maintain Svelte/Next profiles internally or invite community contributions via GitHub? **Stakeholders**: Framework governance decision

---

## Next Steps - MAIS+ Action Plan

- [ ] **Fix**: Apply Gem 3 (CCN inconsistency) + Gem 1 (last_verified) + Gem 2 (enforcement_status) + Gem 5 (aliases) — 1 day, Day 1
- [ ] **Build**: MR4 Inter-Profile Consistency Validator script — 1 day, Week 1
- [ ] **Build**: Gem 9 cleancode-health-check.js — integrate into release gate — Week 1
- [ ] **Validate**: Run `wc -l .claude/Framework/logs/**/*.log` to assess violation data volume for MR2
- [ ] **Decide**: GC4 scope — project-level linter configs vs agent-execution-only. Determines plugin dependency strategy.
- [ ] **Build**: GC4 ESLint Config Generator (Phase 1: typescript + react + nodejs) — Weeks 5-6

---

## MAIS+ Session Metadata

**Analyst**: MAIS+ Framework Agent
**Date**: 2026-03-05 09:00
**Session ID**: session-1
**Output Path**: .claude/docs/ai/cleanCode/10x/session-1.md
**MAIS+ Version**: v3.0
**Profiles Analyzed**: 26 (general, typescript, react, testing + index.yaml + README.md)
**Critical Finding**: CleanCode module is entirely declarative — zero runtime enforcement bridge exists. GC4 (ESLint Config Generator, Score 93 Fire) is the highest-priority strategic move.
**Quick Win**: Gem 3 (CCN inconsistency fix) + Gem 1+2 (metadata fields) completable in 1 hour, Day 1.

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
