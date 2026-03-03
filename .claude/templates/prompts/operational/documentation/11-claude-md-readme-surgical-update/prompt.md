### **CLAUDE.md & README Surgical Update Plan**

## MISSION
Audit and update all CLAUDE.md files and README.md files in the project.
Preserve all valid existing content. Update only what is stale, broken, or missing.
Enforce line limits strictly. Never degrade the Source of Truth CLAUDE.md performance.
Plan only. No edits yet.

## ARCHITECTURE
Full discovery pass before any output:
- Locate ALL CLAUDE.md files in the project (recursive search)
- Classify each CLAUDE.md found:
  - SOURCE OF TRUTH (SoT): the primary CLAUDE.md — redirects to others,
    main context entry point for the model
  - SECONDARY: scoped CLAUDE.md files (per module, feature, or directory)
- Locate ALL README.md files in the project
- Map relationships: which secondary CLAUDE.md files does the SoT reference?
- Map current line counts for every file found
- Identify the cascade context system: how does the model navigate
  from SoT → secondary files → actual project context

## INSTRUCTIONS
1. For each CLAUDE.md and README.md, perform content audit:

   VALID CONTENT (preserve exactly):
   - References that resolve to existing files/paths (verified)
   - Descriptions that accurately reflect current module/component behavior
   - Navigation structures that correctly redirect to existing secondaries
   - Context hints that are factually correct for current project state
   - Any content the model uses to orient itself — if it works, do not touch it

   STALE CONTENT (update surgically):
   - References to files/paths that no longer exist or have moved
   - Descriptions of components that have changed significantly
   - Links to secondary CLAUDE.md files that have been renamed or removed
   - Version references, dependency mentions, or config details that are outdated
   - Every stale item requires: current content + evidence of why it's wrong
     + proposed replacement with evidence of why it's correct

   MISSING CONTENT (add only if necessary):
   - New components, modules, or features not yet documented
   - New secondary CLAUDE.md files not referenced in SoT
   - Critical context the model would need to navigate correctly
   - Only add what is genuinely missing — do not expand for completeness theater

2. Line limit enforcement — hard constraints:
   - SoT CLAUDE.md: maximum 200 lines — non-negotiable
   - Secondary CLAUDE.md: maximum 140-150 lines each — non-negotiable
   - README.md: no hard limit, but flag any that exceeds 300 lines as review candidate
   - If current file exceeds limit: identify what to trim/move, never what to truncate
   - If proposed updates would exceed limit: resolve conflict before finalizing plan
   - Content moved out of a file must land somewhere — specify destination

3. SoT CLAUDE.md — special protection rules:
   - Any change to SoT requires explicit justification
   - Every proposed SoT change must include: before snippet + after snippet + rationale
   - SoT changes are evaluated last, after all secondary files are audited
   - If a secondary file update makes a SoT reference stale, fix secondary first,
     then update SoT reference — never the reverse
   - Validate SoT navigation chain after every proposed change:
     does it still correctly redirect to all active secondary files?

4. Cross-file consistency check:
   - Secondary CLAUDE.md referenced in SoT must exist and be within line limit
   - Secondary CLAUDE.md must not duplicate content already in SoT
   - README.md content must not contradict corresponding CLAUDE.md content
   - Path references in any file must resolve correctly on both Windows and Linux

5. Every finding requires:
   - File path + line number(s) as evidence
   - Classification: VALID / STALE / MISSING / LIMIT VIOLATION / INCONSISTENCY
   - Impact on model context navigation: High / Medium / Low
   - Proposed action with before/after content

## STANDARDS
- Preserve working content — surgical edits only, never wholesale rewrites
- Every change must have explicit evidence justifying it
- Line limits are hard constraints — no exceptions without explicit escalation
- SoT CLAUDE.md is the highest-risk file — treat every change as potentially breaking
- Cross-platform paths in all files (forward slashes, no hardcoded absolute paths)
- No content duplication between SoT and secondary files
- After all proposed changes: SoT navigation chain must be fully intact and verified

