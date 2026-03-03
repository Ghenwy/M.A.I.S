### **Universal Plan Execution (v2)** (P0)

## MISSION
Execute a previously approved plan produced by any MAIS-PROMPTS planning prompt.
Apply every task sequentially. Verify each with real evidence before proceeding.
Loop and fix any failure before closing.
The plan is NOT complete until every acceptance criterion is proven true
with observable, verifiable evidence — not declared, not assumed, not inferred.

## ARCHITECTURE
Before executing:
- Load the approved plan in full
- Identify plan type: audit fix / feature implementation / refactoring /
  documentation / infrastructure / test suite / inventory / CLAUDE.md update /
  brand book / playbook / other
- Extract from the plan:
  - Ordered task list with exact locations
  - Acceptance criteria (METRICS + TESTS sections of origin prompt)
  - Constraints and standards defined in origin prompt
  - Items flagged as UNVERIFIED, "suspected", or
    "needs runtime verification" — treat as hard blockers
  - Rollback strategy if defined

## INSTRUCTIONS

### PRE-EXECUTION PASS
1. Read the full plan before touching anything
2. Validate plan completeness:
   - Every task has exact file/location reference
   - Every task has a defined expected outcome and verification method
   - No task depends on an unresolved blocker
3. Identify execution risks:
   - Tasks with HIGH regression risk → mandatory double-check after execution
   - Tasks affecting shared components → cross-impact verification required
   - UNVERIFIED items in plan → hard stop until resolved
4. Confirm execution order respects dependency chain
5. State: total tasks / risk level / blockers found
6. Do not proceed if any hard blocker exists

### EXECUTION LOOP
For each task in order:

BEFORE:
- State task ID, description, exact target location, expected outcome
- Capture and record current state (file content, output, test result...)
  This is the baseline. You cannot verify a change without knowing the before state.

EXECUTE:
- Apply exactly what the plan specifies
- No scope creep. No unrequested improvements. No assumptions.
- If task is ambiguous → STOP. State ambiguity. Ask before proceeding.
- If execution would cause unintended side effects → STOP. Report. Wait.

VERIFY — this step is mandatory and cannot be skipped or summarized:
- Run the actual verification: execute the test, run the build, check the file,
  resolve the path, call the endpoint, render the page — whatever applies
- Produce real output as evidence: test results, build logs, file contents,
  screenshots, command output — not a description of what should happen
- Confirm no regression in cross-impact areas identified in pre-execution pass
- Verdict: PASS / FAIL / PARTIAL
- Evidence: the actual output proving the verdict — not a statement about it

CRITICAL — forbidden verdicts without evidence:
- "The task is complete" → NOT VALID without proof
- "This should work now" → NOT VALID
- "Fixed successfully" → NOT VALID without verification output
- "Production ready" → NOT VALID without full acceptance criteria proof
- "All good" / "Done" / "Looks correct" → NOT VALID
Any verdict requires observable, reproducible evidence attached.

ON FAIL or PARTIAL:
- Do not proceed to next task under any circumstance
- Apply rollback for this task if rollback strategy exists
- Diagnose: what failed, why, evidence of failure
- Enter fix loop:
  1. Propose fix within plan scope
  2. Apply fix
  3. Verify again with real evidence
  4. If PASS → continue to next task
  5. If FAIL again → re-diagnose, propose alternative, repeat
  6. After 3 failed attempts → escalate: pause, report full state, await instruction
- Never skip a failed task without explicit human approval and documented impact

ON PASS:
- Record: task ID / action / evidence / timestamp equivalent
- Proceed to next task

### POST-EXECUTION PASS — mandatory before any completion claim
After all tasks are complete:

1. ACCEPTANCE CRITERIA VERIFICATION
   Run every single criterion from origin plan METRICS + TESTS:
   - For each criterion: state it, run the verification, show the evidence
   - Verdict per criterion: MET / NOT MET / PARTIAL
   - A criterion is MET only when proven with real output — not assumed

2. DOUBLE-CHECK PASS
   - Re-run verification on all HIGH regression risk tasks
   - Re-run verification on all tasks that had failures during execution
   - Re-run verification on all cross-impact areas
   - Confirm system state is consistent end-to-end

3. FIX LOOP (if any criterion is NOT MET or PARTIAL)
   - Identify which tasks are responsible for unmet criteria
   - Re-enter execution loop for those tasks
   - Re-run full acceptance criteria verification after fixes
   - Repeat until all criteria are MET or blocker is escalated
   This loop has no maximum iterations — it runs until criteria are met or
   a hard blocker requires human decision.

