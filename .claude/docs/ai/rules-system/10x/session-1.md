# 10x Analysis: MAIS+ Rules System (`.claude/rules/`)
**MAIS+ Framework Strategic Product Thinking**
Session 1 | Date: 2026-03-04 | Analyst: M.A.R.V.I.S (MAIS+ Agent)

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|----------|
| Existing Resources | 16 rule files, 720 LOC total. `rules.md` (142 LOC) as base. 14 domain/extended files. README.md as nav. |
| Available Data | `framework-health.js` aggregates hooks+scripts+npm audit+tests. `release-gate.js` emits certification JSON. `cascade-config.js` scores+injects rules.md. |
| Patterns | Triple-copy pattern: critical rules appear in `rules.md` + `agents/shared/rules.md` + `behaviour.md`. Domain files repeat base rules with domain framing. |
| Tech Debt | 12/16 rules lack automated enforcement. Error code inconsistency (RCT-DOMXSS-001 vs JS-DOMXSS-001). `gate-runner.js` and `evidence-collector.js` mentioned in SOT but not found in scripts. |

### User Understanding

| Dimension | Insight |
|-----------|----------|
| Real Personas | AI agents (34 agents across 4 tiers) consuming rules at spawn. Human developers reading rules for framework governance. |
| Jobs To Be Done | Agents: comply with constraints at execution time. Devs: understand what is prohibited, discover domain rules, maintain consistency. |
| Pain Points | Agents must read 142 LOC of rules.md per spawn (token cost). Devs must navigate 16 files to find domain-specific rule. 3-4 copies of top rules create drift risk. |
| Latent Needs | Self-healing rule compliance. Automated drift detection between rule copies. Dynamic rule injection by domain (not static full-load). |

### Market Position

| Aspect | Analysis |
|---------|----------|
| Competitors | Cursor rules (single `.cursorrules` file), Windsurf rules (`.windsurfrules`), raw CLAUDE.md without framework. |
| MAIS+ Differentiators | Multi-tier cascade, domain decomposition, agent-tier-aware propagation, hardening scripts. No competitor has tiered rule propagation. |
| Emerging Trends | LLM context-window optimization (rules as tokens are expensive). Rule-as-code movement (OPA, Semgrep). Shift from instruction-based to enforcement-based governance. |

---

## Current Value Assessment

**Core Problem Solved**: Governance and behavioral constraints for 34 AI agents + human developers across 8 domains.
**Who Uses It**: Every MAIS+ agent (via SubagentStart hook + cascade) and framework maintainers.
**Current Limitations**: 75% of rules are instruction-only (no automated enforcement). Triple-copy pattern for top 5 rules. 720 tokens consumed per agent spawn just for rules.md. No feedback loop -- violations are invisible.
**MAIS+ Value Prop**: Only AI framework with tiered, domain-decomposed governance. Cascade system ensures rules propagate hierarchically.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

### GC1. Rules-as-Code Engine (Automated Enforcement Layer)

**Concept**: Transform the 12 instruction-only rules into executable validators. A `rules-engine.js` that parses rule files, extracts constraints (CCN<=15, LOC<=125, no innerHTML, no eval), and runs them against the actual codebase. Integrates into `framework-health.js` as a new check dimension.

