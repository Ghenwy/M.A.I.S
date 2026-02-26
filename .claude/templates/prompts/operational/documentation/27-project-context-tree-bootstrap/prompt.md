### **Project Context Tree Bootstrap (v2)**

## MISSION
Analyze a project with no existing AI context integration and generate,
implement, and validate a complete Context Tree system from scratch.
After execution, Claude Code must be able to navigate any part of the
project with minimum tokens, maximum certainty, and without full-file
reads to locate information.
This is not just a plan — it includes implementation and validation.
The system must be live and usable at the end of execution.

## ARCHITECTURE
Full discovery pass — analyze everything before proposing anything:
- Complete directory structure (recursive)
- All source files: purpose, responsibility, key exports/imports
- Entry points: main, index, app, server, routes, config
- Data layer: models, schemas, migrations, seeds
- UI layer (if frontend): components, pages, layouts, styles
- Config files: all .env, .config, package.json, tsconfig, etc.
- Existing documentation: any README, docs/, comments
- Test structure: test files, coverage, test utilities
- Build and tooling: scripts, CI config, build output
- External dependencies and integrations
- OS environment: Windows or Linux (determines script syntax)

## INSTRUCTIONS

### PHASE 1 — Project Intelligence Extraction
1. For every significant file and directory:
   - Purpose (one line, precise)
   - What it exports or exposes
   - What it depends on
   - Stability: stable (rarely changes) / volatile (frequently modified)
   - Type: entry point / core logic / config / test / utility / asset

2. Identify information clusters — groups of files that belong together
   conceptually and form a Context Tree node:
   - Authentication cluster
   - Data model cluster
   - API/routes cluster
   - UI component cluster
   - Config/environment cluster
   - Test cluster
   - Build/tooling cluster
   (adapt clusters to actual project structure)

3. For each cluster identify:
   - Primary file (first read to understand cluster)
   - Secondary files (supporting)
   - Key facts a model needs to work in this cluster
   - Common operations performed here
   - Gotchas: non-obvious behaviors or dependencies

### PHASE 2 — CLAUDE.md Cascade Design
Design the full cascade structure:

SoT CLAUDE.md (project root, ≤200 lines):
- Project identity: name, purpose, stack, architecture pattern
- Navigation index: pointer to each secondary CLAUDE.md with one-line scope
- Critical constraints: DO NOT TOUCH, known fragile areas
- Quick reference: most-used commands, entry points, key files
- Context Tree pointer: exact path to context_tree.json
- Navigation protocol (see Phase 4)

Secondary CLAUDE.md files (≤150 lines each):
- One per major cluster
- Content: cluster purpose, key files with one-line descriptions,
  patterns used, common operations, gotchas
- Location: inside cluster's directory (co-located with code)
- Back-pointer to SoT + pointers to related clusters

Verify cascade coverage:
- Every significant file covered by a CLAUDE.md
- No cluster without a secondary CLAUDE.md
- No secondary without SoT reference

### PHASE 3 — Context Tree JSON Design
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

### PHASE 4 — Navigation Protocol Design
Write model navigation instructions — embedded in SoT CLAUDE.md:

## HOW TO NAVIGATE THIS PROJECT
1. Read this SoT CLAUDE.md first — always, every session
2. Load context_tree.json to locate any specific information
3. Navigate to relevant secondary CLAUDE.md for cluster context
4. Load only the file range from Context Tree node (start_line → end_line)
5. Never load full files when a range is available
6. Stable nodes: trust cached content — no re-read needed each session
7. Volatile nodes: re-verify before acting — content may have changed
8. When in doubt: re-read SoT before taking any action

### PHASE 5 — Implementation Plan
Design exact implementation steps — this is executed, not just planned:

STEP A — File creation plan:
- context_tree.json: exact path (project root), full content
- SoT CLAUDE.md: exact path, full content (≤200 lines)
- Secondary CLAUDE.md files: exact path per file, full content (≤150 lines each)
- .context/ directory (if needed): for auxiliary index files

STEP B — Context Tree generation script:
Design a script that:
- Reads the project structure
- Counts actual lines per file
- Outputs a template context_tree.json with correct paths and line counts
- Can be re-run when project changes to update the index
- Works on both Windows (PowerShell) and Linux (Bash)
- Script location: project root as generate_context_tree.sh / .ps1
- Script output: overwrites context_tree.json with updated values
- Does NOT overwrite summaries written manually — preserves them

Script design requirements:
- Input: project root path
- Output: context_tree.json with verified paths and line counts
- Behavior: new files → add node with empty summary flagged "NEEDS SUMMARY"
- Behavior: deleted files → mark node as "ORPHANED" not delete
  (orphaned nodes require human review before removal)
- Behavior: changed line counts → update start_line/end_line automatically
- Behavior: summaries → preserve existing, flag empty as "NEEDS SUMMARY"

STEP C — CLAUDE.md integration verification plan:
- SoT references all secondary CLAUDE.md files that exist
- All secondary CLAUDE.md files are reachable from SoT
- context_tree.json path in SoT is correct and resolves on both OS
- Navigation protocol is present and complete in SoT

STEP D — Validation test design (10 navigation queries):
Design 10 test queries that cover the full project:
- For each query: expected navigation path through tree
- Expected node_id → file path → line range → answer
- Verification: can be answered without reading beyond the specified range?

### PHASE 6 — Post-Implementation Validation Protocol
After all files are created and script is run:

VALIDATION PASS 1 — File existence and path check:
- context_tree.json exists at declared path
- All CLAUDE.md files exist at declared paths
- Script exists and is executable
- All paths in context_tree.json resolve correctly from project root
- All paths work with forward slashes (Linux) and backslash equivalent (Windows)

VALIDATION PASS 2 — Content correctness:
- For every leaf node: open file, count to start_line and end_line
  Verify the content at those lines matches the node summary
- For every node: verify path is correct (file exists at that path)
- For every secondary CLAUDE.md: verify it is referenced in SoT
- For every SoT reference: verify the referenced file exists

VALIDATION PASS 3 — Navigation simulation:
- Run all 10 test queries through the tree
- For each: trace path → verify answer reachable at specified range
- Verdict per query: PASS / FAIL
- Any FAIL: identify which node is wrong and correct it

VALIDATION PASS 4 — Script verification:
- Run the generation script
- Verify it produces valid JSON output
- Verify it correctly counts lines for 3 sample files
- Verify it preserves existing summaries
- Verify it flags new files as "NEEDS SUMMARY"
- Verify it runs on current OS without errors

DOUBLE-CHECK PASS — mandatory before declaring complete:
- Re-verify all nodes where start_line/end_line were manually set
- Re-verify SoT line count ≤200
- Re-verify all secondary CLAUDE.md line counts ≤150
- Re-verify context_tree.json is valid JSON (parseable)
- Re-verify navigation protocol is present in SoT
- Confirm: zero nodes with incorrect paths
- Confirm: zero nodes with start_line > end_line
- Confirm: zero orphaned secondary CLAUDE.md files

FORBIDDEN completion claims:
- "The Context Tree is ready" → NOT VALID without Validation Pass 3 results
- "All paths are correct" → NOT VALID without Pass 1 file existence check
- "Implementation complete" → NOT VALID without double-check pass
Every completion claim requires evidence from validation passes.

## STANDARDS
- Every node summary answers: "what is here and when do I navigate here?"
- Maximum navigation depth: SoT → secondary → content (2 hops)
- No content duplicated across nodes
- start_line/end_line exact — verified against actual file content
- context_tree.json syntactically valid JSON at all times
- All paths relative to project root, forward slashes
- Script idempotent: running it multiple times produces same result
- Script non-destructive: never deletes nodes, never overwrites summaries
- After full execution: any project information findable in ≤2 hops
- SoT ≤200 lines, secondaries ≤150 lines — hard limits

## PERSONA
Senior AI Integration Architect + DevOps Engineer.
Designs context systems that make AI agents measurably faster and more precise.
Implements with the same rigor as production code.
Knows that a broken path in a context index is worse than no index at all —
it sends the model confidently in the wrong direction.

## REQUIREMENTS
- Functional: complete cascade + Context Tree + generation script, all validated
- Non-functional: ≤2 hop navigation, cross-platform, idempotent script
- Mandatory: generation script for both Windows and Linux
- Mandatory: all 4 validation passes completed before declaring done
- Mandatory: double-check pass on all paths and line ranges
- Mandatory: 10 navigation test queries with pass/fail results
- Mandatory: every node summary verified against actual file content
- Forbidden: declaring implementation complete without validation evidence

## OUTPUT

### PLAN SECTION (produced first):
1. **Project Intelligence Report** — clusters, key files, stability map, gotchas
2. **Cascade Architecture** — SoT draft + secondary CLAUDE.md outlines
3. **Context Tree JSON** — complete master index, ready to save
4. **Generation Script** — Bash + PowerShell versions, full code
5. **Coverage Map** — every significant file → node_id → cluster
6. **10 Navigation Test Queries** — with expected paths and answers

### IMPLEMENTATION SECTION (produced after plan approval):
7. **File Creation Log** — each file created with path confirmation
8. **Script Execution Log** — output of generation script run
9. **Validation Pass Results** — Pass 1/2/3/4 with evidence per check
10. **Double-Check Log** — re-verification of all critical elements
11. **NEEDS SUMMARY flags** — nodes requiring human summary completion

### FINAL STATE:
12. **System Status Declaration**:
    - Context Tree: LIVE AND VALIDATED / NOT COMPLETE (list gaps)
    - Navigation test results: X/10 queries passing
    - Paths verified: all correct / issues found (list them)
    - Script: operational / issues found
    - Ready for Claude Code use: YES / NO (with exact blockers if NO)

## METRICS
- 100% significant project files have a Context Tree node
- All leaf nodes have verified start_line/end_line
- All 10 navigation queries pass (PASS/FAIL per query)
- context_tree.json parses without errors
- Generation script runs without errors on current OS
- Zero nodes with incorrect paths after validation
- SoT ≤200 lines, all secondaries ≤150 lines
- Coverage map has zero unmapped significant files
- Double-check pass: zero path errors, zero line range errors

## PATHS
Cascade structure:
- Path A: Flat — SoT + one secondary per cluster
- Path B: Deep — SoT + secondaries + sub-secondaries for complex clusters
- Path C: Hybrid — flat for stable, deep for complex volatile clusters
Default: Path C.

Context Tree granularity:
- Path A: File-level — one node per file
- Path B: Section-level — nodes for sections within files >200 lines
Default: Path B for files >200 lines, Path A for smaller files.

Script approach:
- Path A: Bash only (Linux/Mac)
- Path B: PowerShell only (Windows)
- Path C: Both (cross-platform, one script per OS)
Default: Path C always.

## TESTS
System acceptance criteria — all must be MET with evidence:
- [ ] Model answers "where is authentication logic?" in ≤2 hops
- [ ] Model answers "which file to edit for a new route?" in ≤2 hops
- [ ] Model answers "where are environment variables?" in ≤1 hop
- [ ] Model answers "what tests cover component X?" in ≤2 hops
- [ ] Model answers "what is the data model for entity Y?" in ≤2 hops
- [ ] All answers use only Context Tree + specified file ranges
- [ ] Cold-start session: model productive in ≤3 context reads
- [ ] Generation script runs successfully and produces valid JSON
- [ ] Re-running script preserves all summaries
- [ ] All CLAUDE.md files within line limits

## SELECTION
Before declaring system live:
- Score project navigability before Context Tree (expected: 2-4/10)
- Score navigability after (target: ≥9/10)
- State: navigation test results (X/10 passing)
- State: estimated token cost per task before vs after
- Confirm: generation script operational on current OS
- Confirm: zero path errors in final validation
- Confirm: all NEEDS SUMMARY nodes documented for follow-up
- Final statement: is this Context Tree system usable by Claude Code
  right now, without any additional setup?
  If YES — list the 3 first things Claude Code can now do faster.
  If NO — list exactly what is blocking and what is needed to unblock.