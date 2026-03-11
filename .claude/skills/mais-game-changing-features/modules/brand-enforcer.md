# Brand Enforcer Module

Post-process validation against MAIS+ brand guidelines.

## HARD RULES

### BE-001: Mandatory Execution
This module MUST execute after P6.
- NO skip allowed
- 5 criteria check REQUIRED

### BE-002: Auto-Fix Required
IF any criterion FAILS:
- MANDATORY: Apply auto-fix
- MANDATORY: Re-validate
- IF still FAILS after 3 attempts: WARN but continue (soft fail)

---

## Purpose

Validates output against MAIS+ brand guidelines before finalizing. Runs as final quality gate to ensure consistency across all generated content.

---

## Validation Checklist

| Criterion | Check | Pass Criteria |
|-----------|-------|---------------|
| Color Hierarchy | Systems/Administration variants used correctly | No unauthorized color codes |
| Tone | Professional, direct, evidence-first | No emojis, no fluff, declarative sentences |
| Format | Tables for data, prose for narrative | Correct structure per content type |
| Language | Technical Spanish, ASCII 7-bit | No non-ASCII characters in rules/output |
| Scoring | Formula applied correctly | Weights sum to 100%, math verified |

---

## Output Format

```markdown
## Brand Compliance Check

| Criterion | Status | Notes |
|-----------|--------|-------|
| Color variants | PASS/FAIL | [Issues or OK] |
| Tone | PASS/FAIL | [Issues or OK] |
| Format | PASS/FAIL | [Issues or OK] |
| Encoding | PASS/FAIL | [Issues or OK] |
| Scoring | PASS/FAIL | [Issues or OK] |

### Auto-Fixes Applied
- [List of automatic corrections made]
```

---

## Integration

**Phase**: POST-PROCESS (after P6, before final output)

**Trigger**: Automatic after scoring and ranking complete

**Flow**:
1. Read generated output
2. Load brand rules from `.claude/core/brandBook/MAIS-brandbook.md`
3. Run validation checklist
4. Apply auto-fixes where possible
5. Report compliance status
6. Block output if CRITICAL violations remain

---

## Auto-Fix Capabilities

| Violation | Fix Action |
|-----------|------------|
| Non-ASCII in output | Strip/replace with ASCII equivalent |
| Emoji in operational text | Remove emoji |
| Wrong color variant | Map to nearest authorized variant |
| Incorrect scoring math | Recalculate with correct weights |

---

## Reference

Brand rules source: `.claude/core/brandBook/MAIS-brandbook.md`

---

*MAIS+ Framework | Brand Enforcer Module v1.0*
