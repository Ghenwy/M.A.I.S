### **Multi-Project Portfolio Context Tree Bootstrap (27C)**

## MISSION
Discover all projects in a parent directory, detect existing AI context systems,
and generate a portfolio-level orchestration layer that connects them all.
After execution: 3 reads take any AI agent from zero context to any file in any
project -- global config -> portfolio SOT -> project SOT -> file-level navigation.
The portfolio layer is a ROUTER: it references individual project context systems,
never duplicates their content. It detects and integrates with existing AI context
tools rather than creating parallel structures.
This is not planning -- it includes implementation, scripts, tests, and validation.
Scope: a parent directory containing N project subdirectories.
Prerequisite: individual projects ideally have context systems (from prompt 27B or
equivalent), but the portfolio gracefully handles projects without context.

## ARCHITECTURE
Three-layer navigation model:

L0  Global AI config (user home)       "I have N workspaces"
    Minimal pointers to portfolio(s)    Updated by this prompt
         |
L1  Portfolio parent dir                "Which project for what"
    CLAUDE.md (portfolio SOT)           Project registry + routing
    portfolio_context_tree.json         Nodes = projects, not files
    .portfolio-context/                 RAG routing inter-project
         |
L2  Individual project dir              "Where in this project"
    CLAUDE.md (project SOT)             From prompt 27B or equivalent
    context_tree.json                   Nodes = files/sections
    .context/                           RAG intra-project

Namespace separation: portfolio uses .portfolio-context/ and portfolio_context_tree.json
to avoid collision with project-level .context/ and context_tree.json.

PORTFOLIO IGNORE_PATTERNS (directories to skip during discovery):
  .git/ node_modules/ dist/ build/ out/ __pycache__/ target/ .gradle/ vendor/
  .DS_Store Thumbs.db .Trash-* *.log .Spotlight-V100 .fseventsd
  Also parse .portfolio-ignore file if present and apply its patterns.

PROJECT CLASSIFICATION (mutually exclusive):
  context-complete: Has CLAUDE.md + context_tree.json + .context/ (or equivalent system)
  partial-context:  Has some AI context artifacts but not a full system
  no-context:       No AI context system detected. Basic metadata from manifests only
  non-project:      Not a project directory (backups/, archive/, hidden dirs, temp/)

AI CONTEXT SYSTEM DETECTION (check marker files at each project root):
  27B Context Tree:  context_tree.json + .context/ + CLAUDE.md
  MAIS+ Framework:   .claude/CLAUDE.md + .claude/Memory/ + .claude/agents/
  Cursor:            .cursor/rules or .cursorrules
  Windsurf:          .windsurfrules
  Aider:             .aider.conf.yml
  Continue.dev:      .continue/
  Cline:             .clinerules or .cline/
  Generic CLAUDE.md: CLAUDE.md at root without other system markers
  For each detected system: record system_id, read its SOT equivalent, extract metadata.
  If multiple systems coexist in one project: prefer the most complete one as primary.

EXISTING PORTFOLIO DETECTION:
  Check at start: does portfolio CLAUDE.md exist in parent directory?
  Does .portfolio-context/ directory exist?
  If found: EXTEND, do not replace. Merge new projects, preserve existing metadata.

GLOBAL CONFIG DETECTION:
  Standard location: ~/.claude/CLAUDE.md (all platforms)
  If exists: append workspace section, preserve all existing content.
  If absent: create minimal config with workspace section only.

## INSTRUCTIONS

### PHASE 0 -- Portfolio Discovery
1. List all top-level subdirectories in parent directory
2. Apply PORTFOLIO IGNORE_PATTERNS: filter non-project directories
3. For each remaining directory:
   - Check for AI context system markers (see ARCHITECTURE detection list)
   - Classify: context-complete | partial-context | no-context | non-project
   - Record: directory_name, relative_path, classification, detected_system
4. Check for existing portfolio: CLAUDE.md in parent, .portfolio-context/ directory
5. Detect global config: ~/.claude/CLAUDE.md existence and content
6. Report: total_dirs / projects_found / context_complete / partial / no_context / non_project
7. If existing portfolio found: list what exists and what will be extended vs created

### PHASE 1 -- Project Intelligence Aggregation
For each context-complete project:
1. Read SOT (CLAUDE.md or system equivalent) -- extract:
   name, purpose, one-line description, technology stack, architecture pattern,
   key domains/clusters, entry point type
2. If context_tree.json exists: read root node summary + Level 1 node titles
3. If module registry exists: extract scenario list and module count
4. If MAIS+ Framework detected: also read Memory files and agent/skill counts as extra metadata

For each partial-context project:
1. Read available AI context files
2. Extract whatever metadata is available. Flag gaps as INCOMPLETE_CONTEXT

For each no-context project:
1. Read manifest files: package.json, Cargo.toml, pyproject.toml, pom.xml,
   go.mod, build.gradle, README.md, Makefile
2. Infer: name (from manifest), description, stack, project type
   (monorepo | fullstack | backend | frontend | library | cli | unknown)
3. Flag: NEEDS_CONTEXT -- recommend running prompt 27B or equivalent

Build project registry: unified table with all projects and their metadata.
RULE: read only SOT and manifest files -- never read project source code at portfolio level.

### PHASE 2 -- Inter-Project Analysis
Analyze relationships between projects. Read only manifests and config files.

1. Shared dependencies: cross-reference dependency lists across projects.
   Identify common libraries/frameworks and version conflicts.
2. API contracts: detect if project A calls project B
   (look for URL patterns in env templates, API client imports in manifests,
   shared schema packages)
3. Shared infrastructure: same database names in env templates,
   same auth provider, same CI config patterns, same cloud provider markers
4. Technology matrix: map languages, frameworks, databases, cloud per project
5. Domain ownership: which project "owns" which business domain
   (auth, payments, UI, data pipeline, etc.)

Output: dependency graph (directed: A -> B means A depends on B),
technology matrix, domain ownership map.
If insufficient data for inter-project analysis: state what could not be determined
and why. Do not infer relationships without manifest-level evidence.

### PHASE 3 -- Portfolio SOT + Context Tree Design
Design the portfolio-level CLAUDE.md and context tree.

Portfolio CLAUDE.md (parent directory, <=200 lines):
- Portfolio identity: purpose of this project collection, total projects, last sync date
- Project registry table: name | path | stack | status | context_system | key_domains
- Technology matrix (compact): technology -> project(s) using it
- Inter-project dependencies (compact): A -> B with one-line reason
- Navigation protocol (see Phase 5)
- Pointers to portfolio_context_tree.json and .portfolio-context/
- Quick reference: "which project for what" domain lookup table

If existing portfolio CLAUDE.md detected: merge new sections, preserve all existing content.

Portfolio Context Tree (portfolio_context_tree.json):
Node structure (different from 27B -- projects, not files):
{
  "node_id": "project_slug",
  "title": "Project Display Name",
  "type": "project",
  "path": "relative/path/to/project/",
  "sot_path": "relative/path/to/project/CLAUDE.md",
  "context_tree_path": "relative/path/to/project/context_tree.json",
  "context_system": "27b|mais|cursor|windsurf|partial|none",
  "status": "active|archived|needs_context|orphaned",
  "stack": ["lang1", "framework1"],
  "domains": ["domain1", "domain2"],
  "summary": "What this project does and when to navigate here",
  "last_synced": "ISO-8601 timestamp",
  "children": []
}
- Root node: portfolio overview with navigation instructions
- Level 1: one node per project with metadata and SOT references
- Level 2: domain/cluster references per project (extracted from individual
  context trees -- title and pointer only, never deep-copied content)
- NO start_line/end_line at portfolio level (these are not files)
- All paths: relative to portfolio parent directory, forward slashes

