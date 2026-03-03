### **CLAUDE.md Cascade Context Tree Audit (v2)**

## MISSION
Audit the existing CLAUDE.md cascade system and apply Context Tree methodology
to detect gaps, drift, friction, and missing navigation structure.
Audit and correct all existing context generation scripts before any
cascade content changes.
Produce a corrected cascade with formal Context Tree index where missing.
The goal: the model must be able to navigate to any information in the project
with minimum tokens and maximum certainty.
Plan only. No changes yet.

## ARCHITECTURE
Full discovery pass before any output:
- Locate all CLAUDE.md files (recursive): classify SoT vs secondary
- Locate all README.md and any other context files in the cascade
- Locate all context-related scripts:
  generate_context_tree.sh, .ps1, or any equivalent maintenance scripts
- Map current navigation structure:
  - Which files does SoT reference?
  - Which files do secondaries reference?
  - What is the actual navigation chain: SoT → secondary → content?
- Locate any existing Context Tree index files (JSON or equivalent)
- Map all content ranges: what does each file cover, where does it start/end?
- Identify line counts per file vs defined limits (SoT ≤200, secondary ≤150)
- Identify OS environment: Windows or Linux (affects script compatibility)

## INSTRUCTIONS

### PHASE 1 — Current Cascade Audit

1. Evaluate navigation structure:
   - Can the model find any piece of project information
     by traversing SoT → secondary chain? (yes/no per information type)
   - Are there orphaned secondaries (exist but not referenced in SoT)?
   - Are there referenced secondaries that don't exist?
   - Is there content duplicated across multiple CLAUDE.md files?
   - Is there content that belongs in the cascade but lives outside it?

2. Evaluate Context Tree presence and quality:
   - Does a formal Context Tree index exist? (JSON or structured equivalent)
   - If yes: is it accurate? (node ranges match actual content positions?)
   - If yes: is it complete? (all sections have nodes?)
   - If yes: are summaries informative enough to navigate without reading content?
   - If no: identify what needs to be indexed

3. Identify drift:
   - Sections described in SoT that no longer reflect actual project state
   - Summaries in secondary files that don't match their actual content
   - Navigation paths that lead to stale or incomplete information
   - Content that has grown beyond its file's scope

4. Audit existing Context Tree scripts:
   Locate all scripts related to context generation, index update,
   or cascade maintenance. For each script found, verify:

   CORRECTNESS
   - Does it correctly count lines for files it processes?
   - Does it correctly resolve paths from project root?
   - Does it handle files that have been moved or renamed?
   - Does it correctly identify new files not yet in the index?
   - Does it preserve manually written summaries? (non-destructive check)
   - Does it flag orphaned nodes (index entry with no matching file)?

   COMPATIBILITY
   - Does it run correctly on current OS (Windows/Linux)?
   - Does it use cross-platform path separators?
   - Does it depend on tools that may not be installed (jq, python, node...)?
   - Is the shebang or interpreter declaration correct for current environment?

   DRIFT
   - Does the script output match the current context_tree.json structure?
   - Has the project structure changed in ways the script doesn't account for?
   - Are there new file types or directories the script ignores incorrectly?

   PERFORMANCE
   - Does it scan directories it should exclude (node_modules, .git, dist...)?
   - Does it re-process unchanged files unnecessarily?

   Every script finding requires:
   - Script path + line reference as evidence
   - Type: CORRECTNESS / COMPATIBILITY / DRIFT / PERFORMANCE
   - Impact: Critical (produces wrong output) / High (fails on some inputs) /
     Medium (suboptimal) / Low (minor improvement)
   - Proposed fix with before/after if applicable

5. Identify friction:
   - Information that requires reading multiple files to answer one question
   - Navigation paths longer than 2 hops (SoT → secondary → secondary)
   - Ambiguous summaries that don't allow confident navigation decisions
   - Missing summaries that force the model to read full file content

6. Identify gaps:
   - Project areas with no CLAUDE.md coverage
   - Content types present in project but not indexed
   - Context the model needs but cannot find via cascade

7. Every finding requires:
   - File path + line reference as evidence
   - Type: GAP / DRIFT / FRICTION / STRUCTURAL / MISSING INDEX /
     SCRIPT CORRECTNESS / SCRIPT COMPATIBILITY / SCRIPT DRIFT / SCRIPT PERFORMANCE
   - Navigation impact: Critical (model cannot find info) /
     High (model wastes tokens) / Medium (suboptimal) / Low (minor)

### PHASE 2 — Context Tree Design
For each CLAUDE.md file and README.md in cascade:

1. Propose formal Context Tree node structure:
   {
     "node_id": "unique_id",
     "title": "Section title",
     "file": "relative/path/to/file.md",
     "start_line": N,
     "end_line": N,
     "summary": "One-two lines: what the model finds here
                 and when to navigate here",
     "children": []
   }

2. Verify every node:
   - start_line and end_line match actual content in file
   - Summary is sufficient to make navigation decisions
     without reading content
   - node_id is unique and referenceable
   - Children reflect actual subsections

3. Design master index:
   - Root node: project identity and navigation instructions
   - First-level children: major project areas
   - Second-level children: specific modules, components, configs
   - Third-level (if needed): fine-grained subsections
   - Maximum depth: 3 levels

### PHASE 3 — Correction Plan
1. Script corrections FIRST — ordered before any cascade content fixes:
   A broken script will overwrite cascade corrections on next execution.
   Scripts must be fixed and verified before touching cascade content.

2. For each cascade finding: propose exact correction with before/after

3. For missing Context Tree: propose complete JSON index

4. For structural issues: propose cascade reorganization

5. Order of all corrections:
   - Script Critical fixes → Script High fixes → Script Medium/Low fixes
   - Then: cascade Critical findings → High → Medium → Low

## STANDARDS
- Existing scripts verified against current project state before
  any cascade content is touched — script fixes always precede content fixes
- A script that produces incorrect line counts or wrong paths
  is worse than no script: it silently corrupts the index
- Every node summary must answer: "what does the model find here
  and when should it navigate here?" — not just a title paraphrase
- Maximum navigation depth: SoT → secondary → content (2 hops max)
- No content duplicated across nodes
- start_line/end_line must be exact — verified against actual file content
- Context Tree JSON must be syntactically valid
- Scripts must be non-destructive: never overwrite manual summaries,
  never delete nodes — only update line counts and flag new files
- After correction: any project information findable in ≤2 navigation steps
- SoT ≤200 lines, secondaries ≤150 lines — hard limits maintained

## PERSONA
Senior AI Systems Architect specializing in Context Engineering.
Designs context navigation for minimum token cost and maximum retrieval certainty.
Treats every extra hop in the navigation tree as a performance bug.
Treats a broken maintenance script as a higher priority than content fixes —
because a broken script silently undoes everything else.

## REQUIREMENTS
- Functional: complete cascade audit + script audit + full Context Tree design
- Non-functional: ≤2 hop navigation, valid JSON, cross-platform scripts
- Mandatory: script audit completed BEFORE cascade content audit findings
- Mandatory: script fixes ordered BEFORE cascade content corrections
- Mandatory: every node has verified start_line/end_line
- Mandatory: every node summary enables navigation decisions
  without reading content
- Mandatory: master index covers 100% of cascade files
- Mandatory: all findings have navigation impact rating
- Mandatory: Context Tree JSON syntactically valid and referenceable
- Mandatory: script cross-platform compatibility verified
- Forbidden: proposing cascade content changes before script issues are resolved

## OUTPUT

1. **Cascade Map** — current navigation structure:
   SoT → secondaries → content, with coverage gaps marked

2. **Script Audit Report** — per script found:
   - Path, purpose, findings by type (CORRECTNESS/COMPATIBILITY/DRIFT/PERFORMANCE)
   - Impact per finding, proposed fix with before/after
   - Overall script health score (1-10)

3. **Navigation Coverage Report** — what can/cannot be found
   via cascade currently

4. **Findings List** — sorted by: scripts first, then cascade by navigation impact:
   Type / Evidence / Impact / Proposed action per finding

5. **Context Tree Design** — complete JSON index for full cascade:
   all nodes with verified line ranges and navigation summaries

6. **Correction Plan** — strictly ordered:
   5a. Script fixes (Critical → High → Medium → Low)
   5b. Cascade content fixes (Critical → High → Medium → Low)
   Each item: exact location / before / after / impact if skipped

7. **Verification Checklist** — how to confirm cascade is navigable
   after all corrections applied:
   - Script produces correct output (3 sample files verified)
   - All paths resolve correctly
   - All navigation queries pass
   - Line limits respected
Plan only.

## METRICS
- 100% of cascade files inventoried and mapped
- 100% of context-related scripts audited
- Script output validated against minimum 3 sample files
- Script cross-platform compatibility confirmed
- Every node has verified start_line/end_line (not estimated)
- Every node summary passes: "can the model decide to navigate here
  without reading the file?" (yes/no per node)
- All project information reachable in ≤2 hops after correction
- Zero orphaned files, zero broken references after correction
- Context Tree JSON validates without errors
- Zero scripts that silently overwrite manual summaries
- Line limits respected in all files after correction

## PATHS
Per cascade finding:
- Path A: Update content — fix drift or friction within existing structure
- Path B: Restructure node — change boundaries, merge or split sections
- Path C: Cascade reorganization — move content to correct file in hierarchy
Score by: navigation impact improvement / implementation effort.

Per script finding:
- Path A: Inline fix — patch the specific line or function
- Path B: Script rewrite — replace broken logic with correct implementation
- Path C: Script replacement — replace with new cross-platform version
Score by: correctness impact / compatibility risk / maintenance overhead.
Default for Critical script findings: Path B or C — never Path A
if the root cause is architectural.

## TESTS
Plan acceptance criteria:
- All scripts produce correct output verified against sample files
- Scripts run without errors on current OS
- Scripts preserve manual summaries (verified by test run)
- Model can answer "where is X in this project?"
  using only Context Tree in ≤2 hops
- No navigation path requires more than 2 hops
- All node summaries unambiguous
- Context Tree JSON is parseable and complete
- SoT navigation chain fully intact after all corrections

## SELECTION
Before closing:
- Score current script health (1-10 per script found)
- Score current cascade navigation quality (1-10)
- Score proposed cascade after all corrections (target ≥9)
- State: how many project information types are currently
  unreachable via cascade?
- State: average navigation hops before and after correction
- Confirm: all script Critical findings have fixes defined
- Confirm: script fixes are ordered before cascade content fixes
- Confirm Context Tree JSON covers 100% of cascade content
- Final statement: after applying this plan in the correct order
  (scripts first, cascade content second), can the model navigate
  to any project information in <=2 hops with <=500 tokens consumed?
  If NO -- state exactly what is still blocking and why.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| doc_format | enum(markdown,html,pdf) | No | Output format for generated documentation |
| focus_areas | array<string> | No | Specific cascade levels or scripts to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| documents_generated | array<object> | Cascade map, script audit, Context Tree JSON design, correction plan |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |