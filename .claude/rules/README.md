---
description: Rules module index and structural guide listing all 16 rule files with their categories, rule-to-agent matrix, and key concepts (RUNNABILITY_GAP, ASCII 7-bit, canonical paths, evidence required, DevFamily trio)
---
# RULES - MAIS+ Framework

Base rules (AI-first) for all MAIS+ operations. Non-negotiable constraints.

---

## Purpose

Foundational constraints for ALL MAIS+ components (Agents, Commands, Skills, Scripts). **Non-negotiable.**

---

## Structure

```
.claude/rules/
|-- rules.md              # Base rules (CRITICAL - primary file)
|-- github-rules.md       # GitHub operations (extracted from rules.md)
|-- slash-rules.md        # Slash command handling HR-001/HR-002/HR-003
|-- auto-commit-rules.md  # Auto-commit after verified changes
|-- file-limits.md        # LOC limits for CLAUDE.md and rules/*.md files
|-- behaviour.md          # AI-first mode, evidence, memory, DevFamily trio
|-- develop_basics.md     # CleanCode gates, architecture, error handling, paths
|-- security.md           # Code prohibitions, secrets, HTTP, TypeScript strict
|-- frontend.md           # DOM security, components, state, a11y, performance [on demand]
|-- backend.md            # External calls, DB, service boundaries, logging [on demand]
|-- QA_testing.md         # Scope matrix QA gates, pyramid, coverage, mocks [on demand]
|-- commands_skills.md    # Contracts, invocation rules, output routing, evidence
|-- documentation.md      # Language, comments, ADRs, changelog, API contracts
|-- playbooks.md          # Canonical location, structure, maintenance
|-- actualization.md      # Context sync, health check, release gate, versioning
|-- mcp-rules.md          # MCP triggering matrix (mais + playwright), memory boundary
|-- README.md             # This structural guide
```

`[on demand]`: its `paths` frontmatter keeps it out of context until Claude reads or edits a matching
file. Every other rule loads whole in every session.

---

## Rule Categories (detail in rules.md)

| Category | Key Rules | Impact |
|----------|-----------|--------|
| Critical | No Simulation, Contract Integrity, Context Reading, Root Garbage Prevention | Non-negotiable |
| Integrity | ASCII 7-bit encoding, Portable paths, Operational output format | Security |
| Operation | AI-first work mode, Evidence required, Canonical locations, No duplicates, Directory verification | Quality |
| Spec | Contextual language, DevFamily trio (P0-P3/CRITICAL-LOW/NOW-LATER) | Consistency |
| MCP | mais+playwright MCP triggering matrix, memory boundary (3 systems), fallback rules | Infrastructure |
| GitHub | Commit/push via `/mais-git-sync`, PRs and issues via `/mais-github-actions` | Operations |
| Slash | HR-001 recognition, HR-002 invocation, HR-003 no simulation | Command handling |
| Auto-Commit | Commit after verified changes, pre-commit evidence gate, no push by default | Workflow |
| Behaviour | AI-first mode, evidence, memory reading, response format | Consistency |
| Develop Basics | CleanCode gates, deterministic architecture/method selection, error handling | Quality |
| Security | Code prohibitions, secrets management, HTTP, TypeScript strict | Security |
| Frontend | DOM security, generic UI boundaries, a11y, performance | Frontend |
| Backend | External calls, persistence, boundary contracts, observability, lifecycle | Backend |
| QA Testing | Scope matrix gates, pyramid, coverage thresholds, mocks | Testing |
| Commands/Skills | Contracts, invocation rules, output routing, simulation prohibition | Operations |
| Documentation | Language, comments, ADRs, changelog, API contracts | Docs |
| Playbooks | Canonical location, structure, maintenance cycle | Operations |
| Actualization | Context sync, health check, release gate, versioning | Lifecycle |

---

## Rule-to-Agent Matrix

| Rule File | Tiers | Domains | Mechanism |
|-----------|-------|---------|-----------|
| rules.md | all | all | SubagentStart hook (ALWAYS) |
| behaviour.md | all | all | Main conversation (dispatch and decision rules) |
| security.md | specialist | security | Cascade SECURITY profile |
| frontend.md | specialist | frontend, styles | Cascade FRONTEND profile |
| backend.md | specialist | backend | Cascade BACKEND profile |
| QA_testing.md | specialist | qa | Cascade QA profile |
| mcp-rules.md | all | all | When mcp__mais__* or mcp__playwright__* in deferred tools list |

---

**Relationships**: `agents/` enforce rules on execution | `commands/` apply rules in protocols | `skills/` apply rules to domain | `Memory/` reaches the model as a digest at startup.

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

*MAIS+ Framework | Rules Module | Verified: 2026-12-14*