**Why 10x**: Today, rules exist as markdown prose -- agents read them, maybe comply. Enforcement is aspirational. A rules engine makes compliance deterministic: every `framework-health.js --check all` run would validate code against ALL rules, not just hooks+scripts+npm audit.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 12/16 rules (75%) have zero automated enforcement. Violations are invisible until human review. |
| Target Persona | Framework maintainers running hardening checks. Agents executing code-generating tasks. |
| Why Now | 34 agents generate code autonomously. Without enforcement, rule drift is inevitable as agent count grows. CCN/LOC profiles exist (26 YAML files in cleanCode/) but no runner executes them. |
| Must-Be-True | Rules can be parsed into machine-checkable predicates. Riskiest: some rules are inherently behavioral ("prefer composition over inheritance") and resist automation. |
| Metric Delta | Automated rule coverage: 25% (4/16) -> 75% (12/16). Time to detect violation: hours/days -> seconds. |
| MAIS+ Alignment | Core MAIS+ identity: deterministic, evidence-driven. An unenforced rule contradicts the framework's own principles. |
| Fallback Plan | If full engine is too complex, implement targeted validators for the top 5 most-violated rules only (innerHTML, CCN, LOC, secrets, eval). |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Automated rule enforcement engine |
| Why 1 | Rules without enforcement are suggestions |
| Why 2 | Suggestions create inconsistency across 34 agents |
| Why 3 | Inconsistency erodes trust in framework governance |
| Why 4 | Eroded trust means devs bypass rules entirely |
| **ROOT PROBLEM** | **Governance without enforcement degrades to documentation** |
| Best Solution | Yes -- executable rules are the standard in policy-as-code (OPA, Sentinel, Semgrep) |
| Alternative | ESLint plugin per domain (lighter, leverages existing tooling) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Over-engineering: engine becomes maintenance burden itself. False positives frustrate agents. |
| Killer Threats | Behavioral rules ("prefer composition") can't be automated -- engine covers maybe 60-70% of total rule surface. |
| Worst Case | Engine has bugs, reports false violations, agents waste cycles fixing non-issues. Maintenance cost exceeds benefit. |
| Validation Path | Start with 3 rules (CCN, innerHTML, eval). Measure: does it catch real violations? Run against existing codebase first. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Full rules engine parsing all 16 markdown files into AST predicates |
| R2 Refined | Scoped to code-checkable rules only (CCN, LOC, innerHTML, eval, secrets, parameterized queries). Behavioral rules excluded. |
| R3 Mature | Modular validators per domain. Each rule file can optionally include a `validators:` YAML block linking to check scripts. Integrated into `framework-health.js` as "rule-compliance" dimension. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **89/100 [Fire] MUST DO**
- **Confidence**: High -- OPA/Semgrep patterns well-established. MAIS+ already has the infrastructure (`framework-health.js`).
- **Effort**: 2-3 weeks for core engine + top 6 validators
- **Unlocks**: True deterministic governance. Release gate that actually validates code quality, not just infrastructure health.
- **Remaining Risks**: Maintenance cost of validators -> Mitigate with modular architecture (one script per rule domain).

---

### GC2. Dynamic Rule Injection (Context-Aware Rule Loading)

**Concept**: Replace the current "load all rules.md always" with intelligent, context-aware rule injection. When an agent spawns for a frontend task, inject `rules.md` (compressed critical subset) + `frontend.md` + `security.md` (XSS subset). Backend agent gets `rules.md` + `backend.md` + `security.md` (SQL subset). Emeralds get only their domain rules, not the full 142-line base.

**Why 10x**: Every agent spawn consumes ~720 tokens just for rules.md. With 34 agents, a full team session burns ~24,480 tokens on rules alone. Dynamic injection could reduce per-agent rule tokens by 40-60% while INCREASING compliance by loading exactly the relevant rules.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 720 tokens/agent for rules.md. Emerald agents receive 142 LOC of rules but only need ~30 LOC relevant to their domain. 85% waste for scoped workers. |
| Target Persona | All 34 agents, especially 14 Emeralds (scoped workers with narrow context windows). |
| Why Now | Cascade v2 already has `priority: "ALWAYS"` and scoring logic. The infrastructure for conditional injection exists but is not domain-aware. Agent count grew from 20 to 34 -- token waste compounds. |
| Must-Be-True | Rules can be decomposed into atomic, domain-tagged blocks. Riskiest: some rules (no simulation, contract integrity) are truly universal and can't be scoped. |
| Metric Delta | Rule tokens per Emerald spawn: 720 -> 280 (-61%). Rule relevance per agent: ~40% -> ~95%. |
| MAIS+ Alignment | MAIS+ is AI-first. Token efficiency is a first-class concern for an AI framework. |
| Fallback Plan | If dynamic injection is too complex, create 4 static rule profiles (universal, frontend, backend, security) and assign per tier. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Context-aware rule loading |
| Why 1 | Agents waste tokens reading irrelevant rules |
| Why 2 | Token waste reduces effective context window |
| Why 3 | Reduced context means agents miss task-relevant information |
| Why 4 | Missing context causes lower quality output |
| **ROOT PROBLEM** | **Static rule injection treats all agents identically despite radically different scopes** |
| Best Solution | Domain-tagged rules with cascade-level injection logic |
| Alternative | Compressed rule summaries per tier (simpler, less precise) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Missing a critical universal rule for a domain agent. Agent bypasses security rule because it wasn't injected. |
| Killer Threats | Complexity of maintaining domain tags. Rules that span domains (security touches everything). |
| Worst Case | Agent generates insecure code because security.md wasn't in its injection set. |
| Validation Path | Tag every rule with domain(s). Validate: no agent can bypass a universal rule. Test with 3 agents (1 front, 1 back, 1 emerald). |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Fully dynamic -- parse each rule file, tag every paragraph, inject per-agent |
| R2 Refined | Hybrid: universal core (20 LOC compressed) always loaded + domain pack per agent type. No per-paragraph tagging. |
| R3 Mature | Three profiles: CORE (universal, 20 LOC) + DOMAIN (front/back/sec/qa/ops, 30-40 LOC each) + FULL (rules.md 142 LOC for Challenger/Master only). Managed in cascade-config.js. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[2]/Effort[2]/Diff[3]/MAIS+[3] -> **82/100 [OK] STRONG**
- **Confidence**: High -- cascade infrastructure exists. Profile-based injection is a configuration change, not an architectural one.
- **Effort**: 1-2 weeks (profile definitions + cascade-config.js modification)
- **Unlocks**: 40-60% token savings per agent spawn. Faster agent startup. Cleaner context windows for Emeralds.
- **Remaining Risks**: Profile maintenance when new rules are added -> Mitigate with script that auto-maps rules to profiles based on frontmatter tags.

---

### GC3. Rule Compliance Feedback Loop (Self-Healing Governance)

**Concept**: When an agent violates a rule (detected by GC1 engine or post-hoc analysis), the violation is logged to `maisMemory.json` as a negative pattern (N-XXXXXX), the offending agent's memory is updated, and the next spawn of that agent type includes a "recent violations" preamble. Over time, agents self-correct based on accumulated violation data.

**Why 10x**: Today, rule compliance is open-loop. An agent violates a rule, nobody notices until human review. A feedback loop makes the system self-correcting: violations become learning data. This is the difference between a rulebook and an immune system.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Zero visibility into rule violations across 34 agents. No data on which rules are most violated. No learning from past violations. |
| Target Persona | Framework maintainers (visibility). All agents (self-correction). mais_tech_excell (quality governance). |
| Why Now | Three-tier memory system exists (`agentMemory.json`, `frameworkMemory.json`, `maisMemory.json`). `/mais-learn` skill exists. Infrastructure is ready -- only the violation-to-memory pipeline is missing. |
| Must-Be-True | Violations can be detected (requires GC1 or manual flagging). Memory entries can influence agent behavior at spawn. Riskiest: LLM may not effectively adjust behavior based on "previous violations" preamble. |
| Metric Delta | Violation visibility: 0% -> 100%. Repeat violation rate: unknown -> measurable -> decreasing. |
| MAIS+ Alignment | MAIS+ memory system is a core differentiator. Using it for governance feedback is a natural extension. |
| Fallback Plan | If LLM self-correction is weak, use violations data for human dashboards only (still valuable for rule maintenance decisions). |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Self-healing rule compliance |
| Why 1 | Violations go undetected |
| Why 2 | No feedback means no learning |
| Why 3 | Without learning, same mistakes repeat |
| Why 4 | Repeated mistakes erode framework reliability |
| **ROOT PROBLEM** | **Open-loop governance cannot improve** |
| Best Solution | Closed-loop: detect -> log -> learn -> prevent |
| Alternative | Manual violation review (slower, doesn't scale to 34 agents) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Noisy violation logs overwhelm memory. False positives create incorrect negative patterns. |
| Killer Threats | LLM context doesn't effectively use "past violations" to change behavior. Memory bloat. |
| Worst Case | Memory fills with violation entries, agents receive irrelevant historical data, performance degrades. |
| Validation Path | Test with 1 agent type (front_worker_one). Inject 3 known violations. Measure: does next spawn avoid same violations? |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Every violation logged, full history injected at spawn |
| R2 Refined | Violations aggregated by rule+agent-type. Only top-3 most frequent violations injected. TTL: 30 days. |
| R3 Mature | Violation aggregator in `framework-health.js`. Dashboard shows violation trends. Top-3 per agent-type injected via cascade profiles. Auto-expires after 30 days of zero violations. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **85/100 [Fire] MUST DO**
- **Confidence**: Medium -- LLM self-correction from memory preamble is theoretically sound but needs validation.
- **Effort**: 3-4 weeks (depends on GC1 for detection)
- **Unlocks**: First self-improving governance system in an AI framework. Violation trend data for rule maintenance.
- **Remaining Risks**: LLM compliance elasticity -> Mitigate with A/B test (with vs without violation preamble).

---

### GC4. Rule Deduplication via Single-Source Canonical References

**Concept**: Eliminate the triple/quadruple copy problem. Each rule has ONE canonical definition (in `rules/*.md`). All downstream consumers (`agents/shared/rules.md`, `behaviour.md`, domain packs) reference by ID, not by copy-paste. A build script (`rules-indexer.js`) generates domain-specific rule subsets from the canonical source, ensuring zero drift.

**Why 10x**: Today, the innerHTML prohibition exists in 5 locations with 2 different error codes. The "no simulation" rule exists in 4 locations with subtly different phrasing. Every maintenance edit must touch 3-5 files. A canonical reference system means: edit once, propagate everywhere. Zero drift. Zero inconsistency.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Top 5 rules appear in 3-4 locations each. innerHTML rule has 2 different error codes (RCT-DOMXSS-001 vs JS-DOMXSS-001). Maintenance: updating 1 rule requires editing 3-5 files. |
| Target Persona | Framework maintainers who update rules. All agents who receive inconsistent rule versions. |
| Why Now | Framework grew from ~10 rules to 16 files with cross-references. Error code drift already detected. Agent count (34) amplifies the cost of inconsistency. |
| Must-Be-True | Rules can be assigned stable IDs. Downstream files can reference by ID instead of copy. Riskiest: some consumers need rules in specific format (agents need condensed, rules.md needs full). |
| Metric Delta | Rule maintenance files-per-edit: 3-5 -> 1. Error code inconsistencies: N -> 0. |
| MAIS+ Alignment | Contract integrity is a MAIS+ critical rule. The rules system itself violates contract integrity through drift. |
| Fallback Plan | If full ID-reference system is too complex, simply add a `canonical_source:` header to each downstream copy pointing to the authoritative file, and a drift-detector script. |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Single-source canonical rules |
| Why 1 | Multiple copies drift |
| Why 2 | Drift creates inconsistency |
| Why 3 | Inconsistency means agents receive contradictory instructions |
| Why 4 | Contradictory instructions cause unpredictable behavior |
| **ROOT PROBLEM** | **Copy-paste governance does not scale** |
| Best Solution | Canonical source + generated derivatives (standard pattern: DRY applied to rules) |
| Alternative | Drift detector that flags inconsistencies without restructuring (cheaper, less complete) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Over-engineering the ID system. Build script becomes bottleneck. Generated files feel "less readable." |
| Killer Threats | Developers resist generated files -- prefer hand-written markdown for readability. |
| Worst Case | Build script has bugs, generates incorrect rule subsets, agents receive wrong rules. |
| Validation Path | Start with 1 rule (innerHTML/XSS). Assign canonical ID. Generate 3 downstream references. Verify consistency. |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Every rule gets an ID (RULE-SEC-001, RULE-FE-001, etc.). All downstream files reference by ID only. |
| R2 Refined | IDs for top-15 most-referenced rules only. Downstream files keep human-readable text but include `<!-- canonical: RULE-SEC-001 -->` comments. Drift detector validates. |
| R3 Mature | Canonical rules in `rules/*.md` with YAML frontmatter ID. `rules-drift-detector.js` in hardening suite compares canonical text vs downstream copies. Drift = WARN in `framework-health.js`. No generated files -- just detection. |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> **78/100 [OK] STRONG**
- **Confidence**: High -- DRY principle is well-understood. Drift detection is simpler than full generation.
- **Effort**: 1-2 weeks for drift detector. 3-4 weeks for full canonical ID system.
- **Unlocks**: Zero-drift governance. Confident rule updates. Foundation for dynamic injection (GC2).
- **Remaining Risks**: Adoption friction -> Mitigate by starting with drift detection (no restructuring needed).

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

### MR1. CleanCode Gate Runner (CCN/LOC Validator)

**What**: Implement the missing `gate-runner.js` that executes CCN and LOC checks against codebase using the 26 existing YAML profiles in `.claude/core/cleanCode/`.
**Why Powerful**: Rules reference CCN<=15 and LOC<=125 as hard gates, but no script enforces them. The YAML profiles exist but are never executed.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| CCN/LOC rules are unenforced despite 26 YAML profiles existing | Devs + agents generating code | Code generation by 34 agents makes quality gates critical | Node.js CCN tools exist (escomplex, typhonjs-ast) | Enforced gates: 0 -> 2 (CCN+LOC) | Core: "deterministic, evidence-driven" |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| False positives on generated code | Tool accuracy for complex patterns | Blocks valid code | Run against existing codebase first, tune thresholds |

**Refinement**: R1: Full YAML profile parsing -> R2: Top 3 profiles (general, react, node) -> R3: Integrated into `framework-health.js` as "code-quality" check | **Confidence**: High

**Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] -> **76/100 [OK] STRONG**
**Effort**: 1 week | **Unlocks**: First automated code quality gate in MAIS+

---

### MR2. Rule Compliance Dashboard (TUI Integration)

**What**: Add a "Rules Compliance" panel to the existing TUI dashboard showing: rules loaded per agent, enforcement status per rule (automated/manual/none), recent violations, drift warnings.
**Why Powerful**: Today, rule compliance is invisible. A dashboard makes governance observable, which is the first step to improvement.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Zero visibility into rule compliance | Framework maintainers | TUI dashboard exists, just needs new panel | Dashboard can query health.js output | Visibility: 0% -> 100% | "Evidence-driven" |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Dashboard becomes noisy | Too many metrics | Information overload | Start with 5 key metrics only |

**Refinement**: R1: Full rule matrix -> R2: Top-5 metrics (enforced%, violations, drift, coverage, agent-compliance) -> R3: Color-coded status per domain | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **73/100 [OK] STRONG**
**Effort**: 3-5 days | **Unlocks**: Data-driven rule maintenance decisions

---

### MR3. Rule Frontmatter Standard (Machine-Readable Metadata)

**What**: Add YAML frontmatter to each rule file: `id`, `domains`, `enforcement` (automated/manual/behavioral), `error_codes`, `validators` (script path if automated), `last_verified`.
**Why Powerful**: Enables GC1 (rules engine), GC2 (dynamic injection), GC4 (drift detection). Foundation for all game-changers.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Rules are unstructured prose, can't be queried | Scripts needing rule metadata | Prerequisites for GC1-GC4 | YAML frontmatter doesn't break markdown rendering | Machine-readable rules: 0/16 -> 16/16 | "AI-first" |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Frontmatter adds LOC, risks hitting file-limits | Maintenance of metadata | Metadata drifts from content | Auto-validate frontmatter in health check |

**Refinement**: R1: Full schema -> R2: Minimal (id, domains, enforcement) -> R3: + error_codes + validators (optional) | **Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **77/100 [OK] STRONG**
**Effort**: 2-3 days | **Unlocks**: Foundation for all 4 game-changers

---

### MR4. Cross-Domain Rule Validation

**What**: Security rules (no eval, no innerHTML, parameterized queries) apply to ALL domains, not just security agents. Create a `cross-domain-rules.md` or tag universal security rules for injection into every agent profile regardless of domain.
**Why Powerful**: Today, a backend agent writing a script with `innerHTML` would not receive `frontend.md`. Security rules that span domains have a blind spot.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Domain agents miss cross-cutting security rules | All 34 agents | Agent autonomy means any agent could generate code in any domain | Universal security rules identifiable | Cross-domain coverage: ~60% -> 100% | Core security posture |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Token bloat from extra rules | Over-broad injection | Agents confused by irrelevant rules | Tag only truly universal rules (eval, innerHTML, secrets, SQL injection) |

**Refinement**: R1: All security rules universal -> R2: Only OWASP Top 5 rules universal -> R3: 8 universal security constraints tagged in security.md frontmatter | **Confidence**: High

**Scoring**: Reach[3]/Impact[3]/Effort[3]/Diff[1]/MAIS+[3] -> **81/100 [OK] STRONG**
**Effort**: 2-3 days | **Unlocks**: Eliminates cross-domain security blind spots

---

### MR5. Error Code Registry (Canonical Code Map)

**What**: Create `.claude/core/index/error-codes.json` mapping every error code (RCT-DOMXSS-001, JS-DOMXSS-001, GEN-CONFIG-001, TST-TRIV-001, etc.) to canonical definition, source file, domain, and severity. Resolve the RCT-DOMXSS vs JS-DOMXSS inconsistency.
**Why Powerful**: Error codes are scattered across 8+ files with no central registry. Duplicate/inconsistent codes exist. A registry makes error codes queryable and validates uniqueness.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Error codes inconsistent (2 codes for same rule) | Agents reporting violations, devs debugging | Growing error surface with 16 rule files | Error codes follow pattern DOMAIN-TYPE-NNN | Unique codes: ~85% -> 100% | "Contract integrity" |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Registry becomes stale | New codes added without registry update | Misleading error lookup | Health check validates code uniqueness |

**Refinement**: R1: Manual JSON registry -> R2: + indexer script -> R3: + uniqueness validator in framework-health.js | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[2] -> **65/100 INTERESTING**
**Effort**: 1-2 days | **Unlocks**: Consistent error reporting across all agents

---

### MR6. Emerald Rule Compression (TOON-style Rule Summaries)

**What**: Create compressed rule summaries for Emerald agents using the existing TOON format. Instead of 142 LOC rules.md, Emeralds receive a 30-40 LOC compressed essential subset. Leverages existing `toon-helper.js`.
**Why Powerful**: 14 Emerald agents are scoped workers with narrow context. Full rules.md wastes 60%+ of their rule tokens. TOON compression already saves 30-60% tokens for JSON -- apply same principle to rules.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Emeralds receive full rules.md (142 LOC) for narrow scope | 14 Emerald agents | Token optimization is MAIS+ priority | Compressed rules retain essential constraints | Emerald rule tokens: 720 -> 280 (-61%) | "AI-first, zero friction" |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Compression loses critical rule | Summary diverges from source | Agent misses a prohibition | Validate compressed set covers OWASP + universal rules |

**Refinement**: R1: Manual summary -> R2: Auto-generated from tagged rules -> R3: Per-domain compressed profiles | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **72/100 [OK] STRONG**
**Effort**: 3-4 days | **Unlocks**: Significant token savings for the largest agent tier

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

### Gem 1. Fix innerHTML Error Code Inconsistency

**What**: Unify RCT-DOMXSS-001 (frontend.md) and JS-DOMXSS-001 (security.md) to a single canonical code.
**Impact**: Eliminates the most visible inconsistency in the rules system. Prevents agent confusion.
**Effort**: 30 minutes -- edit 2 files.
**Why Gem**: Zero cost, immediate credibility improvement.
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] STRONG**

---

### Gem 2. Add `last_verified` Date to Each Rule File Footer

**What**: Append `Verified: YYYY-MM-DD` to each rule file's footer (playbooks.md already mandates this pattern).
**Impact**: Makes staleness visible. Rules unverified >90 days get flagged.
**Effort**: 1 hour -- edit 16 files.
**Why Gem**: Applies the playbook maintenance rule to the rules themselves.
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] STRONG**

---

### Gem 3. Cross-Reference Matrix in README.md

**What**: Add a table to README.md mapping each rule file to the agents that consume it (by tier and domain).
**Impact**: Discoverability. New contributor immediately understands which rules affect which agents.
**Effort**: 2 hours -- research + edit README.md.
**Why Gem**: README.md is 78/100 LOC -- room for a compact table.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] STRONG**

---

### Gem 4. Validate `gate-runner.js` and `evidence-collector.js` Existence

**What**: The SOT (CLAUDE.md) references `gate-runner.js` and `evidence-collector.js` in the Scope Matrix section, but they were not found in the scripts directory. Either create them or remove the references.
**Impact**: Eliminates a contract integrity violation in the SOT itself.
**Effort**: 1-2 hours to investigate and resolve.
**Why Gem**: The framework's own SOT violates its own "never invent contracts" rule.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] STRONG**

---

### Gem 5. Add File-Limits LOC Check to `framework-health.js`

**What**: Add a simple LOC counter to `framework-health.js` that validates all `rules/*.md` and `**/CLAUDE.md` files against the limits defined in `file-limits.md`.
**Impact**: Automates the most self-referential gap: the file-limits rule has no automated enforcement.
**Effort**: 2-3 hours -- simple `wc -l` equivalent in Node.js.
**Why Gem**: Trivial implementation, high symbolic value (rules enforcing themselves).
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] STRONG**

---

### Gem 6. Standardize Rule File Header Format

**What**: Every rule file currently has a slightly different header. Standardize to: `# <Domain> Rules -- MAIS+ v10.3.2` (most files already follow this, but `auto-commit-rules.md`, `github-rules.md`, `slash-rules.md` deviate).
**Impact**: Visual consistency. Easier grep/parse for tooling.
**Effort**: 30 minutes -- edit 3 files.
**Why Gem**: Cosmetic but signals engineering discipline.
**Scoring**: Reach[1]/Impact[1]/Effort[3] -> **[OK]**

---

### Gem 7. Add `behaviour.md` to Cascade as DOMAIN Profile

**What**: `behaviour.md` is currently only referenced via rules.md pointer. It defines AI-first mode, evidence requirements, and response format -- critical for all agents. Register it in `cascade-config.js` with `priority: "DOMAIN"` for Challenger and Master tiers.
**Impact**: Ensures behavioral rules are explicitly loaded for high-tier agents, not buried in rules.md's "Extended Rules" list.
**Effort**: 1 hour -- edit cascade-config.js.
**Why Gem**: High-value rules currently have weakest propagation path.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] STRONG**

---

### Gem 8. Consolidate `behaviour.md` Content Into Relevant Files

**What**: `behaviour.md` (22 LOC) is the smallest rule file and entirely overlaps with `rules.md` sections. Merge its unique content into `rules.md` (has room: 142/200 LOC) and delete `behaviour.md`.
**Impact**: One fewer file to maintain. Eliminates one source of drift for the "no simulation" and "evidence required" rules.
**Effort**: 30 minutes -- merge + delete + update references.
**Why Gem**: Reduces file count without losing content. `behaviour.md` adds 0 unique rules.
**Scoring**: Reach[1]/Impact[2]/Effort[3] -> **[OK]**

---

### Gem 9. Add `security.md` Rules to SubagentStart Hook for ALL Agents

**What**: Currently, SubagentStart hook only injects `rules.md`. Add a second instruction: "Read: .claude/rules/security.md (universal security constraints)" to close the cross-domain security gap immediately.
**Impact**: All 34 agents receive security rules, not just security-domain agents.
**Effort**: 1 hour -- edit settings.template.json hook prompt.
**Why Gem**: Closes the biggest security blind spot with a 1-line config change.
**Scoring**: Reach[3]/Impact[3]/Effort[3] -> **[Fire] MUST DO**

---

### Gem 10. Document the Rule Propagation Chain

**What**: Add a "Propagation" section to README.md explaining how rules flow: SubagentStart hook -> cascade-config.js -> agents/shared/rules.md -> domain packs. Currently undocumented.
**Impact**: New contributors understand the system. Prevents accidental breakage of the propagation chain.
**Effort**: 1-2 hours -- write + add to README.md.
**Why Gem**: The most sophisticated part of the rules system (tiered propagation) is invisible to anyone reading the rules directory.
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK] STRONG**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins

1. **Gem 1: Fix innerHTML error code inconsistency** -- 30min / eliminates visible drift
2. **Gem 4: Validate gate-runner.js existence** -- 1-2h / SOT integrity
3. **Gem 5: Add LOC check to framework-health.js** -- 2-3h / self-enforcing rules
4. **Gem 9: Add security.md to SubagentStart for ALL agents** -- 1h / closes security blind spot
5. **MR3: Rule frontmatter standard** -- 2-3 days / foundation for everything
6. **MR4: Cross-domain rule validation** -- 2-3 days / universal security coverage

### Do Next (Weeks 5-12) - Strategic Bets

1. **GC1: Rules-as-Code Engine** -- 2-3 weeks / deterministic governance / High confidence
2. **GC4: Rule Deduplication (drift detector first)** -- 1-2 weeks / zero-drift maintenance
3. **MR1: CleanCode Gate Runner** -- 1 week / automated CCN/LOC enforcement
4. **GC2: Dynamic Rule Injection** -- 1-2 weeks / 40-60% token savings

### Explore (Months 3-6) - High-Risk High-Reward

1. **GC3: Rule Compliance Feedback Loop** -- 3-4 weeks / self-healing governance / Requires GC1 first / Medium confidence on LLM self-correction
2. **MR2: Rule Compliance Dashboard** -- 3-5 days / requires GC1 data

### Backlog - Future Consideration

1. **MR5: Error Code Registry** -- Useful after GC4 stabilizes canonical codes
2. **MR6: Emerald Rule Compression** -- Valuable after GC2 defines profiles
3. **Gem 8: Merge behaviour.md** -- Low urgency, consider during next version bump

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: How many rules have automated enforcement? **A**: 4 of 16 (25%). The remaining 12 are instruction-only.
- **Q**: What is the token cost of rules per agent? **A**: ~720 tokens for rules.md alone. Full team session (34 agents): ~24,480 tokens on rules.
- **Q**: Are there rule inconsistencies? **A**: Yes. innerHTML error code differs between frontend.md and security.md. Top 5 rules have 3-4 copies each.

### Need Validation

- **Q**: Does an LLM effectively self-correct from "past violations" preamble (GC3)? **Validation**: A/B test with 1 agent type over 10 sessions.
- **Q**: What is the actual violation rate across agents? **Validation**: Requires GC1 engine to measure.

### Blockers

- **Q**: Should `behaviour.md` be merged into `rules.md` or kept separate? **Stakeholders**: Framework maintainer decision.
- **Q**: Should security rules be truly universal (all agents) or domain-filtered? **Stakeholders**: Security Master + CTO.

---

## Next Steps - MAIS+ Action Plan

- [ ] **Fix**: innerHTML error code (Gem 1) -- immediate, zero risk
- [ ] **Validate**: gate-runner.js and evidence-collector.js existence (Gem 4) -- SOT integrity
- [ ] **Build**: LOC check in framework-health.js (Gem 5) -- 2-3 hours
- [ ] **Decide**: Universal security injection for all agents (Gem 9) -- config change
- [ ] **Design**: Rule frontmatter schema (MR3) -- prerequisite for GC1-GC4
- [ ] **Research**: Node.js CCN analysis tools for MR1 (escomplex vs typhonjs-ast vs jscpd)

---

## MAIS+ Session Metadata

**Analyst**: M.A.R.V.I.S (MAIS+ Framework Agent)
**Date**: 2026-03-04
**Session ID**: session-1
**Output Path**: `.claude/docs/ai/rules-system/10x/session-1.md`
**MAIS+ Version**: v10.3.2 | 10x Skill v3.0
**Deep Context**: 16 files analyzed, 720 LOC inventoried, 34 agent propagation paths traced, 12 enforcement gaps identified.

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
