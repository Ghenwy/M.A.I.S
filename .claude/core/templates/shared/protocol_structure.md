# MAIS+ Command Protocol Template

**Version**: 1.0
**Created**: 2026-02-21
**Purpose**: Standard structure for all MAIS+ commands

---

## Overview

All MAIS+ commands MUST follow this structural protocol to ensure consistency, maintainability, and compatibility across the framework.

---

## Command Metadata

Every command MUST include a YAML frontmatter:

```yaml
---
name: command_name
description: "Brief description of command purpose"
agent: specialist_agent
context: fork
---
```

**Fields**:
- `name`: Command identifier (kebab-case)
- `description`: Human-readable description
- `agent`: Primary agent that executes this command
- `context`: Execution context (fork | current)

---

## Phase Structure

### Phase Naming Convention

| Phase Type | Prefix | Purpose |
|------------|--------|---------|
| Pre-Flight | F0 | Setup, validation, context loading |
| Discovery | F1 | Analyze inputs, detect patterns |
| Core Work | F2-F6 | Domain-specific operations |
| Decision | F7 | Analysis, validation |
| Output | F8 | Finalization, artifacts, reporting |

**Executor uses E prefix instead of F** (E0-E9 + extended E10-E14)

---

## Phase Structure Template

### F0: Pre-Flight (Shared)

**USE**: `.claude/core/scripts/shared/preflight-protocol.js`

```markdown
### F0: Pre-Flight

EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command {command_name} --memory --agents --templates spec_plan.json,implementation_plan.json --output json

OUTPUT: { context, errors, warnings }

IF errors.length > 0: ERROR {COMMAND}-PREFLIGHT-FAILED
```

**Mandatory for**: ALL commands

**What it does**:
- Load rules.md, CLAUDE.md
- Optional: Load frameworkMemory, agents.json
- Optional: Load specified templates
- Verify MCP tool availability

---

### F1-F8: Command-Specific

Implement according to command requirements:

**F1: Discovery/Analysis**
- Detect patterns
- Analyze inputs
- Load additional context

**F2-F6: Domain Operations**
- Core functionality
- Variable number of phases based on complexity

**F7: Decision/Validation**
- Validate results
- Quality gates
- Check DoD

**F8: Output & Finalization**
- Generate artifacts
- Write outputs
- Log to memory

---

## Error Handling

### Error Code Format

`{COMMAND}-{ERROR-TYPE}`

Examples:
- `PRD-NO-CONFIDENCE`
- `PLAN-INVALID-SPEC`
- `EXEC-INFINITE-LOOP`

### Error Handling Template

```markdown
IF {condition}:
  ERROR {COMMAND}-{ERROR_TYPE}
  PRINT: "{Human-readable description}"
  SUGGEST: "{Recovery action}"
  EXIT
```

### Use `.claude/core/templates/errors/errors.md` for reference

---

## Progress Tracking

### Use Unified Progress Schema

**Template**: `.claude/core/templates/progress/unified_progress_schema.json`

**Required Fields**:
- `project_id`
- `command`
- `started`
- `status`
- `progress` { completed_steps, total_steps, percentage }

### Progress File Location

```
.claude/Framework/commands/{command_name}/{project_id}/.progress.json
```

---

## State Management

### Use State Sync

**Script**: `.claude/core/scripts/shared/state-sync.js`

**Operations**:
```javascript
// Register command state
registerState(command_name, initial_state)

// Update state
updateState(command_name, updates)

// Get state
getState(command_name)
```

---

## TOON Operations

### Use TOON Helper

**Script**: `.claude/core/scripts/shared/toon-helper.js`

**TOON Pattern**:
```markdown
## TOON Reading (Token Optimization)

TOON_PATTERN: When reading JSON files, prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json

APPLIES TO:
  - {input_file}.json -> {input_file}.toon
  - {output_file}.json -> {output_file}.toon
```

---

## Validation

### Use Spec Validator

**Script**: `.claude/core/scripts/shared/spec-validator.js`

**For PRD validation**:
```bash
node .claude/core/scripts/shared/spec-validator.js --spec prd --path {prd_path} --output json
```

**For Plan validation**:
```bash
node .claude/core/scripts/shared/spec-validator.js --spec plan --path {plan_path} --output json
```

---

## Compatibility Validation

### Use Compatibility Bridge

**Script**: `.claude/core/scripts/shared/compatibility-bridge.js`

**PRD -> Plan compatibility**:
```bash
node .claude/core/scripts/shared/compatibility-bridge.js --source prd --target plan --path {prd_path} --output json
```

**Plan -> Executor compatibility**:
```bash
node .claude/core/scripts/shared/compatibility-bridge.js --source plan --target executor --path {plan_path} --output json
```

---

## Memory Operations

### Mandatory Memory Write

After command completion:

```bash
node .claude/core/scripts/operativa/memory-bank-writer.js \
  "{agent_name}" \
  "command-creator/{project_id}" \
  "status:completed,subphases:{count},agents:{agent_count}" \
  "{output_path}" \
  "Command completed for {project_id}"
```

---

## Agent Dispatch

### Reference: `.claude/core/index/agents.json`

**Domain Mapping**:

| Task Domain | Primary Agent | Secondary |
|-------------|---------------|-----------|
| frontend | mais_frontend_ui_platform | mais_ui_ux_visual |
| backend | mais_back_api_platform | mais_ops_guardian |
| mobile | mais_mobile_platform | mais_frontend_ui_platform |
| qa | mais_quality_assurance | mais_technical_excellence |
| security | mais_security_specialist | mais_quality_assurance |
| sre/docs | mais_ops_guardian | - |
| architecture | mais_technical_excellence | - |
| research | mais_deep_researcher | - |
| multi-domain (3+) | mais_master_orchestrator | - |

**Dispatch Pattern**:
```markdown
TASK: Execute {subphase_id}
AGENT: {assigned_agent}
PROMPT: "PROJECT:{project_id} SUBPHASE:{id} OBJECTIVE:{objective} TASKS:{tasks} DOD:{dod}"
SECONDARY: {secondary_agent} (if primary unavailable)
```

---

## Definition of Done (DoD)

### Minimum DoD Requirements

Every command MUST specify DoD with at least 3 items:

1. **Artifact Generated**: Primary output file exists
2. **Validation Passed**: All validation checks pass
3. **Memory Logged**: agentMemory.json updated

### Additional DoD Items

- Tests pass (if applicable)
- Documentation complete
- Peer reviewed (if required)

---

## Output Format

### Standard Output Format

```markdown
========================================
MAIS+ {Command Name} - COMPLETED
========================================
Project ID: {project_id}
Status: {status}
Duration: {duration}

Artifacts:
  - {artifact_1}
  - {artifact_2}

Summary:
  {executive_summary}

Next Actions:
  - {action_1}
  - {action_2}

Output: {output_path}
========================================
MAIS+ Command finished successfully.
========================================
```

---

## CleanCode Compliance

### Load CleanCode Rules

**Script**: `.claude/core/cleanCode/{stack}.yaml`

**Apply to**: All generated code

**Rules**:
- complexity_limits (CCN, LOC)
- naming_conventions
- patterns_required
- forbidden_patterns

---

## Hooks Integration

### SessionEnd Hook

**Location**: `.claude/hooks/session-end.js`

**Automatic**: Cleanup, memory save, cache validation

---

## QA Gates

### Reference Scope Matrix

**File**: `.claude/core/scopeMatrix/scope-matrix.md`

**Required Gates** by scope:
- PoC: LINT + BUILD + SMOKE + UNIT
- MVP: + UNIT (critical modules)
- MVP+: + E2E + VISUAL
- Production: + MANUAL + LOG + A11Y
- Enterprise: Same as Production

---

## Testing

### Unit Tests

**Location**: `.claude/core/test/unit/{command}/`

**Run**: `node .claude/core/test/runner.js --suite={command}`

### Integration Tests

**Location**: `.claude/core/test/integration/`

### E2E Tests

**Test full pipeline**: PRD -> Plan -> Executor

---

## Versioning

### Semantic Versioning

Commands follow semantic versioning:

**Format**: `MAJOR.MINOR.PATCH`

- MAJOR: Breaking changes
- MINOR: New features, backward compatible
- PATCH: Bug fixes

### Backward Compatibility

**Contract Versioning**: Include in output artifacts

```json
{
  "metadata": {
    "version": "1.0.0",
    "schema_version": "1.0",
    "compatible_with": ["executor@2.1"]
  }
}
```

---

## Examples

### See Existing Commands

- `mais_prd_gen.md` - PRD generation
- `mais_plan_creator.md` - Plan creation
- `mais_executor.md` - Plan execution

---

*MAIS+ Framework - Command Protocol Template v1.0*
