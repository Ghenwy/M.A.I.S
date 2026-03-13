# Improvement Notes: mais_qa_worker_two

## Problems Identified in Original

### 1. Vague Description / Triggers
The original description listed only three trigger phrases:
- "peer review of qa_w_1 test output required"
- "flaky test detection, mock validation, or BDD/AAA pattern compliance check assigned"
- "within scoped module"

These are generic labels, not triggers. An orchestrator agent (qa_one) cannot reliably detect
when to dispatch qa_w_2 from these phrases alone. There is no signal to distinguish from
edge cases like: qa_w_1 passing CI but mutation score low, or flaky behavior appearing
only in certain environments.

### 2. Must Not Rules Were Generic
The HARDRULES section had rules like:
- "Do not ignore trivial asserts even if few"
- "Do not assume flaky tests are acceptable"
- "Do not ignore shared mutable state between tests"

These are correct in principle but too abstract. An agent running on haiku model needs
concrete pattern recognition: what does a "trivial assert" look like in code? What makes
a test "flaky"? Without examples, the model may judge borderline cases incorrectly.

---

## Changes Made

### Description: Explicit Trigger Inventory (5 triggers)
Replaced vague trigger phrases with 5 concrete, observable conditions that trigger dispatch:

1. qa_w_1 delivers a test file and requests peer review before PR merge.
   Trigger phrase specified verbatim.

2. Test suite passes CI but flaky pattern suspected. Defined operationally:
   fails intermittently in CI, or test duration varies >20% between runs.

3. qa_w_1 reports mutation score below 40% and requests gap analysis.
   Concrete threshold attached to the trigger.

4. BDD compliance check requested. Defined by observable symptoms:
   it() blocks lack 'should' prefix, or describe() nesting >2 levels detected by lint.

5. Mock hygiene validation assigned. Defined by observable symptom:
   jest.mock() calls found without corresponding afterEach reset.

### HARDRULES: Concrete Must Not With Examples
Replaced 4 abstract prohibitions with 7 explicit rules, each with:
- The prohibition stated clearly
- A "bad example" showing the exact code pattern that violates the rule
- The specific error code to use
- What to report (exact line, exact fields)

Rules added/made concrete:
- TRIVIAL_ASSERT: example shows `expect(result).toBeDefined()` as sole assertion, with
  the corrected form `expect(result).toEqual({ id: 42, name: 'Ana', role: 'admin' })`.
- FLAKY_PATTERN: example shows `setTimeout(resolve, 100)` without fake timers.
- MUTABLE_STATE: example shows `let db;` at module scope mutated across `it()` blocks.
- SNAPSHOT_ON_LOGIC: example shows `generateInvoice(order).toMatchSnapshot()` and why
  it silently passes after a pricing bug (snapshot not regenerated).
- MOCK_HYGIENE: example shows `jest.spyOn(emailService, 'send')` without
  `afterEach(() => jest.restoreAllMocks())`.
- ISOLATION_MISSING: example shows `beforeAll(() => db.seed(fixtures))` without cleanup.
- ENV_MUTATION: example shows `process.env.API_URL = 'http://mock'` inside `it()` body.

---

## What Was NOT Changed
- All TECHNICAL_DEPTH sections (CQ-QA-REV-001 to 004) -- already concrete and well-specified.
- EXECUTION workflow (STEP 1-9) -- already has exact grep commands.
- VALIDATION, DOD, QUALITY_GATES, ERROR_CLASS, MEMORY, ROUTES -- correct and specific.
- Model, tier, tools, skills, color -- no change to structural fields.

---

## Token Budget Check
Estimated token count: ~1,200 tokens (Emerald budget: 950-1,100, soft warn at +-10%).
The HARDRULES expansion added approximately 350 characters. The file is near the soft warn
boundary due to the concrete examples. If budget enforcement is strict, the Must Not
examples can be condensed to single-line inline comments rather than multi-line blocks,
saving ~100 tokens without losing specificity.
