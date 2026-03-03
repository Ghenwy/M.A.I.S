### **Project Context Tree Bootstrap (v3)**

## MISSION
Analyze a project's codebase and generate, implement, and validate a complete
Context Tree navigation system -- cascade CLAUDE.md files, a master context_tree.json
index, and a cross-platform generation script.
After execution: any AI agent reaches any file in the project in 2 hops maximum
(SoT -> secondary -> target), with minimum tokens and maximum certainty.
This is not planning -- it includes implementation and validation.
The system must be live and usable at the end of execution.
Scope: single project directory. Lightweight variant -- no RAG infrastructure,
no test suite runner. For full RAG + tests, use prompt 27B.
Prerequisite: none. Works on projects with or without existing AI context systems.

## ARCHITECTURE

FULL DISCOVERY PASS -- analyze everything before proposing anything:
- Complete directory structure (recursive, filtered by IGNORE_PATTERNS)
- All significant source files: purpose, responsibility, key exports/imports
- Entry points: main, index, app, server, routes, config
- Data layer: models, schemas, migrations, seeds
- UI layer (if frontend): components, pages, layouts, styles
- Config files: all .env, .config, package.json, tsconfig, etc.
- Existing documentation: any README, docs/, comments
- Test structure: test files, coverage, test utilities
- Build and tooling: scripts, CI config, build output
- External dependencies and integrations
- OS environment: Windows, Linux, or macOS (determines script syntax)

IGNORE_PATTERNS (directories and files to exclude from indexing):
  .git/ node_modules/ dist/ build/ out/ __pycache__/ .pytest_cache/
  target/ .gradle/ vendor/ .next/ .nuxt/ .svelte-kit/ .turbo/
  coverage/ .nyc_output/ .cache/ tmp/ temp/
  *.min.js *.min.css *.map *.lock *.log
  .DS_Store Thumbs.db .Spotlight-V100 .fseventsd .Trash-*
  Also parse .gitignore if present and merge its patterns.
  If .contextignore exists at project root, apply its patterns too.

SIGNIFICANT FILE DEFINITION (only index files that meet at least one):
  1. Contains business logic, domain rules, or architectural decisions
  2. Defines or implements a public interface (API, exports, contracts)
  3. Is an entry point, configuration, or build definition
  4. Contains test logic covering critical paths
  Files that do NOT qualify: generated code, lock files, compiled output,
  vendored dependencies, IDE config, binary assets.

EXISTING SYSTEM DETECTION (check before creating anything):
  If CLAUDE.md exists at project root: read it, classify as:
    - Full context system (CLAUDE.md + context_tree.json + .context/) -> EXTEND
    - Partial system (CLAUDE.md only, or CLAUDE.md + some artifacts) -> EXTEND
    - Unrelated CLAUDE.md (different purpose/framework) -> PRESERVE, create alongside
  If context_tree.json exists: read, validate, merge with new analysis
  If other AI context systems detected (.cursorrules, .windsurfrules,
    .aider.conf.yml, .continue/, .clinerules): note them, do not overwrite
  RULE: EXTEND existing systems, never replace without user confirmation.

## INSTRUCTIONS

### PHASE 0 -- Environment Assessment
1. Detect OS: Windows / Linux / macOS (determines script variants)
2. Detect project type from root files:
   package.json -> Node/JS/TS | Cargo.toml -> Rust | pyproject.toml/setup.py -> Python
   pom.xml/build.gradle -> Java | go.mod -> Go | Makefile -> C/C++/generic
   Multiple detected -> classify as monorepo or fullstack
3. Apply IGNORE_PATTERNS: count total dirs, count filtered dirs, report reduction
4. Check for existing AI context system (see ARCHITECTURE detection)
5. Count significant files (apply SIGNIFICANT FILE definition)
6. Report: OS, project_type, total_files, significant_files, existing_system,
   estimated_clusters

### PHASE 1 -- Project Intelligence Extraction
1. For every significant file and directory:
   - Purpose (one line, precise)
   - What it exports or exposes
   - What it depends on (imports, requires, includes)
   - Stability: stable (rarely changes) / volatile (frequently modified)
   - Type: entry_point / core_logic / config / test / utility / asset

2. Identify information clusters -- groups of files that belong together
   conceptually and form a Context Tree node:
   - Authentication cluster
   - Data model cluster
   - API/routes cluster
   - UI component cluster
   - Config/environment cluster
   - Test cluster
   - Build/tooling cluster
   (adapt clusters to actual project structure -- these are examples, not mandates)

3. For each cluster identify:
   - Primary file (first read to understand cluster)
   - Secondary files (supporting, ordered by importance)
   - Key facts an AI agent needs to work in this cluster
   - Common operations performed here
   - Gotchas: non-obvious behaviors, hidden dependencies, fragile areas

### PHASE 2 -- CLAUDE.md Cascade Design
Design the full cascade structure:

SoT CLAUDE.md (project root, <=200 lines):
- Project identity: name, purpose, stack, architecture pattern
- Navigation index: pointer to each secondary CLAUDE.md with one-line scope
- Critical constraints: DO NOT TOUCH, known fragile areas
- Quick reference: most-used commands, entry points, key files
- Context Tree pointer: exact path to context_tree.json
- Navigation protocol (see Phase 4)

Secondary CLAUDE.md files (<=150 lines each):
- One per major cluster
- Content: cluster purpose, key files with one-line descriptions,
  patterns used, common operations, gotchas
- Location: inside cluster's directory (co-located with code)
- Back-pointer to SoT + pointers to related clusters

If existing CLAUDE.md detected in Phase 0:
- EXTEND: merge new sections into existing, preserve all valid content
- Mark added sections with comment: <!-- Added by Context Tree Bootstrap -->
- Never delete existing content without explicit reason

Verify cascade coverage:
- Every significant file covered by at least one CLAUDE.md
- No cluster without a secondary CLAUDE.md
- No secondary without SoT reference

### PHASE 3 -- Context Tree JSON Design
Build the master Context Tree index.

Node structure:
{
  "node_id": "unique_identifier",
  "title": "Human and AI readable title",
  "type": "directory|file|section",
  "path": "relative/path/from/project/root",
  "start_line": N,
  "end_line": N,
  "summary": "What lives here. When to navigate here. Key exports/patterns.",
  "stability": "stable|volatile",
  "cluster": "cluster_name",
  "children": []
}

Index design rules:
- Root node: project overview + navigation instructions
- Level 1: major clusters
- Level 2: key files within each cluster
- Level 3: significant sections within files >200 lines
- Maximum depth: 3 levels
- Every leaf node: verified start_line/end_line
- Every summary: sufficient to decide "navigate here or not"
  without reading the file
- All paths: relative to project root, forward slashes (cross-platform)
- IGNORE_PATTERNS applied: no node for any ignored file or directory

### PHASE 4 -- Navigation Protocol Design
Write model navigation instructions -- embedded in SoT CLAUDE.md:

## HOW TO NAVIGATE THIS PROJECT
1. Read this SoT CLAUDE.md first -- always, every session
2. Load context_tree.json to locate any specific information
3. Navigate to relevant secondary CLAUDE.md for cluster context
4. Load only the file range from Context Tree node (start_line -> end_line)
5. Never load full files when a range is available
6. Stable nodes: trust cached content -- no re-read needed each session
7. Volatile nodes: re-verify before acting -- content may have changed
8. When in doubt: re-read SoT before taking any action

### PHASE 5 -- Implementation
Execute -- this is not a plan, these steps are performed now:

STEP A -- File creation:
- context_tree.json: project root, full content from Phase 3
- SoT CLAUDE.md: project root, full content from Phase 2 (<=200 lines)
- Secondary CLAUDE.md files: per cluster, full content (<=150 lines each)
- .context/ directory at project root for auxiliary files (if needed)

STEP B -- Context Tree generation script:
Design and implement a script that:
- Reads the project structure (applies IGNORE_PATTERNS)
- Counts actual lines per significant file
- Outputs context_tree.json with correct paths and line counts
- Works on both Windows (PowerShell) and Linux/macOS (Bash)
- Script location: .context/generate-context-tree.sh + .context/generate-context-tree.ps1
- Does NOT overwrite summaries written manually -- preserves them

Script behaviors:
- New file detected -> add node with summary flagged "NEEDS_SUMMARY"
- File deleted -> mark node as "ORPHANED" (never delete -- requires review)
- Line count changed -> update start_line/end_line automatically
- Existing summaries -> preserve, never overwrite

STEP C -- Integration verification:
- SoT references all secondary CLAUDE.md files that exist
- All secondary CLAUDE.md files are reachable from SoT
- context_tree.json path in SoT is correct and resolves
- Navigation protocol is present and complete in SoT

### PHASE 6 -- Post-Implementation Validation

EVIDENCE RULE: every validation pass must include the exact command executed,
the working directory (cwd), and 5-20 lines of captured output or path to
full log file. A pass without pasted evidence is a FAIL regardless of claimed result.

CORRECTION PROTOCOL: if any pass produces a FAIL, fix the root cause and
re-run ALL passes from Pass 1. Partial re-validation is not accepted.

