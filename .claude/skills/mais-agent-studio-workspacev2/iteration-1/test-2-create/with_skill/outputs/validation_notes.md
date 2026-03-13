# Validation Notes - mais_qa_worker_back_review
# Date: 2026-03-11

## Token Estimate

- File: .claude/agents/mais_qa_worker_back_review.md
- Characters: 4448
- Estimated tokens: 4448 / 4 = 1112
- Command: wc -c .claude/agents/mais_qa_worker_back_review.md -> 4448
- Tier budget (emerald/atomic worker): 950-1100 recommended, 855-1210 soft warn, <850 or >1200 hard block
- Status: SOFT_WARN (+12 tokens above recommended upper 1100; within soft warn zone 1210 max)
- Hard block: NOT TRIGGERED (1112 < 1200)

## Frontmatter Quality Gates

| Gate | Result | Detail |
|------|--------|--------|
| Field count = 8 | PASS | name, description, model, color, memory, background, tools, skills |
| model=haiku (emerald) | PASS | haiku correct for emerald tier |
| color=green (emerald) | PASS | green correct for emerald tier |
| background=true (emerald) | PASS | true correct for emerald tier |
| memory=project | PASS | project set |
| description pattern | PASS | score 80 (triggers/doNotUse/caps/delegate all present) |
| No extra fields | PASS | Exactly 8 canonical fields |

## Skeleton Sections (new format)

| Section | Present |
|---------|---------|
| Goal | PASS |
| Priorities | PASS |
| Operating Principles | PASS |
| Must | PASS |
| Must Not | PASS |
| Task Flow | PASS |
| Definition of Done | PASS |
| Escalation | PASS |
| Output Expectations | PASS |
| Context Discipline | PASS |
| Missing sections | NONE |

## Autopilot Static Analysis (eval-static.json, iteration 1)

- fm.valid: true (frontmatter valid, no errors, no warnings)
- sections.valid: true (all 10 skeleton sections found)
- sections.format: "new" (new skeleton format correctly detected)
- loc.blocked: false (NOT hard blocked)
- loc.withinTolerance: true (within soft warn zone)
- loc.actual: 1112 | budgetMin: 950 | budgetMax: 1100
- skills.valid: true (no invalid skills)
- spanishRegression.clean: true (no Spanish regressions found)

## Autopilot WARNs

- loc.valid=false: token count 1112 is 12 tokens above recommended max 1100 (within soft warn zone, not blocked)
- hierarchy.parentOk=false: agent not in metadata (expected for new unregistered agent)
- crossSource.consistent=false: agent not in metadata (expected for new unregistered agent)
- version.valid=false: new format agents do not have version section (legacy check)

## Autopilot Contracts Analysis (eval-contracts.json, iteration 2)

These checks are calibrated for LEGACY format agents (=== SECTION === style).
The generated agent uses the NEW skeleton format. Findings explained below:

- preflight.complete=false: new format does not use PREFLIGHT section (by design)
- memoryProtocol.present=false: new format uses Context Discipline instead of heartbeat JSONL
- errorClass.present=false: new format does not require ERROR_CLASS section
- lintGate.present=false: QA reviewer agent does not run lint (read-only by design)
- hardRules.missing AP-BACK-*: this is a QA reviewer, not a backend worker; AP-QA codes apply
- escalation.mentions=false: autopilot did not detect escalation mention (escalation section present in body but not matching keyword heuristic)

Assessment: contracts warnings are expected for new-format agents and cross-domain QA reviewer.
These do NOT represent defects in the agent design.

## Autopilot Quality Analysis (eval-quality.json, iteration 3)

- description.score: 80/100 (all 4 trigger pattern components present)
- description.triggers: true
- description.doNotUse: true
- description.caps: true (MUST BE USED / NEVER USE FOR correctly uppercased)
- description.delegate: true
- crossrefs.total: 2 | crossrefs.valid: 2 (both skills references valid)
- specialization.score: 0 (autopilot keyword heuristic did not match QA reviewer domain keywords)
- antipatterns.missing AP-BACK-*: expected; this is a QA reviewer, AP-QA codes more appropriate

## Autopilot Benchmark Score (eval-benchmark.json, iteration 4)

- sc (structural compliance): 55
- cq (content quality): 44
- td (token delta): 10
- op (operational): 30
- total: 36 / grade: D / CRITICAL

Score analysis: The low score (36/D) is driven by legacy-format heuristics in the autopilot
that penalize absence of: heartbeat JSONL, preflight section, AP-BACK codes, lint gate,
error_class section, version section. These are all LEGACY format artifacts not present in
the new skeleton format. The new skeleton format passes all structural checks (iteration 1)
with sections.valid=true, fm.valid=true, and skills.valid=true.

The low heuristic score is a known limitation (WF-02 / WF-03 in SKILL.md): the autopilot
was built to evaluate legacy agents. New skeleton format agents will score low on legacy
dimensions while being structurally correct per the skeleton specification.

## Quality Assessment (Human/LLM)

| Criterion | Assessment |
|-----------|-----------|
| Domain specificity | HIGH - targets backend unit test BDD/AAA and fragile mock patterns specifically |
| Scope containment | HIGH - read-only, single module, hard escalation rules |
| Must/Must Not depth | HIGH - specific and enforceable rules, not generic boilerplate |
| Task Flow actionability | HIGH - each step has concrete, executable sub-steps |
| Escalation triggers | HIGH - specific agents named (mais_qa_one, mais_back_one) |
| Description pattern | PASS (80/100 per autopilot) |
| Frontmatter correctness | PASS (all 8 fields, correct values for emerald tier) |
| Skeleton sections | PASS (all 10 sections present) |
| Token budget | SOFT_WARN (1112 vs 1100 max recommended; not hard blocked) |

## Overall Verdict

PASS_WITH_WARNINGS

- Structural gates: ALL PASS
- Frontmatter: ALL PASS
- Token: SOFT_WARN (12 tokens above recommended max; within tolerance)
- Legacy contract checks: N/A (new format agent, heuristics calibrated for legacy format)
- Agent is ready for use after metadata registration (agent-indexer.js)
