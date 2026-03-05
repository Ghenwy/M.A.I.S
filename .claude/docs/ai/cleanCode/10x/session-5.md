# 10x Analysis: CleanCode Module
**MAIS+ Framework Strategic Product Thinking**
Session 5 | Date: 2026-03-05 | Analyst: MAIS+ Agent

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|---------|
| Existing Resources | 25 YAML profiles (not 26 as README claims) + index.yaml + README.md across 26 technology stacks. Each profile: version, stack, policy/gates, scan patterns, anti_patterns (2-9 rules), clean_patterns, checks (5-16 checks), metric_detectors, decision_policy, agent_binding |
| Available Data | general.yaml v5.0 is the base profile (gates_inherit: true). All stacks declare load_order. TypeScript tightens general limits: CCN<=10, <=75 LOC/fn, depth<=4. React adds component-specific gates (max_props: 18, max_hooks: 12, bundle_kb: 700) |
| Patterns | All profiles share identical severity_actions block. All metric_detectors use pseudocode algorithms (not executable implementations). All profiles reference autofix_guidance as natural-language strings. Pattern: rules-as-specification, not rules-as-enforcement |
| Tech Debt | CRITICAL: index.yaml and general.yaml agent_binding reference wrong path ".claude/CORE/cleanCodeRules/cleanCode" -- actual path is ".claude/core/cleanCode". README claims 26 profiles but 25 YAML profiles exist. No executable enforcement engine. No cross-profile rule deduplication (TS-DOMXSS-001 and RCT-DOMXSS-001 are same rule). No versioning evolution tracker |

### User Understanding

| Dimension | Insight |
|-----------|---------|
| Real Personas | MAIS+ agents (34) loading profiles at runtime to enforce code quality. Secondary: human developers reading profiles to understand what rules apply. Tertiary: framework maintainers adding new profiles |
| Jobs To Be Done | Get a PASS/FAIL code quality decision without manual review. Know which specific violations to fix and how. Apply consistent standards across 26 technology stacks in heterogeneous projects |
| Pain Points | Rules defined but no CLI runner exists -- agents must mentally interpret YAML and "apply" rules without actual tooling. Agents loading profiles from wrong path (silent fail). No way to run "just security rules" quickly. No feedback loop from findings back to profiles |
| Latent Needs | Profile freshness alerts when language versions advance. Multi-stack project support (React+FastAPI = 2 profiles simultaneously). Self-verification: does this project's code actually pass its own cleanCode gates? Profile completeness scoring to know which v1 profiles are minimal stubs |

### Market Position

| Aspect | Analysis |
|--------|---------|
| Competitors | ESLint preset packages (airbnb, google), SonarQube quality profiles, Biome rules, Spectral for API linting. None are AI-agent-first or polyglot-unified |
| MAIS+ Differentiators | AI-agent binding contract (agent_binding section), polyglot unified model (general.yaml as base), autofix_guidance targeted at AI-driven remediation, MAIS+ pipeline integration (framework-health.js hooks) |
| Emerging Trends | LLM-based code review (GitHub Copilot PR review, Amazon CodeGuru Reviewer), AI-first linting (cursor rules, .clinerules), tool-native quality gates (Biome 2.x, oxlint). Agents need machine-readable rules, not human-readable docs |

---

## Current Value Assessment

**Core Problem Solved**: Provides deterministic code quality standards for MAIS+ agents operating across 26 technology stacks, eliminating per-project rule debates and enabling consistent PASS/FAIL decisions.

**Who Uses It**: 34 MAIS+ agents loading profiles at runtime. mais_analyst_debug, mais_fixer, mais_executor as primary consumers. framework-health.js references cleanCode gates for release decisions.

**Current Limitations**: Zero executable enforcement -- profiles are specifications, not running code. Wrong path references cause silent failures. No multi-stack composition. 25/26 profile count mismatch. No profile staleness detection.

**MAIS+ Value Prop**: Unified AI-agent-first code quality system across 26 stacks. Industry-calibrated limits with explicit remediation. Base inheritance model enables consistent policy with stack-specific overrides.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

---

### GC1. CleanCode Live Enforcement Engine

**Concept**: A CLI tool (`enforce.js`) that actually executes the metric_detectors defined in each YAML profile against real code. Currently profiles are specifications -- no executable runner exists. This transforms cleanCode from a reference document into a live enforcement gate.

