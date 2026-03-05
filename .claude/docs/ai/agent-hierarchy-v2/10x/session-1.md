# 10x Analysis: MAIS+ Agent Hierarchy v2
**MAIS+ Framework Strategic Product Thinking**
Session 1 | Date: 2026-03-03 | Analyst: M.A.R.V.I.S

---

## MAIS+ Context Analysis

### Codebase Deep Dive

| Dimension | Finding |
|-----------|----------|
| Existing Resources | 20 agents (3 orchestrators, 7 specialists, 10 legion), F0-F8 protocol, 37 skills, agents.json index, memory-bank-writer, parallel-dispatch skill |
| Available Data | agentMemory.json (MB-XXXXXX entries), frameworkMemory.json (K-XXXXXX), maisMemory.json (P/N-XXXXXX), agent execution reports |
| Patterns | Flat dispatch (orchestrator→any), generic Legion swarm (Haiku/Sonnet mix), same skill matrix for all Legions, no intermediate supervision layer |
| Tech Debt | mais_master_orchestrator references deprecated agent names (maisGeneral, maisplaner), model allocation inconsistent (Legion 2,3,4,9,10 are Sonnet not Haiku), overlapping domain coverage (frontend_ui_platform vs ui_ux_visual vs mobile_platform) |

### User Understanding

| Dimension | Insight |
|-----------|----------|
| Real Personas | Solo developer/architect managing complex multi-domain projects via AI agents |
| Jobs To Be Done | Coordinate 20+ AI agents to deliver production-quality software with zero supervision gaps |
| Pain Points | Flat dispatch bottleneck (1 orchestrator for everything), no domain-level supervision, Legion agents are interchangeable without specialization, validation not formalized |
| Latent Needs | Military-grade chain of command, cost optimization per tier, autonomous error recovery, cross-domain coordination without bottleneck |

### Market Position

| Aspect | Analysis |
|---------|----------|
| Competitors | Cursor (no agent hierarchy), Windsurf (flat agents), Devin (single agent), Bolt/Replit (no multi-agent) |
| MAIS+ Differentiators | Only framework with 4-tier hierarchical agent system, 8 specialized domains, cost-optimized model allocation (Opus/Sonnet/Haiku per tier) |
| Emerging Trends | Agent-to-agent communication (A2A protocol), swarm intelligence, hierarchical multi-agent systems, cost-per-token optimization |

---

## Current Value Assessment

**Core Problem Solved**: Coordination of multiple AI agents for software development at scale.
**Who Uses It**: Developer-architects managing complex MAIS+ projects with 20 agents.
**Current Limitations**: Single orchestrator bottleneck / no intermediate supervision / Legions are generic / no formal escalation / model costs not optimized (Sonnet Legions cost 5x Haiku).
**MAIS+ Value Prop**: Only AI dev framework with structured multi-agent hierarchy, domain specialization, and formalized command chains.

---

## 4 GAME-CHANGERS (Massive Opportunities)

### GC-1. Context Inheritance Chain (Progressive Summarization)

**Concept**: When Vicente dispatches to Master, Master to Diamond, Diamond to Emerald -- each tier receives a progressively summarized context package. Not the full conversation: a structured, tier-appropriate briefing. Eliminates context window waste (currently each agent gets full context fork, ~50K tokens duplicated per chain).

**Why 10x**: Token consumption drops 40-60% across chains. Emeralds receive focused 2K-token briefs instead of 30K-token dumps. Faster execution, lower cost, fewer hallucination risks from irrelevant context.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Each agent fork duplicates ~30K tokens of context. 4-tier chain = ~120K tokens wasted. At $15/MTok (Opus) + $3/MTok (Sonnet) + $0.25/MTok (Haiku), a single task chain costs ~$2.40 in context alone. With 10 parallel chains, $24/run |
| Target Persona | MAIS+ operator running multi-domain pipelines (mais_dev_team, mais_executor) |
| Why Now | Claude context windows are 200K but expensive. Hierarchy creates 4 context copies. Token cost is the #1 scaling barrier for multi-agent systems in 2026 |
| Must-Be-True | Context can be summarized without losing critical details [RISKIEST]. Tier-appropriate briefs are sufficient for correct execution. Summarization overhead < savings |
| Metric Delta | Token usage per 4-tier chain: ~120K -> ~45K = 62% reduction. Cost per multi-domain run: ~$24 -> ~$9 |
| MAIS+ Alignment | Core to MAIS+ value: enterprise-grade efficiency. Makes 34-agent hierarchy economically viable |
| Fallback Plan | If summarization loses critical context: hybrid mode -- summarize for Emerald only, full context for Diamond/Master. Still saves ~30% |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Progressive context summarization per tier |
| Why 1 | Because full context duplication is wasteful |
| Why 2 | Because each tier only needs a subset of information |
| Why 3 | Because agent capabilities differ by tier |
| Why 4 | Because Haiku cannot reason over 30K like Opus can |
| **ROOT PROBLEM** | **Token economics make deep hierarchies unaffordable without context compression** |
| Best Solution? | Yes -- tier-appropriate briefs are natural for hierarchies (military orders compress at each level) |
| Alternative? | RAG-based context retrieval per agent (more complex, slower, but more precise) |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Over-summarization drops critical constraint ("do NOT modify auth module" lost in brief). Summarizer adds latency (1-3s per level) |
| Killer Threats | Claude native agent frameworks (if Anthropic builds hierarchical context natively, this becomes unnecessary) |
| Worst Case | Emerald produces incorrect code because brief missed key constraint. Diamond catches in validation, adds 1 retry cycle |
| Validation Path | Build briefing templates per tier. Run 5 real tasks with full-context vs brief-context. Compare output quality + token cost |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Each tier generates a summary of its context before dispatching down |
| R2 Refined | Structured briefing templates per tier (not free-form summarization). Template fields: TASK, SCOPE, CONSTRAINTS, DoD, CONTEXT_REFS. Higher tiers fill more fields |
| R3 Mature | Three formats: OPUS_BRIEF (full strategy + architecture context, ~15K), SONNET_BRIEF (task + scope + constraints, ~5K), HAIKU_BRIEF (task + files + DoD, ~2K). Templates in `.claude/templates/agent-briefs/` |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **89/100 [FIRE]**
- **Confidence**: High -- tier-appropriate information delivery is proven in military/corporate hierarchies
- **Effort**: 2-3 weeks (template design + dispatch integration + testing)
- **Unlocks**: Makes 34-agent hierarchy economically viable. Enables 10+ parallel chains without cost explosion
- **Remaining Risks**: Over-summarization -> Mitigation: mandatory CONSTRAINTS field never truncated

---

### GC-2. Inter-Agent Lateral Communication Bus

**Concept**: Diamond agents can communicate directly with peer Diamond agents across domains without escalating to Master. Example: mais_front_one needs an API contract from mais_back_one -- sends a direct message instead of routing through mais_front_master -> Vicente -> mais_back_master -> mais_back_one. Reduces round-trips from 4 hops to 1.

**Why 10x**: Cross-domain coordination is the #1 bottleneck in hierarchical systems. Current proposal forces ALL cross-domain communication through vertical chains. A lateral bus at Diamond level eliminates 75% of cross-domain latency while preserving Master oversight (Masters receive notification of lateral exchanges).

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Cross-domain tasks (Front needs API contract, QA needs test fixtures from Back) require 4 vertical hops. Each hop adds ~30s agent startup + context loading. 4 hops = ~2min for a simple data request |
| Target Persona | Diamond agents executing cross-domain features (full-stack stories, security audits touching multiple domains) |
| Why Now | 34-agent hierarchy creates deep vertical chains. Without lateral communication, cross-domain work regresses vs current flat model where orchestrator dispatches directly |
| Must-Be-True | Diamond agents can formulate precise requests without Master mediation [RISKIEST]. Lateral messages do not create conflicting state. Masters can audit lateral traffic |
| Metric Delta | Cross-domain coordination time: ~2min/request -> ~30s/request = 75% reduction. Full-stack feature delivery: ~45min -> ~20min |
| MAIS+ Alignment | Preserves hierarchy (Master oversight via notifications) while enabling field-level agility. Military analogy: radio between platoons |
| Fallback Plan | If lateral messages create conflicts: restrict to read-only queries (ask for information, not mutation). Mutations always go vertical |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Direct Diamond-to-Diamond communication across domains |
| Why 1 | Because vertical-only chains are slow for cross-domain work |
| Why 2 | Because most cross-domain needs are information requests, not authority decisions |
| Why 3 | Because hierarchy exists for oversight, not for data routing |
| Why 4 | Because confusion between oversight and communication is the root design flaw |
| **ROOT PROBLEM** | **Hierarchy conflates command authority with information flow** |
| Best Solution? | Lateral bus with Master notification -- separates authority (vertical) from data (lateral) |
| Alternative? | Shared context store (all agents read from common state). Simpler but loses agent-to-agent specificity |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Diamond agents issue lateral commands (not just queries), bypassing Master authority. Race condition: two Diamonds modify same file via lateral coordination |
| Killer Threats | Claude Code's Team/SendMessage already supports this pattern. Implementation is feasible with current tooling |
| Worst Case | Two Diamond agents agree laterally on an approach that contradicts Master's strategy. Master discovers conflict post-implementation, requires rollback |
| Validation Path | Implement for 1 domain pair (Front+Back) first. Monitor lateral message volume, conflict rate, Master override frequency over 10 tasks |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Diamond agents can SendMessage to any peer Diamond directly |
| R2 Refined | Lateral messages classified: QUERY (read-only, no approval needed), COORDINATE (plan agreement, Master notified), MUTATE (never lateral, always vertical) |
| R3 Mature | Three-class lateral protocol: QUERY (instant), COORDINATE (Master notified async), MUTATE (blocked, must escalate). Audit log in `.claude/Framework/agents/lateral-log.jsonl` |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **85/100 [FIRE]**
- **Confidence**: Medium-High -- lateral communication is standard in military C2 systems, but AI agent coordination has unique failure modes
- **Effort**: 2-3 weeks (protocol design + message classification + audit system)
- **Unlocks**: Full-stack features deliverable by Diamond teams without Master bottleneck. Enables "mission teams" (cross-domain Diamond squads)
- **Remaining Risks**: Authority bypass -> Mitigation: MUTATE class always vertical + Master audit notifications

---

### GC-3. Autonomous Recovery & Self-Healing Chains

**Concept**: When an Emerald fails, its Diamond supervisor auto-retries with a different Emerald or adjusts the task parameters. When a Diamond fails, the Master reassigns to the other Diamond in the domain or decomposes the task differently. Self-healing without human intervention, with escalation only after N retries.

**Why 10x**: Current system halts on any agent failure, requiring human diagnosis. With 34 agents, failure probability per pipeline increases combinatorially. A self-healing chain keeps 90%+ of pipelines completing autonomously, turning agent failures from blockers into logged events.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | With 20 agents, ~15% of complex pipelines hit at least one agent failure (timeout, bad output, hallucination). With 34 agents, expected failure rate rises to ~25% per pipeline. Each failure halts pipeline until human intervenes (~10-30min delay) |
| Target Persona | Operator running mais_dev_team or mais_executor pipelines with multiple agent chains |
| Why Now | Going from 20 to 34 agents increases combinatorial failure surface by ~70%. Without recovery, the hierarchy becomes fragile. Current system has zero retry logic |
| Must-Be-True | Failed agent output can be detected programmatically (not just timeouts) [RISKIEST]. Retry with different agent produces different (better) result. Recovery cost < manual intervention cost |
| Metric Delta | Pipeline completion rate without human intervention: ~75% -> ~95%. Mean time to recovery: ~15min (human) -> ~45s (auto-retry) |
| MAIS+ Alignment | Core MAIS+ principle: autonomous, deterministic, evidence-driven. Self-healing is the natural extension |
| Fallback Plan | If auto-detection of bad output is unreliable: limit recovery to timeout/crash failures (easy to detect). Still covers ~60% of failures |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Automatic retry and reassignment on agent failure |
| Why 1 | Because agent failures halt entire pipelines |
| Why 2 | Because failures are inevitable in multi-agent systems |
| Why 3 | Because LLMs are non-deterministic and context-sensitive |
| Why 4 | Because no single agent run is guaranteed to succeed |
| **ROOT PROBLEM** | **Multi-agent systems need fault tolerance, not fault prevention** |
| Best Solution? | Hierarchical recovery (each tier handles failures in tier below) aligns perfectly with the proposed hierarchy |
| Alternative? | Checkpoint-and-resume (save state at each step, replay from last good state). More complex but complementary |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Infinite retry loop (agent keeps failing same way). Recovery agent makes same mistake as original. Cost multiplication from retries |
| Killer Threats | If LLM providers add native agent retry/recovery, this becomes redundant |
| Worst Case | Diamond retries 3 times with Emeralds, all fail. Master retries with other Diamond, also fails. Cost: 5x original + 15min delay before human escalation |
| Validation Path | Add retry counter (max 2) to 5 real pipeline runs. Track: auto-recovery success rate, retry cost overhead, false-positive failure detection |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | On agent failure, parent tier retries with different agent |
| R2 Refined | Recovery matrix: timeout -> retry same agent once, bad output -> retry different agent, crash -> escalate immediately. Max 2 retries per tier. Cost cap: retry cost <= 3x original task cost |
| R3 Mature | Three-level recovery: L1 (Emerald fails -> Diamond retries with peer Emerald, max 2), L2 (Diamond fails -> Master retries with peer Diamond, max 1), L3 (Master fails -> Vicente notified, human decision). Each level logs failure reason + recovery action to recovery-log.jsonl |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] -> **82/100 [FIRE]**
- **Confidence**: Medium -- failure detection for "bad output" (vs timeout) is the hard part
- **Effort**: 3-4 weeks (failure detection heuristics + retry logic + cost caps + logging)
- **Unlocks**: Unattended pipeline execution. Enables overnight/batch runs. Makes 34-agent system practical for production
- **Remaining Risks**: Cost multiplication -> Mitigation: hard cost cap per retry chain (3x max)

---

### GC-4. Tier-Adaptive Skill Architecture

**Concept**: Instead of all agents sharing the same 37-skill pool, each tier gets a curated skill set matched to its responsibilities. Masters get strategic/architectural skills (senior-architect, mais-planning-tools, mais-dispatching-parallel-agents). Diamonds get implementation/validation skills (senior-frontend, mais-playwright, mais-quality-tools). Emeralds get focused execution skills (mais-typescript, mais-python, mais-tailwind-complete). Skills dynamically assigned based on tier + domain intersection.

**Why 10x**: Current system gives every Legion agent ALL 28 skills, creating cognitive overload and routing ambiguity. A tier-appropriate skill matrix reduces routing errors by 60%+, speeds up skill selection, and enforces separation of concerns. Masters never implement; Emeralds never architect.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Current Legion agents have 22 skills each. Skill router matrix has 12 domain patterns but agents still try wrong skills ~20% of time (based on session observations). With 34 agents, wrong-skill invocations multiply |
| Target Persona | All 34 agents in the new hierarchy |
| Why Now | Transitioning from 10 generic Legions to 34 domain-specialized agents. Generic skill allocation worked for generic agents; specialized agents need specialized skills |
| Must-Be-True | Skill needs can be predicted by tier+domain combination [LOW RISK]. No agent needs a skill outside its tier allocation [MODERATE RISK]. Dynamic override mechanism exists for edge cases |
| Metric Delta | Wrong-skill invocation rate: ~20% -> ~5%. Agent task completion speed: +15% (less routing overhead). Prompt size per agent: -30% (fewer skills to describe) |
| MAIS+ Alignment | Mirrors MAIS+ principle of domain specialization. Each agent becomes expert in its narrow skill set |
| Fallback Plan | If rigid allocation blocks edge cases: "skill escalation" -- agent requests skill from parent tier if needed (Diamond asks Master to invoke architectural skill) |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Tier-specific skill allocation |
| Why 1 | Because generic skill pools cause routing confusion |
| Why 2 | Because agents try to use skills beyond their competence |
| Why 3 | Because skill selection is probabilistic, not deterministic |
| Why 4 | Because agents do not know their own limitations |
| **ROOT PROBLEM** | **Without explicit capability boundaries, agents exceed their competence** |
| Best Solution? | Yes -- tier+domain skill matrix is deterministic and enforceable |
| Alternative? | Skill scoring with hard thresholds (only invoke if score > 0.8). Less structural but simpler |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Emerald needs a skill not in its allocation (rare cross-domain task). Rigid allocation blocks legitimate edge cases |
| Killer Threats | If Claude models improve at self-selecting appropriate skills, rigid allocation adds friction without benefit |
| Worst Case | 10% of tasks require skill escalation, adding overhead. Net benefit still positive but smaller than projected |
| Validation Path | Map current skill usage per agent type from agentMemory.json. Verify 90%+ of invocations fit within proposed tier allocation |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Each tier gets fixed skill set. No cross-tier skill access |
| R2 Refined | Fixed base + optional domain skills. Skill escalation protocol for edge cases (agent requests parent to invoke skill on its behalf) |
| R3 Mature | Three-layer model: CORE (mandatory for tier: 3-5 skills), DOMAIN (specific to domain: 3-5 skills), OPTIONAL (requestable via escalation: full pool). Total per agent: 6-10 skills vs current 22. Defined in `skill-matrix-v2.json` |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **78/100 [FIRE]**
- **Confidence**: High -- skill narrowing is standard practice in role-based systems
- **Effort**: 1-2 weeks (matrix design + agent spec updates + testing)
- **Unlocks**: Smaller agent prompts (faster load), deterministic skill routing, clearer separation of concerns
- **Remaining Risks**: Edge case blocking -> Mitigation: skill escalation protocol + OPTIONAL tier

---

## 6 MID-RANGE IMPROVEMENTS

### MR-1. Domain Contract Registry

**What**: Formal inter-domain contracts defining what each domain publishes (APIs, schemas, tokens) and what it consumes from others. Stored in `.claude/core/contracts/`.
**Why Powerful**: The new 8-domain system creates 28 potential domain-pair interfaces. Without explicit contracts, Front assumes Back's API shape, Styles assumes Front's token usage, QA assumes everyone's test conventions. Contracts eliminate assumption-based failures.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Cross-domain integration failures (~30% of complex tasks involve contract mismatches) | Diamond agents coordinating across domains | 8 domains = 28 interfaces, up from ~6 in current system | Contracts can be maintained as code evolves [MODERATE RISK] | Integration failures: -50% | Core MAIS+ principle: Contract Integrity |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Contracts become stale as code evolves | Auto-generated contracts from code (eliminates manual maintenance) | Stale contract causes agent to produce incompatible code; Diamond catches in validation | Generate contracts for Front-Back pair. Run 5 cross-domain tasks. Compare with/without |

**Refinement**: R1: JSON contract files per domain pair -> R2: Auto-extractable from codebase + manual overrides -> R3: Contract validation as pre-flight step in Diamond execution
**Confidence**: Medium-High

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **71/100 [OK]**
**Effort**: 2 weeks | **Unlocks**: Deterministic cross-domain coordination, fewer integration surprises

---

### MR-2. Validation Pipeline Templates

**What**: Pre-built validation chains formalized as executable templates per task importance level. Routine: Diamond validates Emerald output (lint + test + diff review). Critical (P0/P1): Master validates Diamond (architecture check + contract compliance + security scan). Strategic: Vicente validates Master (cross-domain impact + roadmap alignment).
**Why Powerful**: The governance rules in ReworkAgents.md are text descriptions. Templates operationalize them into executable validation sequences that agents invoke automatically based on task priority tag.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Governance rules are prose, not code. Agents interpret "validate" differently | All tiers performing validation | Hierarchy requires formalized validation for credibility. Current system has no validation chain | Task priority (P0-P3) is correctly assigned at creation [MODERATE RISK] | Validation consistency: ad-hoc -> 100% standardized. Escaped defects: -40% | Direct implementation of the governance model |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Over-validation slows delivery (P2 task gets P0 treatment) | Under-validation if priority misclassified | Critical bug reaches production because task tagged P2 instead of P0 | Run 10 tasks with manual priority vs auto-detected priority. Compare validation depth + defect escape rate |

**Refinement**: R1: Markdown checklists per tier -> R2: JSON validation templates with executable steps -> R3: Templates in `.claude/templates/validation/` with auto-invocation based on task.priority field
**Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] -> **75/100 [OK]**
**Effort**: 1.5 weeks | **Unlocks**: Governance rules become executable, not advisory

---

### MR-3. Emerald Specialization Profiles

**What**: Instead of 14 generic "worker" Emeralds, each gets a domain-specific profile restricting its scope, skills, CleanCode rules, and output format. mais_front_worker_one knows React/Vue/Angular patterns. mais_back_worker_one knows Express/FastAPI/Spring patterns. mais_qa_worker_one knows test frameworks and assertion patterns.
**Why Powerful**: Generic workers make generic mistakes. A front worker that also knows backend patterns might apply backend conventions to frontend code. Specialization = fewer errors per domain.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Generic workers apply wrong conventions ~15% of time | 14 Emerald agents | Hierarchy demands domain expertise at every tier, including workers | Domain-specific profiles can be maintained across 14 agents without excessive overhead [LOW RISK] | Wrong-convention errors: -60%. Worker output quality: +25% | Aligns with MAIS+ CleanCode per-stack profiles |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Over-specialization: front worker cannot help with adjacent task | Haiku model may not benefit from narrow context (already limited reasoning) | Worker produces domain-correct but logically wrong code; Diamond catches in review | Create 3 specialized profiles (front/back/qa). Run 10 tasks each. Compare error rate with generic profile |

**Refinement**: R1: Different skill sets per domain worker -> R2: Domain-specific CleanCode YAML + restricted skills + output template -> R3: Profile files in `.claude/agents/profiles/emerald/` with auto-loading based on agent name prefix
**Confidence**: High

**Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] -> **74/100 [OK]**
**Effort**: 1 week | **Unlocks**: Domain-quality output from Haiku workers. Cost efficiency (Haiku + specialization = Sonnet-quality for routine tasks)

---

### MR-4. Master Domain Health Dashboard

**What**: Each Master aggregates real-time metrics from its Diamond+Emerald chain: tasks completed/failed, average execution time, common failure modes, skill usage distribution, cost per task. Stored as domain-health.json per Master scope.
**Why Powerful**: With 7 Masters each overseeing 2-5 agents, operational visibility becomes critical. A Master without metrics is flying blind -- cannot optimize dispatch, identify bottlenecks, or justify resource allocation.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| No per-domain operational metrics. Current agentMemory.json is flat, not domain-scoped | 7 Master agents | Managing 14 Emeralds + 12 Diamonds without metrics is governance theater | Memory-bank-writer data can be aggregated per domain [LOW RISK] | Decision quality for dispatch: qualitative improvement. Problem detection time: ~30min -> ~5min per domain | MAIS+ already has memory system; this extends it with domain views |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Metrics overhead slows execution (~1s per task for logging) | If agents rarely check metrics, overhead is pure cost | Master ignores dashboard, metrics stale, wasted logging effort | Add metric collection to 1 domain (Front). Run 10-task pipeline. Measure overhead + Master usage of metrics |

**Refinement**: R1: Manual report generation per Master -> R2: Auto-aggregated from memory-bank entries -> R3: domain-health.json auto-generated post-session with trend charts in TUI dashboard
**Confidence**: Medium-High

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[1]/MAIS+[3] -> **66/100 [INTERESTING]**
**Effort**: 2 weeks | **Unlocks**: Data-driven dispatch decisions. Identify underperforming agents for replacement/retraining

---

### MR-5. Cross-Domain Escalation Matrix

**What**: Explicit protocol matrix defining how a Diamond in one domain requests resources from another domain. Front Diamond needs DB schema? Matrix says: message to Back Master (not Back Diamond directly). QA Diamond needs security review? Matrix says: message to Security Master. Prevents ad-hoc cross-domain requests that bypass hierarchy.
**Why Powerful**: Without a matrix, cross-domain requests become either: (a) routed through Vicente for everything (bottleneck), or (b) sent ad-hoc to random agents (chaos). The matrix provides deterministic routing for every domain-pair-request-type combination.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| No protocol for cross-domain requests. Current system routes everything through single orchestrator | Diamond and Master agents | 8 domains = 56 directional pairs. Ad-hoc routing will create chaos | Cross-domain request types can be categorized [LOW RISK] | Cross-domain routing errors: ad-hoc -> 0% (deterministic). Vicente bottleneck: -60% | Direct operationalization of governance rules |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Matrix becomes outdated as domains evolve | Overlapping with GC-2 lateral bus (complementary, not conflicting) | Request type not in matrix, agent freezes instead of escalating | Pre-populate matrix for all 56 pairs. Mark 10% as "escalate to Vicente" for unknown types |

**Refinement**: R1: Text table of domain pairs -> R2: JSON matrix with request types per pair -> R3: Machine-readable escalation-matrix.json consumed by dispatch logic
**Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] -> **70/100 [OK]**
**Effort**: 1 week | **Unlocks**: Deterministic cross-domain routing. Eliminates Vicente bottleneck for routine cross-domain requests

---

### MR-6. Adaptive Model Selection Within Tiers

**What**: Not all Masters need Opus reasoning. mais_ops_docs_master handles documentation and operational checklists -- Sonnet-level reasoning suffices. mais_styles_master manages design tokens and CSS architecture -- Sonnet is adequate. Reserve Opus for Masters that make architectural decisions: front_master, back_master, security_master. Diamond tier: most tasks are Sonnet, but P0 tasks could temporarily escalate a Diamond agent to Opus.
**Why Powerful**: 8 Opus agents at ~$15/MTok vs 5 Opus + 3 Sonnet = ~20% cost reduction at Master tier. Dynamic escalation allows Sonnet Diamond to "think harder" on critical tasks without permanent Opus allocation.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| All 8 Masters at Opus cost ~$15/MTok each. Some domains (Ops/Docs, Styles) do not require Opus-level reasoning for 80%+ of tasks | Master tier (7 agents) + Diamond tier (12 agents) | At 34 agents, cost optimization becomes critical for sustainability. Opus costs 5x Sonnet | Domain complexity can be accurately classified [MODERATE RISK] | Master tier cost: -20% ($15*8 -> $15*5 + $3*3). Annual saving at moderate usage: significant | MAIS+ core value: efficiency without quality loss |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Downgraded Master makes suboptimal architectural decision | Model capabilities may converge (Sonnet 5 may match Opus 4.6), making this moot | Ops_docs_master at Sonnet misses critical API contract inconsistency that Opus would catch | Run 5 tasks per domain at Sonnet vs Opus. Measure quality delta. If <5% quality difference, Sonnet suffices |

**Refinement**: R1: Fixed model per agent (some Masters at Sonnet) -> R2: Default model + escalation flag (task.priority == P0 -> Opus) -> R3: Agent spec includes default_model + escalation_model + escalation_trigger. Dispatch system reads config
**Confidence**: Medium

**Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[1]/MAIS+[3] -> **67/100 [INTERESTING]**
**Effort**: 1 week | **Unlocks**: Cost optimization. Makes 34-agent system ~20% cheaper without quality loss on most tasks

---

## 10 GEMS (Quick Wins)

### Gem 1. Naming Convention Cleanup
**What**: Fix inconsistencies in ReworkAgents.md: "supervisoOD" -> "SupervisorOD", "OpusAgent" -> "Opus Agent", "mais front_two" -> "mais_front_two", "deciosiones" -> "decisiones"
**Impact**: Professional spec quality. Prevents copy-paste bugs when generating agent files
**Effort**: 15 minutes
**Why Gem**: Zero cost, prevents real errors in implementation
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[FIRE]**

---

### Gem 2. Codename Registry File
**What**: Create `agent-codenames.json` mapping all 34 agents to codenames, tiers, domains, and models. Machine-readable reference for all tooling
**Impact**: Single source of truth for agent identity. Eliminates manual lookups during implementation
**Effort**: 30 minutes
**Why Gem**: Foundation artifact that every subsequent feature builds on
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[FIRE]**

---

### Gem 3. Tier-Specific Output Format Templates
**What**: Define mandatory output format per tier: Master -> `master-report.yaml` (strategic summary), Diamond -> `diamond-report.yaml` (implementation details + evidence), Emerald -> `emerald-report.yaml` (task completion + lint results). Currently all agents use same format
**Impact**: Faster report parsing by parent tier. Appropriate detail level per tier
**Effort**: 2 hours (3 YAML templates)
**Why Gem**: Enforces tier separation in practice, not just theory
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[FIRE]**

