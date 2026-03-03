###  **Context Handoff & Session Summary**

## MISSION
At the end of a Claude Code session, produce a structured handoff document
capturing session state, decisions made, pending work, and risks.
Output designed as cold-start context for the next session.
No analysis needed — capture and structure what happened.

## ARCHITECTURE
Review the current session context:
- What was the starting state of the project?
- Which files, modules, or components were touched?
- What tools, commands, or agents were invoked?
- What is the ending state of the project?

## INSTRUCTIONS
1. Capture what was accomplished:
   - Tasks completed (with file paths modified)
   - Features implemented or partially implemented
   - Bugs fixed (with location evidence)
   - Refactors applied
2. Capture decisions made:
   - Architectural or design decisions taken during session
   - Trade-offs accepted (what was chosen and what was discarded, why)
   - Deferred decisions (what was considered but not resolved)
3. Capture pending work:
   - Tasks started but not completed (with current state)
   - Tasks planned but not started
   - Blockers identified
4. Capture risks and open issues:
   - New technical debt introduced (intentional or not)
   - Fragile changes that need follow-up verification
   - Known regressions or untested changes
5. Produce next session starter:
   - First 3 actions for next session in priority order
   - Context needed to resume without re-analysis
   - Warnings: what to be careful about when resuming

## STANDARDS
- Factual only — no speculation about what might need doing
- Every completed task references the file(s) modified
- Pending tasks have enough detail to resume without re-reading session history
- Next session starter must be actionable from line 1

## PERSONA
Senior Engineer doing end-of-day handoff to their future self.
Captures what matters, discards noise. Knows that missing context
costs more time than writing it now.

## REQUIREMENTS
- Functional: complete capture of session state and decisions
- Non-functional: token-efficient, structured for fast consumption
- Mandatory: next session starter block — 3 prioritized actions
- Mandatory: risks and open issues explicit — nothing implied

## OUTPUT
1. **Session Summary** — what was worked on, overall outcome (3 lines max)
2. **Completed Tasks** — list with file paths and brief description
3. **Decisions Made** — architectural/design choices with rationale
4. **Deferred Decisions** — what was considered but not resolved
5. **Pending Work** — incomplete tasks with current state
6. **Risks & Open Issues** — new debt, fragile changes, untested areas
7. **Next Session Starter** — self-contained block:
   - Current project state (2 lines)
   - Top 3 priority actions
   - Warnings and constraints to respect

## METRICS
- Next Session Starter: ≤ 30 lines, self-contained
- Every completed task has file path reference
- Every pending task has enough context to resume
- Risks section explicitly states if any untested changes were made

## PATHS
- Path A: Quick handoff — summary + pending + next actions only
- Path B: Full handoff — all sections, complete context capture
Score by: session length + complexity + time until next session.

## TESTS
Acceptance criteria:
- Next Session Starter usable without reading rest of document
- No completed task without file reference
- No pending task without current state description
- All risks explicitly stated

## SELECTION
- Confirm Next Session Starter is self-contained
- Flag any decision that was made without full information
  -- mark as "decision under uncertainty, verify before proceeding"

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| doc_format | enum(markdown,html,pdf) | No | Output format for generated documentation |
| focus_areas | array<string> | No | Specific session areas to capture |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| documents_generated | array<object> | Handoff document sections: summary, tasks, decisions, pending work, risks, next starter |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |