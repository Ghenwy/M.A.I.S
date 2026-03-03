# 10x Analysis: Agent Composition System
**MAIS+ Framework Strategic Product Thinking**
Session 2 | Date: 2026-03-03 | Analyst: MAIS+ Agent (M.A.R.V.I.S)

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|---------|
| Existing Resources | 20 agent specs (135-238 LOC), 10 legion identical (184 LOC each), 7 specialists (135-238 LOC), 3 orchestrators/researchers |
| Total LOC | 4,006 LOC (22 files incl CLAUDE.md + README). Active agents: ~3,745 LOC |
| Duplication | ~62 LOC identical across ALL agents (Rules, Preflight, RuntimeChecks, MemorySave, Output). Legion: 10 copies x 184 = 1,840 LOC for 1 unique template |
| Waste Estimate | ~2,276 LOC (57% of total) is pure copy-paste duplication |
| v2 Vision | 34 agents, 4 tiers (Challenger/Master/Diamond/Emerald), Vicente template defined at 175 LOC |
| Pattern | Monolithic: frontmatter + identity + rules(copy) + preflight(copy) + runtime(copy) + protocol(domain) + gates + memory(copy) + output(copy) + DoD |
| Tech Debt | No tier differentiation in structure. No LOC budgets. No composition model. No parent/child references |

### User Understanding

| Dimension | Insight |
|-----------|---------|
| Real Personas | Framework architects maintaining 34 agent specs; AI agents consuming specs at runtime |
| Jobs To Be Done | (1) Create new agent specs fast and correctly (2) Update shared patterns atomically (3) Ensure tier-appropriate behavior (4) Maintain hierarchy integrity |
| Pain Points (Quantified) | Updating a shared block (e.g., MemorySave): 20 files today, 34 files in v2. One missed file = inconsistent behavior. ~2,276 LOC wasted on duplication |
| Latent Needs | Agents should "know" their position in hierarchy, their parent, their children, and their tier capabilities -- structurally, not just by convention |

### Market Position

| Aspect | Analysis |
|--------|---------|
| Competitors | Anthropic Agent SDK (flat agent definitions), LangGraph (graph-based), CrewAI (role-based), AutoGen (conversation-based) |
| MAIS+ Differentiators | 4-tier hierarchy with governance, LOC-budgeted templates, tier-adaptive skills, enterprise-grade validation chains |
| Emerging Trends | Agent-as-code (deterministic specs), composable agent architectures, hierarchical multi-agent systems, spec-as-config |

---

## Current Value Assessment

**Core Problem Solved**: Define AI agent behavior, capabilities, and constraints in a reproducible, deterministic markdown spec that Claude Code can consume.

**Who Uses It**: Framework architects (human) write specs; MAIS+ orchestrator (AI) reads and routes to specs; individual agents (AI) execute within spec boundaries.

**Current Limitations**: (1) 57% duplication across specs (2) No tier differentiation -- Haiku workers get same verbose template as Opus strategists (3) No composition model -- every change to shared patterns requires N-file edits (4) No structural hierarchy reference -- agents don't formally know their parent/children (5) Vicente template (v2) is first to introduce LOC budgets but remaining 33 agents have no template.

**MAIS+ Value Prop**: Deterministic, LOC-budgeted, tier-appropriate agent specs that are composable, validatable, and hierarchy-aware.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

### GC-1. Composable Template Architecture

**Concept**: Replace monolithic agent files with a composition system. Shared blocks (Rules, Preflight, RuntimeChecks, MemorySave, OutputFormat) live as reusable fragments in `.claude/agents/shared/`. Each agent spec becomes: frontmatter + tier-template-ref + domain-specialization. Shared blocks are referenced, never copy-pasted.

**Why 10x**: Eliminates ~2,276 LOC of duplication immediately. Scales to 34 agents with zero additional duplication. Atomic updates: change MemorySave once, all 34 agents get it. Current model requires N edits per shared change.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 2,276 LOC duplicated (57% waste). Shared pattern update requires 20+ file edits. One missed = inconsistency. Scales to 34 files in v2 |
| Target Persona | Framework architect maintaining agent specs. Also: any AI agent reading its spec (fewer tokens = cheaper, faster) |
| Why Now | v2 multiplies agent count 1.7x (20->34). Without composition, duplication grows from 2,276 to ~3,800+ LOC. Breaking point |
| Must-Be-True | *RISKIEST*: Claude Code must resolve references at agent load time (or spec must inline at build). Markdown refs must work in .claude/agents/ context |
| Metric Delta | Duplication: 2,276 LOC -> 0. Update friction: 20-34 files -> 1 file. Agent LOC: avg 187 -> avg ~80 (after extracting shared) |
| MAIS+ Alignment | Core MAIS+ value: deterministic, zero-friction, DRY. Composition = architectural excellence |
| Fallback Plan | If Claude Code cannot resolve refs: build-step that inlines shared blocks into agent specs (pre-compilation). Still single-source editing |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Composable agent specs via shared blocks |
| Why 1 | Because duplication causes inconsistency and maintenance burden |
| Why 2 | Because each agent is a standalone monolith with no inheritance |
| Why 3 | Because there was no composition model when agents were first created |
| Why 4 | Because the original system had 3-5 agents, not 34 |
| **ROOT PROBLEM** | **Agent specs have no composition model. They were designed for small scale (3-5) and copy-pasted as count grew** |
| Best Solution? | Yes -- composition eliminates the root cause structurally |
| Alternative? | Build-time code generation from YAML configs. More powerful but more complex. Composition is simpler and sufficient |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Claude Code may not resolve markdown refs across files. Agents may lose context if shared blocks are not inlined at load |
| Killer Threats | Claude Code changing how agent specs are loaded (Anthropic API change). No competitor does this because they use code, not markdown |
| Worst Case | Refs don't resolve -> agents get incomplete specs -> task failures. Mitigation: build-step pre-compilation |
| Validation Path | Create 1 agent with shared refs. Test in Claude Code. If agent loads correctly, composition works. 30-minute validation |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | All shared blocks as separate .md files. Each agent has `## ref: shared/rules.md` |
| R2 Refined | Add build-step fallback: `assemble-agents.js` inlines refs for environments that don't resolve. Keep shared/ as source of truth |
| R3 Mature | Shared blocks in `.claude/agents/blocks/`. Build script validates completeness. Agent spec = frontmatter + blocks + domain content. CI validates all agents assemble correctly |