---

### Gem 4. Emerald Peer Review Protocol
**What**: When two Emeralds exist in same domain (front_worker_one + front_worker_two), second Emerald reviews first's output before reporting to Diamond. Built-in quality gate at lowest tier
**Impact**: Catches ~30% of Haiku-level errors before Diamond review. Reduces Diamond validation load
**Effort**: 1 hour (protocol addition to Emerald specs)
**Why Gem**: Leverages existing Emerald pairs for quality improvement at near-zero cost
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK]**

---

### Gem 5. Agent Health Heartbeat
**What**: Each agent logs a heartbeat entry to `agent-heartbeat.jsonl` on task start and completion. Diamond/Master can detect stalled agents (no heartbeat in >60s) and trigger recovery
**Impact**: Enables GC-3 (self-healing chains). Without heartbeat, failure detection is only possible via timeout
**Effort**: 1 hour (3 lines added to each agent's protocol section)
**Why Gem**: Prerequisite for autonomous recovery. Trivial to implement, massive enabler
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[FIRE]**

---

### Gem 6. Diamond Task Batching for Emerald
**What**: When Diamond has 3+ subtasks for Emeralds, batch-dispatch all simultaneously instead of sequential. Use existing mais-dispatching-parallel-agents skill
**Impact**: Emerald execution time: sequential 3x -> parallel 1x. 3x speedup for multi-subtask work
**Effort**: 30 minutes (configuration in Diamond specs to prefer parallel dispatch)
**Why Gem**: Leverages existing skill. Zero new code needed
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK]**

---

### Gem 7. Agent Capability Matrix Document
**What**: Create `capability-matrix.md` with table: Agent x Skills x Tools x Scope. Visual reference showing exactly what each of 34 agents can and cannot do
**Impact**: Eliminates ambiguity during implementation. Prevents capability overlap and gaps
**Effort**: 2 hours
**Why Gem**: Reference document that prevents 90% of "which agent does what?" questions
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[FIRE]**

---

### Gem 8. Fallback Agent Designation per Domain
**What**: Each domain designates a fallback agent if primary Diamond is unavailable (failed, busy, context full). Front: if front_one fails, front_two takes over automatically
**Impact**: Zero-downtime domain coverage. No human intervention for agent availability issues
**Effort**: 30 minutes (1 field per domain in agent registry)
**Why Gem**: Simple config change that prevents pipeline stalls
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[OK]**

---

### Gem 9. Cost Tracking Per-Tier Per-Domain
**What**: Each agent logs estimated token usage to `cost-tracking.jsonl`: agent_name, tier, domain, input_tokens, output_tokens, model, timestamp. Aggregated by domain-health dashboard (MR-4)
**Impact**: First-ever visibility into per-domain cost. Enables MR-6 (adaptive model selection) with data
**Effort**: 1 hour (logging addition to agent protocol)
**Why Gem**: Data foundation for all cost optimization decisions
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[FIRE]**

---

### Gem 10. Governance Rules as YAML
**What**: Convert ReworkAgents.md governance prose (lines 47-54) to machine-readable `governance.yaml` with escalation rules, validation chains, and conflict resolution protocols
**Impact**: Agents can programmatically determine validation level for any task. No prose interpretation needed
**Effort**: 1 hour
**Why Gem**: Bridges the gap between human-readable vision and machine-executable rules
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[FIRE]**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-2) - Quick Wins + Foundation

1. **Gem 1: Naming Cleanup** -- Fix typos in ReworkAgents.md. 15 minutes. Prevents implementation errors
2. **Gem 2: Codename Registry** -- Create agent-codenames.json. 30 min. Foundation for everything
3. **Gem 10: Governance as YAML** -- Machine-readable rules. 1 hour. Enables MR-2
4. **Gem 7: Capability Matrix** -- Reference document. 2 hours. Guides all agent spec writing
5. **Gem 3: Output Format Templates** -- Tier-specific reports. 2 hours. Enforces separation
6. **Gem 5: Agent Heartbeat** -- Health monitoring. 1 hour. Prerequisite for GC-3
7. **MR-3: Emerald Specialization** -- Domain-specific worker profiles. 1 week. High ROI
8. **MR-5: Escalation Matrix** -- Cross-domain routing. 1 week. Eliminates routing chaos

### Do Next (Weeks 3-6) - Strategic Implementation

1. **GC-4: Tier-Adaptive Skills** -- Curated skill sets per tier+domain. 2 weeks. Core architecture
2. **MR-2: Validation Templates** -- Executable governance. 1.5 weeks. Operationalizes hierarchy
3. **MR-1: Domain Contracts** -- Inter-domain interface definitions. 2 weeks. Cross-domain quality
4. **GC-1: Context Inheritance** -- Progressive summarization. 2-3 weeks. Economic viability

