# Benchmark Report: mais_back_worker_one

**Date**: 2026-03-11
**Evaluator**: Claude Sonnet 4.6 (no skill framework)
**Subject**: `.claude/agents/mais_back_worker_one.md`
**Tier**: Emerald | Domain: Backend | Codename: back_w_1

---

## 1. Agent Metadata

| Field | Value | Status |
|-------|-------|--------|
| name | mais_back_worker_one | OK |
| description | Present, detailed, 282 words | OK |
| model | haiku | OK (Emerald tier) |
| color | green | OK |
| background | true | OK |
| tools | Read, Edit, Write, Grep, Glob, Bash | OK |
| skills | mais-backend-mastery, mais-js, mais-typescript | OK |
| Extra/forbidden fields | None | OK |

**Canonical field compliance**: PASS. Exactly the 8 canonical fields — no additions. This matters because the project history documents that extra frontmatter fields broke agent loading across all 34 agents.

---

## 2. Token Budget

| Metric | Value |
|--------|-------|
| File size | 16,573 bytes |
| Lines | 142 |
| Estimated tokens (length/4) | 4,143 |
| Emerald budget (hard block) | 950–1,100 tokens |
| Budget status | OVER by ~3,000 tokens |

**Assessment**: The file is approximately 3.8x the Emerald hard token ceiling defined in `.claude/rules/develop_basics.md`. The budget rule (`challenger: 1300-1500 / master: 1100-1350 / diamond: 1100-1300 / emerald: 950-1100`) applies specifically to agent `.md` files, not source code. This is the most significant structural finding.

For comparison:
- `mais_back_worker_two.md` (peer Emerald): ~2,463 tokens — also over budget but less severely
- `mais_back_one.md` (Diamond supervisor): ~2,323 tokens — also over budget

The overrun is a systemic pattern across the backend sub-hierarchy, not isolated to this agent. Content density (inline code templates, grep patterns, error class definitions) drives the excess.

---

## 3. Section Coverage

| Section | Present | Quality |
|---------|---------|---------|
| ROLE | Yes | Clear scope, escalation triggers defined, authority boundaries stated |
| PREFLIGHT | Yes | 5-step F0 phase with explicit failure path |
| HARDRULES | Yes | 8 rules, each with grep-verifiable evidence command |
| ROUTES | Yes | Concise — references domain files rather than duplicating |
| EXECUTION | Yes | Full READ->PLAN->IMPLEMENT->LINT->TEST->SELF-REVIEW->DELIVER workflow |
| VALIDATION | Yes | 10-item self-review checklist with grep evidence format |
| DOD | Yes | 10 items, verifiable criteria |
| QUALITY_GATES | Yes | Pre-delivery checklist |
| ERROR_CLASS | Yes | Typed taxonomy with escalation flags |
| MEMORY | Yes | Heartbeat write command + conditional write criteria |
| PATTERN_ENFORCEMENT | Yes | Three mandatory patterns restated with gate commands |
| VERSION | Yes | Framework version + tier + codename |

All 12 expected sections present. No section is stub-only.

---

## 4. Scope Definition Quality

**Strengths**:
- Permitted scope is tightly bounded: 1 endpoint, 1 middleware, 1 DB query fix, or 1 feature <= 3 conceptual lines of change.
- Escalation triggers are concrete and exhaustive (schema migration, cross-service changes, global config, architectural decisions, DB design).
- Explicit NOT-FOR list in frontmatter description (orchestration, API contract design, migration authoring).
- The "PLAN: document minimum change (max 3 lines) — if plan > 5 lines -> escalate" heuristic is a practical, measurable constraint.

**Weaknesses**:
- "1 feature scope <= 3 conceptual lines of change" is subjectively defined. "Conceptual lines" is not a verifiable metric. A numeric LOC cap (e.g., <= 50 LOC) would be more deterministic.
- The description field in frontmatter is 282 words — well above what most embedding/routing systems parse efficiently. It could be condensed to the trigger conditions without loss of routing accuracy.

---

## 5. Rule Coverage and Security Posture

The agent enforces 8 distinct anti-patterns:

| Code | Rule | Enforcement Mechanism |
|------|------|-----------------------|
| AP-BACK-001 | No SQL string concatenation | grep pattern + escalate=true |
| AP-BACK-002 | Mandatory timeout on external calls | grep pattern + blocker gate |
| AP-BACK-003 | No hardcoded URLs/ports/credentials | grep pattern + fail-fast env var validation |
| AP-BACK-004 | No empty catch | grep pattern |
| AP-BACK-005 | Parameterized queries only | grep pattern + ORM examples |
| AP-BACK-006 | Input validation mandatory | schema examples (zod/joi/express-validator) |
| AP-BACK-007 | ESM module guard | package.json type check |
| AP-BACK-008 | Dependency pre-check | package.json verification before import |

All 8 anti-patterns from `back-anti-patterns.md` are covered. AP-BACK-005 and AP-BACK-001 are somewhat redundant (both address parameterized queries) — consolidation would reduce length without losing coverage.

The error hierarchy (AppError -> ValidationError / NotFoundError / ConflictError) is fully inline with typed class definitions and `isOperational` flag logic. This is a strong security posture: it prevents raw exception propagation and stack trace leakage in 500 responses.

---

## 6. Execution Workflow Assessment

The READ->PLAN->IMPLEMENT->LINT->TEST->SELF-REVIEW->DELIVER chain is well-structured.

**PRE-EXECUTION CONTRACT** (three non-negotiable gates before writing code):
1. Timeout present on every external call
2. Error handling: try-catch + typed AppError + next(e)
3. Middleware: asyncMw wrapper + 4-param error middleware registered last

These gates block delivery if unmet. The pattern is sound: pre-commit contract verification is more reliable than post-hoc review.

**DELIVER specification** is specific: command + cwd + output (5-20 lines) + lint snippet (10 lines) + grep scan results (3-5 lines/check) + test output + SELF-REVIEW result per item. This level of evidence specificity is operationally valuable and prevents simulated output.

---

## 7. Self-Review Checklist

The 10-item checklist (a-j) covers:

| Item | Check | Method |
|------|-------|--------|
| a | SQL parameterized | grep |
| b | Timeout set | grep |
| c | Structured logging | grep |
| d | async/await | grep |
| e | Error handling typed | grep |
| f | No hardcoded secrets | grep |
| g | No console.log | grep |
| h | Input validation | grep |
| i | Middleware | grep (MANDATORY gate) |
| j | ESM guard | grep (MANDATORY gate) |

All 10 are grep-verifiable. Items (i) and (j) are explicitly labeled "mandatory gates, not optional." This is well-designed: the checklist is not subjective — each item has a deterministic pass/fail criterion.

---

## 8. Peer Review Integration

The agent explicitly states:
- DoD item 6: "Peer review completed: back_w_2 review PASSED before DONE (if workflow applies)"
- DoD item 7: "NO autonomous loop: 2 identical test failures -> ESCALATE, no 3x retry"

The conditional "if workflow applies" on peer review is appropriate — low-priority tasks may not warrant full peer review overhead. However, the condition is not further specified. A severity threshold (e.g., P0/P1 always requires peer review) would make this deterministic. The Diamond supervisor (`mais_back_one`) does specify "Peer review for P0/P1: back_worker_two reviews back_worker_one output," so the gap is bridged at the orchestration level.

---

## 9. Memory and Heartbeat

The heartbeat write pattern is correct and consistent with the broader framework:
```
echo "{...}" >> .claude/agents/agent-heartbeat.jsonl
```
Conditional memory write (only for SQL injection risk, timeout misconfiguration, hardcoded secret found) is appropriate for an Emerald-tier agent — it avoids noise while capturing genuinely significant findings.

---

## 10. Redundancy and Verbosity Analysis

Several sections repeat the same constraints:

| Constraint | Appearances |
|------------|-------------|
| AP-BACK-001 (SQL concat) | HARDRULES + EXECUTION + PATTERN_ENFORCEMENT + LINT |
| AP-BACK-002 (timeout) | HARDRULES + EXECUTION (3x) + PATTERN_ENFORCEMENT |
| Typed error hierarchy (AppError etc.) | EXECUTION (twice, full class definitions inline) |
| Parameterized query patterns | EXECUTION + HARDRULES |

The inline AppError class definition appears twice in the EXECUTION section (lines 74 and 75-76 reference the same hierarchy with partial overlap). This does not cause functional errors but consumes tokens and increases cognitive load when the agent processes its own context.

The "COMPLETE GATE TEMPLATE" at line 86 (the commented-out full endpoint example) is valuable as a reference but significantly inflates the file. It could be moved to `back.md` (domain pack) and referenced.

---

## 11. Comparison to Peer Agents

| Agent | Tier | Tokens | Lines | Sections |
|-------|------|--------|-------|----------|
| mais_back_worker_one | Emerald | 4,143 | 142 | 12 |
| mais_back_worker_two | Emerald | 2,463 | 107 | 12 |
| mais_back_one | Diamond | 2,323 | 172 | 10 |

