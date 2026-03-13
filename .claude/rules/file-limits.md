---
description: File size limits for CLAUDE.md cascade (SOT <=200 LOC, others <=100 LOC) and rules/*.md files (base <=200 LOC, domain stubs <=75 LOC, workflow <=100 LOC)
id: RULE-ALL-006
domain: all
tier: all
enforcement: automated
last_verified: "2026-03-13"
---
# File Limits Rules -- MAIS+ v10.3.2

## CLAUDE.md Files
- Primary SOT (.claude/CLAUDE.md): <= 200 LOC enforced. Split into cascade if exceeded.
- Any non-SOT CLAUDE.md at any cascade level: <= 100 LOC.
- Source: Anthropic official recommendation (5 files x 30 lines = 96% adherence).

## rules/README.md
- README.md (this directory): <= 100 LOC. Navigation file, not a stub.

## rules/*.md Files
- Base file (rules.md): <= 200 LOC. Extract to domain file if a section grows beyond 40 LOC.
- Domain-specific stubs (this directory): <= 75 LOC each.
- Workflow/extended files (github-rules.md, slash-rules.md, auto-commit-rules.md): <= 100 LOC.

## Enforcement
- Verify on every edit: wc -l .claude/rules/*.md
- Verify on every CLAUDE.md update: wc -l .claude/**/CLAUDE.md
- If a file approaches its limit: extract content to a new domain file and add reference.

---
*MAIS+ Framework v10.3.2 | File Limits Rules | Verified: 2026-03-05*