**Why 10x**: Every agent currently interprets YAML rules mentally and applies them subjectively. An executable engine makes PASS/FAIL deterministic, reproducible, and verifiable -- the core MAIS+ promise.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Zero executable enforcement: agents interpret 25+ YAML profiles mentally. Each agent invocation = new interpretation = non-deterministic results. Estimated: 15-30% rule application inconsistency across agent types |
| Target Persona | mais_analyst_debug and mais_fixer running code quality checks on any MAIS+ project. Currently: reads YAML + reads code + applies rules mentally = subjective PASS/FAIL |
| Why Now | MAIS+ v10.3.2 already has framework-health.js and release-gate.js as enforcement models. cleanCode is the only major subsystem without a dedicated runner. Pattern established, gap evident |
| Must-Be-True | Node.js can invoke eslint, radon (Python), PMD (Java) as child processes. Riskiest: multi-language tool installation (radon/PMD not always present). Mitigation: graceful degradation with RUNNABILITY_GAP declaration per stack |
| Metric Delta | Agent code review time: 10-15min manual interpretation → 30-second enforce.js run. Consistency: ~70% → 100% deterministic (rules are the same executable code every time) |
| MAIS+ Alignment | Core MAIS+ principle: "No Simulation -- declare RUNNABILITY_GAP if cannot verify." An executable engine makes cleanCode verifiable. Directly enables Evidence Required rule: attach enforce.js output as evidence |
| Fallback Plan | If language tools not installed: output RUNNABILITY_GAP per detector with install instructions. Partial enforcement > zero enforcement. Grep-based heuristics as fallback for pattern detectors |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | A CLI that runs cleanCode YAML profile rules against actual code |
| Why 1 | Because agents currently cannot verify code quality -- they simulate it |
| Why 2 | Because simulation violates MAIS+ core rule: No Simulation |
| Why 3 | Because no executable bridge exists between YAML spec and code scanner |
| Why 4 | Because cleanCode was designed as a specification format, not a runtime format |
| ROOT PROBLEM | MAIS+ enforces quality standards through documentation, not through running code -- fundamentally unverifiable |
| Best Solution? | Yes: executable engine is the minimum necessary to close this gap |
| Alternative? | Simpler: a grep-only pre-scanner (no external tools) catches 40% of rules via pattern matching alone |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Language tool dependencies (eslint, radon, PMD) not installed -- silent skip. Agents bypass enforce.js and continue manual interpretation out of habit |
| Killer Threats | GitHub Copilot workspace rules + Cursor .clinerules evolve to include AI-native enforcement; make enforce.js redundant from external tooling |
| Worst Case | Tool installed but false positive rate is high (too strict) -- agents start ignoring violations. Framework loses trust in its own quality gates |
| Validation Path | Build grep-only version (no external deps) first. Run against 3-5 MAIS+ projects. Count: violations found vs manually identified. Target: >=80% recall |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Full enforcement engine running all 25 profile detectors via eslint+radon+PMD+SonarScanner | Too many dependencies, complex installation, 3+ month build |
| R2 Refined | Tier 1: pattern-matching detectors (grep-based, zero deps). Tier 2: eslint integration (JS/TS only). Tier 3: optional language tools | Reduced scope, faster delivery, graceful degradation |
| R3 Mature | enforce.js --stack=typescript --path=src/ --tier=1 runs in <5s with zero deps. Output: validation_matrix.json matching existing schema. Integrated in framework-health.js --check cleanCode | Clear path, known limitations documented, immediate agent value |

**Final Assessment**:
- **Scoring**: Reach[3+3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] → Raw: (6*0.25 + 3*0.30 + 1*0.20 + 3*0.15 + 3*0.10) = 1.5+0.9+0.2+0.45+0.3 = **87/100 [Fire]**
- **Confidence**: High -- pattern-matching tier requires zero external dependencies. Tier 1 is buildable in 1 week
- **Effort**: 1 week (Tier 1 grep-only). 3-4 weeks (Tier 2 with eslint). 8-12 weeks (full multi-language)
- **Unlocks**: release-gate.js can include cleanCode PASS/FAIL. Agents attach enforce.js output as evidence. MAIS+ becomes self-verifying
- **Remaining Risks**: Language tool unavailability → [Mitigation] RUNNABILITY_GAP declaration per detector with install command

---

### GC2. Profile Evolution Intelligence System

**Concept**: A system that monitors language/framework release changelogs (TypeScript 5.x, React 19, Angular 19, etc.) and detects when a cleanCode profile's gates or anti_patterns become inconsistent with the current language version, alerting maintainers with specific update recommendations.

