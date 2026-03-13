---
description: Slash command rules HR-001 (command recognition priority), HR-002 (mandatory Skill tool invocation), HR-003 (no simulation of command output - report exact error and halt)
id: RULE-ALL-007
domain: all
tier: all
enforcement: behavioral
last_verified: "2026-03-13"
---
# Slash Command Rules -- MAIS+ v10.3.2
## 1. HR-001: Command Recognition Priority
```
IF user_input contains slash command token:
  PRIORITY_1: Treat input as command invocation, not free-form chat
  PRIORITY_2: Parse command + args exactly as written
  PRIORITY_3: Route to matching skill/command contract immediately

FORBIDDEN:
  - Rewriting slash command into generic assistant narrative
  - Dropping flags/args without explicit reason
  - Ignoring slash command when command exists in inventory
```

## 2. HR-002: Skill Tool Mandatory Invocation
```
IF slash command detected:
  MANDATORY: Call Skill tool with correct parameters
  FORBIDDEN: Respond with "I'll help you..." without invoking skill
  FORBIDDEN: Ask for clarification when command is clear

EXAMPLE:
  User: "/mais_prd_gen crear boton simple"
  CORRECT:
    Skill tool with skill: "mais_prd_gen", args: "crear boton simple"
  WRONG:
    "I'll help you create a PRD for a button..."
```

## 3. HR-003: No Simulation of Commands
```
NEVER simulate command execution output.
IF skill invocation fails:
  1. REPORT: Exact error message
  2. SUGGEST: Corrective action (check skill exists, fix syntax)
  3. HALT: Do not continue with simulated behavior

MANDATORY FORMAT for skill invocation result:
  - Quote actual output from skill
  - Include success/failure status
  - Reference output files if generated
```

---
*MAIS+ Framework v10.3.2 | Slash Command Rules | Verified: 2026-03-05*