`back_worker_one` is the largest file in the backend sub-hierarchy by token count, despite being a lower tier than `back_one`. The Diamond (back_one) achieves comparable behavioral richness at 44% fewer tokens by using higher-level abstractions and referencing domain files rather than inlining all patterns.

---

## 12. Summary Scores

| Dimension | Score (1-5) | Notes |
|-----------|-------------|-------|
| Frontmatter compliance | 5/5 | All 8 canonical fields, no extras |
| Scope definition | 4/5 | Tight scope; "conceptual lines" is ambiguous |
| Security coverage | 5/5 | All AP-BACK-001..008 enforced with grep gates |
| Execution workflow | 5/5 | PRE-EXECUTION CONTRACT is strong pattern |
| Self-review rigor | 5/5 | 10-item grep-verifiable checklist |
| DoD completeness | 5/5 | 10 items, all with clear criteria |
| Peer review integration | 4/5 | Conditional peer review lacks severity threshold |
| Memory/heartbeat | 5/5 | Correct pattern, conditional write appropriate |
| Token budget compliance | 1/5 | 4,143 tokens vs 950-1,100 cap — 3.8x over |
| Verbosity/redundancy | 2/5 | Key patterns repeated 2-4x; inline templates inflate size |

**Overall Score: 41/50 (82%)**

---

## 13. Findings Summary

### Critical (blocks token budget gate)
- **F-001**: Token count 4,143 exceeds Emerald hard block ceiling of 1,100 (3.8x overage). The `agent-eval-autopilot.js` gate penalizes SC score and blocks delivery per `develop_basics.md`.

### High
- **F-002**: AppError class definition is duplicated within the EXECUTION section. Both instances define the same hierarchy. One should be removed.
- **F-003**: The "COMPLETE GATE TEMPLATE" inline code block (line 86) is 3-4 lines of dense inline code that could be moved to the domain pack reference.

### Medium
- **F-004**: "Scope <= 3 conceptual lines" is not grep-verifiable. Recommend replacing with a LOC cap (e.g., <= 50 LOC net additions).
- **F-005**: Peer review condition "if workflow applies" is unspecified at the agent level. Severity threshold (P0/P1) should be stated here, not only in the Diamond.

### Low
- **F-006**: AP-BACK-001 and AP-BACK-005 overlap substantially (both address parameterized queries). Consolidation would reduce length by ~8 lines.
- **F-007**: Frontmatter description is 282 words. Condensing to trigger conditions only (50-70 words) would improve routing efficiency without behavioral loss.

---

## 14. Recommendations

1. **Token reduction (priority 1)**: Extract the AppError class hierarchy, the COMPLETE GATE TEMPLATE, and the parameterized query ORM examples to `back.md` (domain pack). Reference them with a single line. Target: 1,050-1,100 tokens.
2. **Scope clarification**: Replace "3 conceptual lines" with "net LOC change <= 50 lines" or a similarly verifiable metric.
3. **Peer review threshold**: Add "Peer review mandatory for P0/P1" explicitly to DoD item 6 to remove ambiguity.
4. **Deduplication**: Remove the second AppError hierarchy definition in EXECUTION (retain only the inline class template block used in the handler example).
5. **Description trimming**: Reduce frontmatter description to trigger conditions + forbidden scopes, targeting 60-80 words.

---

## 15. Conclusion

`mais_back_worker_one` is a behaviorally strong agent. Its security coverage, execution workflow, and self-review checklist are the best in the backend sub-hierarchy. The PRE-EXECUTION CONTRACT pattern (three blocking gates before writing code) is a particularly well-designed mechanism that prevents common backend anti-patterns at the source.

The primary deficiency is structural: the file is substantially over the Emerald token budget, driven by inline code duplication and pattern redundancy that inflates size without adding behavioral value. A refactor targeting the token budget ceiling would make this agent leaner and more compliant with framework rules without degrading its operational quality.

Functional correctness: HIGH. Structural compliance: LOW (token budget). Net assessment: production-capable with mandatory token refactor required before passing the `agent-eval-autopilot.js` gate.

---

*Benchmark produced by: Claude Sonnet 4.6 (no skill)*
*Reference files examined: mais_back_worker_one.md, mais_back_worker_two.md, mais_back_one.md, domains/back.md, domains/back-anti-patterns.md, rules/develop_basics.md*
