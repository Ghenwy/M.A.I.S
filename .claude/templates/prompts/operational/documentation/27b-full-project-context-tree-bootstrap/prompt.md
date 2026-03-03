### **Project Context Tree Bootstrap v2 -- Full Project (27B)**

## MISSION
Analyze the ENTIRE project codebase -- all source code, config, tooling, tests, docs --
and generate, implement, and validate a complete Context Tree system with Cascade RAG
infrastructure from scratch. After execution, any AI agent must navigate any project
area with minimum tokens, maximum precision, and without full-file reads.
This is not planning -- it includes implementation, scripts, tests, and validation.
Scope: every significant file from project root, not just one subdirectory.
Explicitly excludes: build artifacts, third-party code, logs.

## ARCHITECTURE
Full discovery pass -- analyze everything before proposing:
- Complete recursive structure from project root
- All source files: purpose, exports/imports, entry points
- Data layer: models, schemas, migrations, seeds
- UI layer (if present): components, pages, layouts, styles
- Config files: package.json, tsconfig, Cargo.toml, pom.xml, pyproject.toml, .env, application.yaml, application.yml, application.properties
- Existing documentation: README, docs/, inline comments
- Test structure: files, coverage, utilities
- Build and tooling: scripts, CI config, build output
- Java generated sources: target/generated-sources/ (if Java project detected and directory exists)
- External dependencies and integrations
- OS environment: Windows or Linux (determines script syntax)

IGNORE_PATTERNS (never scan, never add to tree):
  node_modules/ vendor/ .git/ dist/ build/ out/ .next/ .nuxt/ .svelte-kit/
  __pycache__/ .pytest_cache/ coverage/ .nyc_output/ target/ (EXCEPT target/generated-sources/** in Java projects) .gradle/
  *.lock *.log *.min.js *.min.css *.map *.d.ts (if auto-generated)
  .env* (read key names only, never content) *.woff *.woff2 *.ttf *.png *.jpg *.gif
Also parse .gitignore if present and apply all its patterns.

SIGNIFICANT FILE definition:
  - Written by project authors (not third-party)
  - Not auto-generated (no "DO NOT EDIT" header, not in dist/)
  - Not a lock file, binary asset, or compiled output
  - Contains logic, configuration, contracts, or documentation

PROJECT TYPE DETECTION (detect from root files):
  monorepo:   packages/ or apps/ at root + workspace config
  fullstack:  both frontend and backend source trees present
  backend:    server.js|main.py|main.go|Application.java + no UI source
  java:       pom.xml|build.gradle at root -> also scan target/generated-sources/ if exists
  frontend:   index.html|vite.config|webpack.config + no server source
  library:    src/index.* + no app entry point
  cli:        bin/ + executable package.json scripts
  unknown:    fallback, scan all

EXISTING SYSTEM DETECTION:
  Check at phase start:
  - Does CLAUDE.md exist at project root?
  - Does context_tree.json exist?
  - Does .context/ directory exist with any index files?
  If existing system found: EXTEND, do not replace. Merge nodes, preserve summaries.

## INSTRUCTIONS

### PHASE 0 -- Environment Assessment
1. Detect OS: Linux / Windows / macOS (determines script syntax for Phase 6)
2. Detect project type (see ARCHITECTURE: PROJECT TYPE DETECTION)
3. Check for existing context system: CLAUDE.md, context_tree.json, .context/
4. Count significant files (applying IGNORE_PATTERNS) -- estimate scan scope
5. Parse .gitignore if present -- merge with IGNORE_PATTERNS
6. Report: OS / project_type / existing_system: YES|NO / significant_files: N
7. If existing_system: list what exists and what will be extended vs created

### PHASE 1 -- Project Intelligence Extraction
1. For every significant file and directory:
   - Purpose (one line, precise)
   - What it exports or exposes
   - What it depends on
   - Stability: stable (rarely changes) / volatile (frequently modified)
   - Type: entry_point | core_logic | config | test | utility | asset

2. Identify information clusters -- groups of files forming a Context Tree node:
   - Authentication / authorization cluster
   - Data model / schema cluster
   - API / routes cluster
   - UI component cluster (if frontend present)
   - Config / environment cluster
   - Test cluster
   - Build / tooling cluster
   - Documentation cluster
   (adapt to actual project structure; add project-specific clusters)

3. For each cluster identify:
   - Primary file (first read to understand cluster)
   - Secondary files (supporting)
   - Key facts an AI agent needs to work in this cluster
   - Common operations performed here
   - Gotchas: non-obvious behaviors or dependencies

### PHASE 2 -- CLAUDE.md Cascade Design
Design the full cascade structure:

SoT CLAUDE.md (project root, <=200 lines):
- Project identity: name, purpose, stack, architecture pattern
- Navigation index: pointer to each secondary CLAUDE.md with one-line scope
- Critical constraints: DO NOT TOUCH areas, known fragile dependencies
- Quick reference: most-used commands, entry points, key files
- Context Tree pointer: exact path to context_tree.json
- Navigation protocol (see Phase 5)

Secondary CLAUDE.md files (<=150 lines each):
- One per major cluster (every significant cluster, not just one subdirectory)
- Content: cluster purpose, key files with one-line descriptions,
  patterns used, common operations, gotchas
- Location: inside cluster directory (co-located with code)
- Back-pointer to SoT + pointers to related clusters

If existing SoT detected (Phase 0): append new sections, preserve all existing content.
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
- Every summary: sufficient to decide "navigate here or not" without reading the file
- All paths: relative to project root, forward slashes (cross-platform)

### PHASE 4 -- Cascade RAG Infrastructure
Generate 5 generic infrastructure components. No project-specific hard-coding.

COMPONENT 1 -- Module Registry (.context/module-registry.js or .json):
  Maps each CLAUDE.md as a module: { id, priority, path, description, read_when[] }
  Defines scenarios: session_start, development, debugging, testing,
    refactoring, security_review, deployment, onboarding
  Each scenario: module IDs in read order with rationale

COMPONENT 2 -- Node-Module Bridge (.context/context-bridge.js):
  Maps node_ids from context_tree.json to module keys in registry
  Functions: walkTree(nodeId), resolveNodeId(id), getNode(id)
  Bidirectional: node -> module, module -> nodes[]
  Validates all node_ids resolve against context_tree.json at load time

COMPONENT 3 -- Keyword Router (.context/keyword-router.json):
  keyword_boosts: { "term": ["module_id", ...] }
  module_patterns: { "directory_pattern": "module_id" }
  Project-specific terms derived from Phase 1 intelligence extraction

COMPONENT 4 -- Scenario Detector (.context/scenario-detector.js):
  Input: user_query string
  Weighted pattern matching against scenarios in module registry
  Output: { scenario, confidence, modules[], context_prompt }
  context_prompt: formatted instruction for AI to load correct modules

COMPONENT 5 -- System Validator (.context/cascade-validator.js):
  Validates: all modules exist at declared paths
  Validates: all node_ids in bridge resolve in context_tree.json
  Validates: all scenarios reference valid module IDs
  Validates: all module_ids in keyword-router.json exist in module registry
  Validates: all module_ids in scenario-detector output exist in registry
  Validates: SoT <=200 lines, all secondaries <=150 lines
  Validates: context_tree.json parseable, root node present
  Exit 0: all checks pass | Exit 1: list all failures with paths

All 5 components: no external npm dependencies beyond Node.js built-ins.

### PHASE 5 -- Navigation Protocol Design
Write model navigation instructions -- embedded in SoT CLAUDE.md:

## HOW TO NAVIGATE THIS PROJECT
1. Read this SoT CLAUDE.md first -- always, every session
2. Run scenario-detector.js with your task description to load relevant modules
3. Load context_tree.json to locate specific information
4. Navigate to relevant secondary CLAUDE.md for cluster context
5. Load only the file range from Context Tree node (start_line -> end_line)
6. Never load full files when a range is available
7. Stable nodes: trust cached content -- no re-read needed each session
8. Volatile nodes: re-verify before acting -- content may have changed
9. When in doubt: re-read SoT before any action

### PHASE 6 -- Implementation Plan
Design exact implementation steps:

STEP A -- File creation:
  context_tree.json: project root, full content
  SoT CLAUDE.md: project root, full content (<=200 lines)
  Secondary CLAUDE.md files: one per cluster, full content (<=150 lines each)
  .context/ directory: for all infrastructure scripts

STEP B -- Context Tree generation script (cross-platform):
  Input: project root path
  Output: context_tree.json with verified paths and line counts
  IGNORE_PATTERNS applied (same list as Phase 0)
  Behavior: new files -> add node flagged "NEEDS SUMMARY"
  Behavior: deleted files -> mark "ORPHANED" (never delete)
  Behavior: changed line counts -> update start_line/end_line
  Behavior: summaries -> preserve existing, flag empty as "NEEDS SUMMARY"
  Scripts: .context/generate-context-tree.sh + .context/generate-context-tree.ps1
  Idempotent: running multiple times produces same result

STEP C -- Cascade infrastructure scripts (5 components from Phase 4):
  .context/module-registry.js (or .json)
  .context/context-bridge.js
  .context/keyword-router.json
  .context/scenario-detector.js
  .context/cascade-validator.js

STEP D -- Test suite (Phase 7 design, executed here):
  Location: .context/tests/
  Entry point: .context/tests/run-tests.js (executable, zero external dependencies)
  Minimum 17 tests covering all 5 components + generation script + integration

STEP E -- CLAUDE.md integration verification:
  SoT references all secondary CLAUDE.md files that exist
  Navigation protocol present and complete in SoT
  context_tree.json path resolves correctly on both OS

### PHASE 7 -- Test Suite Design
Minimum 17 tests. BDD format: describe() + it().
Test runner: Node.js built-in (node --test) or standalone .context/tests/run-tests.js.
No external test framework dependencies (no jest, no mocha, no vitest).

Context Tree Generator (3 tests):
  Produces valid JSON output on current OS
  Preserves existing summaries when re-run (idempotency)
  Flags new files "NEEDS SUMMARY", marks deleted files "ORPHANED"

Module Registry (2 tests):
  Loads without errors; all required fields present per module entry
  All scenarios reference only valid module IDs

Context Bridge (3 tests):
  Resolves every node_id in context_tree.json to a module
  Bidirectional: module -> nodes[] returns non-empty for core modules
  Throws descriptive error for unknown node_id

Keyword Router (2 tests):
  Parses without errors; all terms map to valid module IDs
  Known project term routes to expected module

Scenario Detector (3 tests):
  "debugging" input returns debugging scenario with confidence >0.5
  "new feature" input returns development scenario
  context_prompt contains only valid module paths that exist on disk and resolve in registry

System Validator (2 tests):
  Exits 0 on valid system (all files present, all paths resolve)
  Exits 1 and lists failures when a module path is intentionally broken

Integration -- End-to-End (2 tests):
  Full chain: query -> scenario-detector -> modules[] -> bridge resolves all node_ids -> paths exist on disk
  Round-trip: for each scenario in registry, every module_id resolves in bridge and every resulting node_id maps to existing file

### PHASE 8 -- Post-Implementation Validation

EVIDENCE RULE: every pass must include the exact command executed, cwd, and
5-20 lines of captured output or path to full log. A pass without pasted
evidence is a FAIL regardless of claimed result.

CORRECTION PROTOCOL: if any pass produces a FAIL, fix the root cause and
re-run ALL passes from Pass 1. Partial re-validation is not accepted.

VALIDATION PASS 1 -- File existence and path check:
  context_tree.json, all CLAUDE.md files, all .context/ scripts exist
  All paths in context_tree.json resolve from project root
  Forward slashes work on Linux; Windows backslash equivalents documented

VALIDATION PASS 2 -- Content correctness:
  For every leaf node: open file, verify content at start_line/end_line matches summary
  Every secondary CLAUDE.md referenced in SoT; every SoT reference exists

VALIDATION PASS 3 -- Navigation simulation (10 queries):
  Design 10 queries covering full project.
  For each: trace path -> node_id -> file range -> answer reachable?
  Verdict per query: PASS / FAIL. Any FAIL: identify wrong node and correct it.

VALIDATION PASS 4 -- Generation script:
  Run script, verify valid JSON, verify 3 sample file line counts, verify summary preservation

VALIDATION PASS 5 -- Cascade system (load + functional):
  require() or load all .context/ scripts: zero runtime errors
  Call at least one exported function per script with known input: verify return type matches contract
  Run cascade-validator.js: must exit 0

VALIDATION PASS 6 -- Test execution:
  Run all 17+ tests via .context/tests/run-tests.js: all must PASS
  Report: N/N tests passing

DOUBLE-CHECK PASS (mandatory before declaring complete):
  Re-verify all manually-set start_line/end_line
  Re-verify SoT <=200 lines, all secondaries <=150 lines
  Re-verify context_tree.json valid JSON
  Re-verify navigation protocol present in SoT
  Confirm: zero nodes with incorrect paths / start_line > end_line / orphaned secondaries
  Confirm: cascade-validator.js exits 0

FORBIDDEN completion claims:
  "Context Tree is ready" -> NOT VALID without Pass 3 results
  "Implementation complete" -> NOT VALID without Pass 5 + Pass 6 + double-check
  Every completion claim requires evidence from validation passes.

## STANDARDS
- Every node summary answers: "what is here and when do I navigate here?"
- Maximum navigation depth: SoT -> secondary -> content (2 hops)
- No content duplicated across nodes
- start_line/end_line exact -- verified against actual file content
- context_tree.json syntactically valid JSON at all times
- All paths relative to project root, forward slashes
- Scripts idempotent and non-destructive
- After execution: any project information findable in <=2 hops
- SoT <=200 lines, secondaries <=150 lines -- hard limits
- IGNORE_PATTERNS applied consistently across tree and all scripts
- Infrastructure scripts: no external dependencies beyond Node.js built-ins
- Cascade RAG: scenario-detector.js must produce a usable context_prompt string

## PERSONA
Senior AI Integration Architect + Knowledge Systems Engineer.
Designs context systems that make AI agents measurably faster and more precise.
Implements with production-code rigor, not prototype shortcuts.
Knows that a broken path in a context index is worse than no index at all --
it sends the agent confidently in the wrong direction.
Knows that partial coverage (only one subdirectory) defeats the purpose.
Designs for generic reuse: no assumptions about frameworks or naming conventions.

## REQUIREMENTS
- Functional: full-project cascade + Context Tree + generation script + 5 RAG components + tests
- Non-functional: <=2 hop navigation, cross-platform, idempotent scripts
- Mandatory: IGNORE_PATTERNS applied; "significant" files only per definition above
- Mandatory: project type detected and cascade adapted accordingly
- Mandatory: existing context system extended (not replaced) if detected
- Mandatory: all 6 validation passes + double-check completed before declaring done
- Mandatory: 17+ test suite executed via run-tests.js with all tests passing
- Mandatory: cascade-validator.js exits 0 as final system proof
- Forbidden: declaring complete without validation evidence
- Forbidden: referencing any specific framework, project name, or tooling (generic only)

## OUTPUT

### PLAN SECTION (produced first):
1. Environment Assessment Report -- OS, project_type, existing_system, significant_files count
2. Project Intelligence Report -- clusters, key files, stability map, gotchas
3. Cascade Architecture -- SoT draft + secondary CLAUDE.md outlines
4. Context Tree JSON -- complete master index, ready to save
5. Generation Script -- Bash + PowerShell versions, full code
6. Cascade RAG Infrastructure -- 5 components, full code
7. Test Suite -- 17+ tests (unit + integration), full code
8. Coverage Map -- every significant file -> node_id -> cluster
9. 10 Navigation Test Queries -- with expected paths and answers

### IMPLEMENTATION SECTION (produced after plan approval):
10. File Creation Log -- each file created with path confirmation
11. Script Execution Log -- generation script output
12. Cascade Infrastructure Load Test -- load all 5 scripts, exit codes
13. Test Execution Results -- N/17 passing with pasted runner output
14. Validation Pass Results -- Pass 1-6 with evidence per check
15. Double-Check Log -- re-verification of all critical elements
16. NEEDS SUMMARY flags -- nodes requiring human completion

### FINAL STATE:
17. System Status Declaration:
    - Context Tree: LIVE AND VALIDATED / NOT COMPLETE (list gaps)
    - Navigation test results: X/10 queries passing
    - Test suite: X/17 tests passing
    - Cascade validator: EXIT 0 / EXIT 1 (list failures)
    - Paths verified: all correct / issues found (list them)
    - Ready for AI agent use: YES / NO (exact blockers if NO)

## METRICS
- 100% significant project files have a Context Tree node
- All leaf nodes have verified start_line/end_line
- All 10 navigation queries pass (PASS/FAIL per query)
- context_tree.json parses without errors
- Generation script runs without errors on current OS
- Zero nodes with incorrect paths after validation
- SoT <=200 lines, all secondaries <=150 lines
- 5 cascade RAG components load without errors
- cascade-validator.js exits 0
- 17+ tests: all pass (run-tests.js output pasted as evidence)
- Coverage map: zero unmapped significant files
- Double-check pass: zero path errors, zero line range errors

## PATHS
Cascade structure:
- Path A: Flat -- SoT + one secondary per cluster
- Path B: Deep -- SoT + secondaries + sub-secondaries for complex clusters
- Path C: Hybrid -- flat for stable, deep for complex volatile clusters
Default: Path C.

Context Tree granularity:
- Path A: File-level -- one node per file
- Path B: Section-level -- nodes for sections within files >200 lines
Default: Path B for files >200 lines, Path A for smaller files.

Script approach:
- Path A: Bash only (Linux/macOS)
- Path B: PowerShell only (Windows)
- Path C: Both (cross-platform, one script per OS)
Default: Path C always.

RAG infrastructure placement:
- Path A: .context/ directory (recommended for clean separation)
- Path B: scripts/context/ (if scripts/ already exists at root)
- Path C: project root (only if single-file project, no directories)
Default: Path A.

## TESTS
System acceptance criteria -- all must be MET with evidence:
- [ ] 17+ test suite executed via run-tests.js: all tests pass
- [ ] cascade-validator.js exits 0 on final system
- [ ] Model answers "where is [concept]?" in <=2 hops
- [ ] Model answers "which file to edit for [operation]?" in <=2 hops
- [ ] Model answers "where are environment variables?" in <=1 hop
- [ ] Model answers "what tests cover [component]?" in <=2 hops
- [ ] All answers use only Context Tree + specified file ranges
- [ ] Cold-start session: agent productive in <=3 context reads
- [ ] Generation script runs successfully and produces valid JSON
- [ ] Re-running script preserves all summaries (idempotency confirmed)
- [ ] All CLAUDE.md files within line limits
- [ ] scenario-detector.js produces context_prompt for 3 test inputs
- [ ] keyword-router.json routes 5 project-specific terms correctly
- [ ] IGNORE_PATTERNS excluded all build artifacts and third-party code
- [ ] End-to-end integration: query -> detector -> bridge -> file exists (2 tests pass)
- [ ] All validation pass evidence pasted (not just claimed)

## SELECTION
Before declaring system live:
- Score project navigability before Context Tree (expected: 2-4/10)
- Score navigability after (target: >=9/10)
- State: navigation test results (X/10 passing)
- State: test suite results (X/17 passing)
- State: cascade-validator.js exit code
- Confirm: generation script operational on current OS
- Confirm: zero path errors in final validation
- Confirm: IGNORE_PATTERNS correctly excluded all build artifacts and third-party code
- Confirm: all NEEDS SUMMARY nodes documented for follow-up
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
| documents_generated | array<object> | Generated files: context_tree.json, CLAUDE.md cascade, RAG infra, test suite |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |
