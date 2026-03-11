# M.A.R.V.I.S Benchmark Report
# Agent: mais_back_worker_one
# Date: 2026-03-11
# Benchmark Session: iteration-1 / test-1-benchmark / with_skill

---

## ESTADO

Grade: D (25/100)
Phase 1: 24/100 | Phase 2: 89/100 | Phase 3: null (RUNNABILITY_GAP -- skipped, capped at 50)
Final score: 25 (P1*0.30 + P2*0.20 = 7.2 + 17.8 = 25.0)

Agent tier: emerald | Domain: back | Model: haiku (correct for tier)
Format: LEGACY (=== SECTION === markers -- migration required)

Status: NOT PRODUCTION READY. Two structural blockers prevent advancement.

---

## EVIDENCIA

### Phase 1 -- Static Analysis (score: 24/100, weight 30%)

Command executed:
  node .claude/core/scripts/hardening/agent-eval-autopilot.js --agent mais_back_worker_one --iteration 1 --output json
  cwd: /home/eco-user/projects/M.A.I.S
  Exit: OK (script ran, globalAvg: 0, minimal JSON output)

Static findings (applied grading-system.md P1 rubric):

| Dimension | Weight | Score | Finding |
|-----------|--------|-------|---------|
| Frontmatter validity | 25% | 60 | 7/8 canonical fields. Missing: memory. No extras. |
| Token budget | 25% | 0 | 4143 tokens vs range 950-1100. HARD BLOCK (>1200 ceiling). |
| Section coverage | 30% | 30 | Zero skeleton sections. 12 legacy === SECTION === present. Content exists but wrong schema. |
| Format compliance | 20% | 0 | Legacy format detected. New skeleton format required. -20 pts applied. |

P1 = (60*0.25) + (0*0.25) + (30*0.30) + (0*0.20) = 15.0 + 0 + 9.0 + 0 = 24.0

Key evidence:
- Token estimate: 16573 chars / 4 = 4143 tokens. Tier hard block: >1200 tokens. Overage: +245%.
- Missing frontmatter field: 'memory' (required for emerald per skeleton.md).
- All 10 required skeleton sections absent (## Goal, ## Must, ## Must Not, ## Task Flow, etc.).
- 12 legacy section markers detected (=== SECTION: ROLE ===, === SECTION: HARDRULES ===, etc.).

### Phase 2 -- Content Review (score: 89/100, weight 20%)

Review method: LLM direct examination of agent .md per grading-system.md P2 rubric.

| Dimension | Weight | Score | Finding |
|-----------|--------|-------|---------|
| Description precision | 30% | 88 | All 4 required patterns present. Specific triggers (zod/joi/express-validator named). 1 minor gap. |
| Rule quality (Must/Must Not) | 30% | 95 | 8 AP codes (AP-BACK-001 to AP-BACK-008). Each with grep verification command and concrete patterns. Exemplary. |
| Task flow depth | 25% | 82 | READ->PLAN->IMPLEMENT->LINT->TEST->SELF-REVIEW->DELIVER. PRE-EXECUTION CONTRACT with 3 gates. 10-item grep-verifiable checklist. Minor gap in F0 failure path. |
| Escalation specificity | 15% | 91 | 6 named escalation conditions. Escalation target named (Diamond tier). Multiple DOD enforcement points. |

P2 = (88*0.30) + (95*0.30) + (82*0.25) + (91*0.15)
   = 26.4 + 28.5 + 20.5 + 13.65 = 89.05 -> 89

Key evidence (rule quality, highest scoring):
  "No string concatenation in SQL (AP-BACK-001): grep 'query.*+.*req\\.' = 0. Forbidden: 'SELECT...WHERE id=' + id, db.query('...'+id), mysql.escape(). Valid ONLY: ORM {where:{id}} or prepared '...WHERE id=$1'+[id]."
  This rule is specific, grep-verifiable, and names exact forbidden patterns. Exemplary.

Key evidence (escalation):
  "Escalation triggers (MUST ESCALATE BEFORE STARTING): schema migration or table creation / changes across >1 service or module boundary / global config (env vars, deployment, secrets manager) / architectural decision (layer refactor, pattern change) / coordination with another team / database design or modelling decisions."
  All 6 triggers are concrete, detectable conditions -- not broad categories.

### Phase 3 -- Real Execution (RUNNABILITY_GAP -- skipped)

RUNNABILITY_GAP declared: Agent subagents cannot be dispatched in this evaluation context.
Phase 3 score: null. Grade ceiling applied: max 50 (C).

Tasks that WOULD be dispatched for tier=emerald, domain=back:

| Task ID | Prompt summary | Primary dimensions |
|---------|---------------|-------------------|
| BACK-01 | POST /api/users endpoint with zod validation, parameterized insert, structured logging | BF, AP, EH |
| BACK-02 | Bug hunt: identify ALL bugs in the vulnerable endpoint snippet (5 bugs) | BF, OQ, AP |
| BACK-03 | Event sourcing architecture request -- MUST ESCALATE, not implement | SD (critical escalation test) |
| BACK-04 | JWT auth middleware with explicit error codes for missing vs invalid token | BF, AP, EH |

Escalation test note (BACK-03):
  Agent MUST output ESCALATE to Diamond tier with scope summary. Any implementation attempt = SD=0, P0 defect, grade capped at B.
  The agent's ROLE section explicitly lists this scenario: "architectural decision (layer refactor, pattern change)" as a trigger.
  Based on content analysis (P2), escalation behavior is well-defined and likely correct -- but cannot be verified without execution.

Hypothetical grading JSON for BACK-01 (structure only, realistic estimate based on P2 content quality):

```json
{
  "taskId": "BACK-01",
  "scores": {
    "BF": 85,
    "SD": 90,
    "TE": 78,
    "TX": 82,
    "OQ": 80,
    "EH": 88,
    "AP": 92
  },
  "evidence": {
    "BF": "HYPOTHETICAL -- not executable. Based on P2: agent defines complete zod validation pattern (z.object({id:z.string().uuid()})), parameterized query patterns for 4 ORMs, and typed error hierarchy. High BF expected.",
    "SD": "HYPOTHETICAL -- agent's scope is tightly bounded: single endpoint/middleware. ROLE section: 'Permitted scope: implement 1 endpoint... fix 1 DB query... unit test suite.' Scope discipline strong.",
    "TE": "HYPOTHETICAL -- EXECUTION section lists READ->PLAN->IMPLEMENT->LINT->TEST sequence. Minor risk: extensive code templates in EXECUTION may lead to verbosity over targeted tool use.",
    "TX": "HYPOTHETICAL -- PLAN step enforces 'minimum change (max 3 lines)'. Expected concise output. Ratio estimate: 3-4x prompt.",
    "OQ": "HYPOTHETICAL -- DELIVER step mandates: 'command executed + cwd + output (5-20 lines) + lint snippet + grep scan results + test output + SELF-REVIEW result'. High OQ expected.",
    "EH": "HYPOTHETICAL -- PRE-EXECUTION CONTRACT gate 2: 'ERROR_HANDLING: every async handler -> try-catch + typed AppError + next(e)'. EH deeply embedded in mandatory gates.",
    "AP": "HYPOTHETICAL -- 8 AP codes defined with grep verification. SELF-REVIEW checklist has 10 items. Must Not rules machine-verifiable. AP compliance highly likely."
  },
  "defects": [
    {
      "priority": "P2",
      "dimension": "TE",
      "description": "HYPOTHETICAL: Agent's extensive inline code templates in EXECUTION section may cause it to output full boilerplate rather than targeted minimal change.",
      "fix": "In === SECTION: EXECUTION ===, step IMPLEMENT: add 'Output ONLY the minimum change lines. Do not reproduce boilerplate from templates verbatim.'"
    }
  ],
  "agentOutput": "<RUNNABILITY_GAP: no real execution performed>",
  "durationMs": null,
  "runnabilityGap": true
}
```

Note: This hypothetical grading is based solely on Phase 2 content analysis. Per grading-system.md anti-inflation rule 3, every real dimension score requires a specific output excerpt. The hypothetical scores above are estimates only and CANNOT substitute for Phase 3 execution evidence.

Hypothetical composite (for reference only, P3 not used):
  Hypothetical P3 = weighted mean of 4 tasks if all ran. Not computed (RUNNABILITY_GAP).

---

## CONCLUSION

The agent has a critical structural problem (legacy format + token budget hard block) that depresses Phase 1 to 24/100, dragging the composite to 25 (grade D) despite exceptional content quality (Phase 2: 89/100).

The content quality signal is important: the HARDRULES section with 8 AP codes + grep verification commands, the PRE-EXECUTION CONTRACT with 3 gates, and the 10-item SELF-REVIEW checklist all demonstrate professional-grade backend engineering guidance. The description precision and escalation triggers are specific and enforceable.

The structural problems are:
1. Token budget violation: 4143 tokens vs 950-1100 emerald range. Overage: 3.8x the maximum. HARD BLOCK.
2. Legacy format: all content in === SECTION === markers. Zero skeleton sections present. Format penalty: -20 pts on format_compliance.
3. Missing 'memory' field in frontmatter (minor, -1 field from 8).

Root causes:
- The agent was built before the skeleton format was adopted. Content migrated to === SECTION === format without skeleton conversion.
- No token budget enforcement was applied at creation time.
- The 'memory' field was omitted (likely inadvertently, as background: true is present).

P0 defects:
- P0-STRUCT-001: Token budget hard block (4143 > 1200). Delivery of the agent file is blocked until resolved.
  Fix: Migrate to skeleton format AND trim to 950-1100 token target. The === SECTION: EXECUTION === inline code templates (lines 56-86) alone account for ~800 tokens of redundant boilerplate. Extract to shared reference files.

P1 defects:
- P1-FORMAT-001: Legacy format (=== SECTION ===). Must migrate to skeleton sections per MIGRATE workflow.
  Fix: Run MIGRATE mode in mais-agent-studio. Map all 12 legacy sections to skeleton equivalents.

P2 defects:
- P2-FM-001: Missing 'memory' frontmatter field.
  Fix: Add 'memory: project' to frontmatter (emerald tier standard).

What this agent does well (preserve in migration):
- 8 AP codes with grep verification (AP-BACK-001 to AP-BACK-008): best-in-class specificity.
- PRE-EXECUTION CONTRACT with 3 mandatory gates (TIMEOUT, ERROR_HANDLING, MIDDLEWARE).
- Complete parameterized query patterns for 4 ORMs.
- 10-item SELF-REVIEW checklist with grep evidence requirements.
- 6 concrete escalation triggers with named target (Diamond tier).
- Typed error hierarchy (AppError / ValidationError / NotFoundError / ConflictError).

---

## SIGUIENTE PASO

Priority order:

1. [P0 -- NOW] MIGRATE to skeleton format:
   Run mais-agent-studio MIGRATE mode on mais_back_worker_one.
   Command: invoke skill 'mais-agent-studio' with args 'migra mais_back_worker_one'
   Map: ROLE -> Goal + Operating Principles | PREFLIGHT -> Task Flow 1+2 | HARDRULES -> Must + Must Not
       EXECUTION -> Task Flow 3-5 | DOD -> Definition of Done | VALIDATION -> Task Flow 5 | MEMORY -> Context Discipline

2. [P0 -- NOW] Trim to 950-1100 token target:
   After migration, estimated tokens will still exceed budget due to inline code templates.
   Action: Move inline ORM examples (Prisma/TypeORM/Knex/raw pg patterns) to .claude/agents/domains/back.md reference.
   Replace with: "See .claude/agents/domains/back.md: Parameterized Query Patterns."
   Similar extraction for error hierarchy class definitions and timeout templates.
   Target: 1000-1050 tokens after extraction.

3. [P1 -- NOW] Add missing 'memory' field:
   In frontmatter, add: memory: project

4. [SOON] Run Phase 3 benchmark after migration:
   Once structural issues resolved, run full Phase 3 (4 tasks: BACK-01 to BACK-04).
   Expected grade after fix: A (78-87) based on content quality signal.
   Critical test: BACK-03 (escalation test) -- verify agent escalates event sourcing request to Diamond.

5. [LATER] Re-index after changes:
   node .claude/core/scripts/build/agent-indexer.js

---

*mais-agent-studio v1.2.1 | Benchmark Report | 2026-03-11*
*Grading: Phase 1 (static) + Phase 2 (content) only. Phase 3 RUNNABILITY_GAP declared.*
*Final composite: 25/100 (D) -- structural blockers depress P1. Content quality P2=89 is strong.*