### PHASE 4 -- Portfolio RAG Infrastructure
Generate 5 infrastructure components in .portfolio-context/ directory.
All generic. No project-specific hard-coding. No external npm dependencies.

COMPONENT 1 -- Portfolio Module Registry (.portfolio-context/portfolio-registry.json):
  Modules = projects (not files). Each entry:
  { id, name, path, sot_path, stack, domains, read_when[] }
  Scenarios: cross_project_search, single_project_query, dependency_check,
    technology_audit, onboarding, new_project_setup
  Each scenario: project IDs in priority order with rationale

COMPONENT 2 -- Portfolio Context Bridge (.portfolio-context/portfolio-bridge.js):
  Maps portfolio node_ids to project-level context trees
  Functions: resolveProject(query), getProjectNode(projectId),
    drillDown(projectId, domainNodeId)
  drillDown: loads project's context_tree.json and resolves to file-level node
  Validates all project refs resolve at load time

COMPONENT 3 -- Portfolio Keyword Router (.portfolio-context/portfolio-router.json):
  keyword_boosts: { "term": ["project_id", ...] }
  domain_map: { "domain_name": "project_id" }
  Derived from Phase 1 intelligence + Phase 2 inter-project analysis

COMPONENT 4 -- Portfolio Scenario Detector (.portfolio-context/portfolio-detector.js):
  Input: user_query string
  Classification: single_project | cross_project | portfolio_meta
    single_project: route to one project's context system
    cross_project: identify all involved projects, return ordered list
    portfolio_meta: answer from portfolio data itself (tech matrix, deps)
  Output: { classification, projects[], confidence, navigation_prompt }
  navigation_prompt: formatted instruction for AI to load correct project SOTs

COMPONENT 5 -- Portfolio Validator (.portfolio-context/portfolio-validator.js):
  Validates: all project paths in portfolio tree exist on disk
  Validates: all sot_path references resolve to actual files
  Validates: all context_tree_path references resolve (for context-complete projects)
  Validates: all project_ids in router and detector exist in registry
  Validates: portfolio CLAUDE.md <=200 lines
  Validates: portfolio_context_tree.json parseable, root node present
  Validates: staleness -- each project last_synced vs directory modification time
  Exit 0: all pass | Exit 1: list all failures with paths and staleness warnings

### PHASE 5 -- Navigation Protocol + Global Config Update
Write multi-level navigation instructions -- embedded in portfolio CLAUDE.md:

## HOW TO NAVIGATE THIS PORTFOLIO
1. Read this portfolio CLAUDE.md first -- always, every session
2. "Which project?" -> check project registry table in this file
3. If still unsure -> run portfolio-detector.js with your task description
4. Once project identified -> navigate to project SOT (its CLAUDE.md)
5. From project SOT -> use project's own context tree for file-level navigation
6. Cross-project query -> portfolio-bridge.js resolveProject()
7. Never load individual project files from portfolio level -- always through project SOT

Global Config (L0) update design:
1. Detect global config: ~/.claude/CLAUDE.md (standard on all platforms)
2. Design workspace section (<=30 lines addition):
   - Workspace registry table: portfolio_name | path | project_count | last_sync
   - One-line instruction: "Read portfolio CLAUDE.md at listed path before starting work"
3. Section markers for clean update/removal:
   <!-- PORTFOLIO:portfolio_name:START --> and <!-- PORTFOLIO:portfolio_name:END -->
4. If existing global config: append-only, preserve all existing content
5. If no global config: create minimal file with workspace section only

### PHASE 6 -- Sync Protocol and Staleness Detection
Design sync script: .portfolio-context/portfolio-sync.js

Usage:
  node portfolio-sync.js              Sync stale projects only
  node portfolio-sync.js --check      Report staleness, no changes
  node portfolio-sync.js --project X  Sync one project by name
  node portfolio-sync.js --all        Force full rebuild of portfolio

Staleness detection:
  For each project: compare last_synced timestamp in portfolio tree
  against directory's most recent significant file modification.
  Status: FRESH (synced within 7 days) | STALE (modified after last sync) | UNKNOWN (never synced)

Sync behavior:
  Re-reads project SOTs and manifest files. Updates portfolio metadata.
  Does NOT re-run 27B on individual projects (that is user responsibility).
  New directory detected -> add as no-context project node
  Directory deleted -> mark project as ORPHANED in portfolio tree (never delete node)
  Updates portfolio CLAUDE.md registry table and context tree atomically
  (write to temp file, then rename)

### PHASE 7 -- Test Suite Design
Minimum 12 tests. BDD format: describe() + it().
Test runner: Node.js built-in (node --test) or standalone .portfolio-context/tests/run-tests.js.
No external test framework dependencies.

Portfolio Context Tree (2 tests):
  Produces valid JSON output
  All project nodes have required fields (node_id, path, sot_path, status, stack, domains)

Portfolio Registry (2 tests):
  Loads without errors; all required fields present per project entry
  All scenarios reference only valid project IDs

Portfolio Bridge (2 tests):
  resolveProject() returns valid project for known domain keyword
  drillDown() chains to project-level context tree when available

Portfolio Router (2 tests):
  Parses without errors; all terms map to valid project IDs
  Known domain term routes to expected project

Portfolio Detector (2 tests):
  Single-project query classified correctly with confidence > 0.5
  Cross-project query returns multiple project IDs

Portfolio Validator (1 test):
  Exits 0 on valid system (all project paths exist, all SOT refs resolve)

Integration -- End-to-End (1 test):
  Full chain: query -> detector -> projects[] -> bridge resolves -> SOT path exists on disk

### PHASE 8 -- Post-Implementation Validation

EVIDENCE RULE: every pass must include the exact command executed, cwd, and
5-20 lines of captured output or path to full log. A pass without pasted
evidence is a FAIL regardless of claimed result.

CORRECTION PROTOCOL: if any pass produces a FAIL, fix the root cause and
re-run ALL passes from Pass 1. Partial re-validation is not accepted.

VALIDATION PASS 1 -- File existence and path check:
  portfolio_context_tree.json, portfolio CLAUDE.md, all .portfolio-context/ scripts exist
  Global config workspace section present (if Path B chosen for global config)
  All project paths in portfolio tree resolve from parent directory

VALIDATION PASS 2 -- Reference resolution:
  For every project node: sot_path resolves to actual file on disk
  For every context-complete project: context_tree_path resolves
  Every project in registry exists in context tree and vice versa

VALIDATION PASS 3 -- Navigation simulation (8 queries):
  Design 8 queries covering: single-project lookup, cross-project search,
  technology query, dependency query, domain ownership, onboarding.
  For each: trace path through portfolio -> project -> answer reachable?
  Verdict per query: PASS / FAIL. Any FAIL: identify wrong routing and correct it.

VALIDATION PASS 4 -- Sync script:
  Run portfolio-sync.js --check: verify output format, staleness detection
  Verify it identifies at least one FRESH and handles UNKNOWN correctly

VALIDATION PASS 5 -- RAG infrastructure (load + functional):
  require() or load all .portfolio-context/ scripts: zero runtime errors
  Call at least one exported function per script with known input
  Run portfolio-validator.js: must exit 0

VALIDATION PASS 6 -- Test execution:
  Run all 12+ tests via .portfolio-context/tests/run-tests.js: all must PASS
  Report: N/N tests passing

DOUBLE-CHECK PASS (mandatory before declaring complete):
  Re-verify portfolio CLAUDE.md <=200 lines
  Re-verify global config addition <=30 lines (if applicable)
  Re-verify portfolio_context_tree.json valid JSON
  Re-verify navigation protocol present in portfolio CLAUDE.md
  Confirm: zero orphaned project nodes with non-existent paths
  Confirm: portfolio-validator.js exits 0