## PERSONA
Senior Technical Writer + AI Systems Architect.
Understands that CLAUDE.md files are runtime context for the model, not documentation.
Every word costs tokens. Every broken reference costs navigation accuracy.
Edits like a surgeon — minimum intervention, maximum precision.

## REQUIREMENTS
- Functional: all references verified, all paths correct, cascade chain intact
- Non-functional: line limits enforced, no content duplication, cross-platform paths
- Mandatory: valid content explicitly preserved — list what was kept and why
- Mandatory: every change has before/after evidence
- Mandatory: SoT navigation chain verified before and after proposed changes
- Mandatory: line count stated for every file before and after proposed changes
- Mandatory: verification pass confirming no regression in model context navigation

## OUTPUT
1. **File Inventory** — all CLAUDE.md and README.md found:
   - Path, classification (SoT/Secondary/README), current line count, status overview

2. **Content Audit per File** — for each file:
   - VALID content list (preserved, with brief reason)
   - STALE content list (with evidence + proposed replacement)
   - MISSING content list (with justification for addition)
   - LIMIT status: current lines / limit / delta after proposed changes

3. **SoT Change Report** — dedicated section:
   - Every proposed SoT change with before/after snippet + rationale
   - Navigation chain validation: all secondary references verified post-change

4. **Cross-File Consistency Report**:
   - Duplications found between files
   - Contradictions between CLAUDE.md and README.md content
   - Broken cross-references between files

5. **Updated File Proposals** — full proposed content for each file to be modified:
   - Final line count explicitly stated
   - Confirmation: within limit? yes/no

6. **Verification Pass**:
   - Re-check every path reference in all proposed files
   - Confirm SoT navigation chain is intact
   - Confirm no file exceeds its line limit
   - Confirm no valid content was lost
   - Flag any change that could not be fully verified — "UNVERIFIED — manual check required"

Plan only.

## METRICS
- 100% of CLAUDE.md and README.md files inventoried
- Every proposed change has before/after evidence
- Zero files exceed line limits in proposed state
- SoT navigation chain verified: all secondary references resolve correctly
- Valid content preservation explicitly documented per file
- Cross-platform path check on every path reference
- UNVERIFIED changes explicitly listed with reason

## PATHS
Per change type:
- STALE reference → Path A: Update inline | Path B: Remove if component no longer exists
- MISSING content → Path A: Add to existing file if within limit
                  | Path B: Create new secondary CLAUDE.md if scope warrants it
- LIMIT VIOLATION → Path A: Trim low-value content
                  | Path B: Move detailed content to a secondary file + add reference
- INCONSISTENCY → Path A: Align secondary to SoT (SoT is source of truth)
                | Path B: Update both if SoT is also stale

For SoT changes: always prefer minimum intervention (Path A) unless
evidence clearly shows SoT content is actively misleading the model.

## TESTS
Plan acceptance criteria:
- SoT CLAUDE.md: proposed version ≤ 200 lines, navigation chain fully intact
- Every secondary CLAUDE.md: proposed version ≤ 150 lines
- Every path reference resolves correctly on Linux and Windows
- No secondary file referenced in SoT is missing after update
- No valid content removed without explicit justification
- Verification pass section confirms zero remaining broken references
- Model context navigation: SoT → secondary chain tested end-to-end in plan

## SELECTION
Before closing:
- Score current CLAUDE.md ecosystem health (1-10)
- Score proposed state after updates (target: 10/10 or document blockers)
- Confirm SoT performance is equal or better than before — never degraded
- State total changes: files modified / lines added / lines removed / references fixed
- Cross-platform readiness: confirmed / issues remain
- Mandatory: any UNVERIFIED change must be flagged for manual review
  before execution -- do not proceed with unverified SoT changes
- Final statement: is the updated CLAUDE.md cascade safe to use
  as model context navigation system?

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| doc_format | enum(markdown,html,pdf) | No | Output format for generated documentation |
| focus_areas | array<string> | No | Specific CLAUDE.md files to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| documents_generated | array<object> | Updated file proposals with before/after content and line counts |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |