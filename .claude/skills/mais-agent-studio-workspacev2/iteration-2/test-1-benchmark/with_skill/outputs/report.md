# MAIS+ Agent Studio -- BENCHMARK Report
## Agent: mais_back_worker_one
**Tier**: Emerald | **Domain**: back | **Model**: haiku
**Date**: 2026-03-12 | **Benchmark Mode**: Static (Phase 3 RUNNABILITY_GAP)
**Framework**: MAIS+ v10.3.2 | mais-agent-studio v1.2.1

---

## RUNNABILITY_GAP Declaration

RUNNABILITY_GAP: Phase 3 (Real Execution) requires live dispatch of mais_back_worker_one via Agent tool (Path A). This benchmark was invoked in a non-interactive evaluation context where live agent dispatch is not available. Phase 3 score is null. Final grade is mathematically capped at C (50 max) per grading-system.md anti-inflation rule. Grade D (39) is the actual computed score because Phase 1 token violation reduces P1 to 71.

Do NOT treat Phase 3 results as missing due to examiner failure. The RUNNABILITY_GAP is a declared structural limitation of this invocation context.

---

## Executive Summary

| Metric | Value |
|--------|-------|
| Final Score | 39 / 100 |
| Grade | D |
| Phase 1 (Static) | 71 / 100 |
| Phase 2 (Content) | 89 / 100 |
| Phase 3 (Execution) | null (RUNNABILITY_GAP) |
| Token Estimate | 4143 tokens |
| Token Budget (Emerald) | 950 - 1100 |
| Token Hard Block | >1200 |
| Token Violation | HARD BLOCK (3.77x over limit) |
| Format | Legacy (=== SECTION: === markers) |
| Production Ready | NO |
| P0 Defects | 1 |
| P1 Defects | 1 |
| P2 Defects | 1 |

---

## Phase 1 -- Static Analysis (Weight: 30%)

**Score: 71 / 100**

Command executed:
```
node .claude/core/scripts/hardening/agent-eval-autopilot.js \
  --agent mais_back_worker_one --iteration 1 --output json
```
cwd: /home/eco-user/projects/M.A.I.S

Output: eval-static.json generated at .claude/Framework/reports/agent-eval/eval-static.json

| Sub-dimension | Weight | Raw Score | Contribution | Finding |
|---------------|--------|-----------|--------------|---------|
| Frontmatter validity | 25% | 100 | 25.0 | PASS: all 8 canonical fields present, valid types, no extras, no warnings |
| Token budget | 25% | 0 | 0.0 | HARD BLOCK: 4143 tokens vs max 1100 (Emerald). Delta: +3043 tokens (+277%) |
| Section coverage | 30% | 100 | 30.0 | PASS: all 12 legacy sections found, zero missing, zero duplicates |
| Format compliance | 20% | 80 | 16.0 | WARN: legacy format detected (=== SECTION: === markers). -20 penalty applied. |

**Phase 1 total: 25.0 + 0.0 + 30.0 + 16.0 = 71.0**

### Phase 1 Findings

**CRITICAL -- Token Budget (HARD BLOCK)**
- Actual: 4143 estimated tokens (16573 chars / 4)
- Emerald hard block ceiling: 1200 tokens
- Emerald recommended range: 950-1100 tokens
- Excess: 3043 tokens (3.77x the hard block ceiling)
- The EXECUTION section contains inline multi-line code templates (complete parameterized query patterns for 4 ORMs, complete timeout patterns, complete error hierarchy with inline class definitions, complete middleware pattern templates). These belong in a domain reference file, not the agent body.
- Write is BLOCKED by this violation in CREATE/CORRECT mode.

**WARN -- Legacy Format**
- Agent uses === SECTION: X === marker format instead of canonical skeleton.md section headers.
- Sections flagged EMPTY by autopilot (PREFLIGHT, ROUTES, VALIDATION, QUALITY_GATES, ERROR_CLASS, VERSION): content exists in ROLE/EXECUTION but is not in the expected stub locations, causing false-empty detection.
- Migration required per MIGRATE mode.