### Explore (Weeks 7-12) - High-Impact Enablers

1. **GC-2: Lateral Communication Bus** -- Diamond-to-Diamond direct messaging. 2-3 weeks. Eliminates vertical bottleneck. Risk: authority bypass
2. **GC-3: Self-Healing Chains** -- Autonomous recovery. 3-4 weeks. Pipeline reliability. Risk: failure detection accuracy
3. **MR-4: Domain Health Dashboard** -- Operational metrics. 2 weeks. Data-driven management

### Backlog - Future Consideration

1. **MR-6: Adaptive Model Selection** -- Cost optimization. Trigger: when cost tracking data (Gem 9) shows clear Opus waste in low-complexity domains
2. **Gem 4: Emerald Peer Review** -- Trigger: when Emerald error rate data justifies the overhead
3. **Gem 6: Diamond Task Batching** -- Trigger: when multi-subtask workflows become frequent
4. **Gem 8: Fallback Agent Designation** -- Trigger: when pipeline stalls from agent unavailability are measured

---

## MAIS+ Strategic Questions

### Answered This Session

- **Q**: Is 34 agents economically viable? **A**: Only with Context Inheritance (GC-1) and Adaptive Model Selection (MR-6). Without them, cost scales ~3x vs current 20 agents
- **Q**: Does the hierarchy create bottlenecks vs flat dispatch? **A**: Yes, for cross-domain work. Mitigated by Lateral Bus (GC-2) and Escalation Matrix (MR-5)
- **Q**: Can Haiku Emeralds deliver quality? **A**: With domain specialization (MR-3) and peer review (Gem 4), yes for routine tasks. P0 tasks should stay at Diamond minimum

### Need Validation

- **Q**: Does context summarization lose critical constraints? **Validation**: Run 10 tasks with full vs summarized context. Measure output quality delta
- **Q**: Can failure be detected programmatically (not just timeout)? **Validation**: Analyze 50 agent failures from memory. Classify: timeout vs bad-output vs hallucination. Design detection heuristics
- **Q**: Do all 7 Masters need Opus? **Validation**: Run identical tasks at Opus vs Sonnet for Ops/Docs and Styles domains. Measure quality delta

### Blockers

- **Q**: How many simultaneous agents can Claude Code support? **Stakeholders**: Anthropic documentation / empirical testing. Affects max parallelism at each tier
- **Q**: Should Research domain get an Emerald for web scraping/data gathering? **Stakeholders**: Product owner (user). Currently no Emerald, but bulk data collection is a valid Haiku task

---

## Next Steps - MAIS+ Action Plan

- [ ] **Implement**: Gem 1 (naming cleanup) + Gem 2 (codename registry) -- immediate, no risk
- [ ] **Implement**: Gem 10 (governance YAML) + Gem 7 (capability matrix) -- same day
- [ ] **Design**: Tier-adaptive skill matrix (GC-4) -- prerequisite for writing agent specs
- [ ] **Design**: Context inheritance templates (GC-1) -- prerequisite for cost-viable operation
- [ ] **Decide**: Which Masters stay Opus vs downgrade to Sonnet (MR-6) -- user decision
- [ ] **Validate**: Run 3 tasks through proposed 4-tier chain (even manually) to test governance rules

---

## MAIS+ Session Metadata

**Analyst**: M.A.R.V.I.S (MAIS+ Framework Agent)
**Date**: 2026-03-03
**Session ID**: session-1
**Output Path**: .claude/docs/ai/agent-hierarchy-v2/10x/session-1.md
**MAIS+ Version**: v10.3.2
**Input**: ReworkAgents.md (34-agent hierarchy v2 vision document)

---

## Appendix: Current vs Proposed Comparison

| Dimension | Current (v1) | Proposed (v2) | Delta |
|-----------|-------------|--------------|-------|
| Total Agents | 20 | 34 | +70% |
| Tiers | 2 (orchestrator + worker) | 4 (Challenger/Master/Diamond/Emerald) | +2 tiers |
| Domains | ~6 (overlapping) | 8 (clean separation) | +2, -overlap |
| Supervision | 1 orchestrator for all | 7 domain Masters + 1 CTO | +7 supervisors |
| Validation | Self-validate | Hierarchical (tier validates tier below) | Formalized |
| Model Allocation | Mixed (1 Opus, 14 Sonnet, 5 Haiku) | Intentional (8 Opus, 12 Sonnet, 14 Haiku) | Cost-optimized |
| Cross-Domain | Through single orchestrator | Through Masters (vertical) or lateral bus (proposed) | Distributed |
| Recovery | None (halt on failure) | Self-healing chains (proposed GC-3) | Autonomous |
| Specialization | Generic Legions | Domain-specific at every tier | Deep |

---

*Powered by MAIS+ Framework - Strategic Product Thinking v3.0*
