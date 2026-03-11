# CI-Injector - Competitive Intelligence Auto-Injection

Opt-in module. Activated via `--ci` flag.

---

## Trigger

```bash
/mais-game-changing-features "[description]" --ci
```

When flag present: execute parallel web searches before internal analysis.

---

## Search Strategy (Parallel WebSearch)

Execute 4 searches concurrently:

| Type | Query Pattern |
|------|---------------|
| Official | `"[product_type] official documentation pricing features 2024 2025"` |
| Comparison | `"[product_type] vs alternatives comparison 2024"` |
| Community | `"[product_type] reddit stackoverflow review discussion 2024"` |
| Market | `"[product_type] market trends 2024 2025"` |

Replace `[product_type]` with extracted product category from user description.

---

## Credibility Scoring

| Grade | Score | Sources |
|-------|-------|---------|
| A | 9-10 | Official docs (2024-2025), RFCs, ISO standards |
| B | 7-8 | Established tech blogs (Stripe, Auth0, Cloudflare), OWASP, Gartner |
| C | 5-6 | Community (Stack Overflow, Reddit 2024+, Hacker News) |
| D | 3-4 | Forums, Quora, outdated sources (pre-2022) |
| F | 0-2 | Unverified blogs, paywalled without preview, broken links |

Prioritize A-B sources. Use C for sentiment only. Discard D-F.

---

## Output Format

Append this section to main skill output:

```markdown
## Competitive Landscape

### Market Position

| Competitor | Market Share | Key Differentiator | Pricing |
|------------|--------------|-------------------|---------|
| [Name] | [% or "N/A"] | [1 phrase] | [Free/Tiered/Enterprise] |

### Feature Gap Analysis

| Feature | Us | Comp A | Comp B | Comp C | Gap Priority |
|---------|-----|--------|--------|--------|--------------|
| [Feature] | [Yes/No/Partial] | [Yes/No] | [Yes/No] | [Yes/No] | [P0-P3] |

### Blind Spots Eliminated

- [Blind spot 1 identified from external research]
- [Blind spot 2]
- [Regulatory/compliance consideration discovered]

### Confidence

[High/Medium/Low] - [Reason: "4 A-grade sources, 2 B-grade" or "Limited 2024 data, 3 C-grade sources"]
```

---

## Graceful Degradation

```
IF WebSearch tool unavailable OR all searches fail:
  1. Skip CI section entirely
  2. Continue with internal context analysis
  3. Append note: "CI injection skipped: external search unavailable"
  4. Do NOT block main skill execution
```

---

## Integration Notes

- Runs BEFORE internal brainstorming to avoid anchoring bias
- Results feed into gap analysis phase
- Source URLs appended as references section
- Max execution time: 30s per search batch

---

*CI-Injector v1.0 | mais-game-changing-features module*
