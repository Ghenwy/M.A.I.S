# AGENTS - MAIS+ Framework v10.1.0

Specialist agents with F0-F8 protocol: Precondition | Discovery | Domain | Decision | Fix

---

## Purpose

Agents are specialized AI executors that perform domain-specific tasks within MAIS+ Framework. Each agent follows the F0-F8 protocol for structured, deterministic execution with quality gates and memory integration.

---

## Structure

```
.claude/agents/
|-- CLAUDE.md                     # Module overview (cascade entry)
|-- README.md                     # This file
|-- mais_master_orchestrator.md   # CTO-level orchestration
|-- mais_technical_excellence.md  # Code quality, review
|-- mais_back_api_platform.md     # Backend, API, migrations
|-- mais_frontend_ui_platform.md  # Frontend, design system
|-- mais_mobile_platform.md       # React Native, Flutter
|-- mais_deep_researcher.md       # Research, synthesis
|-- mais_quality_assurance.md     # QA, testing
|-- mais_security_specialist.md   # Security, compliance
|-- mais_ops_guardian.md          # SRE, observability
|-- mais_ui_ux_visual.md          # UI/UX, Design System
|-- mais_z_legion[1-10].md        # Parallel execution swarm
```

---

## Agents (20)

### Platform Agents (Use First)

| Agent | Domain | Key Capability |
|-------|--------|----------------|
| `mais_master_orchestrator` | Multi-domain | CTO-level, parallel dispatch, skill routing |
| `mais_back_api_platform` | Backend | API, migrations, contracts |
| `mais_frontend_ui_platform` | Frontend | UI platform, design system, a11y |
| `mais_quality_assurance` | QA | Test strategy, coverage gates |
| `mais_ops_guardian` | SRE | Observability, docs, reliability |

### Domain Specialists

| Agent | Domain | Key Capability |
|-------|--------|----------------|
| `mais_technical_excellence` | Code Quality | Review, simplification, architecture |
| `mais_mobile_platform` | Mobile | React Native, Flutter, PWA |
| `mais_deep_researcher` | Research | Deep research, synthesis, citations |
| `mais_security_specialist` | Security | Pentesting, compliance, OWASP |
| `mais_ui_ux_visual` | Design | UI/UX, Design System, A11y |

### Legion Swarm (Parallel Executors)

| Agent | Model | Role |
|-------|-------|------|
| `mais_z_legion1-10` | haiku | Multi-skill parallel executors |

**Legion Capabilities:**
- Full access to ALL 37 MAIS+ skills
- Auto-route to top 5 skills (SCORE >= 0.5)
- Output: `legion-report.yaml` + `evidence.json`
- Zero-friction inter-legion coordination

---

## F0-F8 Protocol

All agents follow this structured execution protocol:

| Phase | Purpose | Output |
|-------|---------|--------|
| **F0** | Precondition - Validate inputs | Context loaded, stack detected |
| **F1** | Discovery - Gather context | Files read, patterns identified |
| **F2-F6** | Domain - Execute work | Implementation, testing, docs |
| **F7** | Decision Gate - Evaluate | Quality gates checked |
| **F8** | Fix Plan - Remediate | Issues addressed, memory saved |

---

## Agent Specification Format

Each agent spec includes:

```yaml
---
name: agent_name
description: Full description of capabilities
model: opus | haiku | sonnet
color: purple | green | blue | etc.
context: fork | inherit
tools: [Read, Edit, Write, Grep, Glob, Bash]
disallowedTools: [WebFetch, WebSearch]
skills: [list of assigned skills]
priority_skill: primary_skill_name
---
```

---

## Invocation

Agents are invoked via Task tool with `subagent_type` parameter:

```javascript
Task({
  subagent_type: "mais_master_orchestrator",
  prompt: "CONTEXT:\n- Goal: ...\nSCOPE:\n- Target: ...\nDELIVERABLE:\n- Output: ..."
})
```

### Task Invocation Template

```
Task(AgentName, """
CONTEXT:
- Goal: <what>
- Current State: <exists>
- Constraints: <respect>

SCOPE:
- Target: <files/symbols>
- Do NOT Touch: <exclusions>

DELIVERABLE:
- Output: <files/reports>
- Evidence: <verify success>

CRITERIA:
- Quality Bar: <tests/checks>
- Blockers: <what blocks>
""")
```

---

## Memory Integration

All agents MUST save to memory before completion:

```bash
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "status:ok|warn|fail" "<refs>" "<notes>"
```

Output must confirm: `Memory Saved: MB-XXXXXX`

---

## CleanCode Integration

All agents apply CleanCode rules at runtime:

```
1. Detect stack (package.json | requirements.txt | pom.xml | go.mod | *.csproj)
2. Load .claude/core/cleanCode/{stack}.yaml
3. Apply ALL rules to implementation
4. VIOLATION -> BLOCK
```

Available profiles: typescript, python, java, javascript, nodejs, express, fastapi, django, flask, springboot, go, rust, react, vue, angular, astro, dotnet, php, dart, flutter, html5, mcp, testing, general (26 total)

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `skills/` | Agents invoke skills for domain-specific capabilities |
| `commands/` | Commands dispatch agents for execution |
| `Memory/` | Agents log execution to agentMemory.json |
| `core/cleanCode/` | Agents load CleanCode profiles at runtime |
| `Framework/agents/` | Agents write reports and evidence here |

---

## Key Files

| File | Purpose |
|------|---------|
| `CLAUDE.md` | Cascade entry point for module |
| `mais_master_orchestrator.md` | Primary orchestrator (reads all skills) |
| `mais_z_legion[1-10].md` | Parallel swarm with skill router matrix |

---

## Usage

1. Commands dispatch agents via Task tool
2. Agents execute F0-F8 protocol
3. Agents invoke skills as needed
4. Agents save to memory on completion
5. Reports written to `.claude/Framework/agents/{agent_name}/reports/`

---

*MAIS+ Framework v10.1.0 | Agents Module*
