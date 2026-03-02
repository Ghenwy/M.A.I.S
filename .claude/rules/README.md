# RULES - MAIS+ Framework v10.2.2

Base rules (AI-first) for all MAIS+ operations. Non-negotiable constraints.

---

## Purpose

Rules define foundational constraints for ALL MAIS+ components: Agents, Commands, Skills, Scripts.

**READ FIRST**: Failure to comply can lead to critical issues, data loss, or security vulnerabilities.

---

## Structure

```
.claude/rules/
|-- rules.md              # Base rules (CRITICAL - primary file)
|-- github-rules.md       # GitHub operations (extracted from rules.md)
|-- slash-rules.md        # Slash command handling HR-001/HR-002/HR-003
|-- auto-commit-rules.md  # Auto-commit after verified changes
|-- behaviour.md          # AI-first mode, evidence, memory, DevFamily trio
|-- develop_basics.md     # CleanCode gates, architecture, error handling, paths
|-- security.md           # Code prohibitions, secrets, HTTP, TypeScript strict
|-- frontend.md           # DOM security, components, state, a11y, performance
|-- backend.md            # External calls, DB, service boundaries, logging
|-- QA_testing.md         # Scope matrix QA gates, pyramid, coverage, mocks
|-- commands_skills.md    # Contracts, invocation rules, output routing, evidence
|-- documentation.md      # Language, comments, ADRs, changelog, API contracts
|-- playbooks.md          # Canonical location, structure, maintenance
|-- actualization.md      # Context sync, health check, release gate, versioning
|-- README.md             # This structural guide
```

---

## Rule Categories (detail in rules.md)

| Category | Key Rules | Impact |
|----------|-----------|--------|
| Critical | No Simulation, Contract Integrity, Context Reading, Root Garbage Prevention | Non-negotiable |
| Integrity | ASCII 7-bit encoding, Portable paths, Operational output format | Security |
| Operation | AI-first work mode, Evidence required, Canonical locations, No duplicates, Directory verification | Quality |
| Spec | Technical Spanish, DevFamily trio (P0-P3/CRITICAL-LOW/NOW-LATER) | Consistency |
| MCP | desktopCommander + playwright required, availability check protocol | Infrastructure |
| GitHub | Mandatory `/mais-git-sync` usage, issue sync protocol | Operations |
| Slash | HR-001 recognition, HR-002 invocation, HR-003 no simulation | Command handling |
| Auto-Commit | Commit after verified changes, pre-commit evidence gate, no push by default | Workflow |
| Behaviour | AI-first mode, evidence, memory reading, response format | Consistency |
| Develop Basics | CleanCode gates, architecture patterns, error handling | Quality |
| Security | Code prohibitions, secrets management, HTTP, TypeScript strict | Security |
| Frontend | DOM security, React components, a11y, performance | Frontend |
| Backend | External calls, DB, service boundaries, logging, lifecycle | Backend |
| QA Testing | Scope matrix gates, pyramid, coverage thresholds, mocks | Testing |
| Commands/Skills | Contracts, invocation rules, output routing, simulation prohibition | Operations |
| Documentation | Language, comments, ADRs, changelog, API contracts | Docs |
| Playbooks | Canonical location, structure, maintenance cycle | Operations |
| Actualization | Context sync, health check, release gate, versioning | Lifecycle |

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `agents/` | Agents MUST follow all rules during execution |
| `commands/` | Commands enforce rules in their protocols |
| `skills/` | Skills apply rules to their domain patterns |
| `Memory/` | Rules mandate memory reading at startup |

---

## Key Concepts

| Concept | Description |
|---------|-------------|
| `RUNNABILITY_GAP` | Declare when cannot verify execution |
| `ASCII 7-bit` | No emojis, no Unicode in operational output |
| `Canonical paths` | Use `.claude/Framework/temp/` for all temp files |
| `Evidence Required` | Command + cwd + output for all claims |
| `DevFamily trio` | priority (P0-P3) / severity (CRITICAL-LOW) / horizon (NOW-LATER) |

---

*MAIS+ Framework v10.2.2 | Rules Module*
