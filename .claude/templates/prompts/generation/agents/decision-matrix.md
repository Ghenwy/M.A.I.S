---
description: |
  Practical model-selection matrix for MAIS+ agent authoring.
  Use when assigning the `model:` field in agent frontmatter.
  Cross-reference with skeleton.md (structure) and example*.md (reference agents).
---

# Agent Model Decision Matrix

Reference guide for selecting the correct model when authoring or reviewing MAIS+ agents.
Apply before setting the `model:` field in any agent frontmatter.

---

## Selection Matrix

| Tier / Role                                         | Model           | Recommended Range |
|-----------------------------------------------------|-----------------|-------------------|
| Challenger / session lead / strategic master        | opus            | 1300 - 1500       |
| Domain master                                       | opus or sonnet  | 1100 - 1350       |
| Serious specialist / reviewer / complex implementer | sonnet          | 1100 - 1300       |
| Atomic worker / fixer / scoped implementer          | sonnet or haiku |  950 - 1100       |
| Explorer / grep-reader / classifier / triage        | haiku           |  700 -  950       |

---

## Decision Rules

**Use opus when:**
- The agent coordinates multiple specialists or arbitrates cross-domain conflicts.
- The task requires strategic reasoning, risk assessment, or multi-step planning.
- Errors at this tier propagate to all downstream agents.

**Use sonnet when:**
- The agent implements a full feature, reviews a complex PR, or performs a deep analysis.
- The task requires understanding broad context but executes within a single domain.
- Output quality matters more than execution speed.

**Use haiku when:**
- The agent reads files, classifies data, filters results, or performs triage.
- The task is bounded, atomic, and does not require cross-file reasoning.
- Speed and token cost are the primary constraints.

*MAIS+ Framework v10.3.2 | Agent Model Decision Matrix | Use with skeleton.md + example*.md*