**Final Assessment**:
- **Scoring**: Reach[3+3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **91 FIRE**
- **Confidence**: High -- duplication is measurable, composition is proven pattern
- **Effort**: 1 week (extract blocks + build script + migrate 20 agents)
- **Unlocks**: Atomic shared-pattern updates, LOC reduction, tier templates
- **Remaining Risks**: Claude Code ref resolution -> Mitigation: build-step pre-compilation

---

### GC-2. Tier Template Pyramid

**Concept**: Define 4 tier-specific structural templates with graduated LOC budgets and section sets:

```
Challenger  ~175 LOC  10 sections  (Orchestration 40 + Specialization 50 + HardRules 30+9 ...)
Master      ~130 LOC   9 sections  (DomainArchitecture 25 + Orchestration 25 + Validation 20 ...)
Diamond      ~90 LOC   7 sections  (Implementation 30 + Validation 15 + EmeraldDispatch 10 ...)
Emerald      ~60 LOC   5 sections  (Execution 25 + DomainProfile 15 + PeerReview 5 ...)
```

Each tier template prescribes: which sections exist, which are mandatory, LOC limits per section, skills set structure (CORE/DOMAIN/OPTIONAL).

**Why 10x**: Today ALL agents use the same ~187 LOC template regardless of role. A Haiku worker processing lint results gets the same verbose orchestration protocol as the CTO. Tier templates right-size each agent: Emerald drops from 184 LOC to ~60 (67% reduction). Haiku processes fewer tokens per invocation. Masters get orchestration depth they need. Vicente gets strategic sections no one else has.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | All 34 agents share one template. Haiku workers (14 agents) carry 120+ LOC of irrelevant sections (orchestration, legion dispatch, conflict resolution). At ~500 tokens/LOC: 14 agents x 60K wasted tokens per invocation |
| Target Persona | Every agent at runtime (leaner spec = faster processing). Framework architect (clear structural contract per tier) |
| Why Now | v2 introduces formal tiers. Without tier templates, 34 agents will all be 180+ LOC monoliths. 14 Haiku agents carrying Opus-level specs is token waste at scale |
| Must-Be-True | *RISKIEST*: Tier templates must cover ALL legitimate needs of each tier. Missing a section = agent capability gap |
| Metric Delta | Total agent LOC: ~6,300 (34x187 current pattern) -> ~3,005 (175+910+1080+840). 52% reduction. Haiku token cost: -67% per invocation |
| MAIS+ Alignment | Tier-appropriate design = enterprise architecture. LOC budgets = deterministic quality. Graduated complexity = the v2 hierarchy philosophy |
| Fallback Plan | If tier templates are too rigid: allow "extension slots" for domain-specific overrides. Budget enforced but sections customizable |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Different template structures per tier |
| Why 1 | Because different tiers have fundamentally different responsibilities |
| Why 2 | Because a worker doesn't orchestrate and a CTO doesn't lint |
| Why 3 | Because the v2 hierarchy creates formal role differentiation |
| Why 4 | Because flat-template-for-all was designed before tiers existed |
| **ROOT PROBLEM** | **Agent structural template does not reflect role hierarchy. One-size-fits-all template wastes tokens on irrelevant sections for lower tiers** |
| Best Solution? | Yes -- tier templates are the direct structural solution |
| Alternative? | Dynamic section loading at runtime (agent reads only relevant sections). More flexible but less deterministic |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Template too restrictive: Diamond needs a section not in its template. Solution: extension slots with LOC cap |
| Killer Threats | None -- tier templates are internal to MAIS+. No competitor dependency |
| Worst Case | Wrong section allocation per tier -> agents missing capabilities. Mitigation: map ALL current capabilities to tier sections before templating |
| Validation Path | Write Master template. Apply to mais_front_master. Verify it can still orchestrate + validate + dispatch. 1 hour |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | 4 rigid templates with fixed sections. No variation allowed |
| R2 Refined | Add extension_slot (max 15 LOC) per tier for domain-specific needs. Budget still enforced |
| R3 Mature | 4 tier templates + extension slot + domain pack injection point. Validator script checks total LOC <= budget. Each tier has mandatory + optional sections |

**Final Assessment**:
- **Scoring**: Reach[3+3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **91 FIRE**
- **Confidence**: High -- Vicente template already proves the model. Extend to 3 more tiers
- **Effort**: 2 weeks (define 4 templates + migrate all agents + validator)
- **Unlocks**: Token cost reduction for Haiku tier, structural hierarchy enforcement, LOC discipline
- **Remaining Risks**: Template rigidity -> Mitigation: extension slots

---

### GC-3. Agent Registry as Code

**Concept**: Create a single `agent-registry.json` that maps ALL 34 agents to their structural metadata: tier, domain, parent, children, skills (CORE/DOMAIN/OPTIONAL), codename, model, LOC budget. Every agent reads this at preflight instead of hardcoding hierarchy knowledge. Orchestrators use it for dispatch decisions. Validators use it for compliance checks.

**Why 10x**: Today, hierarchy knowledge is scattered: master_orchestrator has a partial registry (lines 62-86), each agent knows its own skills from frontmatter, but NO agent knows its parent or children formally. In v2 with 34 agents, 8 domains, and 4 tiers, this implicit knowledge becomes unmanageable. One registry = one source of truth for the entire hierarchy.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Hierarchy knowledge is implicit and scattered. master_orchestrator's registry is stale (references old agent names). No formal parent->child mapping. Cross-domain dispatch relies on human-maintained tables |
| Target Persona | Vicente (reads registry to dispatch). Masters (read to discover their Diamond/Emerald). Diamonds (read to find their Emeralds). Validator scripts (read to enforce hierarchy) |
| Why Now | 34 agents x 8 domains x 4 tiers = combinatorial complexity. Without a formal registry, every orchestration decision is hardcoded in agent spec prose |
| Must-Be-True | *RISKIEST*: Registry must be the SINGLE source of truth. If agents also hardcode hierarchy info, drift occurs. Registry must be authoritative |
| Metric Delta | Dispatch accuracy: ad-hoc prose -> machine-readable JSON. Registry update cost: modify 34 files -> modify 1 file. Onboarding: read 1 file to understand entire hierarchy |
| MAIS+ Alignment | Single source of truth is a MAIS+ core principle. Registry-as-code = deterministic, auditable, version-controlled |
| Fallback Plan | If JSON is too rigid for nuanced dispatch rules: YAML with comments. Or JSON + supplementary decision-tree prose in Vicente only |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | Centralized JSON registry for all agents |
| Why 1 | Because hierarchy knowledge is scattered across 20+ files |
| Why 2 | Because each agent was created independently without hierarchy context |
| Why 3 | Because the v1 system was flat (3 orchestrators + 10 legion + 7 specialists) |
| Why 4 | Because there was no formal hierarchy to register |
| **ROOT PROBLEM** | **Agent hierarchy exists in vision documents and prose, not in a machine-readable, queryable format** |
| Best Solution? | Yes -- registry is the canonical pattern for this (service registries, Kubernetes, DNS) |
| Alternative? | Each agent declares its own position (self-registration). More distributed but harder to validate globally |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Registry out of sync with actual agent files. Solution: validator script checks registry vs `.claude/agents/*.md` |
| Killer Threats | None -- internal to MAIS+. Standard pattern (service registries are proven at scale) |
| Worst Case | Stale registry entry routes task to non-existent agent. Mitigation: preflight validation (agent file must exist) |
| Validation Path | Create registry with 5 agents. Write preflight that reads it. Verify dispatch works. 2 hours |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Flat JSON: array of {name, tier, domain, parent, children, skills, codename, model} |
| R2 Refined | Add LOC_budget, status (active/draft/deprecated), version. Add groupBy helpers for tier/domain queries |
| R3 Mature | JSON Schema validated. Build script auto-generates from agent frontmatter + hierarchy definition. Drift detector flags mismatches between registry and agent files. Consumed by Vicente at dispatch time |

**Final Assessment**:
- **Scoring**: Reach[3+3]/Impact[3]/Effort[3]/Diff[2]/MAIS+[3] -> **89 FIRE**
- **Confidence**: High -- service registries are proven. agents.json already exists as partial precedent
- **Effort**: 3 days (schema + populate + validator + preflight integration)
- **Unlocks**: Machine-readable dispatch, automated hierarchy validation, onboarding clarity
- **Remaining Risks**: Drift between registry and files -> Mitigation: automated sync/validation script

---

### GC-4. Agent Spec Generator (Scaffold-from-Template)

**Concept**: A CLI tool `generate-agent.js --tier=diamond --domain=front --number=1` that scaffolds a complete agent spec from the tier template + domain pack + registry entry. Output: ready-to-use `.md` spec + updated registry + updated CLAUDE.md index. Creating a new agent goes from "copy an existing spec and manually adapt 15+ sections" to "one command, review, commit."

**Why 10x**: v2 needs 14 net-new agents (34 - 20 existing). Each requires: correct tier template, domain specialization, skill assignment, hierarchy references, frontmatter, output format. Manual creation is error-prone and slow (~30 min/agent). Generator: ~30 seconds/agent with guaranteed structural compliance.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Creating 14 new agents manually at ~30 min each = 7 hours of repetitive, error-prone work. Each agent has 7-10 sections that must conform to tier template. Manual copy-paste introduces drift from day 1 |
| Target Persona | Framework architect creating v2 agents. Future maintainers adding/modifying agents |
| Why Now | v2 migration creates 14 new agents simultaneously. Without a generator, this is a week of copy-paste-adapt work |
| Must-Be-True | *RISKIEST*: Tier templates and domain packs must be defined BEFORE generator works (depends on GC-1, GC-2). Generator is downstream |
| Metric Delta | Agent creation time: 30 min -> 30 seconds. Structural compliance: manual checking -> guaranteed by construction. Migration effort: 7+ hours -> ~30 minutes |
| MAIS+ Alignment | Automation of repetitive work = MAIS+ core value. Deterministic scaffolding = no drift possible |
| Fallback Plan | If generator is overkill: use a simple "copy template + sed replace" shell script. Less sophisticated but still faster than manual |

**First Principles Drill**:

| Level | Finding |
|-------|---------|
| Idea | CLI tool that generates agent specs from templates |
| Why 1 | Because creating 14 agents manually is slow and error-prone |
| Why 2 | Because each agent must conform to tier template + domain specialization |
| Why 3 | Because the composition system (GC-1, GC-2) creates formal templates to scaffold from |
| Why 4 | Because templates without tooling still require manual assembly |
| **ROOT PROBLEM** | **Agent creation is a manual, repetitive process with no automation. Templates exist in vision but not in tooling** |
| Best Solution? | Yes -- code generators are the standard solution for template-based scaffolding |
| Alternative? | Interactive wizard (prompt-based). More user-friendly but more complex to build |

**Stress Test Results**:

| Dimension | Finding |
|-----------|---------|
| Failure Modes | Generator produces spec that doesn't load in Claude Code. Solution: validate output against schema before writing |
| Killer Threats | None -- internal tooling. Standard pattern (create-react-app, cookiecutter, yeoman) |
| Worst Case | Generated spec is structurally correct but domain content is placeholder. Mitigation: domain packs provide real content, generator fills slots |
| Validation Path | Generate 1 Diamond agent. Load in Claude Code. Assign a task. Verify execution. 1 hour |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|---------|
| R1 Raw | Simple string template with {{tier}}, {{domain}}, {{number}} replacement |
| R2 Refined | Reads tier template + domain pack + skill matrix. Assembles complete spec. Updates registry |
| R3 Mature | Full CLI: generates spec, updates registry, updates CLAUDE.md agent table, runs validator. Dry-run mode for preview. --migrate flag for converting existing agents |

**Final Assessment**:
- **Scoring**: Reach[2+2]/Impact[3]/Effort[3]/Diff[2]/MAIS+[3] -> **82 FIRE**
- **Confidence**: Med-High -- depends on GC-1/GC-2 being done first. Generator is downstream
- **Effort**: 3 days (after GC-1 and GC-2 are complete)
- **Unlocks**: Rapid agent creation, guaranteed compliance, migration automation
- **Remaining Risks**: Dependency on GC-1/GC-2 -> Mitigation: implement GC-1/GC-2 first

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

### MR-1. LOC Budget Enforcement Script

**What**: A validation script `agent-composition-validator.js` that reads each agent spec, counts LOC per section (using `# ===` markers), and verifies against the tier template budget. Flags violations with section name, actual LOC, budget, and delta.
**Why Powerful**: LOC budgets without enforcement are aspirational. With enforcement, they become structural contracts. Catches spec bloat before commit.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| LOC budgets exist only in vision doc, not enforced | Framework architects, CI pipeline | v2 defines budgets for first time. Enforce from day 1 | Section markers parseable. Budget defined in tier template | Manual review -> automated gate. 0% enforcement -> 100% | Core MAIS+ pattern: deterministic quality gates |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Section markers inconsistent | None (internal) | False positives block valid agents | Test on Vicente template: 10 sections, all within budget |

**Refinement**: R1: Count total LOC only -> R2: Count per section via markers -> R3: Read budget from tier template JSON, report diff per section
**Confidence**: High

**Scoring**: Reach[3+3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **78 FIRE**
**Effort**: 1 day | **Unlocks**: Automated budget enforcement in CI

---

### MR-2. Shared Blocks Extraction

**What**: Extract the 5 identical blocks into `.claude/agents/blocks/`: `rules.md` (~15 LOC), `preflight.md` (~5 LOC), `runtime-checks.md` (~12 LOC), `memory-save.md` (~8 LOC), `output-format.md` (~17 LOC). Each agent references instead of embedding.
**Why Powerful**: Immediate savings: ~57 LOC x 34 agents = 1,938 LOC eliminated. Any shared pattern update is a 1-file operation.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| 57 LOC copy-pasted in every agent | All 34 agents | v2 scales from 20 to 34 agents. Duplication grows linearly | Claude Code can resolve or specs pre-compiled | 1,938 LOC -> 57 LOC (one copy). Update: 34 files -> 1 | DRY principle. MAIS+ abhors duplication |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Claude Code doesn't resolve refs | Build-step inlines refs | Agents load incomplete specs | Test with 1 agent using ref syntax |

**Refinement**: R1: Copy to blocks/ dir -> R2: Add assemble script for inlining -> R3: CI verifies all agents assemble correctly
**Confidence**: High

**Scoring**: Reach[3+3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **78 FIRE**
**Effort**: 2 days | **Unlocks**: Atomic shared-block updates, LOC reduction

---

### MR-3. Output Format Per Tier

**What**: Define tier-appropriate output formats instead of one-size-fits-all. Vicente: Strategic Report (summary + decisions + escalations + metrics). Master: Domain Assessment (scope + findings + dispatch log + quality score). Diamond: Implementation Report (task + evidence + validation + handoff). Emerald: Task Receipt (task + result + evidence).
**Why Powerful**: Emerald's output drops from ~17 lines of format overhead to ~6. Vicente's output gains strategic sections. Output matches responsibility level.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| All agents use identical output format regardless of role | Consumers of agent output (parent agents, human) | v2 tiers have different reporting needs | Output format can vary by tier without breaking consumers | Emerald output: 17 LOC -> 6 LOC. Vicente: gains strategic fields | Tier-appropriate = enterprise architecture |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Parent agent can't parse child's output | None | Mismatched expectations | Define contract: each tier output has required fields (status, evidence) |

**Refinement**: R1: 4 separate formats -> R2: Common header (status, evidence) + tier-specific body -> R3: Output schema per tier, validated by composition script
**Confidence**: High

**Scoring**: Reach[3+3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] -> **75 OK**
**Effort**: 1 day | **Unlocks**: Cleaner reporting chain, less noise from workers

---

### MR-4. Skill Assignment Matrix (JSON)

**What**: A structured `skill-matrix.json` mapping `tier x domain -> {core: [...], domain: [...], optional: [...]}`. Replaces hand-curated frontmatter skill lists. Generator (GC-4) reads this. Validator checks frontmatter matches matrix.
**Why Powerful**: Current skill assignment is ad-hoc. Legion gets ALL 22 skills. Specialists get hand-picked lists. No formal tier-adaptive structure. Matrix makes it deterministic: Emerald front gets React + Tailwind + ESLint (5 skills). Master front gets architecture + dispatch + planning (5 skills).

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Skill assignment is manual, ad-hoc per agent | 34 agents, framework architects | v2 defines tier-adaptive skills. Need formal mapping | Skill inventory stable. Tier needs mapped | Ad-hoc -> deterministic. 34 manual lists -> 1 matrix | Tier-Adaptive Skill Architecture (protocol from ReworkAgents.md) |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Matrix misses a needed skill for domain | New skill not added to matrix | Agent can't perform task | Cross-check: current agent skills vs matrix. No regression |

**Refinement**: R1: Flat JSON per agent -> R2: Structured tier x domain with CORE/DOMAIN/OPTIONAL -> R3: Validator checks frontmatter == matrix[tier][domain]. Escalation rules for OPTIONAL
**Confidence**: High

**Scoring**: Reach[3+3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **78 FIRE**
**Effort**: 2 days | **Unlocks**: Deterministic skill assignment, tier-adaptive enforcement

---

### MR-5. Frontmatter Schema Enforcement

**What**: Define a JSON Schema for agent frontmatter that enforces required fields by tier. All tiers: name, description, model, tools, skills. v2 additions: tier, domain, parent, codename, loc_budget. Validator checks all 34 agent frontmatters against schema.
**Why Powerful**: Current frontmatter is inconsistent: some have `color`, some have `priority_skill`, some have `context: fork`. No enforcement. Schema makes frontmatter a contract.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Frontmatter fields inconsistent across agents | Agent loader, validator scripts, humans | v2 adds tier/domain/parent fields. Enforce from start | YAML frontmatter parseable by validator | Inconsistency: high -> zero. Missing fields: undetected -> caught | Contract integrity = MAIS+ core rule |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Schema too strict blocks valid agents | Claude Code changes frontmatter spec | Over-enforcement | Start lenient (warn), tighten to enforce after 1 sprint |

**Refinement**: R1: Required fields list -> R2: JSON Schema with tier-conditional requirements -> R3: Integrated into agent-composition-validator.js
**Confidence**: High

**Scoring**: Reach[3+3]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **74 OK**
**Effort**: 1 day | **Unlocks**: Frontmatter contract enforcement, automated validation

---

### MR-6. Domain Pack Templates

**What**: Create 8 domain packs (front, back, qa, security, ops_docs, styles, tech_excell, research) containing domain-specific content that varies by tier. Each pack has 4 variants: challenger (strategic), master (architectural), diamond (implementation), emerald (execution). Domain pack provides: specialization content, decision gates, DoD items, domain-specific protocol sections.
**Why Powerful**: Today, domain expertise is baked into each agent's monolithic spec. Domain packs separate "what this domain does" from "how this tier works." 8 domains x 4 tiers = 32 combinations from 8 packs (instead of 32 unique files).

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|-----------|
| Domain expertise locked inside monolithic agent specs | All domain agents | v2 has 7 domains with tier variants. Need reusable domain content | Domain content separable from tier structure | 32+ unique domain sections -> 8 reusable packs with tier variants | Composition over duplication |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Domain needs differ too much between tiers | Domain evolution requires pack update | Pack content misaligned with actual domain needs | Write 1 domain pack (front) with 4 variants. Verify against existing mais_frontend_ui_platform |

**Refinement**: R1: Flat content files per domain -> R2: Tier-variant structure inside each pack -> R3: Domain pack = JSON with sections + content + gates + dod per tier
**Confidence**: Med-High

**Scoring**: Reach[3+2]/Impact[2]/Effort[1]/Diff[2]/MAIS+[3] -> **70 OK**
**Effort**: 1 week (8 domain packs x 4 variants) | **Unlocks**: Reusable domain content, generator fuel

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

### Gem 1. Section Markers for Automated Parsing

**What**: Add `# === SECTION: <name> ===` markers in agent specs. Enables LOC counting, section extraction, and automated validation.
**Impact**: LOC validator (MR-1) needs these to count per-section. Also enables future tooling: section diff, section health.
**Effort**: 1 hour (add markers to Vicente template as reference pattern)
**Why Gem**: Zero-cost convention that enables all downstream tooling.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **80 FIRE**

---

### Gem 2. Codename-to-Agent Lookup Map

**What**: A simple JSON: `{"Vicente": "mais_cto", "SupF": "mais_front_master", ...}`. Used in log messages, dashboards, and human communication for readability.
**Impact**: Orchestration logs become readable. "Vicente dispatched SupF" vs "mais_cto dispatched mais_front_master."
**Effort**: 30 minutes (34 entries)
**Why Gem**: Human-readable hierarchy. Zero code change. Pure documentation.

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **65 OK**

---

### Gem 3. Tier Color Convention

**What**: Standardize frontmatter `color` by tier: Challenger=gold, Master=purple, Diamond=blue, Emerald=green. Visual hierarchy in IDE agent picker.
**Impact**: Instant visual identification of agent tier in Claude Code sidebar.
**Effort**: 15 minutes (update 20 frontmatters)
**Why Gem**: Visual clarity for free. Reinforces hierarchy perception.

**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **63 OK**

---

### Gem 4. Parent Reference in Frontmatter

**What**: Add `parent: mais_front_master` to agent frontmatter. Agents know their chain of command structurally.
**Impact**: Agents can self-validate escalation paths. Preflight can verify parent exists.
**Effort**: 30 minutes (add to 34 agents, Vicente has `parent: human`)
**Why Gem**: Structural hierarchy link. Enables automated escalation path validation.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **76 FIRE**

---

### Gem 5. DoD Inheritance Model

**What**: Common DoD items (memory save confirmed, evidence exists, report format correct) inherited from tier template. Domain-specific DoD appended. Reduces per-agent DoD to 2-3 unique items.
**Impact**: Current DoD: 4-6 items per agent, 3-4 are identical across all. Inheritance: write common once, agents add only unique items.
**Effort**: 1 hour (define common DoD per tier, extract unique items)
**Why Gem**: Less duplication in the validation checklist. Consistency guaranteed.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **76 FIRE**

---

### Gem 6. Agent LOC Totals Summary Table

**What**: Add to ReworkAgents.md a summary showing LOC economics: Challenger 175x1=175, Master 130x7=910, Diamond 90x12=1080, Emerald 60x14=840. Total: ~3,005 LOC for 34 agents.
**Impact**: Stakeholder clarity on resource efficiency. Current 20 agents: 3,745 LOC. v2 with 34 agents: 3,005 LOC. More agents, less code.
**Effort**: 15 minutes (one table)
**Why Gem**: Compelling narrative: "70% more agents, 20% less code."

**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **60 OK**

---

### Gem 7. Emerald Validation Bypass

**What**: Emeralds skip the full validation protocol in their spec (their Diamond validates). Removes ~10 LOC of validation instructions from Emerald template.
**Impact**: Aligns with governance: "Diamond validates Emerald output." Emerald doesn't self-validate complex work.
**Effort**: 30 minutes (remove from Emerald template, add note: "Validated by parent Diamond")
**Why Gem**: Structural alignment with governance rules. Less confusion for Haiku.

**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **72 OK**

---

### Gem 8. Agent Lifecycle States

**What**: Define formal states: `idle | preflight | executing | validating | reporting | failed`. Used by heartbeat protocol (already in ReworkAgents.md) and recovery chains.
**Impact**: Heartbeat becomes meaningful: instead of "alive/dead", agents report their phase. Stalled-in-validation vs stalled-in-execution triggers different recovery.
**Effort**: 1 hour (define states, add to heartbeat spec, update recovery protocol)
**Why Gem**: Enables smarter self-healing. Prerequisite for recovery protocol.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **76 FIRE**

---

### Gem 9. Template Version Lock

**What**: Each agent spec declares `template_version: 1.0` in frontmatter. When tier template changes to 1.1, agents with 1.0 get flagged for update by validator.
**Impact**: Prevents template drift. After a tier template update, validator reports "12 agents on template 1.0, current is 1.1."
**Effort**: 30 minutes (add field to frontmatter, add check to validator)
**Why Gem**: Drift detection for free. Standard versioning pattern.

**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **76 FIRE**

---

### Gem 10. Master/Diamond/Emerald Template Sketches in Vision Doc

**What**: Add skeletal composition templates for Master (~130 LOC), Diamond (~90 LOC), Emerald (~60 LOC) to ReworkAgents.md, following Vicente's pattern. Section names + LOC budgets + 1-line descriptions.
**Impact**: Completes the composition vision. Vicente alone is 25% of the picture. All 4 tier templates = 100%.
**Effort**: 2 hours (3 templates, following Vicente's structure)
**Why Gem**: Unblocks GC-2 and GC-4. Highest-leverage documentation task.

**Scoring**: Reach[3]/Impact[3]/Effort[2] -> **80 FIRE**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-2) - Foundation

1. **Gem 10: Complete tier template sketches** -- Unblocks everything. 2 hours. Define Master/Diamond/Emerald composition in ReworkAgents.md
2. **Gem 1: Section markers** -- Convention for tooling. 1 hour. Add to Vicente as reference
3. **Gem 4: Parent reference in frontmatter** -- Structural hierarchy link. 30 min
4. **Gem 8: Agent lifecycle states** -- Heartbeat prerequisite. 1 hour
5. **Gem 9: Template version lock** -- Drift prevention. 30 min

### Do Next (Weeks 3-6) - Structural Transformation

1. **GC-1: Composable Template Architecture** -- Eliminate duplication. 1 week. Shared blocks + assembly
2. **GC-2: Tier Template Pyramid** -- Right-size all agents. 2 weeks. 4 tier templates + migration
3. **MR-1: LOC Budget Enforcement** -- Quality gate. 1 day. Validator script
4. **MR-2: Shared Blocks Extraction** -- DRY. 2 days. Extract + reference
5. **MR-4: Skill Assignment Matrix** -- Deterministic skills. 2 days

### Explore (Weeks 7-10) - Automation

1. **GC-3: Agent Registry as Code** -- Single source of truth. 3 days. High confidence, moderate effort
2. **GC-4: Agent Spec Generator** -- Automation. 3 days. Depends on GC-1/GC-2
3. **MR-6: Domain Pack Templates** -- Reusable domain content. 1 week

### Backlog - Polish

1. **MR-3: Output Format Per Tier** -- Cleaner reporting. After tiers are live
2. **MR-5: Frontmatter Schema** -- After frontmatter fields stabilize
3. **Gem 2-3, 5-7**: Low effort polish items, do opportunistically

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: How much duplication exists in current agents? **A**: ~2,276 LOC (57% of total 3,745 LOC). 10 legion agents are 100% identical (1,840 LOC for 1 unique template)
- **Q**: What LOC budget fits each tier? **A**: Challenger ~175, Master ~130, Diamond ~90, Emerald ~60. Total 34 agents: ~3,005 LOC (vs current 3,745 for 20 agents)
- **Q**: Can v2 have MORE agents with LESS code? **A**: Yes. 34 agents at ~3,005 LOC vs 20 agents at ~3,745 LOC. 70% more agents, 20% less code

### Need Validation

- **Q**: Does Claude Code resolve markdown references across files in agent specs? **Validation**: Create test agent with `## ref: shared/rules.md`. Load in Claude Code. Check if ref content is available to agent
- **Q**: Is ~60 LOC sufficient for Emerald agents to execute tasks correctly? **Validation**: Write 1 Emerald spec at 60 LOC. Assign lint task. Verify completion quality vs current 184 LOC legion

### Blockers

- **Q**: Should composition use build-step (pre-compile) or runtime-resolution? **Stakeholders**: Framework architect must decide based on Claude Code capabilities

---

## Next Steps - MAIS+ Action Plan

- [ ] **Build**: Gem 10 -- sketch Master/Diamond/Emerald templates in ReworkAgents.md (immediate, highest leverage)
- [ ] **Validate**: Test Claude Code ref resolution for shared blocks (unblocks GC-1)
- [ ] **Decide**: Build-step vs runtime composition model
- [ ] **Build**: Gem 1 + Gem 4 + Gem 9 (quick wins, enable tooling)

---

## Quantitative Summary

| Metric | Current (v1, 20 agents) | Vision (v2, 34 agents, no composition) | Vision (v2, 34 agents, with composition) |
|--------|------------------------|----------------------------------------|------------------------------------------|
| Agent count | 20 | 34 | 34 |
| Total LOC | 3,745 | ~6,300 (34x187) | ~3,005 |
| Duplication LOC | 2,276 (57%) | ~3,800+ (60%+) | ~57 (2%) |
| Shared block update cost | 20 files | 34 files | 1 file |
| New agent creation | ~30 min manual | ~30 min manual | ~30 sec (generator) |
| LOC budget enforcement | None | None | Automated script |
| Hierarchy queryable | No (prose only) | No (prose only) | Yes (registry JSON) |
| Skill assignment | Ad-hoc per agent | Ad-hoc per agent | Matrix (tier x domain) |

---

## MAIS+ Session Metadata
**Analyst**: MAIS+ Framework Agent (M.A.R.V.I.S)
**Date**: 2026-03-03
**Session ID**: session-2
**Output Path**: .claude/docs/ai/agent-hierarchy-v2/10x/session-2.md
**MAIS+ Version**: v3.0
**Scope**: Agent Composition System (internal template architecture for 34-agent hierarchy)

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
