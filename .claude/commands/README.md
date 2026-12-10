---
description: Human-readable guide to the MAIS+ commands folder. Reference document, not a command.
user-invocable: false
disable-model-invocation: true
---

# COMMANDS - MAIS+ Framework v10.3.2

Workflow commands for MAIS+ development cycle. IA-First contracts with deterministic execution.

---

## Purpose

Commands are the user-facing entry points for MAIS+ workflows. Each command encapsulates a complete development task (PRD generation, planning, execution, analysis, fixing) with structured inputs, outputs, and quality gates.

---

## Structure

```
.claude/commands/
|-- CLAUDE.md                    # Module overview (cascade entry)
|-- README.md                    # This file
|-- mais_start.md                # Framework initialization
|-- mais_prd_gen.md              # PRD/Specs generator
|-- mais_plan_creator.md         # Implementation plan creator
|-- mais_plan_creator_atdd.md    # ATDD plan (tests first)
|-- mais_executor.md             # Plan executor
|-- mais_analyst_debug.md        # Deep project analysis
|-- mais_fixer.md                # Automated fixer
|-- mais_dev_team.md             # Full pipeline (end-to-end)
|-- mais_council.md              # Multi-agent council
|-- mais_plan_mode.md            # Interactive plan mode
|-- mais_webOS.md                # WebOS dev environment launcher
|-- tui.md                       # TUI Dashboard
```

---

## Commands (12)

| Command | Purpose | When to Use |
|---------|---------|-------------|
| `/mais_start` | **Init framework** | After clone, new environment |
| `/mais_prd_gen` | PRD/Specs | From requirements, new project |
| `/mais_plan_creator` | Plan | From PRD, implementation planning |
| `/mais_plan_creator_atdd` | ATDD plan | Tests-first methodology |
| `/mais_plan_mode` | Interactive plan | Claude Code pattern with MAIS+ |
| `/mais_executor` | Execute | Implementation, runs subphases |
| `/mais_analyst_debug` | Analysis | Bugs, smells, code review |
| `/mais_fixer` | Fixes | From findings, automated remediation |
| `/mais_dev_team` | Full pipeline | End-to-end: PRD -> Plan -> Exec -> Fix |
| `/mais_council` | Multi-agent council | Debate, consensus, parallel impl |
| `/mais_webOS` | WebOS dev environment | Launch Vite dev server + browser |
| `/tui` | Dashboard | Monitor execution in real-time |

---

## Workflow

```
/mais_start -> /mais_prd_gen -> /mais_plan_creator -> /mais_executor -> /mais_analyst_debug -> /mais_fixer
```

### Typical Flow

1. **Start**: Initialize framework (`/mais_start`)
2. **PRD**: Generate specification from requirements (`/mais_prd_gen`)
3. **Plan**: Create implementation plan (`/mais_plan_creator` or `/mais_plan_creator_atdd`)
4. **Execute**: Run plan with agent dispatch (`/mais_executor`)
5. **Analyze**: Deep analysis for issues (`/mais_analyst_debug`)
6. **Fix**: Apply automated fixes (`/mais_fixer`)

---

## IA-First Contract

Each command follows a structured contract:

### Inputs
- Defined requirements (natural language or structured)
- Scope parameters (PoC | MVP | MVP+ | Production | Enterprise)
- Stack preferences
- Constraints

### Outputs
- Structured artifacts (JSON + optional MD)
- Evidence files
- Memory log entries

### Error Codes

| Prefix | Domain |
|--------|--------|
| `PRD-*` | PRD Generator errors |
| `PLAN-*` | Plan Creator errors |
| `EXEC-*` | Executor errors |
| `ANALYST-*` | Analyst errors |
| `FIXER-*` | Fixer errors |

Full reference: `.claude/templates/errors/errors.md`

---

## Command Details

### /mais_start

**Purpose**: Zero-friction framework initialization. Fully autopilot for beginners.

**Agent**: `mais_ops_docs_one`

**Prerequisites**: Node.js >= 18, npm (bundled). git and build-essential recommended (Linux/WebOS).

**Flags**: `--check` (status only) / `--fix` (repair + validate) / `--repair <component>` (npm|dirs|memory|settings|webos|all) / `--wizard` (interactive first-run)

**Key Features**:
- Self-healing guardian (3 tiers: SAFE-AUTO, REQUIRES-BACKUP, REQUIRES-HUMAN)
- DIAGNOSE engine: 7 deterministic patterns (START-PERM-001 through START-MOD-001)
- Health score 0-100 across 6 components (npm/dirs/memory/settings/preflight/webos)
- Visual health card with ANSI color + component bars + grade (A/B/C/F)
- Node.js >= 18 fail-fast gate with download URL
- Telegram notification on completion (if credentials configured)
- Wizard mode with TTY auto-detection for first-run

**Exit codes**: 0=READY / 1=DEGRADED / 2=BLOCKED / 3=FAILED

**Output**: Health card to stdout + certificate in `.claude/Framework/preflight/certificates/`

---

### /mais_prd_gen

**Purpose**: Generate implementation specs (PRD) from user requirements.

**Agent**: `mais_ops_docs_one`

**Protocol**: F0-F8 with quality gates

**Key Features**:
- Scope matrix integration
- CleanCode rules incorporation
- Stack compatibility validation
- Learning engine query
- Brainstorming enhancement
- Multi-modal output (diagrams)

**Output**: `.claude/Framework/commands/mais_prd_gen/{project_id}.json`

**Error Codes**: `PRD-NO-CONFIDENCE`, `PRD-STACK-CONFLICT`, `PRD-VALIDATION-FAIL`

---

### /mais_plan_creator

**Purpose**: Create implementation plan from PRD.

**Agent**: `mais_cto`

**Key Features**:
- Subphase decomposition
- Dependency graph generation
- Agent assignment
- Checkpoint definition
- Risk assessment

**Output**: `.claude/Framework/commands/mais_plan_creator/implementation_plan.json`

---

### /mais_plan_creator_atdd

**Purpose**: Create ATDD (Acceptance Test Driven Development) plan.

**Agent**: `mais_cto`

**Key Features**:
- Tests written FIRST
- Acceptance criteria definition
- Red-Green-Refactor workflow

**Output**: `.claude/Framework/commands/mais_plan_creator_atdd/implementation_plan_atdd.json`

---

### /mais_executor

**Purpose**: Execute implementation plan with agent dispatch.

**Agent**: `mais_cto`

**Protocol**: E0-E14 execution loop

**Key Features**:
- Deterministic execution (no early exit)
- Mandatory subphase marking
- Self-healing (E11)
- Predictive risk detection (E10)
- TUI dashboard support (E13)
- Post-execution learning hook (E14)

**Hard Rules**:
- MINIMUM_SUBPHASES = max(ceil(total_subphases * 0.80), 5) (capped at total)
- Cannot exit without E7 validation
- Cannot skip without log + approval
- MUST write plan after each subphase

**Output**: `.claude/Framework/commands/mais_executor/progress_executor.json`

---

### /mais_analyst_debug

**Purpose**: Deep project analysis for bugs, smells, and issues.

**Agent**: `mais_qa_one`

**Key Features**:
- Code smell detection
- Dependency analysis
- Security vulnerability scan
- Performance bottleneck identification

**Output**: Analysis report with prioritized findings

---

### /mais_fixer

**Purpose**: Apply automated fixes from analysis findings.

**Agent**: `mais_tech_excell`

**Key Features**:
- Automated remediation
- Safe transformations
- Evidence collection

**Output**: Fixed files + fix report

---

### /tui

**Purpose**: Real-time monitoring dashboard for executor.

**Script**: `.claude/core/scripts/executor/tui-dashboard.js`

**Modes**:
- `--tui`: New terminal window (default, multi-monitor)
- `--tui-inline`: Current terminal (blocks terminal)

**Features**:
- Progress visualization
- Agent status
- ETA calculation
- Self-healing stats

---

### /enhance

**Purpose**: Prompt enhancement using MAIS-PROMPTS framework.

**Script**: `.claude/core/scripts/prompt-enhancer/`

**Usage**:
```bash
/enhance <prompt>              # Enhance with MAIS-PROMPTS
/enhance --analyze <prompt>    # Analysis only (no enhancement)
/enhance --tot <prompt>        # Force Tree-of-Thought mode
/enhance --linear <prompt>     # Force Linear mode
```

**MAIS-PROMPTS Framework**:
```
M - Mission     | A - Architecture | I - Instructions | S - Standards
P - Persona     | R - Requirements | O - Output       | M - Metrics
P - Paths (ToT) | T - Tests        | S - Selection
```

**Modes**:
- **Linear**: Direct execution tasks (implement, fix, create)
- **ToT**: Exploration/decision tasks (compare, design, evaluate)

**Features**:
- Automatic mode detection (Linear vs ToT)
- Task type classification (8 types)
- AUTO/SUGGEST/SKIP decision matrix
- Project context integration

**Output**: MAIS-PROMPTS formatted enhanced prompt

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `agents/` | Commands dispatch agents for execution |
| `skills/` | Commands invoke skills via agents |
| `Memory/` | Commands log execution to agentMemory.json |
| `core/scripts/` | Commands use scripts for setup, executor, changelog |
| `Framework/commands/` | Commands write outputs here |

---

## Key Files

| File | Purpose |
|------|---------|
| `mais_executor.md` | Most complex command - E0-E9 protocol |
| `mais_prd_gen.md` | PRD generation with quality gates |
| `mais_plan_creator.md` | Plan creation with subphase decomposition |

---

## Output Locations

```
.claude/Framework/commands/
|-- mais_prd_gen/
|   |-- {project_id}.json
|   |-- {project_id}.md (optional)
|-- mais_plan_creator/
|   |-- implementation_plan.json
|-- mais_plan_creator_atdd/
|   |-- implementation_plan_atdd.json
|-- mais_executor/
|   |-- progress_executor.json
|   |-- executor_memory.json
|   |-- snapshots/{project_id}/
|-- mais_analyst_debug/
|   |-- analysis_report.json
|-- mais_fixer/
|   |-- fix_report.json
```

---

*MAIS+ Framework v10.3.2 | Commands Module*