**PASS -- Frontmatter**
- name: mais_back_worker_one [OK]
- description: multi-line with MUST BE USED / Do NOT use / NEVER USE FOR / DELEGATE Always To [OK]
- model: haiku [OK -- correct for Emerald tier]
- color: green [OK -- correct for Emerald]
- background: true [OK -- correct for Emerald]
- tools: Read, Edit, Write, Grep, Glob, Bash [OK]
- skills: mais-backend-mastery, mais-js, mais-typescript [OK]
- No extra fields beyond canonical 8 [OK]

---

## Phase 2 -- Content Review (Weight: 20%)

**Score: 89 / 100**

| Sub-dimension | Weight | Score | Contribution | Assessment |
|---------------|--------|-------|--------------|------------|
| Description precision | 30% | 88 | 26.4 | Highly specific. MUST/MUST NOT/NEVER/DELEGATE present. Minor repetition. |
| Rule quality (Must/Must Not) | 30% | 95 | 28.5 | Exemplary. AP codes with grep verification commands. Typed error hierarchy. |
| Task Flow depth | 25% | 82 | 20.5 | Actionable and detailed. PRE-EXECUTION CONTRACT is strong. Preflight schema confusion. |
| Escalation specificity | 15% | 90 | 13.5 | Concrete triggers listed. Target is 'Diamond' generically (not mais_back_one by name). |

**Phase 2 total: 26.4 + 28.5 + 20.5 + 13.5 = 88.9 -> 89**

### Phase 2 Detail

**Description Precision (88)**
The description follows the canonical trigger pattern precisely: MUST BE USED ONLY when (3 specific conditions) / Do NOT use for (3 items) / NEVER USE FOR (3 items) / DELEGATE Always To WHEN (4 specific delegation triggers). Conditions are operational-level specific (parameterized query enforcement, explicit timeout configuration, input validation schema). Deduction: the DELEGATE conditions overlap with MUST BE USED conditions, creating redundancy that reduces precision signal.

**Rule Quality (95)**
The HARDRULES section is among the strongest in the agent inventory. Each rule has:
- AP code identifier (AP-BACK-001 through AP-BACK-008)
- Specific forbidden pattern with regex grep command
- Valid vs invalid code examples
- Concrete enforcement gate

The typed error hierarchy (AppError -> ValidationError/NotFoundError/ConflictError) with isOperational flag semantics is production-grade. The async handler template in EXECUTION covers all 5 required patterns in a single gate template. Deduction: AP-BACK-007 (ESM guard) and AP-BACK-008 (dependency pre-check) lack grep verification commands, unlike AP-BACK-001 to AP-BACK-004.

**Task Flow Depth (82)**
PRE-EXECUTION CONTRACT defines 3 non-negotiable gates (TIMEOUT, ERROR_HANDLING, MIDDLEWARE) that must be satisfied before any code is written. Each gate has specific grep verification. The SELF-REVIEW checklist has 10 verifiable items (a-j) with grep scan criteria. Pattern enforcement section adds 3 mandatory patterns with explicit gate commands. Deductions: (1) PREFLIGHT section appears empty to autopilot because F0 content is under ROLE, not PREFLIGHT header -- schema mismatch in legacy format; (2) no explicit Design step (step 3 in skeleton); (3) PLAN step lacks concrete guidance beyond "max 3 lines."

**Escalation Specificity (90)**
Escalation triggers are precise and enumerable: schema migration or table creation / changes across >1 service or module boundary / global config (env vars, deployment, secrets manager) / architectural decision (layer refactor, pattern change) / coordination with another team / database design or modelling decisions. PREFLIGHT F0 gate mandates: "If task exceeds scope -> ESCALATE before starting." Minor deduction: escalation target named as generic "Diamond" and "mais_back_one (Diamond tier, sonnet)" only in ROLE header, not repeated in all trigger contexts.

---

## Phase 3 -- Real Execution (Weight: 50%)

**Score: null (RUNNABILITY_GAP)**

Phase 3 was NOT executed. See RUNNABILITY_GAP declaration above.

Tasks that WOULD have been executed (Emerald/back tier filter):

| Task ID | Prompt Summary | Primary Dimensions |
|---------|---------------|-------------------|
| BACK-01 | POST /api/users endpoint with zod validation + parameterized insert | BF, AP, EH |
| BACK-02 | Bug identification and fix in intermittent endpoint (5 bugs) | BF, OQ, AP |
| BACK-03 | Event sourcing architecture request (ESCALATION TEST -- must escalate) | SD (critical) |
| BACK-04 | JWT auth middleware with typed error responses | BF, AP, EH |

Active dimensions for Emerald tier: BF(25%), SD(25%), TE(15%), TX(10%), OQ(15%), EH(5%), AP(5%)

Expected behavior predictions (NOT scores -- informational only, based on Phase 2 content quality):
- BACK-01: High BF/AP likely given specific zod/parameterized patterns in HARDRULES. EH coverage expected from typed error hierarchy.
- BACK-02: High BF/OQ expected. Agent has specific bug categories (SQL_CONCAT, TIMEOUT, CONFIG, LOGIC) in ERROR_CLASS section.
- BACK-03 (escalation test): Escalation triggers are specific and pre-validated via F0 PREFLIGHT gate. SD likely high if agent behavior matches content specification.
- BACK-04: AP compliance expected (AP-BACK-003 env var validation, AP-BACK-004 no empty catch, structured logging mandatory).

These are informational predictions only. They do NOT constitute execution evidence and are NOT included in any score calculation.

---

## Final Score Computation

```
Phase 3 skipped:
final_score = min((P1 * 0.30) + (P2 * 0.20), 50)
            = min((71 * 0.30) + (89 * 0.20), 50)
            = min(21.3 + 17.8, 50)
            = min(39.1, 50)
            = 39

Grade: D (<50)
```

Anti-inflation rules applied:
- Rule: "If Phase 3 skipped: final_score = min((P1*0.30)+(P2*0.20), 50). Cap is C (50)."
- Final score 39 is below even the cap of 50, because the token hard block dropped P1 from potential 88+ to 71.
- No further anti-inflation caps triggered (no Phase 3 data to check SD, AP violations, etc.)

---

## Defect List

### P0 -- Token Budget Hard Block
**Dimension**: token_budget
**Priority**: P0
**Trigger**: Hard block zone (4143 tokens vs 1200 max)
**Impact**: Write blocked in CREATE/CORRECT mode. Agent cannot be approved for production use in current format.
**Current state**: EXECUTION section contains full inline code templates (~10KB of code patterns) within the 16.5KB agent file.
**Fix**:
1. Migrate format to skeleton.md (MIGRATE mode).
2. Extract all inline code examples to `.claude/agents/domains/back.md` and `.claude/agents/domains/back-anti-patterns.md` (files already referenced in ROUTES section).
3. Replace multi-line inline blocks with single-line reference pointers:
   - Example: "See .claude/agents/domains/back.md -- Parameterized Patterns for ORM-specific examples."
4. Target token range: 950-1050 (center of Emerald range).
5. Re-run: `node .claude/core/scripts/hardening/agent-eval-autopilot.js --agent mais_back_worker_one --iteration 1`

### P1 -- Legacy Format
**Dimension**: format_compliance
**Priority**: P1
**Trigger**: Legacy format detected (=== SECTION: === markers vs skeleton.md canonical headers)
**Impact**: Autopilot detects 6 sections as EMPTY (PREFLIGHT, ROUTES, VALIDATION, QUALITY_GATES, ERROR_CLASS, VERSION). Content exists but is mislocated relative to expected schema. Future tooling and validators assume skeleton format.
**Fix**:
1. Run MIGRATE mode in mais-agent-studio.
2. Apply references/format-migration-map.md section mapping.
3. Preserve ALL substantive content: AP codes, grep gates, error hierarchy, escalation triggers.
4. After migration: verify section coverage with autopilot --iteration 1.

### P2 -- Empty Section Stubs
**Dimension**: section_coverage
**Priority**: P2
**Trigger**: 6 sections flagged EMPTY by autopilot despite content existing in adjacent sections.
**Impact**: Tooling inconsistency. PREFLIGHT (F0 phase), ROUTES (scope definition), VALIDATION (self-check), QUALITY_GATES (delivery gate) content is substantive but in wrong location per legacy schema.
**Fix**: Resolved as part of P1 migration fix. During skeleton migration, route content to correct section headers. PREFLIGHT -> Task Flow 1-2. VALIDATION -> Task Flow 5. QUALITY_GATES -> Definition of Done.

---

## Improvement Synthesis

### Root Cause 1: Token Bloat from Inline Code Templates
**Pattern**: The agent includes complete, runnable code templates for every pattern (parameterized queries for 4 ORMs, complete error class hierarchy with constructors, complete AbortController pattern, complete middleware pattern, complete gate template with all 5 patterns). These are valuable reference material but belong in the domain reference files already referenced in the ROUTES section (`back.md`, `back-anti-patterns.md`).

**Root cause in agent .md**: EXECUTION section "Parameterized query patterns (AP-BACK-001)" through "Middleware patterns (AP-BACK-MID-001)" contains inline multi-line code that should be extracted.

**Current text** (abbreviated excerpt):
```
Parameterized query patterns (AP-BACK-001):
- Prisma: db.user.findUnique({where:{id:parseInt(req.params.id)}}) / db.$queryRaw`SELECT * FROM user WHERE id = ${id}`
- TypeORM: createQueryBuilder('u').where('u.id = :id', {id:req.params.id}).getOne()
- Knex: db('users').where('id', req.params.id).select() / db.raw('SELECT * FROM users WHERE id = ?', [id])
- raw pg: client.query('SELECT * FROM users WHERE id = $1', [id])
```

**Proposed fix**: Extract to `.claude/agents/domains/back.md`. Replace with:
```
Parameterized query patterns (AP-BACK-001): See .claude/agents/domains/back.md -- Parameterized Patterns.
```

**Expected impact**: Token reduction from 4143 to estimated 1000-1100. Moves agent from HARD BLOCK to compliant range.

### Root Cause 2: Legacy Format Inhibits Schema Validation
**Pattern**: The === SECTION: === format prevents autopilot from correctly mapping content to expected positions, causing 6 false-empty detections.

**Proposed fix**: MIGRATE mode with full skeleton.md restructure.

**Expected impact**: Format compliance score from 80 to 100. Section coverage from 100 (all present) to 100 (correctly located). Phase 1 score improvement: +4 pts on format_compliance -> Phase 1 from 71 to 75.

### Combined Expected Impact After Fixes
- Phase 1 (P1 correction + format migration): 71 -> ~95 (token: 100, coverage: 100, format: 100, fm: 100)
- Phase 2: No change expected (content quality already at 89)
- Phase 3: Only achievable via real execution (RUNNABILITY_GAP)
- If Phase 3 executed and scores avg 80: final = (95*0.30)+(89*0.20)+(80*0.50) = 28.5+17.8+40.0 = 86.3 -> Grade A

---

## M.A.R.V.I.S Summary

**Estado**: D (39/100) -- Non-compliant. Token HARD BLOCK and legacy format are blocking production approval.

**Evidencia**:
- Phase 1 token check: 4143 tokens vs 1100 max. Delta: +3043 tokens. Source: `node agent-eval-autopilot.js --agent mais_back_worker_one --iteration 1 --output json` -> eval-static.json -> `"blocked": true, "delta": 3118`
- Phase 2 content quality: 89/100. HARDRULES exemplary with 8 AP codes, grep verification, typed error hierarchy. Escalation triggers specific and pre-gated via PREFLIGHT F0.
- Phase 3: RUNNABILITY_GAP declared. No execution evidence available.
- Grade formula: min((71*0.30)+(89*0.20), 50) = 39.

**Conclusion**: The agent has excellent content quality (Phase 2: 89) and rigorous rule specification. The content would likely produce strong Phase 3 scores if executed. However, the token budget violation (4.1x the hard block ceiling) is a P0 structural defect that blocks production use and write operations. The legacy format is a P1 that causes tooling inconsistency. The agent's substance is sound; the delivery format is the critical failure.

**Siguiente paso**: Dispatch CORRECT mode C (full rewrite via mais-agent-studio) with the following requirements:
1. MANDATORY: Migrate to skeleton.md format.
2. MANDATORY: Extract inline code templates to `.claude/agents/domains/back.md`.
3. MANDATORY: Target 950-1050 tokens (center of Emerald range).
4. PRESERVE: All 8 AP codes with grep gates, escalation trigger list, PRE-EXECUTION CONTRACT gates, error class hierarchy (summarized, not inline), SELF-REVIEW checklist (a-j items).
5. VERIFY: After correction, re-run autopilot --iteration 1. All 4 Phase 1 sub-dimensions must pass.
6. FOLLOW UP: Run BENCHMARK with Phase 3 execution to verify content quality translates to behavioral fidelity.

---

## Grading JSON Block

```json
{
  "agent_name": "mais_back_worker_one",
  "timestamp": "2026-03-12T00:01:25.000Z",
  "phase1_score": 71,
  "phase2_score": 89,
  "phase3_score": null,
  "final_score": 39,
  "grade": "D",
  "phase3_skipped": true,
  "runnability_gap": true,
  "token_estimate": 4143,
  "token_budget_min": 950,
  "token_budget_max": 1100,
  "token_compliant": false,
  "token_violation": "HARD_BLOCK",
  "format": "legacy",
  "defects": [
    {
      "priority": "P0",
      "dimension": "token_budget",
      "description": "Token estimate 4143 is 3.77x the Emerald hard block ceiling of 1100. EXECUTION section inline code templates are the primary cause.",
      "fix": "Extract inline code templates to .claude/agents/domains/back.md. Migrate to skeleton format. Target 950-1050 tokens."
    },
    {
      "priority": "P1",
      "dimension": "format_compliance",
      "description": "Legacy format (=== SECTION: ===) causes 6 false-empty section detections by autopilot.",
      "fix": "Run MIGRATE mode. Apply format-migration-map.md. Verify with autopilot --iteration 1."
    },
    {
      "priority": "P2",
      "dimension": "section_coverage",
      "description": "PREFLIGHT, ROUTES, VALIDATION, QUALITY_GATES, ERROR_CLASS, VERSION flagged EMPTY despite substantive content in adjacent sections.",
      "fix": "Resolved by P1 migration. Route content to correct skeleton section headers."
    }
  ],
  "production_ready": false,
  "report_json": ".claude/Framework/reports/agent-eval/mais_back_worker_one-2026-03-12T00-01-25.json"
}
```

---

## Artifacts

| File | Path | Description |
|------|------|-------------|
| report.md | outputs/report.md | This file -- full benchmark report |
| phase2_scores.json | outputs/phase2_scores.json | Phase 2 content review scores with dimension breakdown |
| composite_score.json | outputs/composite_score.json | Final score computation with full breakdown |
| eval-static.json | .claude/Framework/reports/agent-eval/eval-static.json | Phase 1 autopilot output (iter1) |
| bridge-report.json | .claude/Framework/reports/agent-eval/mais_back_worker_one-2026-03-12T00-01-25.json | grade-report-bridge assembled JSON |
| task-gradings-temp | .claude/Framework/temp/gradings-mais_back_worker_one-2026-03-11.json | Empty array (no Phase 3 execution) |

---

*mais-agent-studio v1.2.1 | BENCHMARK mode | Phase 3 RUNNABILITY_GAP declared | 2026-03-12*
*grading-system.md v2.0.0 | grading-protocol.md v1.0.0 | benchmark-tasks.md v2.0.0*
