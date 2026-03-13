# Phase 2 Content Quality Scores -- mais_qa_worker_two
# Mode: CORRECT (B) -- Content Improvement
# Rubric source: references/grading-system.md Phase 2

---

## BEFORE Correction

### Sub-dimension Scores (0-100)

| Dimension | Weight | Score | Weighted |
|-----------|--------|-------|---------|
| Description precision | 30% | 62 | 18.6 |
| Rule quality (Must Not) | 30% | 35 | 10.5 |
| Task Flow depth | 25% | 72 | 18.0 |
| Escalation specificity | 15% | 38 | 5.7 |
| **Phase 2 Total** | 100% | **52.8** | **52.8** |

### Scoring Rationale BEFORE

**Description precision (62/100)**
- Has MUST/Do NOT/NEVER/DELEGATE keywords -- structural credit.
- Triggers are redundant: "peer review of qa_w_1 output" appears in 3 different phrasings
  within the same description field (in MUST section, in DELEGATE section, in Do NOT).
- "scoped module" is vague -- no specification of what files or scope boundaries.
- "flaky test detection... assigned within scoped module" -- "scoped module" undefined.
- DELEGATE section literally repeats the 3 MUST triggers verbatim without adding specificity.
- No distinction between when to use vs qa_worker_one for overlapping tasks.
- Band: 50-69 (mix of specific and vague).

**Rule quality / Must Not (35/100)**
- "NEVER modify qa_w_1 output tests autonomously" -- functional but "autonomously" is undefined.
  Does this mean "without approval" or "under any circumstances"? No example given.
- "Do not ignore trivial asserts even if few" -- no example of what constitutes a trivial assert.
- "Do not assume flaky tests are acceptable" -- purely generic, applies to every QA agent.
- "Do not ignore shared mutable state between tests" -- no example of what mutable state looks like.
- "Do not approve snapshot tests on business logic" -- slightly better but no code example.
- AP-QA-002 and AP-QA-003 missing entirely from Must Not rules (autopilot confirms).
- Band: 30-49 (predominantly vague, structural text without real guidance).

**Task Flow depth (72/100)**
- EXECUTION has 7 concrete steps with grep commands -- good operational depth.
- TECHNICAL_DEPTH section adds 4 additional checks with specific grep patterns.
- Steps 1-7 are crammed into 2 lines total, making them hard to parse independently.
- "STEP 1: Read full test file" lacks specificity on what artifacts to produce.
- No Clarify step in skeleton format -- PREFLIGHT serves this role but is inline.
- Design phase (choosing what to check) is absent -- jumps from read to run.
- Band: 70-89 (mostly specific, 1-2 items need sharpening).

**Escalation specificity (38/100)**
- Only concrete escalation condition: "F0 failure -> HALT + escalate to Diamond immediately".
  But F0 failure is undefined -- what constitutes an F0 failure for a reviewer?
- "If finding requires a code fix or spec is ambiguous: escalate" -- too broad.
  Any finding could theoretically require a fix. No threshold defined.
- "AMBIGUOUS_FINDING: escalate to Diamond BEFORE reporting" -- which Diamond?
  mais_qa_one is named elsewhere but not tied explicitly to AMBIGUOUS_FINDING rule.
- No numeric thresholds: no ">30% tests fail", no ">5% coverage regression" triggers.
- QUALITY_GATES section lists error taxonomy but escalation conditions are categorical,
  not quantitative. "FLAKY_PATTERN: escalate to qa_w_1, blocker" -- escalate when? always?
- Band: 30-49 (predominantly vague, no concrete conditions).

---

## AFTER Correction

### Sub-dimension Scores (0-100)

| Dimension | Weight | Score | Weighted |
|-----------|--------|-------|---------|
| Description precision | 30% | 88 | 26.4 |
| Rule quality (Must Not) | 30% | 87 | 26.1 |
| Task Flow depth | 25% | 82 | 20.5 |
| Escalation specificity | 15% | 85 | 12.75 |
| **Phase 2 Total** | 100% | **85.75** | **85.75** |

### Scoring Rationale AFTER

**Description precision (88/100)**
- Four specific MUST triggers: each names a concrete task type with clear scope.
  (1) "independent peer review... before PR approval" -- context-specific.
  (2) "flaky test detection on a specific .test.ts or .spec.ts file" -- file-type explicit.
  (3) "BDD/AAA pattern compliance check on a scoped test file" -- scoped and named.
  (4) "mock validation: confirm jest.mock/jest.fn targets external I/O, not domain logic" -- exact.
- Do NOT / NEVER USE FOR / DELEGATE sections are non-overlapping and specific.
- DELEGATE clarifies it triggers "after qa_worker_one delivers" -- timing is concrete.
- Minus 12 pts: still does not differentiate by project type (TS-only, could add vitest/jest).
- Band: 70-89 (mostly specific, minor items still benefit from sharpening).

**Rule quality / Must Not (87/100)**
- Each Must Not includes a concrete code example:
  - AP-QA-001 example: `expect(result).toBeDefined()` alone on a business rule.
  - AP-QA-002 example: `let user;` at module scope mutated between tests.
  - AP-QA-003 example: `jest.mock('./pricingEngine')` when pricingEngine is pure.
  - Snapshot example: `expect(order).toMatchSnapshot()` with computed price/status fields.
- "Calling Edit or Write on a .test.ts is a P0 scope violation" -- names the tool call explicitly.
- "report the gap and assign fix to qa_worker_one" -- concrete handoff instruction.
- All three AP-QA-001/002/003 codes now explicitly covered in Must Not.
- Minus 13 pts: "pure domain classes with no I/O" could have one more concrete domain example.
- Band: 70-89 (mostly specific, one item could be sharper).

**Task Flow depth (82/100)**
- Skeleton format with 6 numbered steps (Clarify/Inspect/Design/Implement/Validate/Report).
- Each step has 2-4 concrete sub-items with exact grep commands.
- Design step separates "what to analyze" from "how to run" (Implement step).
- Clarify step has explicit halt condition with error code.
- Minus 18 pts: step 6 (Report) has brief escalation note instead of a full escalation decision tree;
  format string for FAIL verdict is good but PASS format could be more explicit.
- Band: 70-89 (mostly specific, 1-2 items need minor sharpening).

**Escalation specificity (85/100)**
- Five concrete escalation triggers, each with a quantitative or structural condition:
  (1) "Ambiguous anti-pattern: cannot classify without spec context" -- clear category.
  (2) "Test failure >30%" -- numeric threshold, not generic "if tests fail".
  (3) "Coverage regression: lines drop >5% or branches drop >10% vs documented baseline" -- exact %.
  (4) "Spec conflict: test file covers different contract than source file interface" -- structural.
  (5) "Out-of-scope request: task asks to edit or rewrite any file" -- concrete trigger.
- Escalation format string defined: `ESCALATE mais_qa_one | condition: ... | file: ... | evidence: ...`
- Minus 15 pts: "documented baseline" assumes a baseline exists; no fallback defined for first run.
- Band: 70-89 (mostly specific, minor edge case missing).

---

## Phase 2 Delta

| Dimension | Before | After | Delta |
|-----------|--------|-------|-------|
| Description precision | 62 | 88 | +26 |
| Rule quality (Must Not) | 35 | 87 | +52 |
| Task Flow depth | 72 | 82 | +10 |
| Escalation specificity | 38 | 85 | +47 |
| **Phase 2 Total** | **52.8** | **85.75** | **+32.95** |

Phase 2 improvement: +32.95 points (+62.4% relative gain).
