---
name: mais-agent-studio
description: |
  MAIS+ Agent Studio for creating, correcting, migrating, and real-benchmarking MAIS+ agents.
  MUST BE USED automatically when:
  (1) creating a new MAIS+ agent from scratch — any domain, any tier;
  (2) correcting, improving, or refactoring existing agent(s) — structural, content, or full rewrite;
  (3) running real benchmark suites with actual execution evidence (not just static analysis);
  (4) migrating legacy agents (=== SECTION === format) to the current canonical template format;
  (5) applying this skill to one or more specific agents to evaluate, adapt, or improve their behavior.
  Use proactively on: "nuevo agente", "mejora agente", "benchmark agente", "migrar agente",
  "refactorizar mais_*", "calidad del agente", "crear subagente", "studio", "agent studio",
  "crea un agente para dominio X", "como esta este agente", "evalua mais_*".
  Do NOT use for: skill creation (use /skill-creator), general code review, non-agent .md files.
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
| Survey Flows | `references/survey-flows.md` | Interactive mode (default) |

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
node .claude/core/scripts/hardening/agent-eval-autopilot.js --agent <name> --output json
```
Checks: frontmatter validity, section presence, format compliance, token estimate vs budget.

**Phase 2 -- Content Review** (~20% of final score)
Review each section for quality depth using `references/grading-system.md` Phase 2 rubric:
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
5. **Dispatch each task to the agent using the Agent tool** (subagent dispatch). Send the task
   prompt as the agent's input. Capture the text output. Timeout per tier: emerald=120s,
   diamond=180s, master=240s, challenger=300s.
6. Grade each output via `node -e "require('./agent-grader').gradeTask(...)"` or pass output
   inline to `agent-grader.js` `gradeTask({ agentOutput, taskDef, agentManifest, tier })`.
   Active dimensions vary by tier: emerald=7 dims (BF,SD,TE,TX,OQ,EH,AP), diamond=6 (no TX),
   master=8 (+DQ,RA), challenger=8 (+DQ,RA,CO no TX).
7. Aggregate via `agent-benchmark-runner.js` `aggregateResults(taskResults)`.
8. Generate report via `generateReport({ agentName, tier, domain, phase3Result })`.
9. Identify specific weaknesses with output excerpts as evidence. Each score must cite excerpt.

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
| `agent-grader.js` | Multi-dimensional grading | DONE -- 10 dimensions, per-tier weights |

Do NOT modify eval scripts during skill invocation. Flag needed updates in the report with exact
changes required (TOKEN_BUDGETS replacement values + dual-format detection logic).

---

## Known Limitations (Won't Fix -- documented scope)

| ID | Finding | Reason | Impact |
|----|---------|--------|--------|
| WF-01 | `executeTask()` Path B returns score:null (RUNNABILITY_GAP) | A Node.js script cannot spawn a live claude CLI session. Use Path A (Agent tool) for real execution. Path B is kept for CLI module validation only. | None when skill is used correctly via Path A. |
| WF-02 | `agent-grader.js` uses heuristic scoring (keyword/regex matching) | Bootstrap design. BF matches Good output phrases; TE infers from text; AP checks Must Not bullets; DQ/RA/CO are keyword checks. Sufficient for bootstrap certification; not for adversarial evaluation. | Scores are indicative, not forensic. All scores must be reviewed with output excerpts. |
| WF-03 | `agent-eval-autopilot.js` uses legacy dimensions (sc/cq/td/op) for Phase 1 | Phase 1 static scoring was not in scope for PRD cli-benchmark-tier-aware-0026. Rewriting Phase 1 is a separate work item. | Phase 1 score (30% weight) uses old 4-dimension model. Phase 3 (50% weight) uses new 10-dimension tier-aware model. Final score is still valid as a composite. |
| WF-04 | master model allows opus or sonnet in SKILL.md but `TIER_MODEL` in agent-eval-lib.js enforces opus only | Pre-existing inconsistency. Resolving requires a TIER_MODEL update + decision on whether sonnet masters are allowed. | Autopilot will WARN on sonnet masters. Skill will WARN but proceed. |
| WF-05 | survey-flows.md CREATE survey (C2) says "LOC budget" | Pre-PRD text. Token budgets were added after survey was written. | Survey wording is stale but gates are correct (decision-matrix.md is the authoritative source). |

---

## Output Format

All agent files: UTF-8, no BOM, no emojis, ASCII 7-bit for operational content.
Human summary: M.A.R.V.I.S schema (Estado / Evidencia / Conclusion / Siguiente paso).
Machine reports: JSON to `.claude/Framework/reports/agent-eval/`.

---
*mais-agent-studio v1.1.0 | MAIS+ Framework v10.3.2*
*References: skeleton.md + decision-matrix.md + example*.md + grading-system.md + benchmark-tasks.md*
