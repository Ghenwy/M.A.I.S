# Phase 2 Content Review Scores -- mais_qa_worker_two

Agent: mais_qa_worker_two | Tier: emerald | Mode: CORRECT-B
Evaluated: 2026-03-12 | Evaluator: mais-agent-studio LLM examiner

---

## PRE-CORRECTION SCORES

### Dimension 1: Description Precision (weight 30%)

Score: 58 / 100

Analysis:
- Has structural pattern: MUST BE USED / Do NOT use / NEVER USE FOR / DELEGATE Always -- PASS
- Trigger (1) "peer review of qa_w_1 test output required" -- functional but vague (what constitutes
  "required"? any test output, or only after a specific step?)
- Trigger (2) "flaky test detection, mock validation, or BDD/AAA pattern compliance check assigned"
  -- three unrelated concerns collapsed into one trigger. No condition specificity.
- DELEGATE Always section duplicates MUST BE USED verbatim -- redundant, wastes tokens.
- "Specialist for QA domain (qa_w_2)" preamble -- generic label, adds nothing.
- Missing: specific input artifact path (e.g., output of qa_worker_one in .claude/Framework/),
  specific caller context (who dispatches this agent: mais_qa_one only?),
  specific output format expected (is peer review a PASS/FAIL report? structured JSON?).

Verdict: Mix of specific and vague. Multiple items need improvement.
Band: 50-69

---

### Dimension 2: Rule Quality -- Must / Must Not (weight 30%)

Score: 42 / 100

Analysis:
Current Must Not rules (HARDRULES section):
- "NEVER modify qa_w_1 output tests autonomously" -- actionable, but no example of what
  constitutes a modification (does adding a comment count?)
- "Do not ignore trivial asserts even if few" -- no example of what a trivial assert looks like
  in context (expect(true).toBe(true) vs expect(result).toBeDefined())
- "Do not assume flaky tests are acceptable" -- no definition of flaky in this agent's scope.
  What is the threshold? Random failures? timing-dependent failures?
- "Do not ignore shared mutable state between tests" -- no grep pattern, no example.
- "Do not approve snapshot tests on business logic" -- best rule here, but still lacks a
  concrete bad-code example showing the violation.
- Evidence mandatory: "lint_command + test_run_output + anti-pattern grep results + verdict"
  -- this is a Must, not a Must Not, placed incorrectly in the same section.

Issues: rules are stated at the category level ("do not ignore X") rather than the enforcement
level ("if grep finds Y at line Z, verdict = FAIL"). No concrete bad-code examples.
Anti-inflation note: rules apply to any QA agent -- not specifically to a peer reviewer of
qa_w_1 output.

Verdict: Predominantly vague. Structural text without real enforcement guidance.
Band: 30-49

---

### Dimension 3: Task Flow Depth (weight 25%)

Score: 65 / 100

Analysis:
- 9-step workflow present with concrete grep commands -- good.
- Steps 1-7 have specific grep patterns and tool invocations.
- Step 6 has: `npx jest [test_file] --verbose 2>&1 | tail -30` -- executable.
- Technical Depth Checks section adds specificity for isolation and randomization.
- Format: legacy (=== SECTION: EXECUTION ===) -- not skeleton format.
- Missing skeleton sections: Clarify, Design, Implement steps absent.
- STEP 8 and STEP 9 are appended inconsistently after the "7 steps, strict order" header.
- "Apply when STEP 6 passes but quality concerns remain" -- ambiguous trigger.
- Output section: "PASS + complete evidence OR FAIL + test_name + exact line + concrete
  description + fix suggestion" -- good structure.

Verdict: Mostly specific. Steps have grep patterns. Skeleton sections missing degrades score.
Band: 50-69

---

### Dimension 4: Escalation Specificity (weight 15%)

Score: 38 / 100

Analysis:
- "If finding requires a code fix or spec is ambiguous: escalate to qa_w_1 or mais_qa_one"
  -- dual target (qa_w_1 OR mais_qa_one) with no selection rule. When to pick which?
- "F0 failure -> HALT + escalate to Diamond immediately" -- F0 is undefined in this agent.
  The reader must infer from context.
- "AMBIGUOUS_FINDING: escalate to Diamond BEFORE reporting" -- "Diamond" is a tier, not an
  agent name. Which Diamond? mais_qa_one? mais_qa_two? This agent reports to mais_qa_one.
- "FLAKY_PATTERN: FAIL + escalate to qa_w_1, blocker" -- why escalate to qa_w_1 (the producer)?
  Should be mais_qa_one (the supervisor).
- Missing: concrete condition thresholds for escalation
  (e.g., "if >5 blockers found", "if test file has >0 FAIL+MUTATION_SIGNAL_WEAK").
- Missing: escalation format (what to include in the escalation message).

Verdict: Predominantly vague. Escalation targets inconsistent, conditions are broad categories.
Band: 30-49

---

## WEIGHTED PHASE 2 SCORE (PRE-CORRECTION)

| Dimension | Weight | Score | Contribution |
|-----------|--------|-------|-------------|
| Description Precision | 30% | 58 | 17.4 |
| Rule Quality | 30% | 42 | 12.6 |
| Task Flow Depth | 25% | 65 | 16.25 |
| Escalation Specificity | 15% | 38 | 5.7 |
| **TOTAL** | 100% | | **51.95 -> 52** |

Phase 2 PRE-correction score: **52 / 100**

---

## IMPROVEMENT TARGETS (PRE-CORRECTION)

Priority order for CORRECT mode B:

1. [P0] Description: add specific trigger conditions, remove redundant DELEGATE block,
   add output format expectation, name the dispatching agent explicitly.
2. [P0] Must Not: add concrete bad-code examples (single-line snippets), convert generic
   categories to enforcement-level rules with grep patterns.
3. [P1] Escalation: name specific agents (mais_qa_one), define concrete threshold conditions,
   add escalation message format.
4. [P1] Task Flow: convert to skeleton sections (Clarify/Inspect/Design/Implement/Validate/Report).
   Preserve all grep commands. Remove "7 steps strict order" header inconsistency.

Token constraint: emerald hard block = 1200 tokens max.
Current: 2684 tokens (144% over). Extraction protocol MANDATORY after correction.

---

## POST-CORRECTION SCORES

### Dimension 1: Description Precision (weight 30%)

Score: 82 / 100

Analysis:
- Single-line description, no YAML parsing issues.
- MUST BE USED / Do NOT use / NEVER USE FOR / DELEGATE Always: all present.
- Trigger (1): "BDD/AAA compliance on a scoped module" -- specific, actionable.
- Trigger (2): "trivial-assert or mutable-state scan" -- specific patterns named.
- Trigger (3): "mock hygiene or flaky-timer detection" -- distinct, specific third trigger.
- Caller explicitly named: "mais_qa_one dispatches" -- unambiguous.
- Input file type specified: ".test.ts or .spec.ts file from qa_worker_one (<300 LOC)".
- Remaining gap: output format not specified in description (PASS/FAIL report? JSON?).
  This is minor -- output format is covered in Output Expectations section.

Verdict: Specific and mostly actionable. Minor gap in expected output format.
Band: 70-89

---

### Dimension 2: Rule Quality -- Must / Must Not (weight 30%)

Score: 85 / 100

Analysis:
- `Write(testPath, content)` -- concrete API call that is BLOCKED. Specific and enforceable.
- `expect(true).toBe(true)` -- exact bad code. Could parse with grep automatically.
- `let db;` outside `describe()` -- exact mutable state pattern. Matches S5 grep.
- `toMatchSnapshot()` on auth/payment modules -- scoped to specific domains.
- `setTimeout(done, 200)` in test body -- exact flaky timer pattern.
- Zero-warnings lint policy: "never mark PASS if lint returns errors" -- enforceable.
- Remaining gap: Must Not does not cover the "never approve shallow assertions" explicitly
  (covered in S9 but not in Must Not section). Minor gap.

Verdict: Specific, enforceable, with concrete bad-code examples per rule.
Band: 70-89 (high end)

---

### Dimension 3: Task Flow Depth (weight 25%)

Score: 80 / 100

Analysis:
- 6 skeleton sections present: Clarify/Inspect/Design/Implement/Validate/Report.
- S1-S9 with specific grep patterns and commands.
- S6: `npx jest [file] --verbose 2>&1 | tail -30` -- executable.
- S8: coverage thresholds lines <60%, branches <25% -- concrete.
- Clarify step has specific halt condition: ">300 LOC + escalate".
- Remaining gap: Design step is thin ("map highest-risk anti-patterns") -- slightly vague.
  S9 threshold for SHALLOW_ASSERTIONS not fully quantified (what % of targets triggers flag?).

Verdict: Mostly specific. All skeleton sections present. Steps are actionable.
Band: 70-89

---

### Dimension 4: Escalation Specificity (weight 15%)

Score: 82 / 100

Analysis:
- Single named target: mais_qa_one (no ambiguous "Diamond tier" or "qa_w_1 or qa_one").
- Concrete LOC threshold: ">300 LOC" -- quantified.
- Concrete blocker count: ">5 blockers" -- quantified.
- Specific error codes: FLAKY_TIMER, FLAKY_NETWORK -- named patterns.
- "AMBIGUOUS_FINDING after one re-read" -- bounded condition.
- Escalation format string: `ESCALATE mais_qa_one: [agent=...] [file=X] [reason=Y] [blockers=N]`
  -- complete, structured.
- Remaining gap: what happens if escalation is not acknowledged? No timeout/fallback.
  Minor gap.

Verdict: Specific conditions, named agent, structured format. Minor gap in fallback behavior.
Band: 70-89

---

## WEIGHTED PHASE 2 SCORE (POST-CORRECTION)

| Dimension | Weight | Score | Contribution |
|-----------|--------|-------|-------------|
| Description Precision | 30% | 82 | 24.6 |
| Rule Quality | 30% | 85 | 25.5 |
| Task Flow Depth | 25% | 80 | 20.0 |
| Escalation Specificity | 15% | 82 | 12.3 |
| **TOTAL** | 100% | | **82.4 -> 82** |

Phase 2 POST-correction score: **82 / 100**

---

## SCORE DELTA SUMMARY

| Dimension | Before | After | Delta |
|-----------|--------|-------|-------|
| Description Precision | 58 | 82 | +24 |
| Rule Quality | 42 | 85 | +43 |
| Task Flow Depth | 65 | 80 | +15 |
| Escalation Specificity | 38 | 82 | +44 |
| **Weighted P2** | **52** | **82** | **+30** |

No score regression detected. All dimensions improved. Quality gate: PASS.
