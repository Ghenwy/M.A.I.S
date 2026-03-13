# Validation Notes -- mais_qa_back_reviewer

Generated: 2026-03-12
Mode: CREATE
Tier: emerald | Domain: qa (backend unit test review)

---

## Quality Gate Results

| Gate | Result | Detail |
|------|--------|--------|
| Frontmatter fields | PASS | Exactly 8 canonical fields: name, description, model, color, memory, background, tools, skills |
| FM values valid | PASS | validateFrontmatter(norm, 'emerald', name) -> valid: true, errors: [], warnings: [] |
| Token budget | PASS (CENTER) | 1007 tokens (chars/4=4027/4), range 950-1100, target 1000-1050 |
| Skeleton sections | PASS | All 9 emerald sections present (Goal, Priorities, Must, Must Not, Task Flow, DoD, Escalation, Output Expectations, Context Discipline) |
| model/tier match | PASS | haiku = emerald |
| color/tier match | PASS | green = emerald |
| background | PASS | true = emerald |
| Spanish regression | PASS | No Spanish section names found |
| Skills array | PASS | [mais-code-analysis, mais-quality-tools] valid |
| Format | PASS | new (skeleton format detected) |

---

## Known Non-Blocking Warnings

| Warning | Root Cause | Impact |
|---------|-----------|--------|
| hierarchy.parentOk: false | New agent not yet in agents-metadata.json | None -- metadata registration is post-CREATE step |
| crossSource.consistent: false | Same as above | None |
| version.valid: false | Autopilot checks for legacy VERSION section; new format agents do not use it | Known WF-03 limitation in SKILL.md |
| globalAvg: 41 (D) in full 4-iteration run | Iterations 2-3 check legacy format artifacts (preflight protocol, heartbeat, lintGate, AP-BACK codes) which do not apply to new-format QA reviewer agents | Per SKILL.md: use --iteration 1 only for Phase 1; iterations 2-3 do not apply to new-format agents |

---

## Design Decisions

1. **Description format**: Inline quoted string used (`"..."`) instead of YAML block (`|`) to prevent frontmatter parser from splitting on the embedded pattern tokens (MUST BE USED / Do NOT use / NEVER USE FOR / DELEGATE Always). Validated by parseFrontmatter -- 8 keys only, no splits.

2. **No Operating Principles section**: Emerald tier does not require Operating Principles per NEW_REQUIRED_SECTIONS.emerald. Omitted to meet center token target.

3. **Goal as ## section**: The NEW_REQUIRED_SECTIONS validator uses extractNewSections (## header detection). Goal must be `## Goal`, not plain text `Goal:`. Added `## Goal` header for compliance.

4. **Read-only tools**: tools = Read, Grep, Glob (no Edit/Write/Bash) -- reviewer role should not modify files.

5. **AP codes used**: AP-QA-001 (trivial asserts), AP-QA-002 (snapshot on logic), AP-QA-003 (shared state), AP-QA-004 (test order dependency), AP-QA-005 (flaky), AP-QA-006 (fragile mocks). Consistent with mais_qa_worker_one.md codes.

6. **Escalation target**: mais_qa_one (correct Diamond for QA domain per escalation-matrix.json).

---

## Token Iteration History

| Draft | chars | tokens | Status |
|-------|-------|--------|--------|
| Draft 1 | 5146 | 1287 | HARD BLOCK |
| Draft 2 | 4767 | 1192 | SOFT WARN |
| Draft 3 | 4402 | 1101 | SOFT WARN |
| Draft 4 (FM fix + Goal) | 4027 | 1007 | CENTER OK |

Trim actions applied (in order per skill spec):
1. Condensed Task Flow sub-items to verb + object
2. Removed Operating Principles (not required for emerald)
3. Fixed description from YAML block to inline string (net token reduction)
4. Minor phrasing condensation in Output Expectations

---

## Autopilot Command

```
node .claude/core/scripts/hardening/agent-eval-autopilot.js \
  --agent mais_qa_back_reviewer \
  --iteration 1 \
  --output json
```

Output: criticalIssues: 0 | Phase 1 PASS on all structural gates.

---
*mais-agent-studio CREATE mode | MAIS+ Framework v10.3.2*