FORBIDDEN completion claims:
  "Portfolio is ready" -> NOT VALID without Pass 3 results
  "Implementation complete" -> NOT VALID without Pass 5 + Pass 6 + double-check
  Every completion claim requires evidence from validation passes.

## STANDARDS
- Portfolio layer is a ROUTER: never duplicate content from individual project SOTs
- Every project summary answers: "what does this project do and when do I navigate here?"
- Maximum navigation depth: L0 -> L1 -> L2 SOT (3 reads to reach any project context)
- No project source code read at portfolio level -- only SOT metadata and manifests
- portfolio_context_tree.json syntactically valid JSON at all times
- All paths relative to portfolio parent directory, forward slashes
- Scripts idempotent and non-destructive (orphan, never delete)
- After execution: any project identifiable in <=1 read, any file reachable in <=3 reads
- Portfolio CLAUDE.md <=200 lines, global config addition <=30 lines
- Infrastructure scripts: no external dependencies beyond Node.js built-ins
- Monorepos are one project node -- internal package structure is L2 detail
- Staleness tracked: every project node has last_synced timestamp

## PERSONA
Senior Knowledge Systems Architect + Portfolio Strategist.
Designs meta-navigation systems that make AI agents find the RIGHT project
before finding the right file.
Knows that the biggest cost in multi-project environments is not navigating
within a project -- it is knowing which project to navigate to.
Knows that duplicating context across layers creates drift and maintenance burden.
Designs for zero-knowledge starts: someone who has never seen any of these
projects can reach any file in 3 reads.

## REQUIREMENTS
- Functional: portfolio SOT + context tree + 5 RAG components + sync script + global config update + tests
- Non-functional: <=3 read navigation, cross-platform, idempotent scripts, staleness detection
- Mandatory: AI context system detection for 7+ known systems (see ARCHITECTURE)
- Mandatory: handles context-complete, partial-context, and no-context projects gracefully
- Mandatory: if MAIS+ Framework detected, integrate with its Memory, agents, and skills metadata
- Mandatory: all 6 validation passes + double-check completed before declaring done
- Mandatory: 12+ test suite executed with all tests passing
- Mandatory: portfolio-validator.js exits 0 as final system proof
- Forbidden: reading project source code at portfolio level
- Forbidden: declaring complete without validation evidence
- Forbidden: hardcoded paths, OS-specific assumptions, or framework-specific logic in infrastructure

## OUTPUT

### PLAN SECTION (produced first):
1. Portfolio Discovery Report -- total dirs, classification per project, detected systems
2. Project Intelligence Matrix -- name, stack, domains, context status per project
3. Inter-Project Analysis -- dependency graph, technology matrix, domain ownership
4. Portfolio SOT Draft -- CLAUDE.md content (<=200 lines)
5. Portfolio Context Tree JSON -- complete portfolio_context_tree.json
6. Portfolio RAG Infrastructure -- 5 components, full code
7. Sync Script -- portfolio-sync.js, full code
8. Test Suite -- 12+ tests, full code
9. Global Config Update Plan -- what will be added to global CLAUDE.md
10. 8 Navigation Test Queries -- with expected routing paths and answers

### IMPLEMENTATION SECTION (produced after plan approval):
11. File Creation Log -- each file created with path confirmation
12. Sync Script Execution -- portfolio-sync.js --check output
13. RAG Infrastructure Load Test -- load all 5 scripts, exit codes
14. Test Execution Results -- N/12+ passing with pasted runner output
15. Validation Pass Results -- Pass 1-6 with evidence per check
16. Double-Check Log -- re-verification of all critical elements
17. NEEDS_CONTEXT flags -- projects requiring individual context bootstrapping

### FINAL STATE:
18. System Status Declaration:
    - Portfolio: LIVE AND VALIDATED / NOT COMPLETE (list gaps)
    - Navigation test results: X/8 queries passing
    - Test suite: X/12+ tests passing
    - Portfolio validator: EXIT 0 / EXIT 1 (list failures)
    - Project refs verified: all correct / issues found (list them)
    - Staleness detection: functional / issues found
    - Ready for AI agent use: YES / NO (exact blockers if NO)

## METRICS
- 100% of project directories classified (context-complete | partial | no-context | non-project)
- All project nodes have verified sot_path references
- All 8 navigation queries pass (PASS/FAIL per query)
- portfolio_context_tree.json parses without errors
- portfolio-sync.js runs without errors (--check mode)
- portfolio-validator.js exits 0
- 12+ tests: all pass (run-tests.js output pasted as evidence)
- Zero orphaned project references after validation
- Portfolio CLAUDE.md <=200 lines, global config addition <=30 lines
- Staleness detection functional: correctly identifies FRESH/STALE/UNKNOWN
- Technology matrix covers all detected stacks
- Domain ownership map covers all identified business domains

## PATHS
Portfolio scope:
- Path A: Flat -- portfolio SOT + registry only (no RAG infrastructure)
- Path B: Full -- portfolio SOT + context tree + 5 RAG components + sync + tests
- Path C: Progressive -- start flat, add RAG components as projects grow
Default: Path B.

Context system integration:
- Path A: 27B-only -- detect and integrate with 27B context systems only
- Path B: Multi-system -- detect all 7+ known AI context systems
- Path C: Universal -- known systems + heuristic detection for unknown systems
Default: Path B.

Sync strategy:
- Path A: Manual only -- user runs portfolio-sync.js when needed
- Path B: Staleness alerts -- validator reports stale projects, user decides
- Path C: Auto-sync -- sync runs as pre-step before any portfolio query
Default: Path B.

Global config update:
- Path A: No update -- portfolio is standalone, global config untouched
- Path B: Workspace pointer -- minimal addition to global CLAUDE.md (<=30 lines)
- Path C: Full registry -- detailed per-project metadata in global config
Default: Path B.

## TESTS
System acceptance criteria -- all must be MET with evidence:
- [ ] 12+ test suite executed via run-tests.js: all tests pass
- [ ] portfolio-validator.js exits 0 on final system
- [ ] Agent answers "which project handles [domain]?" in <=1 read (portfolio CLAUDE.md)
- [ ] Agent answers "where is [specific endpoint]?" in <=3 reads (L0 -> L1 -> L2)
- [ ] Agent answers "what technologies are used across all projects?" in <=1 read
- [ ] Agent answers "do any projects share a database?" in <=1 read
- [ ] Agent answers "which projects need context systems?" in <=1 read
- [ ] Cross-project query routes to correct set of projects
- [ ] Single-project query routes to correct individual project
- [ ] portfolio-sync.js --check reports correct staleness status
- [ ] All project SOT refs resolve on disk
- [ ] New project directory detected and classified correctly on re-sync
- [ ] Global config update is <=30 lines and preserves existing content
- [ ] All validation pass evidence pasted (not just claimed)

## SELECTION
Before declaring system live:
- Score portfolio navigability before system (expected: 1-3/10 across projects)
- Score navigability after (target: >=8/10)
- State: navigation test results (X/8 passing)
- State: test suite results (X/12+ passing)
- State: portfolio-validator.js exit code
- Confirm: portfolio-sync.js operational
- Confirm: zero orphaned project references
- Confirm: global config updated correctly (or documented why skipped)
- Confirm: all NEEDS_CONTEXT projects flagged for follow-up
- Final statement: is this portfolio navigation system usable by an AI agent
  right now, without any additional setup?
  If YES -- list the 3 cross-project queries the agent can now answer
  that were impossible before.
  If NO -- list exactly what is blocking and what is needed to unblock.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the portfolio parent directory |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| doc_format | enum(markdown,html,pdf) | No | Output format for generated documentation |
| focus_areas | array<string> | No | Specific projects or domains to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| documents_generated | array<object> | Generated files: portfolio CLAUDE.md, context tree, RAG infra, sync script, global config |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |
