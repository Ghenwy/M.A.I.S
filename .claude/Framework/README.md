# FRAMEWORK - MAIS+ Framework v10.2.1

Runtime outputs and generated artifacts. NOT for source files.

---

## Purpose

Framework is the **working directory** for MAIS+ operations:
- Agent execution outputs
- Command artifacts
- Generated documentation
- Temporary files (canonical location)
- Research outputs

**Important**: This directory contains generated content, not source code. Files here are created and modified by framework operations.

---

## Structure

```
.claude/Framework/
|-- CLAUDE.md              # Module overview (cascade entry)
|-- README.md              # This file
|-- agents/                # Agent execution outputs
|   |-- {agent_name}/
|   |   |-- reports/       # Agent reports
|   |   |-- evidence/      # Evidence files
|-- cache/                 # Cached data
|-- commands/              # Command artifacts
|   |-- mais_prd_gen/      # PRD outputs
|   |-- mais_plan_creator/ # Implementation plans
|   |-- mais_executor/     # Execution progress
|   |-- mais_analyst_debug/# Analysis reports
|   |-- mais_fixer/        # Fix reports
|-- docs/                  # Generated docs
|   |-- MCP-SETUP.md       # MCP configuration guide
|   |-- research/          # Research outputs
|-- hooks/                 # Git hooks
|-- preflight/             # Certificates, escalations
|   |-- certificates/      # CERT-*.json
|   |-- escalations/       # escalations.jsonl
|-- projects/              # Generated projects
|-- temp/                  # Temporary files (CANONICAL)
|   |-- agents/            # Agent temp files
|   |-- scripts/           # Debug scripts
|   |-- logs/              # Execution logs
|   |-- cache/             # Temp cache
|-- research/              # Research artifacts
```

---

## Temp Directory Rules

**CANONICAL**: `.claude/Framework/temp/`

### Rules

1. **ALL temp files go here** - NEVER in project root
2. **Max 100MB per file**
3. **Organized by type**: `agents/`, `scripts/`, `logs/`, `cache/`

### Subdirectories

| Directory | Purpose |
|-----------|---------|
| `agents/` | Agent temporary outputs and test scripts |
| `scripts/` | Ad-hoc testing/debugging scripts |
| `logs/` | Execution logs |
| `cache/` | Temporary cache |

---

## Command Output Locations

### PRD Generator

```
.claude/Framework/commands/mais_prd_gen/
|-- {project_id}.json      # Primary PRD output
|-- {project_id}.md        # Optional markdown version
```

### Plan Creator

```
.claude/Framework/commands/mais_plan_creator/
|-- implementation_plan.json
```

### Executor

```
.claude/Framework/commands/mais_executor/
|-- progress_executor.json      # Real-time progress
|-- executor_memory.json        # Session memory
|-- execution.log               # Log file
|-- snapshots/{project_id}/     # Subphase snapshots
```

### Analyst

```
.claude/Framework/commands/mais_analyst_debug/
|-- analysis_report.json
|-- findings/
```

### Fixer

```
.claude/Framework/commands/mais_fixer/
|-- fix_report.json
```

---

## Important Files

| File | Purpose |
|------|---------|
| `docs/MCP-SETUP.md` | MCP configuration guide |
| `preflight/certificates/CERT-*.json` | Completion certificates |
| `preflight/escalations/escalations.jsonl` | Violation records |

---

## Preflight Artifacts

### Certificates

**Location**: `preflight/certificates/`

**Format**: `CERT-{type}-{timestamp}.json`

**Purpose**: Record successful completion of preflight checks

### Escalations

**Location**: `preflight/escalations/`

**File**: `escalations.jsonl`

**Purpose**: Record violations and issues requiring attention

---

## Research Outputs

**Location**: `docs/research/` or `research/`

**Typical Files**:
- `RESEARCH-{id}-{title}.md` - Research report
- `evidence.json` - Evidence collected
- `bibliography.yaml` - Sources and citations
- `consensus.json` - Consensus analysis

---

## Agent Reports

**Location**: `agents/{agent_name}/reports/`

**Typical Files**:
- `{agent}-report.yaml` - Structured report
- `evidence.json` - Evidence collected
- `legion-report.yaml` - For legion agents

---

## Projects

**Location**: `projects/`

**Purpose**: Generated project scaffolding and sample projects

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `agents/` | Agents write reports here |
| `commands/` | Commands output artifacts here |
| `Memory/` | Memory reads evidence from here |
| `core/scripts/` | Scripts generate content here |

---

## Cleanup

The Framework directory can be safely cleaned except:
- `docs/MCP-SETUP.md` (if customized)
- `projects/` (if containing user work)
- Any files explicitly preserved by user

**Cleanup Command** (use with caution):
```bash
rm -rf .claude/Framework/temp/*
rm -rf .claude/Framework/commands/*
rm -rf .claude/Framework/agents/*
```

---

*MAIS+ Framework v10.2.1 | Framework Runtime*