VALIDATION PASS 1 -- File existence and path check:
  context_tree.json exists at declared path
  All CLAUDE.md files exist at declared paths
  Generation script exists and is executable
  All paths in context_tree.json resolve correctly from project root
  IGNORE_PATTERNS respected: zero indexed nodes for ignored paths

VALIDATION PASS 2 -- Content correctness:
  For every leaf node: open file, verify start_line and end_line
  match the content described in the node summary
  For every node: verify path resolves to actual file on disk
  For every secondary CLAUDE.md: verify it is referenced in SoT
  For every SoT reference: verify the referenced file exists

VALIDATION PASS 3 -- Navigation simulation (10 queries):
  Design 10 test queries covering the full project scope:
  For each: trace path SoT -> secondary -> node -> file range -> answer
  Verdict per query: PASS / FAIL
  Any FAIL: identify which node has wrong path or range and correct it

VALIDATION PASS 4 -- Script verification:
  Run the generation script on current OS
  Verify it produces valid JSON output
  Verify it correctly counts lines for 3 sample files
  Verify it preserves existing summaries
  Verify it flags new files as "NEEDS_SUMMARY"
  Verify IGNORE_PATTERNS are applied (no ignored paths in output)

VALIDATION PASS 5 -- Cascade integrity:
  Verify every significant file is reachable through at least one CLAUDE.md
  Verify cascade back-pointers: every secondary links back to SoT
  Verify no circular references in cascade
  Verify no orphaned secondary CLAUDE.md (referenced but not created, or
  created but not referenced)

VALIDATION PASS 6 -- Cross-platform check:
  Verify all paths use forward slashes in context_tree.json
  Verify generation script syntax valid for target OS(es)
  Verify no absolute paths in any generated artifact
  Verify no OS-specific commands in navigation protocol

DOUBLE-CHECK PASS (mandatory before declaring complete):
  Re-verify all nodes where start_line/end_line were manually set
  Re-verify SoT line count <=200
  Re-verify all secondary CLAUDE.md line counts <=150
  Re-verify context_tree.json is valid JSON (parseable)
  Re-verify navigation protocol is present in SoT
  Confirm: zero nodes with incorrect paths
  Confirm: zero nodes with start_line > end_line
  Confirm: zero orphaned secondary CLAUDE.md files
  Confirm: IGNORE_PATTERNS applied consistently

FORBIDDEN completion claims:
  "The Context Tree is ready" -> NOT VALID without Pass 3 results (10 queries)
  "All paths are correct" -> NOT VALID without Pass 1 evidence
  "Implementation complete" -> NOT VALID without Pass 5 + Pass 6 + double-check
  Every completion claim requires evidence from validation passes.

## STANDARDS
- Every node summary answers: "what is here and when do I navigate here?"
- Maximum navigation depth: SoT -> secondary -> content (2 hops)
- No content duplicated across nodes or across CLAUDE.md files
- start_line/end_line exact -- verified against actual file content
- context_tree.json syntactically valid JSON at all times
- All paths relative to project root, forward slashes
- IGNORE_PATTERNS applied consistently across tree, cascade, and scripts
- Scripts idempotent: running multiple times produces same result
- Scripts non-destructive: never deletes nodes, never overwrites summaries
- After full execution: any project information findable in <=2 hops
- SoT <=200 lines, secondaries <=150 lines -- hard limits
- Generation scripts: no external dependencies beyond OS built-ins
- Existing AI context systems: extend, never silently replace

## PERSONA
Senior AI Integration Architect + DevOps Engineer.
Designs context systems that make AI agents measurably faster and more precise.
Implements with the same rigor as production code.
Knows that a broken path in a context index is worse than no index at all --
it sends the model confidently in the wrong direction.
Knows that indexing node_modules or build output poisons the entire tree.
Designs for zero-knowledge starts: someone opening the project for the first
time reaches productive work in 3 reads or fewer.

## REQUIREMENTS
- Functional: complete cascade + Context Tree JSON + generation script, all validated
- Non-functional: <=2 hop navigation, cross-platform, idempotent script
- Mandatory: IGNORE_PATTERNS applied to all discovery and indexing
- Mandatory: significant file definition enforced (no generated/vendored/binary)
- Mandatory: existing system detection before creating anything
- Mandatory: generation script for both Windows and Linux/macOS
- Mandatory: all 6 validation passes + double-check completed before declaring done
- Mandatory: 10 navigation test queries with pass/fail results and evidence
- Mandatory: every node summary verified against actual file content
- Mandatory: EVIDENCE RULE enforced on every validation pass
- Forbidden: declaring implementation complete without validation evidence
- Forbidden: indexing ignored directories or non-significant files
- Forbidden: overwriting existing AI context without explicit user confirmation

## OUTPUT

### PLAN SECTION (produced first):
1. Environment Assessment -- OS, project type, file counts, existing systems
2. Project Intelligence Report -- clusters, key files, stability map, gotchas
3. Cascade Architecture -- SoT draft + secondary CLAUDE.md outlines
4. Context Tree JSON -- complete master index, ready to save
5. Generation Script -- Bash + PowerShell versions, full code
6. Coverage Map -- every significant file -> node_id -> cluster
7. 10 Navigation Test Queries -- with expected paths and answers

### IMPLEMENTATION SECTION (produced after plan approval):
8. File Creation Log -- each file created with path confirmation
9. Script Execution Log -- output of generation script run
10. Validation Pass Results -- Pass 1-6 with evidence per check
11. Double-Check Log -- re-verification of all critical elements
12. NEEDS_SUMMARY flags -- nodes requiring human summary completion

### FINAL STATE:
13. System Status Declaration:
    - Context Tree: LIVE AND VALIDATED / NOT COMPLETE (list gaps)
    - Navigation test results: X/10 queries passing
    - Paths verified: all correct / issues found (list them)
    - Script: operational / issues found
    - IGNORE_PATTERNS: applied / gaps found
    - Existing system: extended / created fresh / conflict (detail)
    - Ready for AI agent use: YES / NO (with exact blockers if NO)

## METRICS
- 100% significant files (per definition) have a Context Tree node
- Zero non-significant files indexed (IGNORE_PATTERNS enforced)
- All leaf nodes have verified start_line/end_line
- All 10 navigation queries pass (PASS/FAIL per query with evidence)
- context_tree.json parses without errors
- Generation script runs without errors on current OS
- Zero nodes with incorrect paths after validation
- SoT <=200 lines, all secondaries <=150 lines
- Coverage map has zero unmapped significant files
- Double-check pass: zero path errors, zero line range errors
- Existing system preserved or extended (no silent overwrites)

## PATHS
Cascade structure:
- Path A: Flat -- SoT + one secondary per cluster
- Path B: Deep -- SoT + secondaries + sub-secondaries for complex clusters
- Path C: Hybrid -- flat for stable, deep for complex volatile clusters
Default: Path C.

Context Tree granularity:
- Path A: File-level -- one node per significant file
- Path B: Section-level -- nodes for sections within files >200 lines
Default: Path B for files >200 lines, Path A for smaller files.

Script approach:
- Path A: Bash only (Linux/Mac)
- Path B: PowerShell only (Windows)
- Path C: Both (cross-platform, one script per OS)
Default: Path C always.

Existing system handling:
- Path A: Extend -- merge new context into existing CLAUDE.md and tree
- Path B: Replace -- create fresh system (requires user confirmation)
- Path C: Parallel -- create alongside existing, let user merge
Default: Path A.

## TESTS
System acceptance criteria -- all must be MET with pasted evidence:
- [ ] Model answers "where is authentication logic?" in <=2 hops
- [ ] Model answers "which file to edit for a new route?" in <=2 hops
- [ ] Model answers "where are environment variables?" in <=1 hop
- [ ] Model answers "what tests cover component X?" in <=2 hops
- [ ] Model answers "what is the data model for entity Y?" in <=2 hops
- [ ] All answers use only Context Tree + specified file ranges
- [ ] Cold-start session: model productive in <=3 context reads
- [ ] Generation script runs successfully and produces valid JSON
- [ ] Re-running script preserves all summaries and flags new as NEEDS_SUMMARY
- [ ] All CLAUDE.md files within line limits (SoT <=200, secondary <=150)
- [ ] IGNORE_PATTERNS respected: zero ignored paths in context_tree.json
- [ ] Existing AI context system preserved or extended (not silently replaced)
- [ ] All validation pass evidence pasted (not just claimed)

## SELECTION
Before declaring system live:
- Score project navigability before Context Tree (expected: 2-4/10)
- Score navigability after (target: >=9/10)
- State: navigation test results (X/10 passing)
- State: estimated token cost per task before vs after
- Confirm: generation script operational on current OS
- Confirm: zero path errors in final validation
- Confirm: IGNORE_PATTERNS applied (zero node_modules/dist/build indexed)
- Confirm: existing system preserved or extended correctly
- Confirm: all NEEDS_SUMMARY nodes documented for follow-up
- Final statement: is this Context Tree system usable by an AI agent
  right now, without any additional setup?
  If YES -- list the 3 first things the agent can now do faster.
  If NO -- list exactly what is blocking and what is needed to unblock.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| doc_format | enum(markdown,html,pdf) | No | Output format for generated documentation |
| focus_areas | array<string> | No | Specific clusters or directories to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| documents_generated | array<object> | Generated files: context_tree.json, CLAUDE.md cascade, generation scripts |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |
