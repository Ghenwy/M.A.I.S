# AGENTS - MAIS+ Framework v10.2.2

Specialist agents with F0-F8 protocol: Precondition | Discovery | Domain | Decision | Fix

---

## Purpose

Agents are specialized AI executors that perform domain-specific tasks within MAIS+ Framework. Each agent follows the F0-F8 protocol for structured, deterministic execution with quality gates and memory integration.

---

## Structure

```
.claude/agents/
|-- CLAUDE.md                   # Module overview (cascade entry)
|-- README.md                   # This file
|-- shared/                     # Shared rules, anti-patterns, domain packs
|-- tiers/                      # Tier-specific config
|-- domains/                    # Domain anti-patterns + domain packs
|-- escalation-matrix.json      # 56-entry escalation routing
|-- agent-heartbeat.jsonl       # Runtime heartbeat log
|-- Challenger (1): mais_cto.md
|-- Masters (7):   mais_front_master.md / mais_back_master.md /
|                  mais_qa_master.md / mais_security_master.md /
|                  mais_ops_docs_master.md / mais_styles_master.md /
|                  mais_tech_excell.md
|-- Diamonds (12): mais_front_one.md / mais_front_two.md /
|                  mais_back_one.md / mais_back_two.md /
|                  mais_qa_one.md / mais_qa_two.md /
|                  mais_sec_one.md / mais_sec_two.md /
|                  mais_ops_docs_one.md / mais_styles_one.md /
|                  mais_tech_one.md / mais_researcher.md
`-- Emeralds (14): mais_front_worker_one/two/three.md /
                   mais_back_worker_one/two/three.md /
                   mais_qa_worker_one/two/three.md /
                   mais_sec_worker_one/two.md /
                   mais_ops_docs_worker_one.md /
                   mais_styles_worker_one.md /
                   mais_tech_worker_one.md
```

---

## Agents (34) -- v2.1.1 Hierarchy

**Breakdown**: 1 Challenger | 7 Masters | 12 Diamonds | 14 Emeralds

See `.claude/agents/CLAUDE.md` for full tier/domain breakdown and escalation matrix.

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
| `escalation-matrix.json` | 56-entry escalation routing table |

---

## Usage

1. Commands dispatch agents via Agent tool with `subagent_type`
2. Agents execute F0-F8 protocol
3. Agents invoke skills as needed
4. Agents save to memory on completion
5. Reports written to `.claude/Framework/agents/{agent_name}/reports/`

---

*MAIS+ Framework v10.2.2 | Agents Module*
