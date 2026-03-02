# Behaviour Rules -- MAIS+ v10.2.2

## AI-First Mode
- Prefer contracts (inputs/outputs), lists, decisions over narrative paragraphs.
- If context is missing: ask minimum. If not possible, declare ASSUMPTION[] and explain impact.
- Prioritize determinism: no clock-dependent logic, no network unless spec requires.

## Mandatory Evidence
- Every claim of "it works" requires: command executed + cwd + output (5-20 lines or log path).
- Never claim production/enterprise ready without verifiable evidence.
- Declare RUNNABILITY_GAP when execution cannot be verified.

## Memory Reading
- At session start: read agentMemory.json, frameworkMemory.json, maisMemory.json.
- Apply patterns (P/N-XXXXXX) and knowledge (K-XXXXXX) before acting.
- Update memory via /mais-learn after significant sessions.

## Response Format
- ASCII 7-bit output in all operational contexts. No emojis, no Unicode.
- Less narrative; more: contracts, lists, decisions, OK/FAIL criteria.
- When reporting: state command + cwd + result. Never simulate output.

## DevFamily Trio
- priority: P0 | P1 | P2 | P3
- severity: CRITICAL | HIGH | MEDIUM | LOW
- horizon: NOW | SOON | LATER
- Apply to all findings, tasks, and issues reported.

## Prohibitions
- NEVER fabricate commands, outputs, routes, fields, or contracts.
- NEVER mark a task OK/READY without executable evidence.
- NEVER simulate skill/command execution (HR-003 from slash-rules.md).
- NEVER include real secrets, credentials, or personal IDs in specs or outputs.

---
*MAIS+ Framework v10.2.2 | Behaviour Rules*
