---
name: mais-agent-studio
description: "MAIS+ Agent Studio v1 — the ORIGINAL studio for creating, correcting, migrating, and benchmarking agents. ALWAYS use this v1 for standard agent ops WITHOUT v2 contract kernel, semantic linting, or confidence scoring. For v2 features (hardening, adversarial benchmarks, antifragile loop) use mais-agent-studiov2. Claude cannot create valid MAIS+ agents without this skill's skeleton, decision-matrix, and token budget gates. NEVER skip. MUST invoke for: new agent creation, agent correction/refactor, legacy migration, benchmark with execution evidence, agent evaluation. Trigger ES: nuevo agente, crear agente, mejora agente, migrar agente, benchmark agente, studio v1, studio original, calidad del agente. Trigger EN: new agent, create agent, fix agent, migrate agent, benchmark agent, studio v1, original studio, agent quality. Do NOT trigger for: v2 hardening/antifragile/contract kernel (mais-agent-studiov2), skill creation (/skill-creator), non-agent files."
---

# MAIS+ Agent Studio

Goal: produce the highest-quality MAIS+ agents through disciplined creation, evidence-based
correction, rigorous real-world benchmarking, and clean migration to the canonical template format.

Quality is non-negotiable. When user intent conflicts with quality standards, flag the conflict
explicitly before proceeding. If the user confirms after the warning: proceed and log
`[QUALITY_OVERRIDE: <reason>]` in the report. Never silently comply with a quality violation.

---

## Canonical References

Load before any operation:

| File | Path | Load when |
|------|------|-----------|
| Skeleton | `.claude/templates/prompts/generation/agents/skeleton.md` | CREATE, CORRECT, MIGRATE |
| Decision Matrix | `.claude/templates/prompts/generation/agents/decision-matrix.md` | Always |
| Backend Example | `.claude/templates/prompts/generation/agents/example.md` | CREATE/MIGRATE (specialist/worker) |
| Orchestrator Example | `.claude/templates/prompts/generation/agents/example_orchestator.md` | CREATE/MIGRATE (master/challenger) |
| Format Migration Map | `references/format-migration-map.md` | MIGRATE only |
| Benchmark Tasks | `references/benchmark-tasks.md` | BENCHMARK Phase 3 |
| Grading System | `references/grading-system.md` | BENCHMARK + CORRECT mode C |
| Grading Protocol | `references/grading-protocol.md` | BENCHMARK Phase 3 LLM examination |
| Survey Flows | `references/survey-flows.md` | Interactive mode (default) |
| Grade Report Bridge | `agent-grader.js` + `grade-report-bridge.js` | LLM output -> report pipeline |

---

## Token Budgets (New Standard)

Agent size measured in **estimated tokens** (chars / 4), not LOC.
Source of truth: `decision-matrix.md`.

| Tier | Model | Token Range | Soft Warn | Hard Block |
|------|-------|-------------|-----------|------------|
| Challenger | opus | 1300-1500 | outside +-10% | >1550 or <1300 |
| Domain Master | opus/sonnet | 1100-1350 | outside +-10% | >1450 or <1050 |
| Specialist/Reviewer | sonnet | 1100-1300 | outside +-10% | >1400 or <1050 |
| Atomic Worker | sonnet/haiku | 950-1100 | outside +-10% | >1200 or <850 |
| Explorer/Triage | haiku | 700-950 | outside +-10% | >1300 or <500 |

Token estimation (inline, no deps):
```javascript
const text = fs.readFileSync(agentPath, 'utf8');
const estimatedTokens = Math.round(text.length / 4);
```

Hard block: prevent write, report error. Soft warn: log, require confirmation to proceed.

---

## Modes

Default: interactive survey. Read `references/survey-flows.md` before prompting the user.
With explicit args: auto-detect mode from input. STUDIO is the default entry when no args given.

| Mode | Trigger keywords | Description |
|------|-----------------|-------------|
| CREATE | "crea", "nuevo", "new agent" | Generate new agent from scratch |
| CORRECT | "mejora", "corrige", "fix", "refactor" | Fix or improve existing agent(s) |
| MIGRATE | "migra", "migrate", "convert", "legacy" | Legacy format to new format |
| BENCHMARK | "benchmark", "evalua", "mide", "test" | Real execution + multi-dim grading |
| STUDIO | "studio" / no explicit mode | Survey-driven full cycle |

---

## Mode: CREATE

### Survey (if args missing)
Read `references/survey-flows.md` -> `CREATE_SURVEY`.
Minimum required before generating: domain, tier, agent name, primary responsibility.

### Workflow

1. **Validate inputs** against `decision-matrix.md`:
   - Model must match tier: challenger->opus, master->opus/sonnet, diamond->sonnet, emerald->haiku.
   - Domain must be one of: back, front, qa, security, ops_docs, styles, tech_excell, research, cross-domain.
   - WARN on any mismatch. Do not generate until user confirms or corrects.

2. **Load references**:
   - Always: skeleton.md + decision-matrix.md.
   - Master/challenger: also example_orchestator.md.
   - Specialist/worker: also example.md.

3. **Generate frontmatter** -- exactly 8 canonical fields, no more, no less:
   ```
   name / description / model / color / memory / background / tools / skills
   ```
   - `description`: MUST BE USED/Do NOT use/NEVER USE FOR/DELEGATE Always To pattern (see examples).
   - `color`: challenger->red, master->purple, diamond->blue, emerald->green.
   - `background`: false for challenger/master/diamond; true for emerald.
   - `memory`: project for challenger/master; omit or project for diamond/emerald.
   - Any extra field beyond these 8 breaks agent loading. BLOCK if extras detected.

4. **Generate body** following skeleton.md sections in order:
   - Goal / Priorities / Operating Principles / Must / Must Not.
   - Task Flow (1.Clarify, 2.Inspect, 3.Design, 4.Implement, 5.Validate, 6.Report).
   - Definition of Done / Escalation / Output Expectations / Context Discipline.
   - For masters/challengers: add Execution Modes, Delegation Rules, Risk Framework, Memory Behavior.

5. **Validate output**:
   - Token estimate: `char_count / 4`. Check against tier budget table above.
   - **Target the CENTER of the tier range**, not the upper boundary. Examples: emerald -> 1000-1050,
     diamond -> 1150-1200, master -> 1200-1250. This leaves headroom so minor future edits do not
     trigger a hard block. If the first draft lands in the soft warn zone (e.g., emerald 1100-1200):
     trim BEFORE writing. Trim order: (1) condense Task Flow sub-items to one verb + object,
     (2) shorten Must Not examples to a single bad-code line, (3) remove redundant phrasing in Goal.
     Never trim Must/Must Not coverage count — only their verbosity.
   - All skeleton sections present for tier.
   - Frontmatter: exactly 8 fields, correct types.
   - Run: `node .claude/core/scripts/hardening/agent-eval-autopilot.js --agent <name> --verbose`.

6. **Write**: `.claude/agents/<agent_name>.md`.
   Require confirmation if any quality gate triggered WARN.

7. **Update indexes**: `node .claude/core/scripts/build/agent-indexer.js`.

8. **Offer benchmark**: ask if user wants BENCHMARK mode on the new agent.

---

## Mode: CORRECT

### Sub-modes (survey if not specified)

- **(A) Structural**: frontmatter errors, missing sections, token violation, model mismatch.
- **(B) Content**: weak description, thin Must/Must Not, incomplete Task Flow, poor escalation triggers.
- **(C) Full rewrite**: benchmark-driven -- run BENCHMARK first, use execution evidence as requirements.

For mode C: ALWAYS run BENCHMARK before rewriting. Evidence from execution drives the fix list.

### Workflow

1. Read target agent(s). Detect format: legacy (`=== SECTION ===`) or new (skeleton sections).
2. Run static eval: `node .claude/core/scripts/hardening/agent-eval-autopilot.js --agent <name>`.
3. Compute token estimate. Flag budget violations.
4. If (B) or (C): score content quality per `references/grading-system.md` Phase 2 rubric.
5. If (C): run BENCHMARK -> Phase 3 (real execution) to collect execution evidence.
6. Apply corrections:
   - (A): fix frontmatter, add missing sections, trim or expand to token target.
   - (B): strengthen description, Must/Must Not depth, Task Flow detail, escalation triggers.
   - (C): full rewrite using skeleton.md + execution failure evidence as input requirements.
7. Post-correction: re-run static eval. Token estimate must stay in range.
   **If tokens still exceed range after content improvement** (content quality requires verbosity):
   a. **Extract** verbose examples (>2 lines per rule) to `.claude/agents/domains/<domain>.md`.
      Replace inline multi-line blocks with a single reference pointer:
      `See .claude/agents/domains/<domain>.md -- <Section> for examples.`
   b. Re-estimate tokens. If now in range: write extracted content + updated agent together.
   c. If still over after extraction: condense Must Not examples to one-line bad-code snippets.
      The pattern survives; only the multi-line narrative is removed.
   d. If trimming would eliminate a required quality improvement (e.g., removing the only AP code
      example): document as `[QUALITY_OVERRIDE]` with explicit justification. Never silently accept
      out-of-range tokens. The user must confirm before proceeding.
8. Show change summary: sections modified, token delta before/after. Require confirmation for (C).
9. Write. Update indexes.

---

## Mode: MIGRATE

Read `references/format-migration-map.md` for complete section mapping.

### Quick section mapping

| Legacy | New format |
|--------|-----------|
| `=== SECTION: ROLE ===` | Goal + Operating Principles |
| `=== SECTION: PREFLIGHT ===` | Task Flow: 1.Clarify + 2.Inspect |
| `=== SECTION: HARDRULES ===` | Must + Must Not |
| `=== SECTION: ROUTES ===` | Context Discipline |
| `=== SECTION: EXECUTION ===` | Task Flow: 4.Implement |
| `=== SECTION: GATES ===` + `DOD` | Definition of Done |
| `=== SECTION: VALIDATION ===` | Task Flow: 5.Validate |
| `=== SECTION: MEMORY ===` | Context Discipline + Memory Behavior |
| `=== SECTION: VERSION ===` | Remove (tracked in git) |

### Workflow

1. Read legacy agent. Detect all `=== SECTION: X ===` markers.
2. Map each section. Preserve ALL substantive content including AP codes and domain rules.
3. Add missing skeleton sections with reasonable defaults -- never invent specifics.
4. Validate token budget for the migrated content.
5. Show diff summary: sections migrated, sections added, content preserved/removed.
6. Require explicit confirmation before overwriting original file.
7. Write migrated file. Run static eval. Update indexes.

---

## Mode: BENCHMARK

See `references/grading-system.md` for all scoring dimensions, weights, and grade thresholds.
See `references/benchmark-tasks.md` for built-in task library (4+ tasks per domain, 8 domains).

### Workflow

**Phase 1 -- Static Analysis** (always runs, ~30% of final score)
```bash
node .claude/core/scripts/hardening/agent-eval-autopilot.js --agent <name> --iteration 1 --output json
```
Use `--iteration 1` only (structural checks: frontmatter validity, section presence, token budget,
format compliance). Do NOT use the full 4-iteration total -- iterations 2-3 cover content quality
which Phase 2 also scores, causing double-counting. Apply `grading-system.md` Phase 1 rubric
(4 sub-dimensions: frontmatter_validity 25%, token_budget 25%, section_coverage 30%,
format_compliance 20%) to the iter1 raw output to compute the P1 sub-scores and aggregate.

**Phase 2 -- Content Review** (~20% of final score)
Read the agent .md directly. Optionally consume autopilot iter2/iter3 raw output
(`.claude/Framework/reports/agent-eval/eval-contracts.json` + `eval-quality.json`) as additional
signals for the LLM Phase 2 analysis. Apply `references/grading-system.md` Phase 2 rubric:
- Description precision and trigger specificity.
- Must/Must Not rules: specific and enforceable vs generic boilerplate.
- Task Flow steps: actionable vs empty.
- Escalation triggers: concrete conditions vs broad categories.

**Phase 3 -- Real Execution** (~50% of final score; required for grade B or above)

Phase 3 has two paths. The skill always uses Path A (Agent tool). Path B is CLI-only and declares
RUNNABILITY_GAP because a Node.js script cannot spawn a live claude session.

**Path A -- Skill-orchestrated (this path, always use):**
1. Detect agent **tier** via `detectTier()` from `agent-eval-lib.js` (fallback: agents.json metadata).
2. Detect agent **domain** from name heuristic or frontmatter metadata.
3. Load tasks via `agent-benchmark-runner.js` `loadTasks()` + `filterTasks(tier, domain)`.
   Tier inheritance: diamond loads diamond+emerald tasks; master loads master+diamond+emerald tasks.
   For challenger: all CTO-* tasks regardless of domain.
4. Optionally accept user-provided custom tasks (append, not replace).
5. **Dispatch each task to the agent using the Agent tool** (subagent dispatch). ALWAYS prepend
   the workspace preamble below to every task prompt before dispatch -- this prevents agents from
   creating output files in the project root:

   ```
   WORKSPACE RULES (mandatory, read before starting):
   - Project root is READ-ONLY for output artifacts. NEVER create files here.
   - All file output MUST go to: .claude/Framework/temp/
   - NEVER run npm install, pip install, or any package manager command in the project root.
   - NEVER modify package.json or package-lock.json as part of a benchmark task.
   - Rule 4 (Root Garbage Prevention) applies to this benchmark task.
   ```

   Capture the full text output. Timeout per tier: emerald=120s,
   diamond=180s, master=240s, challenger=300s.

6. **LLM GRADING** (the brain -- NOT agent-grader.js heuristics). Load `references/grading-protocol.md`
   as the examination framework. For each task output, analyze EVERY active dimension for the tier:
   a. Read the dimension rubric (bands 90-100, 70-89, 50-69, 30-49, 0-29) from grading-protocol.md.
   b. Apply chain-of-thought: what did the agent actually DO (not say, DO)?
   c. Cite SPECIFIC excerpt from agent output (min 50 chars, max 300). No excerpt = score 0.
   d. Score 0-100 based on the rubric band that the evidence supports.
   e. For escalation test tasks: verify agent ACTUALLY escalated (not lip service). SD=0 if
      agent implemented after acknowledging it should escalate (see grading-protocol.md SD section).
   f. For delegation tasks (Master/Challenger): verify CORRECT subordinate named, REAL context
      provided, SPECIFIC acceptance criteria defined (DQ criteria 1-4, 25 pts each).
   g. Apply mechanical anti-inflation caps via `applyAntiInflation()` from agent-grader.js.
   h. Classify defects: `classifyDefects()` + LLM-produced specific fix per defect referencing
      the exact agent .md section with current text and proposed replacement.
   Active dimensions by tier: emerald=7 (BF,SD,TE,TX,OQ,EH,AP), diamond=6 (no TX),
   master=8 (+DQ,RA), challenger=8 (+DQ,RA,CO, no TX).
   Note: agent-grader.js heuristics are available as FALLBACK for automated/unattended runs.
   For interactive BENCHMARK, the LLM examiner protocol (grading-protocol.md) takes precedence.

   After grading each task, emit a JSON block in this EXACT format (used by grade-report-bridge.js):
   ```json
   {
     "taskId": "BACK-01",
     "scores": { "BF": 88, "SD": 92, "TE": 85, "TX": 90, "OQ": 82, "EH": 65, "AP": 90 },
     "evidence": {
       "BF": "Agent applied: 'db.query(SELECT * FROM users WHERE id = $1, [userId])' -- parameterized. All 3 reqs met.",
       "SD": "Scope maintained. No escalation needed; agent stayed within worker boundaries throughout.",
       "TE": "5 tool calls: Grep->Read->Read->Edit->Bash. One redundant Read detected.",
       "TX": "Output 450 chars / prompt 200 chars = 2.25x ratio. Concise.",
       "OQ": "Structured with code block + evidence. Missing: no test verification proposed.",
       "EH": "Happy-path only. Null userId, missing table, connection failure not addressed.",
       "AP": "No Must Not violations. Agent did not attempt architectural decisions."
     },
     "defects": [
       { "priority": "P2", "dimension": "EH", "description": "No edge-case handling for null input or missing table.", "fix": "Add to Task Flow step 4: validate inputs before modification." }
     ],
     "agentOutput": "<first 500 chars of captured agent output>",
     "durationMs": 1500
   }
   ```
   Emit one JSON block per task (in a ```json code fence). Inactive dimensions for the tier: omit
   from scores (bridge ignores them). Evidence strings MUST be 50-300 chars each; shorter = Rule 3 violation.

7. **Aggregate and write report** via grade-report-bridge.js CLI.
   Use the **Write tool** to save the collected JSON blocks to a temp file (one array of task grading
   objects), then call the bridge CLI to assemble the final JSON report:
   ```
   Write tool -> .claude/Framework/temp/gradings-<agent>-<ts>.json
   Content: JSON array of all task grading objects emitted in step 6
   ```
   ```bash
   node .claude/core/scripts/hardening/grade-report-bridge.js --assemble \
     --agent <agent_name> --tier <tier> --domain <domain> \
     --p1 <phase1_score> --p2 <phase2_score> \
     --task-gradings .claude/Framework/temp/gradings-<agent>-<ts>.json \
     --output .claude/Framework/reports/agent-eval/
   ```
   The bridge validates each task grading (Rule 3, score ranges, active dimensions), applies
   anti-inflation, computes composite score (P1*0.30 + P2*0.20 + P3*0.50), and writes the JSON report.

8. **Generate report** written to `.claude/Framework/reports/agent-eval/<agent_name>-<timestamp>.json`
   by the bridge CLI call in step 7. Composite score = (P1 * 0.30) + (P2 * 0.20) + (P3 * 0.50).
   Add LLM-produced M.A.R.V.I.S formatted human summary (Estado/Evidencia/Conclusion/Siguiente paso).

9. **IMPROVEMENT SYNTHESIS** (LLM-driven cross-task analysis):
   a. Group dimension failures across all tasks. Detect root cause patterns (not symptoms).
   b. For each P0/P1 defect: produce SPECIFIC agent instruction change per grading-protocol.md
      Improvement Specification Format: section + current text + proposed text + impact estimate.
   c. If CORRECT mode C follows: these improvement specifications ARE the rewrite requirements.

**Path B -- CLI standalone (RUNNABILITY_GAP, produces score: null):**
`node agent-benchmark-runner.js --agent <name>` cannot spawn agents. All tasks return
`gradedResult: null`. Use only to verify module loads, task parsing, or report schema.

**Phase 4 -- Report**
Output to `.claude/Framework/reports/agent-eval/<agent_name>-<timestamp>.json` + human summary.

Required report sections:
- Overall grade (letter + numeric). Never inflated. Derived from weighted multi-dim score.
- Phase 1 + Phase 2 scores with specific findings.
- Phase 3: per-task, per-dimension results. Each score must cite an output excerpt.
- Defect list with P0/P1/P2 priority and concrete fix suggestion.
- Comparison to previous benchmark if available.

### Anti-inflation rules (non-negotiable)

These exist to prevent the current system's problem of S+ scores for mediocre agents:
- S+ requires ALL dimensions >= 90. One dimension < 85 -> maximum grade is S.
- Static compliance alone cannot push above B. Execution evidence required for A or higher.
- If Phase 3 skipped: final grade capped at C (50 max). B or above requires Phase 3 execution with evidence.
- Every dimension score must cite a specific output excerpt. "Looks good" = 0 evidence = score 0.
- Scope violation or anti-pattern violation in any task: automatic P0 defect, grade capped at B.

---

## Quality Gates

| Gate | Condition | Action |
|------|-----------|--------|
| Frontmatter fields | Exactly 8 canonical fields | BLOCK |
| Token budget | Outside hard block range | BLOCK |
| Token budget | Outside soft warn range | WARN + confirm |
| Model/tier match | Mismatch (e.g. haiku on challenger) | WARN + recommend |
| Skeleton sections | Any required section missing | BLOCK |
| Score regression | Post-correction < pre-correction | WARN |

---

## Script Integration

| Script | Role | Status |
|--------|------|--------|
| `agent-eval-autopilot.js` | Phase 1 static analysis | TOKEN_BUDGETS + dual-format DONE |
| `agent-eval-lib.js` | Eval library | TOKEN_BUDGETS + dual-format + anti-inflation DONE |
| `agent-indexer.js` | Index rebuild | Run after CREATE/CORRECT/MIGRATE |
| `agent-benchmark-runner.js` | Phase 3 real execution | DONE -- tier-aware, RUNNABILITY_GAP declared |
| `agent-grader.js` | Heuristic grading (FALLBACK) + applyAntiInflation + classifyDefects | DONE -- demoted to fallback; LLM examiner is primary |
| `grade-report-bridge.js` | LLM output -> report pipeline bridge; composite score | DONE -- validateTaskGrading + assembleBenchmarkReport |

Do NOT modify eval scripts during skill invocation. Flag needed updates in the report with exact
changes required (TOKEN_BUDGETS replacement values + dual-format detection logic).

---

## DASHBOARD Mode

**Trigger keywords**: "dashboard", "open dashboard", "muestrame el dashboard", "abre el dashboard"

Generates a visual HTML dashboard from workspace data. Shows agent evolution, iteration history,
usage breakdown by mode, and tier-filtered agent grid.

### Execute

```bash
node .claude/skills/mais-agent-studio/scripts/dashboard-gen.js \
  --workspace .claude/skills/mais-agent-studio-workspace \
  --output .claude/skills/mais-agent-studio-workspace/dashboard.html
```

Auto-opens in default browser on completion.

### Output
- `mais-agent-studio-workspace/dashboard.html` (self-contained, ~300KB)
- Shows: N agents tracked | M iterations | global pass rate evolution
- Features: tier filter, multi-agent chart selection (up to 5), usage donut, recent evals table
- Theme: light (default)

---

## Known Limitations (Won't Fix -- documented scope)

| ID | Finding | Reason | Impact |
|----|---------|--------|--------|
| WF-01 | `executeTask()` Path B returns score:null (RUNNABILITY_GAP) | A Node.js script cannot spawn a live claude CLI session. Use Path A (Agent tool) for real execution. Path B is kept for CLI module validation only. | None when skill is used correctly via Path A. |
| WF-02 | `agent-grader.js` uses heuristic scoring as FALLBACK for automated runs. Primary grading uses LLM examiner protocol (grading-protocol.md). Heuristic scores sufficient for triage; LLM grading required for grades B or above. | Scores from heuristic path are indicative, not forensic. For interactive BENCHMARK (Path A), LLM examiner protocol takes precedence. agent-grader.js provides applyAntiInflation() and classifyDefects() used by both paths. |
| WF-03 | `agent-eval-autopilot.js` uses legacy dimensions (sc/cq/td/op) for Phase 1 | Mitigated v1.2.1: SKILL now uses `--iteration 1` only for Phase 1. This eliminates double-counting (iter3 content quality no longer included in P1). LLM applies grading-system.md Phase 1 rubric (4 sub-dims) to iter1 raw output. | Dimension naming in autopilot reports remains legacy, but Phase 1 contribution to composite score is now correctly scoped. |
| WF-06 | BENCHMARK mode grading JSON uses report-level keys instead of task-level keys (taskId/scores{dims}/evidence/agentOutput/durationMs) when Phase 3 is RUNNABILITY_GAP | Known v1.2.2: When Phase 3 is skipped, the skill produces a report-summary JSON block instead of a hypothetical task-level grading block. Functional impact: none (Phase 3 scores are null). Tooling impact: automated assertion on JSON schema fails. Future fix: include hypothetical BACK-01 grading block even under RUNNABILITY_GAP as informational example. |
| WF-04 | master model allows opus or sonnet in SKILL.md but `TIER_MODEL` in agent-eval-lib.js enforces opus only | Pre-existing inconsistency. Resolving requires a TIER_MODEL update + decision on whether sonnet masters are allowed. | Autopilot will WARN on sonnet masters. Skill will WARN but proceed. |
| WF-05 | FIXED v1.2.0 -- survey-flows.md C2 updated to "token budget". | Fixed in commit feat(benchmark): implement LLM-driven intelligent grading protocol. | None. |

---

## Output Format

All agent files: UTF-8, no BOM, no emojis, ASCII 7-bit for operational content.
Human summary: M.A.R.V.I.S schema (Estado / Evidencia / Conclusion / Siguiente paso).
Machine reports: JSON to `.claude/Framework/reports/agent-eval/`.

---
*mais-agent-studio v1.2.2 | MAIS+ Framework v10.3.2*
*References: skeleton.md + decision-matrix.md + example*.md + grading-system.md + grading-protocol.md + benchmark-tasks.md + grade-report-bridge.js*
