---
description: Commands and skills rules for contracts (inputs/outputs/error_codes), invocation (Skill tool mandatory), output routing (<10K tokens Skill, >=10K Agent tool), evidence storage (.claude/Framework/), and simulation prohibition
id: RULE-ALL-004
domain: all
tier: all
enforcement: behavioral
last_verified: "2026-03-13"
---
# Commands and Skills Rules -- MAIS+ v10.3.2

## Contract Requirements
- Every command and skill: explicit inputs, outputs, and error_codes defined.
- Outputs documented: format (JSON/text), location (.claude/Framework/), schema.
- Error codes: pattern COMMAND-DOMAIN-NNN (e.g., EXEC-PLAN-001).

## Invocation Rules
- Slash commands: ALWAYS invoke via Skill tool (HR-002 from slash-rules.md).
- NEVER respond with narrative when a skill invocation is required.
- NEVER ask for clarification when command and args are unambiguous.

## Output Size Routing
- Output < 10K tokens: Skill tool invocation.
- Output >= 10K tokens: Agent tool with correct subagent_type from command frontmatter.
- NEVER increase CLAUDE_CODE_MAX_OUTPUT_TOKENS globally to compensate.

## Error Reporting
- On failure: report exact error code + description + corrective action.
- NEVER continue with simulated behavior after skill invocation fails (HR-003).
- NEVER fabricate output that was not actually produced.

## Evidence and Artifacts
- All command outputs stored in .claude/Framework/agents/[AGENT]/reports/
- Attach: command executed + cwd + exit code + output path.
- Temporary artifacts in .claude/Framework/temp/ only. Never in project root.

## Memory and Learning
- After significant sessions: run /mais-learn to persist findings.
- Findings written to frameworkMemory.json (K-XXXXXX) and maisMemory.json (P/N-XXXXXX).
- Apply stored patterns before executing new sessions.
- For errors/corrections: save immediately per behaviour.md Error Memory Protocol.

## Simulation Prohibition
- NEVER simulate command execution output (HR-003, absolute rule).
- If skill fails: report exact error, suggest corrective action, halt.

---
*MAIS+ Framework v10.3.2 | Commands and Skills Rules | Verified: 2026-03-05*