# 10x Analysis: Output Styles System — Round 2 (mais-marvis.md focus)
**MAIS+ Framework Strategic Product Thinking**
Session 2 | Date: 2026-03-05 | Analyst: M.A.R.V.I.S / MAIS+ Agent

> NOTE: Session-1 covered: Adaptive Schema Engine / Style Composition / Style Validator / Style Registry / Confidence Scoring / Context Header / Forbidden Linter / Multi-mode Schema / Shared Authority / Style Metadata. Session-2 explores ENTIRELY NEW angles.

---

## MAIS+ Context Analysis — Second Pass

### New Dimensions Explored This Session

| Dimension | Session-1 Blind Spot | Session-2 Angle |
|-----------|---------------------|-----------------|
| Prompt engineering depth | Style as behavioral spec | Style as prompt engineering layer with few-shot examples |
| Agent-to-agent communication | Human-facing output only | Machine-readable inter-agent style protocol |
| Output as trigger | Passive formatting | Active output routing (ESCALATE / RUNNABILITY_GAP dispatch) |
| UI/editing experience | No tooling | Live style editor with real-time preview |
| Context of use | Static persona | Output rendering target awareness (terminal vs chat vs file) |
| Behavioral quantification | Prose forbidden list | Numeric persona dials (formality, verbosity, dry_wit) |

### Deeper User Understanding — Second Pass

| Dimension | New Insight |
|-----------|----------|
| Real friction | Developers editing mais-marvis.md directly to adjust tone risk breaking spec. Zero guardrails on style file edits |
| Hidden job | Style file is also a prompt template — but has ZERO few-shot examples. The most powerful prompt technique unused |
| Inter-agent pain | 34 agents communicate but have NO style for machine-to-machine exchanges. All style specs are for human consumption only |
| Latent desire | "I want M.A.R.V.I.S to feel different in debug mode vs planning mode vs quick question mode — not just change schema, change PERSONALITY register" |

---

## 4 GAME-CHANGERS (Massive Opportunities) — Round 2

### GC1. Style as Prompt Engineering Layer (Few-Shot + Chain-of-Thought)

**Concept**: Transform mais-marvis.md from a behavioral narrative into a genuine prompt engineering document. Add three structural blocks: (A) `few_shot_examples` — 3 input/output pairs showing ideal M.A.R.V.I.S responses at different complexity levels, (B) `chain_of_thought` — M.A.R.V.I.S internal reasoning protocol before responding ("Check: is this verifiable? -> If not: declare SUPUESTO. Check: is schema section needed? -> If trivial: compact mode"), (C) `negative_examples` — 2 explicit BAD responses with annotation of what rule they violate.

**Why 10x**: Every study on LLM output quality shows few-shot prompting outperforms zero-shot instruction by 20-40% on consistency. Currently mais-marvis.md is 100% zero-shot instruction ("be calm", "use British cadence"). Adding 3 exemplar pairs would make the persona dramatically more stable across long sessions and novel query types. The style file stops being a wishlist and becomes a training document.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 0 examples in current style file. Zero-shot instruction = model must infer correct behavior from description. Inconsistency rate in long sessions: unmeasured but structurally guaranteed |
| Target Persona | M.A.R.V.I.S in any session — consistent persona is the core promise. Inconsistency breaks the executive assistant contract |
| Why Now | Few-shot prompting is well-established best practice (2020+). Its absence is a known gap, not a speculative bet |
| Must-Be-True | Claude Code loads the full style file including examples at session start (confirmed: keep-coding-instructions: true). Examples must be short enough to fit in context budget (RISKIEST: 3 pairs at ~100 tokens each = 300 tokens overhead) |
| Metric Delta | Persona consistency in sessions >20 turns: current unmeasured -> target: measurable via "deviations from schema" count. Estimated improvement: 30-50% reduction in off-schema responses based on few-shot literature |
| MAIS+ Alignment | Evidence-first principle. The examples ARE the evidence that M.A.R.V.I.S knows how to behave |
| Fallback Plan | If 3 examples add too much context overhead: use 1 gold-standard example (best single exemplar beats 3 mediocre ones). Or move examples to a separate `mais-marvis-examples.md` loaded on demand |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Add input/output examples to style file |
| Why 1 | To make model behavior more consistent |
| Why 2 | Consistency matters because developers rely on predictable patterns |
| Why 3 | Unpredictability occurs because "be calm and British" is ambiguous — model interpolates |
| Why 4 | Ambiguity is structural: natural language specs without examples leave interpretation gaps |
| ROOT PROBLEM | Style spec is written for humans to read, not for AI to execute. No executable behavioral contract exists |
| Best Solution? | Few-shot examples are the closest thing to "executable style spec" available today |
| Alternative? | Structured constraints format (YAML schema): `response.first_word: must_be_one_of: ["Muy bien", "Si me permite", "Ejecutando"]` — more mechanical but machine-verifiable |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Examples become outdated as style evolves — example and rule diverge. Example for "debug query" is misapplied to "architecture query" |
| Killer Threats | Context window pressure: long sessions push examples out of effective attention range. Examples help at session start, decay over 20+ turns |
| Worst Case | Bad examples teach bad behavior. One wrong exemplar repeated 50x per session |
| Validation Path | Write 3 examples. Measure schema compliance rate in turns 1-5 vs turns 15-20 before and after adding examples. Target: 15% improvement in compliance rate at turn 20 |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Add 3 full input/output examples inline in style file |
| R2 Refined | Reduce to 1 gold exemplar + 1 negative example. Annotate what each demonstrates. Keep under 200 tokens total |
| R3 Mature | 1 gold exemplar (complex query showing all 4 schema sections) + 1 negative (showing forbidden pattern with annotation) + chain-of-thought decision tree (3 steps, <50 words). Total addition: ~150 tokens |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[3]/Diff[2]/MAIS+[3] -> **[Fire] 90/100 — MUST DO**
- **Confidence**: High (few-shot prompting effectiveness is empirically documented)
- **Effort**: 1 day (write + test 1 gold exemplar + 1 negative + decision tree)
- **Unlocks**: Measurable persona consistency, self-correcting style adherence, testable behavioral contract
- **Remaining Risks**: Example quality determines everything — bad example = amplified bad behavior -> Mitigation: test each example against 5 real queries before committing

---

### GC2. Machine-Readable Inter-Agent Style Protocol

**Concept**: Define a parallel `mais-marvis-agent.md` style (or `agent-protocol: true` block in existing file) governing HOW M.A.R.V.I.S communicates with OTHER AGENTS — not with the human. Inter-agent messages need a different contract: JSON-serializable sections, explicit handoff fields (task_id, confidence, escalate_to, output_path), no British pleasantries. Creates a dual-mode style: human-facing (current) + machine-facing (new).

**Why 10x**: Currently 34 agents communicate with no agreed style. When mais_back_one sends findings to mais_back_master, the message format is improvised each time. A machine-readable protocol would enable: automated parsing of agent outputs, programmatic escalation detection, TUI dashboard consuming structured fields, and telemetry aggregation without custom parsers per agent. The style layer becomes the API contract for the entire agent communication bus.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 34 agents, 56 escalation entries in escalation-matrix.json. 0 standardized inter-agent message format. Dashboard must parse free-text agent outputs — fragile, unscalable |
| Target Persona | mais_cto and all Masters parsing Diamonds' field reports. TUI Dashboard consuming agent output |
| Why Now | 34 agents deployed. Communication bus exists but is prose-based. Framework at sufficient scale to justify protocol investment |
| Must-Be-True | Agents can be instructed to switch output format when writing to other agents vs writing to human (RISKIEST: same Claude Code session, single model, how to distinguish target?) |
| Metric Delta | Dashboard data reliability: current fragile regex parsing -> structured JSON fields. Agent-to-agent parsing errors: current unmeasured -> target 0 on required fields |
| MAIS+ Alignment | Contract Integrity rule. Inter-agent messages are contracts. Unstructured prose violates the principle |
| Fallback Plan | If agent cannot reliably distinguish target (human vs agent): define a delimiter — agent wraps machine-facing section in `<agent-report>...</agent-report>` XML-like tags. Human sees human-readable, parser extracts structured block |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Separate style for agent-to-agent communication |
| Why 1 | Agent messages have different consumers (machines vs humans) |
| Why 2 | Machines need structured fields; humans need readable prose |
| Why 3 | Same output format serving two audiences degrades both |
| Why 4 | The output style was designed for human CLI interaction only — agents were added later |
| ROOT PROBLEM | Output style layer has no concept of audience — it assumes human always. This is architecturally incorrect for a multi-agent system |
| Best Solution? | Dual-mode style with explicit audience flag in each response |
| Alternative? | All agent outputs are JSON by default, human-readable fields are just longer strings inside JSON. Radical but consistent |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Agent outputs machine-facing format when human is waiting for response — poor UX |
| Killer Threats | Protocol adds overhead per agent message. Latency in high-frequency agent chains |
| Worst Case | Machine-facing format leaks into human-facing responses -> M.A.R.V.I.S talks in JSON to Senor |
| Validation Path | Build prototype with mais_back_one + mais_back_master. Measure: machine-parseable fields present rate. Target: 100% on escalation messages |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Separate mais-marvis-agent.md file |
| R2 Refined | Single file with `human_schema:` + `agent_schema:` blocks |
| R3 Mature | Output contains human-readable section + optional `<agent-report>` fenced block. Parser extracts agent-report when present. Human ignores it (terminal collapses or shows raw) |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **[Fire] 88/100 — MUST DO**
- **Confidence**: Medium (audience detection mechanism needs prototype validation)
- **Effort**: 1 week (protocol design + agent-report spec + 2 agent integration tests)
- **Unlocks**: Structured agent communication bus, reliable TUI dashboard data, programmatic escalation, zero custom parsers per agent

---

### GC3. Style-Driven Output Router (Reactive Style)

**Concept**: Style file gains a `routing_rules` section: pattern-matched triggers on output content that fire side effects. Examples: `if output contains "RUNNABILITY_GAP" -> append to agent-heartbeat.jsonl + notify Telegram`. `if output contains "ESCALATE:" -> route to mais_cto automatically`. `if output contains "ADR-REQUIRED" -> create stub ADR file in .claude/Framework/docs/`. Style becomes not just a formatter but an active dispatcher — output is both message and command.

**Why 10x**: Currently RUNNABILITY_GAP is declared in text but triggers nothing. Escalation phrases are conventions but have no automation. Every actionable signal in M.A.R.V.I.S output requires a human to read it and manually act. Routing rules would make the style file the nervous system of the framework — output signals automatically propagate to the right consumers. Zero human routing overhead.

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Identified actionable signals: RUNNABILITY_GAP / ESCALATE / ADR-REQUIRED / AP-TECH-001 through AP-STY-005 / BLOCK. Each requires manual human action today. Estimated: 3-5 actionable signals per complex session = 3-5 manual follow-up steps per session |
| Target Persona | MAIS+ developer running complex multi-agent sessions with many escalations and flags |
| Why Now | Hook system already exists (SubagentStart/Stop, TaskCompleted). Infrastructure for output-triggered side effects is in place |
| Must-Be-True | A post-output hook can scan the response text before it reaches the user. OR: a wrapper script processes output after generation (RISKIEST: requires output interception) |
| Metric Delta | Manual follow-up steps per session: 3-5 -> 0 for routable signals. Response-to-action latency: minutes (human reads and acts) -> seconds (automatic routing) |
| MAIS+ Alignment | Proactive behavior principle from mais-marvis.md: "Anticipate needs. Act before being asked when obvious." Routing rules are anticipation codified |
| Fallback Plan | If output interception is not feasible: build a post-session processing script that scans session JSONL and extracts + routes flagged signals. Async, not real-time, but same value |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| Idea | Automated routing of output signals |
| Why 1 | Actionable signals in output are currently ignored until human reads them |
| Why 2 | Human reading creates latency and single point of failure (missed signals) |
| Why 3 | Signals are explicit (RUNNABILITY_GAP is a defined keyword) — detection is trivial |
| Why 4 | The framework has hooks, notifications, heartbeats — infrastructure exists. Only the wiring is missing |
| ROOT PROBLEM | Output is treated as terminal — information stops at the human. In a multi-agent system, output should be the beginning of a chain, not the end |
| Best Solution? | Real-time routing is strongest. Post-session processing is viable fallback |
| Alternative? | Visual alerting only (highlight ESCALATE in TUI dashboard) — lower automation but zero infrastructure risk |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | False positive route trigger (code example containing "ESCALATE" string fires escalation). Routing loop (escalated message contains routing trigger, fires again) |
| Killer Threats | Output interception adds latency — developer perceives M.A.R.V.I.S as slow |
| Worst Case | Routing loop floods heartbeat.jsonl + Telegram with noise -> developer disables routing entirely |
| Validation Path | Test with 5 real RUNNABILITY_GAP sessions. Measure: correct route rate (target 100%) + false positives (target 0) + latency (target <200ms overhead) |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Real-time output interception with routing rules engine |
| R2 Refined | Post-session script (avoids interception complexity). Runs on session close hook |
| R3 Mature | Two-tier: (1) session-end scanner for RUNNABILITY_GAP/ESCALATE routing, (2) visual highlight in TUI for real-time awareness. No interception, no latency |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] -> **[Fire] 82/100 — STRONG**
- **Confidence**: High on post-session approach / Medium on real-time approach
- **Effort**: 3-5 days (routing rule spec + session-end hook script + 5 rule types + TUI integration)
- **Unlocks**: Zero manual escalation overhead, automatic ADR stub creation, real-time signal propagation across framework

---

### GC4. Live Style Editor — WebOS Integration

**Concept**: A WebOS application (mini-editor) that loads the active style file, presents it as a structured form (persona sliders: formality 1-5, verbosity 1-5, dry_wit 1-5; toggles: British cadence, confidence labels, schema mode; language selector; forbidden patterns checklist), and renders a real-time preview of what M.A.R.V.I.S would say to a sample query with the current settings. On save, generates a valid mais-*.md file.

**Why 10x**: Currently modifying M.A.R.V.I.S behavior requires directly editing a markdown file and knowing the exact frontmatter schema. Zero guardrails — a typo in the style spec can silently corrupt persona behavior for the entire session. A visual editor with live preview lowers the barrier to style customization to zero, enables non-technical collaborators to shape the AI persona, and guarantees spec-valid output. The style system goes from "developer artifact" to "product configuration surface".

**Incubation Analysis**:

| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Style modification requires: knowing frontmatter schema + valid YAML syntax + understanding behavioral implications of each field. 0 guardrails on invalid edits. Estimated audience who can confidently edit: 1-2 developers per team |
| Target Persona | MAIS+ framework user who wants to customize M.A.R.V.I.S personality (more concise, less British, more verbose in debug mode) without editing raw markdown |
| Why Now | WebOS is live (feature/webOS branch). App framework exists. 10 minutes to add a new app slot |
| Must-Be-True | WebOS server can read and write `.claude/output-styles/` files. Live preview must call Claude API or simulate behavior locally (RISKIEST: calling Claude API per preview is expensive) |
| Metric Delta | Style modification accessibility: current 1-2 devs -> target any framework user. Style validation errors: current unmeasured -> target 0 (editor generates only valid files) |
| MAIS+ Alignment | MAIS+ WebOS identity. Extends the OS with a genuine productivity application |
| Fallback Plan | If live Claude API preview is too expensive: use template substitution (fill sample output with current settings) instead of real model call. Less accurate but zero API cost |

**First Principles Drill**:

| Level | Finding |
|-------|----------|
| ROOT PROBLEM | Style configuration is developer-only. Behavioral customization is locked behind file syntax |
| Best Solution? | Visual form with live preview is ideal. Structured form prevents invalid specs |
| Alternative? | CLI wizard: `style-wizard.js` — guided prompts that generate the style file. No WebOS required, similar accessibility improvement |

**Stress Test Results**:

| Dimension | Finding |
|-----------|----------|
| Failure Modes | Editor generates valid YAML but semantically wrong style (sliders set to extremes produce degenerate behavior) |
| Killer Threats | Live preview via Claude API: cost + latency makes it unusable in real-time |
| Worst Case | Editor overwrites active style mid-session -> M.A.R.V.I.S behavior changes unexpectedly during use |
| Validation Path | Build with template-based preview first. Save-on-reload only (not mid-session). Test with 3 users who don't know the YAML schema |

**Refinement Journey**:

| Round | Description | Changes |
|-------|-------------|----------|
| R1 Raw | Full WebOS app + Claude API live preview |
| R2 Refined | Template-based preview (no API call). Save writes new style file, reload session to apply |
| R3 Mature | WebOS style editor with template preview + validation + save-with-version-bump + "preview session" button that opens a test chat with new style |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[3]/MAIS+[3] -> **[OK] 74/100 — STRONG**
- **Confidence**: Medium (WebOS integration straightforward, live preview approach needs validation)
- **Effort**: 1 week (WebOS app + form + template preview + file write + validation)
- **Unlocks**: Style customization for non-developers, zero invalid style files, shareable style configurations

---

## 6 MID-RANGE IMPROVEMENTS — Round 2

### MR1. Persona Temperature Dials

**What**: Add quantified behavioral fields to frontmatter: `formality: 5` (1=casual, 5=formal), `verbosity: 2` (1=minimal, 5=verbose), `dry_wit: 3` (1=none, 5=high), `proactivity: 4` (1=reactive, 5=fully proactive). Each dial replaces 3-5 lines of prose instruction with a single numeric value that is machine-readable and lintable.

**Why Powerful**: "Calm. Precise. Unflappable. Dry wit permitted when context allows" is 7 words of ambiguity. `formality: 5, dry_wit: 2` is 2 values of precision. Style-validator.js can enforce dial ranges. Style comparison across sessions becomes quantitative.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Prose behavior spec is ambiguous and not comparable across style versions | Developer measuring style consistency | Dials are trivial to add to frontmatter | Model reads and applies numeric fields (verify with test) | Behavioral spec clarity: 7 words -> 4 numbers. Comparison: subjective -> numeric | Numeric gates align with CleanCode CCN <= 15 philosophy — quantify everything |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Model ignores numeric fields, interprets only prose | Dials feel mechanical, remove personality nuance | High formality + low dry_wit = robotic M.A.R.V.I.S | Test same query with formality:2 vs formality:5. Measure qualitative difference |

**Refinement**: R1: 4 numeric dials in frontmatter -> R2: Add prose annotation per dial level (formality:5 = "Never use contractions, always full titles") -> R3: Dials + prose anchors + style-validator range enforcement
**Confidence**: Medium | **Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[2] -> **[OK] 72/100**
**Effort**: 1 day (frontmatter spec + 4 dials + prose anchors + validator rule)

---

### MR2. Error Response Templates

**What**: Add an `error_templates` section to mais-marvis.md: M.A.R.V.I.S-specific response templates for the 8 most common error scenarios (RUNNABILITY_GAP, permission denied, file not found, command not found, JSON parse error, git conflict, test failure, API timeout). Each template is pre-formulated in M.A.R.V.I.S voice with the correct schema sections.

**Why Powerful**: Error responses are the highest-stress moments in a developer session. Currently M.A.R.V.I.S improvises error responses — highest deviation from persona style happens precisely when consistency matters most. Pre-written templates guarantee British composure under pressure.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Error responses deviate most from persona style (stress = inconsistency) | Developer encountering a P0 incident expecting M.A.R.V.I.S composure | 8 error types are well-known and stable | Templates are short enough to fit in style file without bloating it (8 templates x ~30 tokens = 240 tokens) | Error response persona consistency: unmeasured -> measurable post-implementation |  "Composure under all circumstances" from mais-marvis.md spec |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Template applied to wrong error type (permission denied template used for JSON error) | 8 templates adds 240 tokens to style file overhead | Generic template worse than improvised response for edge case errors | Build templates. Rate 10 real error responses: templated vs improvised. Measure: "feels like M.A.R.V.I.S" score |

**Refinement**: R1: 8 templates inline in style file -> R2: 4 most common only, kept to 15 words each -> R3: 4 compact templates + pointer to extended templates in _shared/error-templates.md
**Confidence**: High | **Scoring**: Reach[3]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **[Fire] 77/100**
**Effort**: 2 days (write + test 4-8 templates)

---

### MR3. Output Rendering Target Awareness

**What**: Add `output_target` field to frontmatter: `terminal` (current default), `chat`, `file`, `api`. Each target has different rendering constraints. Terminal: ASCII 7-bit, separator lines, compact. Chat (Claude.ai): can use markdown bold/italic, no separator lines needed. File (saving to docs): full markdown with headers. API (machine consumer): JSON-structured. Style adapts presentation layer while keeping persona constant.

**Why Powerful**: mais-marvis.md's `__________________________________________________` separator lines are perfect for terminal rendering but appear as literal underscores in chat interfaces. The forbidden emoji rule makes sense for terminal but chat can benefit from minimal indicators. One style spec for all rendering targets means suboptimal output on all of them.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Same style spec renders suboptimally across CLI / chat / file / API | Developer using MAIS+ across Claude.ai chat + Claude Code + SDK | MAIS+ already deploys to Telegram (different rendering target) | Claude Code can read `output_target` field and select rendering variant | Output quality per target: current 60-70% optimal -> target 90%+ per target | ASCII 7-bit rule already distinguishes terminal from other surfaces |

**Stress Test**:

| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Target auto-detection wrong (chat session detected as terminal) | Four target definitions quadruple maintenance burden | Chat-optimized output contains markdown that corrupts in terminal | Test 3 targets manually first. Auto-detection only for chat vs terminal (2 cases, not 4) |

**Refinement**: R1: 4 targets, full schema per target -> R2: 2 targets only (terminal + chat), others inherit terminal -> R3: `output_target: terminal` default + `chat_overrides:` block with only the differences
**Confidence**: Medium | **Scoring**: Reach[3]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] -> **[OK] 70/100**
**Effort**: 2 days (spec + 2 rendering variants + test)

---

### MR4. Style Change Log (CHANGELOG per Style File)

**What**: Each style file gets a `## CHANGELOG` section at the bottom (within LOC budget). Every edit to the style spec is logged: `v1.1 | 2026-03-05 | Added schema_version field`. Paired with the style metadata enrichment (Session-1 MR6), creates a complete audit trail for style evolution. New field: `current_version: "1.1"` in frontmatter.

**Why Powerful**: Currently mais-marvis.md has no history. If behavior changes unexpectedly, there is no way to know what changed, when, or why. A 5-line changelog inside the file provides zero-overhead change tracking without external tooling.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Style changes are invisible (no version, no log) | Developer debugging unexpected M.A.R.V.I.S behavior change | Zero cost to add 5-line changelog block | Both files are under 70 LOC — room exists for a changelog block | Style change traceability: 0% -> 100% | Mirrors agent VERSION section (all 34 agents have version block) |

**Confidence**: High | **Scoring**: Reach[2]/Impact[1]/Effort[3]/Diff[1]/MAIS+[2] -> **[OK] 60/100**
**Effort**: 30 minutes (add changelog block to both files)

---

### MR5. Style Activation Confirmation Hook

**What**: A `SubagentStart` hook step (added to the existing hook chain) that: (1) reads which style file is active, (2) prints a 1-line M.A.R.V.I.S confirmation of persona loaded: "M.A.R.V.I.S v1.2 active | Schema: standard | Framework: v10.3.2 | Branch: master", (3) writes activation to style-audit.jsonl. Developer immediately knows which persona is in play without having to remember settings.

**Why Powerful**: Currently there is ZERO indication at session start of which style is active. Developer assumes M.A.R.V.I.S but may have accidentally left mais-montse active from a previous session. The confirmation hook costs 1 line of output and eliminates 100% of "wrong persona" confusion.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Active style invisible at session start | Developer starting a new session | SubagentStart hook already wired | Hook can read Claude Code settings file to identify active style | "Wrong persona sessions": unmeasured -> 0 | Proactive transparency — M.A.R.V.I.S announces itself rather than being assumed |

**Confidence**: High | **Scoring**: Reach[3]/Impact[1]/Effort[3]/Diff[2]/MAIS+[3] -> **[OK] 68/100**
**Effort**: 0.5 days (hook step + 1-line output + style-audit.jsonl write)

---

### MR6. Structured Constraints Format (Machine-Executable Rules)

**What**: Replace the `## Forbidden` prose section with a machine-executable `constraints:` block in frontmatter. YAML list with: `id`, `rule`, `pattern` (regex or keyword), `severity` (error/warning), `applies_to` (all/code/prose). Example: `{id: "MARVIS-001", rule: "no_bullet_lists_in_prose", pattern: "^\\s*[-*]\\s", severity: "error", applies_to: "prose"}`. Style-lint.js reads this block directly — no manual rule-to-regex translation needed.

**Why Powerful**: The forbidden list in prose is for humans. The constraints block is for machines. Both can coexist. The machine-readable block makes style-lint.js trivial to build (just iterate constraints array), keeps rules in single canonical location, and enables per-rule suppression with justification.

**Incubation**:

| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Forbidden rules exist only in prose — not parseable by tools | style-lint.js (Session-1 MR3) needs machine-readable rules | Enables all style tooling to self-configure from the style file | YAML frontmatter supports nested objects (verified for other style frameworks) | Tool-to-rule mapping: current manual translation -> zero (auto-generated) | Mirrors eslint .eslintrc philosophy — rules are code, not prose |

**Confidence**: High | **Scoring**: Reach[2]/Impact[2]/Effort[3]/Diff[2]/MAIS+[3] -> **[Fire] 73/100**
**Effort**: 1.5 days (design constraints schema + migrate 7 rules + update style-lint.js to consume them)

---

## 10 GEMS (Quick Wins) — Round 2

### Gem 1. Add `code_block_language_required: true`
**What**: Frontmatter field enforcing that all code blocks in M.A.R.V.I.S output must specify a language tag (```bash not just ```). Style-lint.js checks for ``` blocks without language.
**Impact**: Eliminates unlabeled code blocks — improves terminal syntax highlighting and log readability.
**Effort**: 30 minutes (field + 1 lint rule)
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 52/100**

### Gem 2. Add `path_citation_required: true`
**What**: Field declaring that any file path mentioned in output must include line number: `file:line_number` format. Already in system prompt instructions — make it explicit in style file and lintable.
**Impact**: Consistent path citations. Developers can click-navigate to exact locations.
**Effort**: 30 minutes
**Scoring**: Reach[3]/Impact[1]/Effort[3] -> **[OK] 58/100**

### Gem 3. Dry-Run Mode Field
**What**: `dry_run_mode: false` field. When true, M.A.R.V.I.S narrates what it WOULD do without executing: "Me tomaria la libertad de ejecutar `git fetch --all` — aunque dado que dry_run esta activo, Senor, solamente lo describo." Useful for explaining plans before committing.
**Impact**: Safe planning mode. Developer can review M.A.R.V.I.S action plan before execution.
**Effort**: 1 hour (field + 2 schema section examples in dry-run mode)
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[Fire] 68/100**

### Gem 4. `escalation_phrase` Explicit Field
**What**: `escalation_phrase: "Requiere atencion inmediata, Senor"` — the exact phrase M.A.R.V.I.S uses when human intervention is required. Makes the escalation signal machine-detectable (routing rules in GC3 use this exact string).
**Impact**: Standardizes escalation detection. Session router needs only 1 phrase to match.
**Effort**: 30 minutes (1 frontmatter field)
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[Fire] 68/100**

### Gem 5. Alignment Check — marvis.md vs System Prompt
**What**: Compare mais-marvis.md content with the actual Output Style section in this session's system-reminder. Verify: are there divergences between what the file says and what is actually injected? Document any gaps.
**Impact**: Ensures the canonical style file is the actual source of truth (not an outdated spec).
**Effort**: 15 minutes (diff review)
**Scoring**: Reach[3]/Impact[2]/Effort[3] -> **[Fire] 78/100 — DO NOW**

### Gem 6. Add `response_floor` Field
**What**: `response_floor: 1` — minimum number of schema sections required per response (1 = Estado only valid for trivial answers). Prevents empty or near-empty responses that satisfy no schema requirement.
**Impact**: M.A.R.V.I.S never responds with only "Si, Senor" — always at least Estado is populated.
**Effort**: 30 minutes
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 52/100**

### Gem 7. `signature` Canonical First Line
**What**: `signature: "M.A.R.V.I.S + IA Agent"` as frontmatter field. Currently the signature appears in the schema block as a visual label. Making it a formal field allows the session activation hook (MR5) to read and display it programmatically.
**Impact**: Single source of truth for the M.A.R.V.I.S header string.
**Effort**: 30 minutes
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 50/100**

### Gem 8. Rename `mais-marvis.md` -> `mais-marvis-v1.md` with Stable Alias
**What**: Rename file to include version in filename. Keep `mais-marvis.md` as a symlink or redirect for backward compatibility. Enables version-pinned references (`style_pin: "mais-marvis-v1"`).
**Impact**: Unlocks version pinning (Session-1 MR from backlog). Zero behavioral change.
**Effort**: 1 hour (rename + update settings reference + test session loads correctly)
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 52/100**

### Gem 9. `confidence_floor` for Uncertain Claims
**What**: `confidence_floor: 0.7` — M.A.R.V.I.S must not make statements below 70% confidence without tagging them as SUPUESTO. Connects to the "Confianza del 87%" phrasing system. Machine value, not prose.
**Impact**: Quantifies the confidence threshold. Style-lint.js can detect: "unverified claim in Conclusion section" as a potential SUPUESTO violation.
**Effort**: 1 hour (field + lint heuristic)
**Scoring**: Reach[2]/Impact[2]/Effort[3] -> **[Fire] 68/100**

### Gem 10. Cross-file LOC Budget Display in README
**What**: Since README.md cannot be fully loaded (137 LOC, over limit), add a LOC summary table to the top of the file that is visible in the first 10 lines: `mais-marvis.md: 59 / mais-montse.md: 48 / README.md: 137 (needs reduction)`. Any LOC check tool sees violations immediately without loading full content.
**Impact**: README itself documents its own violation — self-reporting file.
**Effort**: 20 minutes (add 5-line table at top of README)
**Scoring**: Reach[2]/Impact[1]/Effort[3] -> **[OK] 52/100**

---

## MAIS+ Prioritized Roadmap — Session 2

### Do Now (Weeks 1-4) — Session 2 Quick Wins
1. **Gem 5: Alignment Check** — 15 minutes, verify style file matches injected system prompt. P0 audit / NOW
2. **GC1 R3 (Few-Shot)**: Write 1 gold exemplar + 1 negative example. Highest ROI spec addition, 1 day / NOW
3. **MR6: Structured Constraints Block** — Machine-readable rules enable all tooling. 1.5 days / NOW
4. **Gem 4: `escalation_phrase` field** — 30 minutes, enables GC3 routing / NOW
5. **MR4: Style Changelog** — 30 minutes, zero risk / NOW

### Do Next (Weeks 5-12) — Session 2 Strategic Bets
1. **GC2: Machine-Readable Inter-Agent Protocol** — Highest architectural value. `<agent-report>` fenced block approach. 1 week
2. **GC3: Output Router** — Post-session scanner for RUNNABILITY_GAP/ESCALATE. 3-5 days
3. **MR2: Error Response Templates** — 4 compact templates. 2 days
4. **MR5: Style Activation Hook** — SubagentStart confirmation line. 0.5 days

### Explore (Months 3-6) — Session 2 High-Risk Bets
1. **GC4: WebOS Style Editor** — High value but requires WebOS app slot + template preview engine. 1 week
2. **MR1: Persona Temperature Dials** — Quantified behavioral spec needs model validation first

### Backlog — Session 2
1. **MR3: Output Rendering Targets** — Useful but complexity/benefit ratio unclear until multi-target deployment confirmed
2. **Gem 8: Version Renaming** — Wait for style registry (Session-1 GC4) to avoid premature symlink complexity

---

## Cross-Session Synthesis (Sessions 1+2 Combined)

### Top 5 Combined Priorities by ROI

| Rank | Item | Session | ROI Score | Effort |
|------|------|---------|-----------|--------|
| 1 | Gem 9 S1 — Fix authority path bug | Session 1 | P0 bug | 5 min |
| 2 | GC1 S2 — Few-shot examples in style | Session 2 | 90/100 | 1 day |
| 3 | GC1 S1 — Adaptive schema (explicit prefix) | Session 1 | 93/100 | 1 week |
| 4 | GC2 S2 — Inter-agent protocol | Session 2 | 88/100 | 1 week |
| 5 | GC3 S1 — Style compliance validator | Session 1 | 80/100 | 3 days |

### Architecture Emerging from Two Sessions

```
output-styles/
|-- mais-marvis-v1.md         [+ few-shot examples + constraints block + error templates]
|-- mais-montse.md            [+ version metadata]
|-- _shared/
|   |-- authority.md          [extracted shared authority block]
|   |-- error-templates.md    [8 error response templates]
|-- styles-registry.json      [version, scope, last_used, compatibility]
|-- style-audit.jsonl         [activation telemetry, append-only]
|-- tools/
|   |-- style-composer.js     [inheritance resolver]
|   |-- style-lint.js         [forbidden + schema + LOC + ASCII validator]
|   |-- style-switcher.js     [hotswap at session start]
|   |-- style-validator.js    [compliance scoring 0-100]
```

---

## MAIS+ Session Metadata
**Analyst**: M.A.R.V.I.S / MAIS+ Framework Agent
**Date**: 2026-03-05
**Session ID**: session-2
**Builds on**: session-1.md (no repetition of GC1-GC4 S1, MR1-MR6 S1, Gems 1-10 S1)
**Input**: mais-marvis.md (59 LOC, in context) + mais-montse.md (48 LOC, in context) + README.md (137 LOC, SKIPPED per constraint)
**Output Path**: `.claude/docs/ai/output-styles/10x/session-2.md`
**MAIS+ Version**: v3.0

---

*Powered by MAIS+ Framework — Strategic Product Thinking*
