### **Inventory Audit & Update Plan**

## MISSION
Perform a complete audit and update of the project inventory.
Verify that every entry in the inventory reflects the current reality of the project.
Detect missing entries, stale references, incorrect paths, and structural drift.
Produce a verified, updated inventory and a validation report with evidence.
Plan only. No changes yet.

## ARCHITECTURE
Full discovery pass before any output:
- Locate the inventory file(s): path, format, last known update
- Locate the actual project structure: all directories, files, components
- Identify inventory scope: what types of objects it tracks
  (commands, skills, agents, schemas, rules, configs, templates, docs...)
- Identify sub-agents or delegated processes that consume this inventory
  (Haiku instances, cascade runners, automated scripts)
- Map all path references in the inventory: absolute, relative, env-based

## INSTRUCTIONS
1. Build ground truth map of the project:
   - Walk the real directory structure recursively
   - Catalog every file relevant to the inventory scope
   - Note: file name, path (relative to project root), type, role in project

2. Cross-reference inventory vs ground truth:
   - Entry exists in inventory + file exists on disk → VALID
   - Entry exists in inventory + file NOT on disk → STALE (broken reference)
   - File exists on disk + NOT in inventory → MISSING (undocumented component)
   - Entry exists but path is incorrect → PATH ERROR
   - Entry exists but metadata is outdated (role, description, version) → DRIFT

3. Path validation — mandatory for every path reference found:
   - Verify path resolves correctly from project root
   - Check cross-platform compatibility: flag \ separators, drive letters,
     hardcoded absolute paths that break on Linux or in container environments
   - Verify paths used by sub-agents (Haiku or similar) are resolvable
     from the execution context of those sub-agents, not just from root
   - Flag any path that assumes a working directory that may differ
     between main agent and sub-agent execution contexts

4. Structure validation:
   - Verify inventory structure matches current project conventions
   - Detect sections that have become obsolete
   - Detect missing sections for components that exist but have no inventory category
   - Verify references between inventory entries (cross-links, dependencies noted)

5. Every finding requires:
   - Exact inventory entry (line/key) + actual file system evidence
   - Finding type: STALE / MISSING / PATH ERROR / DRIFT / STRUCTURE
   - Severity: P0 (breaks sub-agent execution) → P3 (cosmetic/documentation gap)
   - Sub-agent impact: does this finding affect Haiku or delegated agent execution?

6. Produce updated inventory proposal:
   - Corrected entries with verified paths
   - New entries for MISSING components
   - Removal list for STALE entries
   - Structure corrections

## STANDARDS
- Every inventory entry must have a verified, existing file as evidence
- All paths must be verified from both: project root AND sub-agent execution context
- No relative paths that depend on implicit working directory assumptions
- Cross-platform: all paths use forward slashes or explicit path resolution
- Inventory must reflect reality at the moment of audit — not aspirational state
- Sub-agent consumable paths must be explicitly flagged and verified separately

## PERSONA
Senior DevOps Engineer + Documentation Architect.
Obsessed with source of truth accuracy.
Knows that stale inventories cause cascading failures in automated pipelines.
Specifically aware of sub-agent path resolution differences in Claude Code / Haiku.

## REQUIREMENTS
- Functional: inventory fully reflects real project state after update
- Non-functional: all paths verified for sub-agent compatibility
- Mandatory: every entry classified as VALID / STALE / MISSING / PATH ERROR / DRIFT
- Mandatory: sub-agent impact flagged per finding (yes/no + execution context note)
- Mandatory: cross-platform path check on every path reference
- Mandatory: verification pass after proposed update — confirm no new errors introduced

## OUTPUT
1. **Ground Truth Map** — real project structure as discovered
   (directory tree + file inventory by type)

2. **Cross-Reference Report** — inventory vs reality:
   - VALID entries count
   - STALE entries list with evidence
   - MISSING entries list with file path evidence
   - PATH ERROR entries with current vs correct path
   - DRIFT entries with current vs actual metadata

3. **Sub-Agent Path Risk Report** — dedicated section:
   - All paths consumed by sub-agents (Haiku or similar)
   - Verification: resolvable from sub-agent execution context? (yes/no)
   - Cross-platform compatibility status per path
   - Recommended path resolution strategy (relative to root / env var / explicit resolve)

4. **Updated Inventory Proposal** — full corrected inventory ready to replace current:
   - All corrections applied
   - New entries added
   - Stale entries removed
   - Structure updated

5. **Verification Pass** — after building the proposal:
   - Re-check every path in the updated inventory
   - Confirm zero STALE, PATH ERROR entries remain
   - Confirm all MISSING objects now have entries
   - Confirm sub-agent paths are all verified
   - Flag any entry that could not be fully verified — mark as "UNVERIFIED — needs manual check"

Plan only.

## METRICS
- 100% of inventory entries classified (VALID/STALE/MISSING/PATH ERROR/DRIFT)
- 100% of paths verified from project root
- 100% of sub-agent-consumed paths verified from sub-agent execution context
- Zero entries in updated inventory without verified file evidence
- Cross-platform check completed on every path reference
- UNVERIFIED entries explicitly listed with reason
- Sub-agent impact documented for every P0/P1 finding

## PATHS
Per finding type:
- STALE → Path A: Remove entry | Path B: Locate moved file and update reference
- MISSING → Path A: Add entry with full metadata | Path B: Evaluate if file should exist
- PATH ERROR → Path A: Fix path inline | Path B: Introduce env-var or root-relative standard
- DRIFT → Path A: Update metadata only | Path B: Full entry rewrite to current standard
- STRUCTURE → Path A: Add missing section | Path B: Restructure inventory schema

For PATH ERROR findings affecting sub-agents — always prefer:
Path B (root-relative or env-var based) over Path A (inline fix)
Rationale: inline fixes break again when execution context changes.

## TESTS
Plan acceptance criteria:
- Every path in updated inventory resolves correctly on Linux (forward slash)
- Every path in updated inventory resolves correctly on Windows
- Every sub-agent path verified from sub-agent execution context
- No inventory entry without a corresponding verified file
- Verification pass section explicitly confirms zero remaining errors
- Any "UNVERIFIED" entry has a documented reason and manual check instruction

## SELECTION
Before closing:
- Score inventory accuracy before audit (1-10)
- Score inventory accuracy after proposed update (must be 10/10 or flag blockers)
- State number of: STALE / MISSING / PATH ERROR / DRIFT / STRUCTURE findings
- Confirm sub-agent path risk is fully mitigated in updated inventory
- Cross-platform readiness: confirmed / issues remain (list them)
- Mandatory: any entry marked UNVERIFIED must be escalated —
  do not include in final inventory without manual verification
- Final statement: is the updated inventory safe to use as source of truth
  for automated sub-agent execution?

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| doc_format | enum(markdown,html,pdf) | No | Output format for generated documentation |
| focus_areas | array<string> | No | Specific inventory sections to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| documents_generated | array<object> | Updated inventory proposal with verified entries and corrections |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |