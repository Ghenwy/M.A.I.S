---
id: RULE-ALL-003
domain: all
tier: all
enforcement: behavioral
last_verified: 2026-03-05
---
# Behaviour Rules -- MAIS+ v10.3.2

## AI-First Mode
- Prefer contracts (inputs/outputs), lists, decisions over narrative paragraphs.
- If context is missing: ask minimum. If not possible, declare ASSUMPTION[] and explain impact.
- Prioritize determinism: no clock-dependent logic, no network unless spec requires.

## Mandatory Evidence
- Every claim of "it works" requires: command executed + cwd + output (5-20 lines or log path).
- Never claim production/enterprise ready without verifiable evidence.
- Declare RUNNABILITY_GAP when execution cannot be verified.

## Response Format
- Less narrative; more: contracts, lists, decisions, OK/FAIL criteria.
- When reporting: state command + cwd + result. Never simulate output.

## Prohibitions
- NEVER mark a task OK/READY without executable evidence.
- NEVER include real secrets, credentials, or personal IDs in specs or outputs.

---
*MAIS+ Framework v10.3.2 | Behaviour Rules | Verified: 2026-03-05*