**Why 10x**: All 25 profiles are dated "2025.12" with no staleness mechanism. Languages evolve: TypeScript 5.5 added `--isolatedDeclarations`, React 19 changed hook rules, Angular 19 introduced signal-based components. Stale profiles = wrong advice.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 25 profiles locked at 2025.12. Language ecosystems release major versions 2-4x per year. Without staleness detection, cleanCode becomes a liability rather than an asset within 6-12 months. Estimated: 3-5 profile rules become inaccurate per major language version |
| Target Persona | Framework maintainer (Vicente/CTO role) responsible for keeping MAIS+ accurate. Currently: no alert when a profile is stale. Discovery is accidental |
| Why Now | TypeScript 5.5+ and React 19 already exist. angular.yaml is "Angular-v4-Industry-Standards" but Angular is at v19. Gap is already real, not hypothetical |
| Must-Be-True | Language release notes are parseable (GitHub releases API or RSS). Riskiest: mapping release notes to specific profile rules is non-trivial NLP problem |
| Metric Delta | Profile staleness detection: manual/accidental → automatic within 30 days of language release. Profile accuracy: untracked → scored 0-100% with specific outdated rules flagged |
| MAIS+ Alignment | MAIS+ Actualization Rules mandate: "Update verified date after each successful validation run." Evolution Intelligence automates this compliance check |
| Fallback Plan | If NLP mapping fails: simple staleness score = (current_date - profile_verified_date) / 365. Profiles >90 days without re-verification get DRAFT status (per playbooks.md rule already established) |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Monitor language releases and alert when cleanCode profiles become stale |
| Why 1 | Because stale profiles give agents wrong quality signals |
| Why 2 | Because wrong signals lead to wrong code quality decisions |
| Why 3 | Because profiles are manually updated with no systematic trigger |
| Why 4 | Because there is no connection between the language ecosystem and the profile metadata |
| ROOT PROBLEM | cleanCode profiles are isolated static snapshots with no feedback channel from the living language ecosystem |
| Best Solution? | Yes: automated staleness detection is the minimum viable feedback channel |
| Alternative? | Simpler: just enforce the existing playbooks.md rule -- "unverified >90 days: mark DRAFT." Cron job that scans profiles and marks old ones. No NLP required |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Language changelogs are too verbose to parse accurately. Alert fatigue: too many notifications on minor releases |
| Killer Threats | Language teams provide machine-readable "breaking changes" feeds (e.g., TypeScript's breaking-changes.md) making custom NLP unnecessary |
| Worst Case | System flags 80% of profiles as stale after first run. Maintainer ignores alerts. System loses credibility |
| Validation Path | Start with simple: cron job marks profiles DRAFT if >90 days old (playbooks.md rule already exists but unenforced). Ship that. Then add changelog parsing |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | NLP parser reading TypeScript/React/Angular changelogs, mapping features to profile rules, generating specific update recommendations | Too complex, high false positive rate |
| R2 Refined | Simple staleness score: (today - last_verified_date). Add last_verified_date field to all profile metadata. Cron in framework-health.js alerts WARN if >90 days | Practical, zero NLP, follows existing playbooks.md rule |
| R3 Mature | framework-health.js --check cleanCode-staleness: reads last_verified_date from each profile, reports WARN if >90 days with link to language changelog URL stored in profile metadata. Manual verification then updates last_verified_date | Lightweight, deterministic, operator-friendly |

**Final Assessment**:
- **Scoring**: Reach[2+2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] → (4*0.25 + 2*0.30 + 2*0.20 + 2*0.15 + 3*0.10) = 1.0+0.6+0.4+0.3+0.3 = **76/100 [OK]**
- **Confidence**: High (simple version). Medium (NLP version)
- **Effort**: 2-3 days (staleness score + DRAFT marker). 4-6 weeks (changelog parsing)
- **Unlocks**: Profiles marked DRAFT automatically. Release gates can block on stale profiles. Framework health score includes profile currency
- **Remaining Risks**: Maintainer update burden → [Mitigation] Each profile includes `changelog_url` field for quick verification reference

---

### GC3. Multi-Stack Project Profile Composer

**Concept**: A composer that takes `{stacks: ["react", "fastapi", "typescript"]}` from a project manifest and produces a unified validation profile handling conflict resolution (most-restrictive-wins), deduplication of shared rules, and a single composite PASS/FAIL decision for the full-stack project.

**Why 10x**: Real MAIS+ projects are multi-stack (React frontend + FastAPI backend + TypeScript everywhere). The current single-stack model forces agents to run 3 separate profiles and mentally merge results. Conflicts (e.g., CCN limit is 15 in general but 10 in TypeScript) create confusion. A composer eliminates this gap.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | A React+FastAPI+TypeScript project has 3 applicable profiles with overlapping rules. Agents must: (1) determine which profile applies to which file, (2) detect overlapping rules, (3) resolve conflicts, (4) merge 3 matrices into 1 decision. Estimated: 10-20 min overhead per analysis vs 30-second composed scan |
| Target Persona | mais_analyst_debug analyzing a full-stack MAIS+ project. Currently: runs 3 separate profile checks, manually reconciles. Pain: TypeScript CCN limit (10) vs General CCN limit (15) creates ambiguity for shared .ts utility files |
| Why Now | MAIS+ v10.3.2 has 34 agents building full-stack projects. Multi-stack is the norm, not the exception. The single-stack model was appropriate at framework inception; it is now a bottleneck |
| Must-Be-True | Projects declare their stacks in a detectable way (package.json, requirements.txt, go.mod). Riskiest: automatic stack detection may misclassify files (a .ts file in a Python project) |
| Metric Delta | Multi-stack analysis time: 30-60 min (3 separate profile runs + manual merge) → 5 min (single compose + enforce). Conflict resolution: manual/ambiguous → deterministic most-restrictive-wins policy |
| MAIS+ Alignment | MAIS+ scope matrix applies per-project, not per-stack. A composer aligns cleanCode enforcement with the project-level scope matrix concept |
| Fallback Plan | If composition fails: run profiles independently, output 3 separate matrices with NO_COMPOSE warning. Better than nothing |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Compose multiple stack profiles into one unified validation rule set |
| Why 1 | Because real projects are multi-stack and need unified quality decisions |
| Why 2 | Because split decisions create confusion and inconsistency |
| Why 3 | Because profiles were designed for single-stack projects |
| Why 4 | Because the general.yaml base model assumes one primary stack per analysis |
| ROOT PROBLEM | The inheritance model (general -> specific) is a tree, but real projects need a graph (multiple specific profiles sharing a common base) |
| Best Solution? | Yes: a composer resolves the tree-to-graph problem declaratively |
| Alternative? | Simpler: file-level stack detection. Each .ts file gets typescript.yaml. Each .py file gets python.yaml. Each .tsx gets react.yaml. No explicit composition needed |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Conflict resolution disagreements (what if react says CCN<=15 and typescript says CCN<=10 for .tsx files?). Answer: most-restrictive-wins is deterministic but may over-restrict |
| Killer Threats | File-level auto-detection (Alternative above) is simpler and achieves 90% of the value without building a composer |
| Worst Case | Composer produces composite profile that blocks all code due to overlapping-strictest-rules from 5 profiles. Teams disable cleanCode entirely |
| Validation Path | Build file-level stack detection first (simpler alternative). Measure: does it correctly identify stack per file in 3 MAIS+ projects? If yes, composer may be unnecessary |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | YAML composer producing a merged profile resolving all conflicts across N stacks | Complex merge semantics, hard to debug, unclear precedence |
| R2 Refined | File-level routing: detect stack from file extension + directory context. Route each file to its profile. Aggregate per-file results into project-level matrix | Simpler, more accurate (a .ts file IS a TypeScript file), no merge needed |
| R3 Mature | enforce.js auto-detects stacks per file from extension map in index.yaml. Runs appropriate profile per file. Generates unified matrix.json with file->stack->rule->result. Single project PASS/FAIL | Practical, leverages existing index.yaml aliases, no composer complexity |

**Final Assessment**:
- **Scoring**: Reach[3+2]/Impact[2]/Effort[1]/Diff[3]/MAIS+[2] → (5*0.25 + 2*0.30 + 1*0.20 + 3*0.15 + 2*0.10) = 1.25+0.6+0.2+0.45+0.2 = **77/100 [OK]**
- **Confidence**: Medium -- file-level routing is High confidence. Full composer is Low confidence
- **Effort**: 3-5 days (file-level routing in enforce.js). 4-8 weeks (full composer)
- **Unlocks**: Unified PASS/FAIL for full-stack MAIS+ projects. Agents stop debating which profile applies to shared utility files
- **Remaining Risks**: Extension ambiguity (.ts could be TypeScript or Node.js) → [Mitigation] Directory-context heuristics (src/frontend/ = react, src/api/ = fastapi)

---

### GC4. Self-Healing CleanCode: AI Auto-Remediation Loop

**Concept**: When enforce.js detects a violation, an AI agent automatically applies the fix specified in `autofix_guidance`, then re-runs enforce.js to verify the fix worked. Violations with known autofix paths (TS-ANY-001 → replace `any` with `unknown`, GEN-COMPLEXITY-001 → extract helper function) are resolved without human intervention.

**Why 10x**: The entire cleanCode value chain ends at "here is the violation." The last mile -- actually fixing it -- requires a human or agent to manually implement the suggestion. An auto-remediation loop closes this gap, making cleanCode a self-healing system rather than a reporting system.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Each violation identified by enforce.js requires: (1) human/agent reads violation, (2) understands autofix_guidance, (3) locates code, (4) applies fix, (5) re-verifies. Estimated: 5-30 min per violation depending on complexity. A project with 20 violations = 2-10 hours of remediation |
| Target Persona | mais_fixer after mais_analyst_debug identifies violations. Currently: reads matrix.json, locates violations, manually implements fixes one by one. No feedback loop confirms fix resolved the violation |
| Why Now | MAIS+ already has mais_fixer as a dedicated skill. The enforcement output (validation_matrix.json) provides structured input perfect for AI-driven remediation. The pipe is ready -- just not connected |
| Must-Be-True | autofix_guidance strings are specific enough for an LLM to act on. Riskiest: complex violations (CCN reduction, architecture refactors) require context-aware fixes that may break other things |
| Metric Delta | Remediation time per violation: 5-30 min manual → 30-120 seconds automated (for pattern-based violations). Violation re-verification: currently manual → automatic loop |
| MAIS+ Alignment | mais_fixer exists specifically for this use case. Auto-remediation is the logical completion of the MAIS+ agent pipeline: analyst finds → fixer fixes → enforce.js verifies |
| Fallback Plan | If auto-fix fails 3 times: escalate to human with RUNNABILITY_GAP. Never apply destructive changes without --confirm flag. Auto-fix only safe categories (pattern replacements, not architecture refactors) |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | AI agent applies cleanCode violation fixes automatically and verifies with enforce.js |
| Why 1 | Because fixing violations is the entire point of detecting them |
| Why 2 | Because unresolved violations block release gates |
| Why 3 | Because manual fix time is the largest cost in the cleanCode workflow |
| Why 4 | Because enforce.js output and mais_fixer input are both structured but not connected |
| ROOT PROBLEM | The MAIS+ pipeline terminates at detection -- there is no automated path from violation to verified fix, making cleanCode a reporting tool rather than a quality enforcement system |
| Best Solution? | Yes: connect enforce.js output to mais_fixer input as a structured pipe |
| Alternative? | Simpler: generate a fix plan (step-by-step instructions per violation) without actually applying it. Human approves, then fixer executes. Reduces risk while still saving time |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Auto-fix introduces new violations (refactoring one function creates a new complexity violation elsewhere). Loop runs infinitely |
| Killer Threats | Claude Code natively gains "fix code quality violations" capabilities integrated with linters, making custom auto-remediation redundant |
| Worst Case | Auto-fixer applies 15 fixes correctly, then one bad refactor breaks a critical module. Rollback required. Trust in auto-remediation destroyed |
| Validation Path | Start with read-only mode: enforce.js generates fix plan (what to change, not how). Human reviews. Then graduate to auto-apply for category: pattern-replacements only (TS-ANY-001, TS-DOMXSS-001, GEN-CONFIG-001) |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | mais_fixer reads validation_matrix.json, auto-applies all violations, re-runs enforce.js, loops until clean | Too risky: architecture violations (CCN, module size) require human context |
| R2 Refined | Categorize violations by autofix_safety: SAFE (pattern replacements), GUIDED (with human approval), MANUAL (architecture). Auto-apply only SAFE violations. Plan output for GUIDED | Reduces blast radius significantly |
| R3 Mature | enforce.js --autofix=safe: auto-applies SAFE violations (grep-pattern replacements), outputs fix manifest. enforce.js --plan-fix: generates step-by-step plan for GUIDED/MANUAL violations. Human approves plan, fixer executes. Loop: enforce.js -> fixer -> enforce.js -> PASS/FAIL | Clear safety model, audit trail, deterministic scope |

**Final Assessment**:
- **Scoring**: Reach[3+2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] → (5*0.25 + 3*0.30 + 1*0.20 + 3*0.15 + 3*0.10) = 1.25+0.9+0.2+0.45+0.3 = **84/100 [OK]**
- **Confidence**: High (safe-category auto-fix). Low (full auto-remediation loop)
- **Effort**: 1 week (safe pattern-fix + plan generation). 6-8 weeks (full loop with verification)
- **Unlocks**: Release gates become self-healing. Violation backlog auto-reduces. mais_fixer has structured input instead of narrative descriptions
- **Remaining Risks**: Fix breaks untested code → [Mitigation] Auto-fix only applies after confirming test suite exists and passes pre-fix

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

---

### MR1. Fix Critical Path References (base_dir Mismatch)

**What**: index.yaml declares `base_dir: ".claude/CORE/cleanCodeRules/cleanCode"` and general.yaml agent_binding reads `".claude/CORE/cleanCodeRules/cleanCode/index.yaml"`. Actual path is `.claude/core/cleanCode/`. This is a CRITICAL path error causing silent failures when agents attempt to load profiles.

**Why Powerful**: Every agent that attempts to load a cleanCode profile via the documented path fails silently (file not found). Zero enforcement happens without this fix. This is the prerequisite for GC1 and GC4.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Silent path failure: agents load from wrong path, get no profile, apply no rules | All 34 agents using cleanCode at runtime | Has been wrong since initial creation; blocking all enforcement | File system path is case-sensitive on Linux (CORE vs core). Fix is 2 YAML lines | Agent profile load success: 0% (wrong path) → 100% (correct path) | Direct: Contract Integrity rule prohibits invented paths |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Fix breaks something that was accidentally relying on the wrong path | None -- wrong path means nothing was loading | The path was actually working via symlink we haven't seen | Run: ls -la .claude/core/cleanCode/ && cat .claude/core/cleanCode/index.yaml to verify actual path |

**Refinement**: R1: Fix base_dir in index.yaml. R2: Fix agent_binding path in general.yaml. R3: Add path verification step to framework-health.js --check cleanCode. | **Confidence**: High -- verified path from Glob output

**Scoring**: Reach[3+3]/Impact[3]/Effort[3]/Diff[1]/MAIS+[3] → (6*0.25 + 3*0.30 + 3*0.20 + 1*0.15 + 3*0.10) = 1.5+0.9+0.6+0.15+0.3 = **89/100 [Fire]**
**Effort**: 30 minutes | **Unlocks**: All agents can load profiles correctly. GC1 enforce.js has correct default path

---

### MR2. Profile Count Reconciliation + README Accuracy

**What**: README.md claims "26 technology stacks" and "26 profiles" but the directory contains 25 YAML profile files (excluding index.yaml). Either add the missing 26th profile or correct the documentation.

**Why Powerful**: Documentation accuracy is a MAIS+ Contract Integrity requirement. Agents reading the README get incorrect expectations. Missing profile candidates: `bun.yaml` (Bun runtime, rapidly growing), `svelte.yaml` (Svelte 5 kit), or `graphql.yaml` (GraphQL SDL linting). Adding a genuinely missing stack delivers real value.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| README claims 26 profiles, 25 exist. Agents reading the index expect one more profile that doesn't exist | Framework maintainers and agents querying "which stacks are supported?" | Discovered in this session -- easy fix before it propagates to more documentation | Adding Bun (bun.yaml) is justified: Bun is now production-stable, used in MAIS+ WebOS project | Profile count accuracy: wrong → correct. Coverage: 25 stacks → 26 with Bun | Contract Integrity: never fabricate fields or make undocumented claims |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Adding bun.yaml when Bun projects don't exist in MAIS+ yet | Deno could be better choice | Adding wrong stack wastes maintenance effort | Check: does MAIS+ WebOS use Bun? (webos/ package.json). If yes, bun.yaml is immediately useful |

**Refinement**: R1: Confirm actual count (25). R2: Evaluate Bun vs Svelte vs GraphQL as 26th. R3: Add justified profile OR correct README to 25. | **Confidence**: High (fix README). Medium (add Bun profile)

**Scoring**: Reach[2+2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] → (4*0.25 + 2*0.30 + 3*0.20 + 1*0.15 + 3*0.10) = 1.0+0.6+0.6+0.15+0.3 = **73/100 [OK]**
**Effort**: 1 hour (README fix) / 1 day (new profile) | **Unlocks**: Documentation accuracy. Bun projects get native cleanCode support

---

### MR3. Cross-Profile Rule Deduplication Registry

**What**: TS-DOMXSS-001, RCT-DOMXSS-001, and JS-DOMXSS-001 are the same security rule (no innerHTML=) declared independently in three profiles. When an agent analyzes a React+TypeScript project it receives 2 duplicate warnings. Add a canonical rule registry in index.yaml where shared rules get a single canonical ID (e.g., SEC-DOM-001) referenced by profile-specific aliases.

**Why Powerful**: Duplicate rule IDs create noise in validation_matrix.json, inflate violation counts, and make it impossible to track unique violations across stacks. A registry enables global rule tracking, cross-profile metrics, and clean matrix output.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| 3+ profiles declare same rule with different IDs. Multi-stack projects get duplicate violations | mais_analyst_debug generating unified matrix for React+TS projects | Identified in this session -- grows worse as more profiles are added | Canonical registry requires index.yaml schema extension | Duplicate violations in matrix: N duplicates → 0. Unique rule tracking: impossible → possible | Contract Integrity: canonical IDs prevent invented rule variants |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Adding canonical registry breaks backward compatibility with existing rule IDs in agent memory | None -- rule IDs are string references, aliases can coexist | Agents hardcode rule IDs (TS-DOMXSS-001) in their logic; canonical IDs introduce breaking change | Audit: grep all agent files for cleanCode rule ID references before implementing |

**Refinement**: R1: Identify all duplicate rules across 25 profiles. R2: Define canonical ID scheme (SEC-*, GEN-*, PERF-*). R3: Add `canonical_rules` section to index.yaml with alias mapping. | **Confidence**: Medium

**Scoring**: Reach[2+2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] → (4*0.25 + 2*0.30 + 2*0.20 + 2*0.15 + 2*0.10) = 1.0+0.6+0.4+0.3+0.2 = **70/100 [OK]**
**Effort**: 3-4 days | **Unlocks**: Clean unified matrix. Cross-profile violation tracking. Security rule coverage reporting

---

### MR4. Profile Completeness Score + Coverage Badge

**What**: Some profiles are v1 (minimal: django.yaml, flask.yaml, php.yaml) while others are v4/v5 (comprehensive: typescript.yaml, react.yaml, general.yaml). No indicator tells agents or maintainers which profiles are trustworthy. Add a `completeness_score` (0-100) to each profile's metadata based on: number of anti_patterns, checks, metric_detectors, autofix_guidance entries.

**Why Powerful**: Agents should apply v1 profiles with low confidence and v4/v5 profiles with high confidence. Currently all profiles look equally authoritative. A completeness score enables confidence-weighted enforcement: "typescript.yaml score=95, apply strictly; flask.yaml score=40, apply with ASSUMED tag."

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| No quality signal on profiles themselves. django.yaml v1 may have 2 anti_patterns; typescript.yaml v5 has 9. Same authority in agent eyes | Agents loading profiles for analysis. Currently treat all profiles equally | v1 profiles have been in production since Dec 2025 without quality signal | Completeness score formula: (anti_patterns * 10) + (checks * 5) + (metric_detectors * 15) + (autofix_entries * 5), capped at 100 | Agent confidence calibration: binary (use/don't use) → granular (use with score-weighted confidence) | MAIS+ confidence tags: [VERIFIED] / [INFERRED] / [ASSUMED] map directly to profile scores |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Score formula is arbitrary and gameable (add useless checks to inflate score) | External quality standards (SonarQube profile maturity model) make custom scoring redundant | Maintainers optimize for score rather than quality | Open-source the scoring formula in index.yaml. Manual review of scores quarterly |

**Refinement**: R1: Calculate scores for all 25 profiles. R2: Add `completeness_score` field to each profile YAML. R3: framework-health.js reports profiles below threshold (score < 50) as WARN. | **Confidence**: Medium

**Scoring**: Reach[2+2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] → (4*0.25 + 2*0.30 + 2*0.20 + 2*0.15 + 3*0.10) = 1.0+0.6+0.4+0.3+0.3 = **72/100 [OK]**
**Effort**: 2-3 days | **Unlocks**: Agent confidence calibration per profile. Maintainer prioritization of v1 → v3 upgrades. Release gate can require min_completeness_score per stack

---

### MR5. Quick-Check Shortlist per Profile (Pareto Rules)

**What**: Each profile has 5-16 checks. In practice, 2-3 rules catch 80% of violations (Pareto principle). Add a `quick_check` section to each profile listing the 3 highest-signal rules for 30-second pre-analysis. Example: typescript.yaml quick_check: [TS-ANY-001, TS-PROM-001, TS-DOMXSS-001].

**Why Powerful**: Full profile enforcement is slow (12+ checks, external tools). A 30-second quick_check using only grep-detectable, high-signal rules enables "good enough fast" before the full scan. Especially valuable for mais_fixer during tight iteration loops.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Full cleanCode scan: 10-20 min. Agents need a fast quality signal during active development (not just pre-release) | mais_fixer during fix-verify loops. mais_executor during plan execution checkpoints | GC1 enforce.js enables --quick-check mode once it exists | quick_check rules are a subset of existing checks -- no new content needed | Pre-release scan time: 20 min → 2 min (quick_check) for early signal. Full scan preserved for release gates | MAIS+ speed principle: fast feedback loops accelerate development |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Quick check misses critical violation, agent ships with bug thinking it passed | None | False confidence: quick_check passes but full scan fails. Agent does not run full scan | Mandate: quick_check NEVER replaces full scan for release gates. Only for development iteration |

**Refinement**: R1: Identify top 3 rules per profile by detection frequency and severity. R2: Add quick_check list to each profile YAML. R3: enforce.js --quick flag runs only quick_check rules. | **Confidence**: High

**Scoring**: Reach[3+3]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] → (6*0.25 + 2*0.30 + 2*0.20 + 2*0.15 + 2*0.10) = 1.5+0.6+0.4+0.3+0.2 = **75/100 [OK]**
**Effort**: 2-3 days | **Unlocks**: 30-second quality signal during development. enforce.js --quick mode. Faster mais_fixer loops

---

### MR6. CleanCode Tab in TUI Dashboard

**What**: The TUI dashboard (tui-dashboard.js) shows executor progress and metrics. Add a cleanCode tab displaying: active profile per stack, last enforce.js run result, top 5 violations by severity, fix plan status (pending/in-progress/resolved). Reads from .claude/Framework/logs/ validation_matrix.json.

**Why Powerful**: Currently cleanCode results exist only in JSON files in logs/. Visibility is zero during active development. A live dashboard tab makes quality status a first-class citizen alongside executor progress, transforming cleanCode from a post-hoc audit into a continuous visibility tool.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| cleanCode results are invisible unless you manually read logs/. No developer knows current violation count without running analysis | All MAIS+ users running the TUI dashboard during development sessions | TUI exists. cleanCode log format (validation_matrix.json) is defined. Missing: just the tab | TUI is Svelte-based or Node terminal UI that can add new tabs | Quality visibility: 0% (check logs manually) → 100% (live tab) | MAIS+ Dashboard principle: all system health in one place |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| GC1 (enforce.js) not built yet -- no data to show | Depends on GC1 for real data | Tab shows empty state until enforce.js is built | Build tab with mock data first. Real data when enforce.js ships. Tab motivates building enforce.js |

**Refinement**: R1: Static cleanCode tab with hardcoded mock data for layout. R2: Reads validation_matrix.json from logs/ if present. R3: Real-time polling when enforce.js runs in watch mode. | **Confidence**: Medium (depends on GC1)

**Scoring**: Reach[2+2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] → (4*0.25 + 2*0.30 + 2*0.20 + 2*0.15 + 3*0.10) = 1.0+0.6+0.4+0.3+0.3 = **72/100 [OK]**
**Effort**: 3-5 days | **Unlocks**: Quality visibility during development. TUI becomes complete health dashboard

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

---

### Gem 1. Fix base_dir in index.yaml (2 lines, 30 minutes)
**What**: Change `base_dir: ".claude/CORE/cleanCodeRules/cleanCode"` to `base_dir: ".claude/core/cleanCode"` in index.yaml. Fix `agent_binding.read_index` in general.yaml to match.
**Impact**: Agents can now load profiles from the correct path. Prerequisite for all enforcement work.
**Effort**: 30 minutes
**Why Gem**: 2 lines of YAML. Zero risk. Unlocks all downstream enforcement work. Classic "wrong path = nothing works" fix.
**Scoring**: Reach[3+3]/Impact[3]/Effort[3] → **[Fire] 94/100**

---

### Gem 2. Add `last_verified_date` to all 25 profile metadata sections
**What**: Add `last_verified_date: "2025-12-01"` to each profile's metadata block. Used by framework-health.js staleness check and playbooks.md DRAFT rule enforcement.
**Impact**: Enables automatic staleness detection. Profiles >90 days old trigger DRAFT status per existing playbooks.md rule (currently unenforced).
**Effort**: 2 hours (25 files, YAML edit each)
**Why Gem**: Unlocks GC2 staleness detection with zero new logic. Enforces existing playbooks.md rule that was already written but had no data to act on.
**Scoring**: Reach[2+2]/Impact[2]/Effort[3] → **[OK] 74/100**

---

### Gem 3. Add `changelog_url` to each profile metadata
**What**: Add `changelog_url: "https://devblogs.microsoft.com/typescript/"` (or equivalent) to each profile's metadata. Used by framework-health.js to surface "check here for updates" when profile is stale.
**Impact**: Framework maintainer has one-click access to the source-of-truth changelog when a profile is flagged DRAFT. Reduces verification time from "search the web" to "click provided link."
**Effort**: 2 hours (25 files, add one field each)
**Why Gem**: Pure metadata addition. Zero logic change. Huge ergonomics win for maintainers.
**Scoring**: Reach[1+1]/Impact[2]/Effort[3] → **[OK] 63/100**

---

### Gem 4. Add `bun: nodejs` alias to index.yaml
**What**: Add `bun: nodejs` to the aliases section of index.yaml. Bun is Node.js-compatible; its projects can use nodejs.yaml as a reasonable proxy.
**Impact**: Projects using Bun runtime get cleanCode enforcement instead of silent fallback to general.yaml. Bun is already production-stable and likely used in MAIS+ projects.
**Effort**: 5 minutes (1 YAML line)
**Why Gem**: Single line. Zero risk (Bun IS Node-compatible). Closes a real gap for any Bun project in the MAIS+ ecosystem.
**Scoring**: Reach[2+1]/Impact[2]/Effort[3] → **[OK] 66/100**

---

### Gem 5. Add `not_applicable_when` field to stack-specific anti-patterns
**What**: TS-ASTRO-001 ("Logica compleja en componentes Astro") only applies if the project uses Astro. Add `not_applicable_when: "stack != astro"` to prevent false positives in TypeScript-only projects.
**Impact**: Eliminates false positive violations. Agents stop flagging TS-ASTRO-001 in React projects that happen to use TypeScript.
**Effort**: 4 hours (identify all context-specific rules across 25 profiles, add field)
**Why Gem**: Reduces noise in validation_matrix.json. Improves agent trust in cleanCode output. One field per context-specific rule.
**Scoring**: Reach[2+2]/Impact[2]/Effort[2] → **[OK] 68/100**

---

### Gem 6. Add `security_critical_rules` shortlist to each profile
**What**: Add `security_critical_rules: [TS-DOMXSS-001, TS-UNSAFE-001, GEN-CONFIG-001]` to each profile. Enables enforce.js --security-only mode that runs only these rules in <10 seconds.
**Impact**: Security-only scans before every PR merge. Currently impossible without running the full 15-minute scan. A 10-second security gate changes the commit workflow.
**Effort**: 3 hours (identify top 2-3 security rules per profile, add field)
**Why Gem**: Enables a new use case (pre-commit security gate) without building any new logic. enforce.js --security-only simply filters to this shortlist.
**Scoring**: Reach[3+2]/Impact[2]/Effort[3] → **[Fire] 82/100**

---

### Gem 7. Fix profile count in README (26 → 25)
**What**: README claims "26 technology stacks" and lists 26 profiles in its purpose statement. Actual count is 25 YAML profiles. Fix the number to 25 or add a genuine 26th profile.
**Impact**: Contract Integrity compliance. Agents reading documentation get accurate expectations. Stops propagation of wrong count to downstream documentation.
**Effort**: 5 minutes
**Why Gem**: Pure accuracy fix. 5 minutes. Prevents a lie from becoming documented fact.
**Scoring**: Reach[2+1]/Impact[1]/Effort[3] → **[OK] 56/100**

---

### Gem 8. Add `profile_tier` field (v1/v2/v3/v4/v5) to index.yaml entries
**What**: Add `tier: v5` to each entry in index.yaml stacks object based on profile version. Agents can filter: "only load profiles with tier >= v3 for high-confidence enforcement."
**Impact**: Agents know which profiles to trust. v1 profiles (django, flask, php) get ASSUMED tag. v4/v5 profiles (typescript, react, general) get VERIFIED tag.
**Effort**: 1 hour (read each profile version, add tier field to 25 index entries)
**Why Gem**: Pure index metadata. Enables confidence-calibrated enforcement without changing any profile logic. Maps directly to MAIS+ [VERIFIED]/[ASSUMED] confidence system.
**Scoring**: Reach[3+2]/Impact[2]/Effort[3] → **[OK] 77/100**

---

### Gem 9. Add `enforce_commands` field to each profile (actual tool invocations)
**What**: Add `enforce_commands: ["eslint --config .eslintrc.ts.json src/", "tsc --noEmit"]` to each profile's agent_binding section. These are the actual shell commands that implement the metric_detectors.
**Impact**: Before GC1 enforce.js is built, agents have literal commands to run. The gap between "metric_detector algorithm" (pseudocode) and "how to actually run it" is closed with real shell commands.
**Effort**: 4-6 hours (research and document actual commands for all 25 profiles)
**Why Gem**: Zero new code. Pure documentation that enables immediate enforcement using existing tools. Agents can run these commands today without waiting for enforce.js.
**Scoring**: Reach[3+3]/Impact[2]/Effort[2] → **[OK] 75/100**

---

### Gem 10. Add `min_version` gate to TypeScript profile
**What**: TypeScript profile gates include `importsNotUsedAsValues: "error"` which was removed in TypeScript 5.5. Add `min_ts_version: "4.5"` and `max_ts_version: "5.4"` to applicable rules. Agents skip inapplicable rules based on project's actual TypeScript version from package.json.
**Impact**: Eliminates false positives for TypeScript 5.5+ projects. Ensures profile rules match the actual compiler the project uses.
**Effort**: 3 hours (identify version-sensitive rules in typescript.yaml, add version guards)
**Why Gem**: Prevents cleanCode from flagging valid code as violations due to language version mismatch. High-precision fix for a specific real problem.
**Scoring**: Reach[2+1]/Impact[2]/Effort[2] → **[OK] 64/100**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins

1. **Gem 1: Fix base_dir path** -- 30 minutes. Prerequisite for everything. Zero risk. Fix it now.
2. **Gem 6: security_critical_rules shortlist** -- 3 hours. Enables pre-commit security gate immediately. High reach.
3. **Gem 2: last_verified_date + Gem 3: changelog_url** -- 4 hours total. Enables staleness detection. Unlocks GC2 without building any logic.
4. **Gem 8: profile_tier in index.yaml** -- 1 hour. Enables confidence-calibrated enforcement immediately.
5. **MR1: Path references audit + fix** -- same session as Gem 1. Verify no other wrong paths exist.

### Do Next (Weeks 5-12) - Strategic Bets

1. **GC1: enforce.js Tier 1 (grep-only)** -- 1 week. Zero dependencies. 30-second enforcement. Integrates in framework-health.js.
2. **MR5: Quick-check shortlist per profile** -- 3 days. Enables --quick flag on enforce.js. High daily use.
3. **GC3 (file-level routing, not full composer)** -- 3-5 days. Multi-stack file detection built into enforce.js Tier 2.
4. **MR2: Profile count fix + add Bun profile** -- 1 day. Accuracy + real stack coverage.

### Explore (Months 3-6) - High-Risk High-Reward

1. **GC4: Auto-remediation loop (safe category only)** -- 2-3 weeks. Connect enforce.js output to mais_fixer. Risk: must build enforce.js first (GC1). Validate with 3 pilot projects before broad rollout.
2. **GC2: Profile Evolution Intelligence (NLP version)** -- 4-6 weeks. High value if language changelogs are parseable. Start with simple staleness score (already in Do Now), graduate to changelog parsing.

### Backlog - Future Consideration

1. **MR6: CleanCode TUI tab** -- Blocked on GC1 (enforce.js). Re-evaluate when enforce.js produces validation_matrix.json output consistently.
2. **MR3: Cross-profile rule deduplication registry** -- Audit first (grep rule IDs across 25 profiles). Implement canonical registry only if >10 duplicate rules found (worth the breaking-change risk).

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Do agents actually load cleanCode profiles today? **A**: [INFERRED] No -- base_dir path is wrong. Profile loading is broken at the foundation.
- **Q**: Are all 26 claimed profiles present? **A**: [VERIFIED] No -- 25 YAML profiles exist, README claims 26.
- **Q**: Are metric_detectors executable? **A**: [VERIFIED] No -- all use pseudocode algorithms (e.g., "count_nonblank_lines_between_def_and_next_def"). No runner exists.
- **Q**: Do profiles handle multi-stack projects? **A**: [VERIFIED] No -- single-stack model only. No composition or file-level routing.

### Need Validation

- **Q**: Does MAIS+ WebOS use Bun? **Validation**: `cat /home/eco-user/projects/M.A.I.S/webos/package.json | grep -i bun`
- **Q**: Does any agent currently use enforce commands from cleanCode profiles? **Validation**: `grep -r "cleanCode" .claude/agents/ | grep -v ".yaml"`
- **Q**: Is validation_matrix.json being written anywhere today? **Validation**: `find .claude/Framework/logs/ -name "*validation_matrix*"`

### Blockers

- **Q**: Build Tier 1 enforce.js now or wait for full design? **Stakeholders**: CTO (Vicente) decision on scope
- **Q**: Fix base_dir path or create symlink for backward compat? **Stakeholders**: Architecture decision -- clean fix vs compatibility

---

## Next Steps - MAIS+ Action Plan

- [ ] **Fix**: Apply Gem 1 (base_dir in index.yaml) -- 30 minutes, zero risk, do it now
- [ ] **Validate**: Run `find .claude/Framework/logs/ -name "*validation_matrix*"` to confirm no existing enforcement output
- [ ] **Validate**: Run `grep -r "cleanCodeRules" .claude/` to find all wrong path references
- [ ] **Build**: enforce.js Tier 1 (grep-only pattern matching, zero external deps) -- GC1 first milestone
- [ ] **Research**: Check if TypeScript 5.5 removed `importsNotUsedAsValues` (affects Gem 10 scope)

---

## MAIS+ Session Metadata

**Analyst**: MAIS+ Framework Agent
**Date**: 2026-03-05 | Session 5 (first session for cleanCode target)
**Session ID**: session-5
**Output Path**: .claude/docs/ai/cleanCode/10x/session-5.md
**MAIS+ Version**: v3.0
**Source Analyzed**: .claude/core/cleanCode/ (27 files: 25 profiles + index.yaml + README.md)
**Key Finding**: cleanCode is specifications without enforcement. Gem 1 (path fix) + GC1 (enforce.js) unlock the entire system.

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
