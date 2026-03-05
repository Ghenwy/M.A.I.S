---
id: RULE-CORE-001
domain: all
tier: all
enforcement: behavioral
error_codes: []
last_verified: 2026-03-04
---

# MAIS+ Core Rules (Compressed)

Universal rules for all agents. ~30 LOC.

## Non-Negotiable Rules

1. No Simulation: Never simulate results. Declare RUNNABILITY_GAP if cannot verify.
2. Contract Integrity: Never invent contracts, routes, fields, or codes.
3. Evidence Required: Every "it works" claim needs command + cwd + output.
4. ASCII 7-bit: No emojis, no Unicode in operational output.
5. Root Garbage Prevention: Temp files in .claude/Framework/temp/ only.
6. No eval/exec/innerHTML: eval(), exec(), innerHTML= with user input FORBIDDEN.
7. No SQL concatenation: ALL queries must use parameterized statements.
8. No hardcoded secrets: ALL credentials in settings.local.json (gitignored).
9. RUNNABILITY_GAP: Declare when execution cannot be verified. Never mark OK/READY without evidence.
10. DevFamily trio: priority P0-P3 / severity CRITICAL-LOW / horizon NOW-LATER.
11. Subagent Dispatch: Tasks non-trivial (+3 steps) MUST use Agent tool with specialist subagent.
12. Chain-of-Thought: Tasks +4 steps/architectural MUST think step-by-step before acting.
13. Error Memory: Save syntax errors, failures, user corrections to frameworkMemory.json immediately.
14. Architecture Patterns: Use hexagonal, ATDD, or clean architecture. Decide via CoT. Not for trivial tasks.

---
*MAIS+ Framework v10.3.2 | Core Rules (Compressed) | Verified: 2026-03-05*
