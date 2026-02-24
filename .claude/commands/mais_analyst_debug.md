---
name: mais_analyst_debug
description: "Deep project analyzer. Bugs, smells, security, performance, technical debt. Loop/reentry capable."
agent: mais_technical_excellence
context: fork
---

# MAIS+ Analyst Debug v1.0

Deep project analysis with loop capability and reentry support.

## TOON Reading (Token Optimization)

```
TOON_PATTERN: When reading JSON files, prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json

APPLIES TO:
  - analysis_report.json -> analysis_report.toon
  - All evidence and findings files
```

## IA-First Contract

### Inputs
```
REQUIRED: target_path (file|dir|repo|"auto")
OPTIONS: --deep, --quick, --targeted=FILE|DIR|BOTH, --reentry, --loops=N, --phase=P0-P9
  --phase=P0-P9: Start from specific phase (resumes P0-P9 sequentially from there)
  --quick: Skip multi-loop analysis, complete P0-P9 in single pass

EXCLUDES: node_modules/, vendor/, .git/, dist/, build/
LANGUAGES: .ts .js .py .java .go .rs .php .cs
CONFIGS: .json .yaml .yml .toml .xml .props
```

### Outputs
```
PRIMARY: .claude/Framework/commands/mais_analyst_debug/{ANALYSIS_ID}/analysis_report.json
LOGS:    .claude/Framework/commands/mais_analyst_debug/{ANALYSIS_ID}/analysis.log
CACHE:   .claude/Framework/commands/mais_analyst_debug/cache/{project_hash}/

NAMING: ANALYST-{PROJECT}-{NNNN}
TEMPLATE: .claude/core/templates/mais_analyst_debug/analysis_report.json
```

### Quality Gates
```
MANDATORY:
  [ ] All phases completed/skipped with reason
  [ ] Min 1 loop completed (unless --quick)
  [ ] Findings have location (file + line)
  [ ] Critical findings confidence >= 0.7
  [ ] JSON validates against schema
  [ ] reentry_data populated
```

---

## Analysis Protocol (P0-P9)

### P0: Pre-Flight
```
EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command mais_analyst_debug --memory --agents --templates mais_analyst_debug/analysis_report.json --output json
OUTPUT: { context, errors, warnings }
IF errors.length > 0: ERROR ANALYST-PREFLIGHT-FAILED

TARGET RESOLUTION:
  EXECUTE: node .claude/core/scripts/script_analyst/target-resolver.js --detect --output json
  SCRIPT OUTPUT: { success, target_path, target_type, project_root }

  IF user provides explicit path:
    EXECUTE: node .claude/core/scripts/script_analyst/target-resolver.js --resolve --path {target_path} --output json
    SCRIPT OUTPUT: { success, target_path, target_type, project_root, relative_to_project }

  VALIDATE:
    EXECUTE: node .claude/core/scripts/script_analyst/target-resolver.js --validate --path {resolved_path} --output json
    SCRIPT OUTPUT: { success, valid, validation: { exists, readable, empty, hasAnalyzable } }
    IF validation.exists === false: ERROR ANALYST-INVALID-PATH
    IF validation.readable === false: ERROR ANALYST-NO-ACCESS
    IF validation.empty === true: ERROR ANALYST-EMPTY
    IF validation.hasAnalyzable === false: ERROR ANALYST-EMPTY

INITIALIZE:
  EXECUTE: node .claude/core/scripts/script_analyst/analysis-id-generator.js --generate --project-path {project_root} --output json
  SCRIPT OUTPUT: { success, analysis_id, project_hash, project_slug, sequence }

  - analysis_id = SCRIPT OUTPUT analysis_id
  - project_hash = SCRIPT OUTPUT project_hash
  - create output dir: .claude/Framework/commands/mais_analyst_debug/{analysis_id}/
  - init reentry_data checkpoint
```

### P1: Structure & Dependencies
```
SCAN: directory tree (max depth 10)
IDENTIFY: entry points (src/index.ts, app.py, main.go, etc.)
PARSE: dependencies (package.json, requirements.txt, pom.xml, go.mod, Cargo.toml)
COUNT: total, production, development
CHECK: outdated, vulnerable, orphaned, missing

OUTPUT: project_context.{stack, structure, dependencies}
```

### P2: Bug Detection
```
NULL/UNDEFINED: null dereference, missing checks, undefined access
LOGIC: assignment in condition, missing break, unreachable code, empty catch
TYPE: mismatches, missing annotations, any overuse, unsafe casts
ASYNC: missing await, unhandled rejection, race conditions
RESOURCE: missing close, memory leaks, connection leaks

LOOP IF --loops > 1: high-risk files first
```

### P3: Code Smells
```
COMPLEXITY: CCN > 15, nesting > 5, function > 125 LOC, params > 5, file > 650 LOC
DUPLICATION: copy-paste > 5 lines, similar functions, repeated patterns
NAMING: single-letter, misleading, inconsistent, magic numbers
DESIGN: god objects, feature envy, long params, divergent change, shotgun surgery
ANTI-PATTERNS: spaghetti, magic numbers, hardcoded, primitive obsession, data clumps

LOOP IF --loops > 1: high-smell density files
```

### P4: Security
```
SECRETS: API keys, passwords, connection strings, JWT, private keys, creds in env
INSECURE: SQL injection, XSS, command injection, path traversal, insecure deserialization
DEPENDENCIES: known CVEs, outdated, abandoned
AUTH: hardcoded creds, missing auth checks, authorization bypass, session issues

LOOP IF --loops > 1: verify critical findings
```

### P5: Performance
```
ALGORITHMIC: O(n²)+ in critical paths, nested loops, repeated expensive ops, missing memoization
DATABASE: N+1 queries, missing indexes, unoptimized, fetching all
FRONTEND: large bundles, missing split, unoptimized images, missing lazy, excessive re-renders

# F-021 FIX: ES MODULES CORS DETECTION
ES_MODULES_CORS:
  # Detect ES Modules usage
  FOR each HTML file:
    IF file_contains('type="module"') OR file_contains("type='module'"):
      # Check deployment context
      IF deployment_context == "file://" OR project_constraints CONTAINS "zero_server":
        ADD_FINDING:
          category: "security"
          severity: "high"
          type: "ES_MODULES_CORS_ERROR"
          message: "ES Modules require HTTP server, will fail with CORS error on file:// protocol"
          location: { file, line }
          suggestion: "Use local server (npx serve, python -m http.server) or convert to classic scripts"
          confidence: 0.95
      ELSE IF PRD exists:
        # Cross-reference PRD risks
        IF PRD.risks CONTAINS "file://" OR PRD.constraints CONTAINS "zero_server":
          IMPORT_PRD_RISK as FINDING

MEMORY: leaks, large objects retained, missing cleanup
I/O: sync I/O in async, missing cache, redundant requests

LOOP IF --loops > 1: critical paths, hot spots
```

### P6: Architecture
```
STRUCTURE: circular deps, inappropriate intimacy, parallel inheritance, blob
BOUNDARIES: separation concerns, layer violations, missing abstraction, wrong layer logic
PATTERNS: missing patterns, misuse, god classes, singleton abuse
MODULARITY: high coupling, low cohesion, missing boundaries

LOOP IF --loops > 1: map dependency graph, trace call chains
```

### P7: Documentation
```
CODE: missing JSDoc/pydoc, outdated, misleading, commented-out code
PROJECT: missing README, outdated, missing CHANGELOG/CONTRIBUTING/LICENSE
API: undocumented public APIs, missing parameters/returns/examples

LOOP IF --loops > 1: public APIs, complex functions
```

### P8: Configuration & Infrastructure
```
CONFIG: hardcoded env values, missing docs, inconsistent, sensitive in files
BUILD: missing scripts, inefficient, missing optimization, no minification
TESTING: missing test config, no runner, missing coverage
CI/CD: missing CI, no automated tests, no deployment automation
GIT: missing .gitignore, sensitive not ignored, large files, missing branch protection

LOOP IF --loops > 1: verify config matches templates
```

### P9: Synthesis & Recommendations
```
AGGREGATE FINDINGS:
  EXECUTE: node .claude/core/scripts/script_analyst/findings-aggregator.js --aggregate --findings "{all_findings_json}" --output json
  SCRIPT OUTPUT: { success, total, severity_counts, category_counts, phase_counts, high_risk_files, avg_confidence }

DEDUPLICATE:
  EXECUTE: node .claude/core/scripts/script_analyst/findings-aggregator.js --dedupe --findings "{all_findings_json}" --output json
  SCRIPT OUTPUT: { success, findings, original_count, deduped_count, duplicates_removed }

CATEGORIZE:
  EXECUTE: node .claude/core/scripts/script_analyst/findings-aggregator.js --categorize --findings "{deduped_findings_json}" --output json
  SCRIPT OUTPUT: { success, total, categories, phases, counts, phase_counts }

CALCULATE HEALTH SCORE:
  EXECUTE: node .claude/core/scripts/script_analyst/health-scorer.js --calculate --severity-counts "{severity_counts_json}" --output json
  SCRIPT OUTPUT: { success, score, health, grade, total_findings, deductions, breakdown }

FULL ASSESSMENT:
  EXECUTE: node .claude/core/scripts/script_analyst/health-scorer.js --assess --severity-counts "{severity_counts_json}" --category-counts "{category_counts_json}" --output json
  SCRIPT OUTPUT: { success, score, health, grade, strengths, weaknesses, recommendations, risk_level }

GENERATE: recommendations (P0-P3, category, effort, impact) from assessment
SUMMARY: health (excellent|good|fair|poor|critical), strengths (3-5), weaknesses (3-5), next steps (5-7)
REENTRY: deep_dive_targets, pending_loops, checkpoint

OUTPUT: analysis_report.json, analysis.log, update cache

MEMORY WRITE (MANDATORY):
  EXECUTE: node .claude/core/scripts/operativa/memory-bank-writer.js
           "mais_analyst_debug" "analysis/{analysis_id}" "status:ok,health:{health},findings:{count},loops:{loops_completed}" "{output_path}/analysis_report.json" "Analysis completed for {target_path}"
```

---

## Loop & Reentry

### Loops (--loops=N)
```
Loop 1: Broad scan all phases
Loop 2+: Focus high-risk areas, validate findings

TRACK: metadata.loops_completed
```

### Reentry (--reentry)
```
1. Detect latest analysis for target
2. Load reentry_data
3. Resume from last completed phase
4. Complete pending loops
5. Deep dive into targets

TRACK: metadata.reentry_count++, previous_analysis_id, analysis_type="reentry"
```

### Deep Dive (--targeted=PATH)
```
Automatic: files with >10 findings, CCN>20, critical security findings
Manual: user-specified paths

BEHAVIOR: full analysis on targets, increased confidence, detailed sub-reports
```

---

## Priority Matrix

| Severity | Response | Example |
|----------|----------|---------|
| Critical | Immediate | SQL injection, exposed secrets |
| High | Same day | Memory leak, missing auth |
| Medium | This week | Code smell, minor perf |
| Low | Backlog | Style, docs |
| Info | Observation | Best practices |

---

## Error Codes

| Code | Condition | Action |
|------|-----------|--------|
| ANALYST-NO-TARGET | No target path provided | Specify target_path or use "auto" |
| ANALYST-INVALID-PATH | Path does not exist | Verify path exists and is accessible |
| ANALYST-NO-ACCESS | Cannot read target (permissions) | Check file/directory permissions |
| ANALYST-EMPTY | Target contains no analyzable files | Verify target has .ts/.js/.py/.java/.go/.rs files |
| ANALYST-SCHEMA-FAIL | Output fails JSON schema validation | Check analysis_report.json structure |
| ANALYST-CONFIDENCE-LOW | Critical findings below 0.7 confidence | Review findings, may need deeper analysis |

---

## Output Format

```
========================================
MAIS+ Analyst Debug - COMPLETED
========================================
Analysis ID: {analysis_id}
Target: {target_path}
Loops: {loops_completed}
Health: {health_status}

Findings Summary:
  Critical: {critical_count}
  High: {high_count}
  Medium: {medium_count}
  Low: {low_count}

Output: .claude/Framework/commands/mais_analyst_debug/{analysis_id}/analysis_report.json
========================================
MAIS+ Command finished successfully.
========================================
```

---

## DoD (Hard)

```
PRE-CONDITIONS:
[ ] rules.md leido
[ ] CLAUDE.md leido
[ ] cleanCode/{stack}.yaml cargado si aplica
[ ] target_path resuelto (auto o explicito)

EXECUTION:
[ ] P0-P9 ejecutados o saltados con razon documentada
[ ] Min 1 loop completado (salvo --quick)
[ ] project_hash calculado (SHA256 estable)
[ ] analysis_id generado: ANALYST-{project}-{NNNN}

OUTPUT FILES:
[ ] analysis_report.json existe y parsea como JSON valido
[ ] analysis.log existe con registro de ejecucion
[ ] reentry_data poblado en report

FINDINGS QUALITY:
[ ] Todas las findings tienen location (file + line)
[ ] Critical findings tienen confidence >= 0.7
[ ] JSON valida contra schema template

VERIFICATION COMMANDS:
  jq '.metadata.analysis_id' .claude/Framework/commands/mais_analyst_debug/*/analysis_report.json
  jq '.findings | length' .claude/Framework/commands/mais_analyst_debug/*/analysis_report.json
  jq '.summary.health' .claude/Framework/commands/mais_analyst_debug/*/analysis_report.json
  ls .claude/Framework/commands/mais_analyst_debug/*/

MEMORY:
[ ] agentMemory.json actualizado (memory-bank-writer.js ejecutado)
```

---

*MAIS+ Framework v10.0.0 | Analyst Debug v1.0*