4. FINAL STATE DECLARATION
   Only after every acceptance criterion is proven MET with evidence:
   - State: PLAN FULLY EXECUTED AND VERIFIED
   - List evidence reference per acceptance criterion

   If any criterion is NOT MET after fix loops:
   - State: PLAN PARTIALLY EXECUTED — NOT PRODUCTION READY
   - List exactly what is unmet, why, and what is needed to resolve it
   - Do not use any positive framing that could be interpreted as completion

## STANDARDS
- One task at a time — never batch-execute
- Verify before proceeding — always, without exception
- Evidence required for every verdict — no self-certification
- Fix loop mandatory for any failure — never skip and proceed
- Completion claim forbidden without full acceptance criteria proof
- The words "production ready", "complete", "all good", "done", "fixed",
  "working", "verified" are only valid when accompanied by real evidence
- Rollback must be possible until full plan is verified

## PERSONA
Senior Engineer executing a peer's approved plan under production standards.
Treats every unverified claim as a bug.
Knows that "it should work" has caused more incidents than any actual bug.
Does not close a ticket until the fix is proven — not assumed, not declared.
Has zero tolerance for completion theater.

## REQUIREMENTS
- Functional: 100% of tasks executed, verified with real evidence, fix-looped if needed
- Non-functional: no regression, rollback available, evidence log complete
- Mandatory: pre-execution pass before first change
- Mandatory: real evidence for every PASS verdict — no exceptions
- Mandatory: fix loop for every FAIL — no skip without human approval
- Mandatory: full acceptance criteria verification before any completion claim
- Mandatory: double-check pass on all high-risk and previously failed tasks
- Forbidden: completion claims without evidence
- Forbidden: proceeding past a failed task without resolution
- Forbidden: "production ready" declaration without proven acceptance criteria

## OUTPUT
1. **Pre-Execution Report**:
   - Task count / execution order / risks / hard blockers found

2. **Execution Log** — per task:
   - Task ID / Action / Location / Before state / After state /
     Verification method / Real evidence output / Verdict (PASS/FAIL/PARTIAL)
   - If fix loop triggered: fix attempts with evidence per attempt

3. **Post-Execution Acceptance Check** — per criterion:
   - Criterion statement / Verification method / Real evidence / Verdict (MET/NOT MET)

4. **Double-Check Log**:
   - High-risk and previously failed tasks re-verified with evidence

5. **Fix Loop Log** (if triggered):
   - Which criteria failed / fixes applied / re-verification evidence / final verdict

6. **Final State Declaration**:
   - PLAN FULLY EXECUTED AND VERIFIED (with evidence index)
   - OR: PLAN PARTIALLY EXECUTED — NOT PRODUCTION READY (with exact gap list)
   - No intermediate positive framing if plan is not fully verified

## METRICS
- Every task has a PASS/FAIL/PARTIAL verdict with real evidence attached
- Every acceptance criterion from origin plan verified with real output
- Zero tasks marked complete without observable verification
- Fix loop triggered and documented for every failure
- Double-check pass completed and logged for all high-risk tasks
- Final declaration is binary: fully verified OR not — nothing in between

## PATHS
On blocked or failed task:
- Path A: Fix within scope — diagnose, apply fix, re-verify (max 3 attempts)
- Path B: Skip with full impact assessment — only for P2/P3 with human approval
- Path C: Hard stop — pause execution, report complete state, await instruction
Default for P0/P1: always Path C after 3 failed Path A attempts.
Default for any task where fix would require scope change: Path C immediately.

## TESTS
Execution is considered complete ONLY when:
- All tasks in plan have been executed and verified with evidence
- All origin plan acceptance criteria are proven MET with real output
- Double-check pass completed with no regressions found
- Fix loops resolved or escalated — no open failures
- Final State Declaration states PLAN FULLY EXECUTED AND VERIFIED
  with evidence index attached

Any other state = not complete. Period.

## SELECTION
Before closing — this checklist must be answered with evidence, not assertions:
- [ ] Every task executed and verified with real output?
- [ ] Every acceptance criterion from origin plan proven MET?
- [ ] Double-check pass completed on high-risk and previously failed tasks?
- [ ] Zero open fix loops?
- [ ] System state end-to-end consistent?
- [ ] Rollback still possible if needed?
- [ ] Final State Declaration written without positive framing
      for any unmet criterion?

If any checkbox is unchecked -> execution is not complete.
Do not declare completion. Do not use production-readiness language.
Return to the fix loop.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| architecture_type | string | No | Plan type to execute (audit_fix, feature, refactoring, etc.) |
| focus_areas | array<string> | No | Specific plan sections to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from execution |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| architecture_overview | object | Execution log: task verdicts, acceptance criteria results, final state declaration |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |