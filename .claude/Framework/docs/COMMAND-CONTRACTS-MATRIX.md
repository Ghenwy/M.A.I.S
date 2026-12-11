# MAIS+ Command Contracts Matrix v1.0

**Generated**: 2026-02-21
**Purpose**: Document all input/output contracts between commands to prevent compatibility breaks

---

## Command Pipeline

```
USER INPUT
    |
    v
/mais_prd_gen ---------> {project_id}.json (PRD Spec)
    |                           |
    |                           v
    |              /mais_plan_creator -----> implementation_plan.json
    |              /mais_plan_creator_atdd -> implementation_plan_atdd.json
    |                           |
    |                           v
    |              /mais_executor ----------> progress_executor.json + CODE
    |                           |
    |                           v
    |              /mais_analyst_debug -----> analysis_report.json
    |                           |
    |                           v
    |              /mais_fixer -------------> fix_report.json + FIXES
    |
    v
/mais-council (skill, standalone) -> outputs/ + reports/ + pokedex-javier/
```

---

## Contract Matrix

### 1. mais_prd_gen OUTPUT

| Field | Value | Pattern/Format |
|-------|-------|----------------|
| PRIMARY | `{project_id}.json` | `^[a-z]+-[a-z0-9-]+-[0-9]{4}$` |
| PATH | `.claude/Framework/commands/mais_prd_gen/` | - |
| FORMAT | JSON | Schema: `spec_plan.json` |
| TEMPLATE | `spec_plan.json` | `.claude/templates/schemas/specs/` |
| SPEC | `.claude/skills/mais_prd_gen/SKILL.md` | Runs in the main conversation |

**Required Sections**:
```json
{
  "metadata": { "project_id": "...", "scope": "...", "stack": [...] },
  "objective": { "what": "...", "why": "...", "in_scope": [...], "deliverables": [...] },
  "useCases": { "CORE": [...], "NICE": [...], "STRETCH": [...] },
  "architecture": { "pattern": "...", "modules": [...] },
  "constraints": { "time_ia_max": N, "qa_min": [...] },
  "cleanCode": { ... },
  "qa": { "gates": [...], "success_criteria": [...] },
  "risks": [...],
  "checkpoints": [...]
}
```

---

### 2. mais_plan_creator INPUT/OUTPUT

| Field | Value |
|-------|-------|
| INPUT | `mais_prd_gen/{project_id}.json` |
| OUTPUT | `mais_plan_creator/{project_id}/implementation_plan.json` |
| VALIDATION | `spec-validator.js --spec prd` |
| SPEC | `.claude/skills/mais_plan_creator/SKILL.md` |

**Input Validation Contract**:
```
REQUIRED: metadata.project_id matching ^[a-z]+-[a-z0-9-]+-[0-9]{4}$
REQUIRED: sections [metadata, objective, useCases, architecture]
OPTIONAL: sections [constraints, cleanCode, qa, risks, checkpoints]
```

---

### 3. mais_plan_creator --mode=atdd (alias: mais_plan_creator_atdd) INPUT/OUTPUT

| Field | Value |
|-------|-------|
| INPUT | `mais_prd_gen/{project_id}.json` |
| OUTPUT | `mais_plan_creator/{project_id}/implementation_plan_atdd.json` (plans already written under `mais_plan_creator_atdd/` are still resolved) |
| VALIDATION | Same as plan_creator |
| SPEC | `.claude/skills/mais_plan_creator/atdd.md` |

---

### 4. mais_executor INPUT/OUTPUT

| Field | Value |
|-------|-------|
| INPUT | `implementation_plan.json` OR `implementation_plan_atdd.json` |
| RESOLVER | `plan-resolver.js --resolve` |
| VALIDATION | `plan-resolver.js --resolve` + `compatibility-bridge.js --source plan --target executor` |
| OUTPUT | subphase `status` in the plan (`plan-marker.js`), `mais_executor/progress_executor.json` + `snapshots/` |
| SPEC | `.claude/skills/mais_executor/SKILL.md` (main conversation; one agent per subphase) |

**Input Validation Contract**:
```
REQUIRED: metadata.project_id
REQUIRED: phases[] with subphases[]
REQUIRED: dependency_graph.execution_order[]
REQUIRED: cleanCode reference
```

---

### 5. mais_analyst_debug INPUT/OUTPUT

| Field | Value |
|-------|-------|
| INPUT | `target_path` (any code) |
| OUTPUT | `mais_analyst_debug/{ANALYSIS_ID}/analysis_report.json` |
| NAMING | `ANALYST-{PROJECT}-{NNNN}` |
| FORMAT | `findings` is one flat array; see `.claude/skills/mais_analyst_debug/analysis_report.example.json` |
| AGENT | `mais_tech_excell` (forked skill) |

---

### 6. mais_fixer INPUT/OUTPUT

| Field | Value |
|-------|-------|
| INPUT | `analysis_report.json` (from analyst) |
| RESOLVER | Auto-detect latest |
| OUTPUT | `mais_fixer/{FIX_ID}/fix_report.json` |
| NAMING | `FIX-{HASH}-{NNNN}` |
| RUNS IN | main conversation (skill `.claude/skills/mais_fixer/`) |

---

## Compatibility Checks

### Scripts Used

| Check | Script | Threshold |
|-------|--------|-----------|
| PRD → Plan | `compatibility-bridge.js --source prd --target plan` | >= 0.80 |
| Plan → Executor | `compatibility-bridge.js --source plan --target executor` | >= 0.70 |
| Spec Validation | `spec-validator.js --spec {type}` | valid: true |

---

## Agent Assignments (CORRECT)

| Command | Agent | Purpose |
|---------|-------|---------|
| mais_prd_gen | main conversation (skill) | Generates JSON PRD specs |
| mais_plan_creator | main conversation (skill) | Creates implementation plans, traditional or ATDD |
| mais_executor | main conversation (skill), one agent per subphase | Executes plans |
| mais_analyst_debug | `mais_technical_excellence` | Analyzes code |
| mais_fixer | `mais_technical_excellence` | Fixes issues |
| mais-council (skill) | (no fixed agent) | Multi-agent debate |
| mais_dev_team | main conversation (skill) | Chains the skills above and checks each output |

**CRITICAL**: `mais_ops_guardian` is for SRE/Ops assessments, NOT for PRD generation.

---

## File Naming Patterns

| Artifact | Pattern | Example |
|----------|---------|---------|
| PRD Spec | `{prefix}-{subprefix}-{NNNN}.json` | `web-pokedex-0001.json` |
| Implementation Plan | `implementation_plan.json` | Inside project folder |
| ATDD Plan | `implementation_plan_atdd.json` | Inside project folder |
| Analysis Report | `ANALYST-{project}-{NNNN}.json` | `ANALYST-api-0001.json` |
| Fix Report | `FIX-{analysis_id}-{NNNN}.json` | `FIX-ANALYST-api-0001-0001.json` |

---

## Breaking Changes Prevention

### Before modifying ANY command:

1. **Check downstream consumers** - Who reads this output?
2. **Validate naming patterns** - Does the consumer expect specific names?
3. **Validate format** - JSON vs MD matters
4. **Validate sections** - Required fields must remain
5. **Run compatibility-bridge.js** - Verify score >= threshold

### Common Breaking Changes:

| Change | Impact | Prevention |
|--------|--------|------------|
| Change agent | Different output format | Verify agent generates correct format |
| Change output path | Consumer can't find file | Update prd-detector.js patterns |
| Change naming | Pattern matching fails | Update regex patterns in consumers |
| Add required field | Validation fails | Make new fields optional first |
| Remove field | Consumer expects it | Check all consumers before removal |

---

## Verification Commands

```bash
# Check PRD spec validity
node .claude/core/scripts/shared/spec-validator.js --spec prd --path {path} --output json

# Check Plan validity
node .claude/core/scripts/shared/spec-validator.js --spec plan --path {path} --output json

# Check PRD → Plan compatibility
node .claude/core/scripts/shared/compatibility-bridge.js --source prd --target plan --path {path} --output json

# Check Plan → Executor compatibility
node .claude/core/scripts/shared/compatibility-bridge.js --source plan --target executor --path {path} --output json

# Auto-detect PRD for plan creator
node .claude/core/scripts/script_plan_creator/prd-detector.js --output json

# Auto-detect Plan for executor
node .claude/core/scripts/script_executor/plan-resolver.js --resolve --output json
```

---

*Generated by mais_master_orchestrator - Command Contracts Review*
