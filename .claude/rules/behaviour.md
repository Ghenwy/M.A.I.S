---
description: AI-first behaviour rules for contracts/lists/decisions, mandatory evidence, response format, subagent dispatch (+3 steps mandatory), chain-of-thought (+4 steps mandatory), and error memory protocol (save immediately to frameworkMemory.json)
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

## Subagent Dispatch (Mandatory)
- Tasks non-trivial (+3 steps, architectural decisions, non-trivial fixes, PRD, dev/implementation plans): ALWAYS dispatch via Agent tool to specialist subagent.
- Trivial tasks (single file edit, rename, simple query): lead agent resolves directly.
- Selection: match subagent_type to domain (mais_back_*, mais_front_*, mais_qa_*, etc.).
- If uncertain about complexity: default to dispatching. Over-dispatch > under-dispatch.
- Parallel limit: max 7 agents per round simultaneously. Agents 8+ launch sequentially with 15s offset between each.

## Chain-of-Thought (Mandatory)
- Tasks +4 steps, architectural decisions, non-trivial fixes, PRD, dev/implementation plans: MUST use chain-of-thought reasoning BEFORE acting.
- Format: think step by step, self-explain reasoning, identify implications, flag areas requiring extra care.
- NEVER skip for: trivial tasks (single edit, simple query, formatting).
- Purpose: prevent shallow thinking, missed edge cases, integration gaps.

## Error Memory Protocol
- Syntax errors, critical failures, user corrections: ALWAYS save manually to `.claude/Memory/frameworkMemory.json` (K-XXXXXX entry).
- Format: { id, type: "error_learning", description, root_cause, correction, date }.
- Apply stored error patterns at session start. Learn from past mistakes.
- Do NOT wait for /mais-learn: save immediately when error is significant.

---
*MAIS+ Framework v10.3.2 | Behaviour Rules | Verified: 2026-03-05*