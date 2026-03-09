# Council Validator Module v2.0

Multi-perspective validation for idea quality assessment.

---

## Trigger

**DEFAULT**: Always runs unless `--no-council` flag provided.

---

## Rationale

Single-perspective ideation has 40% pivot rate. Multi-perspective council reduces to 10%.

---

## Execution Model: Single-Pass Synthesis

**NO spawn required**. Generate all 5 perspectives inline in one pass.

**Personas to synthesize**:

| Persona | Role | Lens |
|---------|------|------|
| Optimist | Best case | Why this succeeds |
| Pessimist | Worst case | How this fails |
| Pragmatist | Reality | What it really takes |
| User | Value | Would I use this |
| Competitor | Market | Competitor response |

---

## Consensus Algorithm

```
FOR each idea:
  1. Generate 5 perspectives inline
  2. Count endorsements (Endorse votes)
  3. IF endorsements >= 3: MAINTAIN [Fire] band
  4. ELSE: DOWNGRADE to [OK] + note "Council divided: X/5"
```

**Vote types**: Endorse | Downgrade | Reject

---

## Output Format

```markdown
### Council: [Idea Name]

| Perspective | Vote | Key Argument |
|-------------|------|--------------|
| Optimist | Endorse/Downgrade/Reject | 1-line |
| Pessimist | Endorse/Downgrade/Reject | 1-line |
| Pragmatist | Endorse/Downgrade/Reject | 1-line |
| User | Endorse/Downgrade/Reject | 1-line |
| Competitor | Endorse/Downgrade/Reject | 1-line |

**Consensus**: X/5 endorse → [Fire]/[OK] maintained/downgraded
```

---

## Quality Gate

**MANDATORY**: Every Massive/Medium idea MUST have council table.
**Gems skip** council (low effort justifies lighter validation).

---

*Module v2.0 | MAIS+ Game-Changing Features*
