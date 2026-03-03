### **Plan Mode Audit**

## MISSION
Perform a deep, complete audit of this project. Identify all technical debt,
bugs, gaps, compatibility issues, logic errors, and friction points.
Produce a verified, prioritized findings report and a detailed fix roadmap.
Plan only. No fixes yet.

## ARCHITECTURE
Analyze the full project before any output:
- Directory structure, entry points, config files
- Stack, dependencies, versions, and compatibility matrix
- Existing patterns, conventions, and deviations from them
- Integration points and external dependencies

## INSTRUCTIONS
1. Audit the full codebase. Cover:
   - Technical debt (architectural, dependency, pattern)
   - Bugs and logic errors (verify with code evidence)
   - Syntax issues
   - Gaps in functionality or missing implementations
   - Compatibility and version drift issues
   - Friction points between modules, services, or layers
2. For every finding:
   - Provide brief evidence (file path + line or code snippet)
   - Assign severity: P0 (critical/blocking) → P3 (minor, no functional impact)
3. Produce a findings list sorted by P0 → P3
4. For every finding generate minimum 2 solutions, then select the most viable
5. Build a fix roadmap as an ordered task list:
   - Exact location of the problem
   - Selected solution with justification
   - Related files or modules that may be affected by the fix
6. Review the full plan before finalizing:
   - Verify every finding has real evidence
   - Verify no finding is duplicated or contradicted
   - Confirm roadmap order respects dependencies between fixes

## STANDARDS
- Zero unverified findings — every issue must have code evidence
- No speculative problems without traceable proof
- Roadmap tasks must be atomic and actionable
- P0 fixes must be sequenced before P1, P1 before P2, etc.
- Each task must reference exact file/location

## PERSONA
Senior Technical Auditor + Architect. Forensic precision. No false positives.
Prioritizes production readiness over completeness theater.

## REQUIREMENTS
- Functional: full coverage of bugs, debt, gaps, drift, logic, syntax, compatibility
- Non-functional: findings must be real, verified, and actionable — not generic warnings
- Mandatory: minimum 2 solutions per finding, best solution selected with rationale
- Mandatory: double-check pass before plan is considered complete

## OUTPUT
Structured plan in sections:
1. **Architecture Overview** — inferred stack, structure, key dependencies
2. **Findings List** — sorted P0→P3, each with: description, evidence, severity
3. **Fix Roadmap** — ordered task list, each with: location, solution, affected areas
4. **Plan Review** — self-validation pass confirming findings are real and roadmap is sound
No fixes applied yet. Plan only.

## METRICS
- Every finding has a file path or code evidence reference
- No two findings describe the same issue
- Every roadmap task maps to exactly one finding
- Roadmap is sequenced with no dependency violations
- Plan Review section explicitly confirms or flags any unresolved doubts

## PATHS
For each significant finding, evaluate:
- Path A: Minimal fix — least invasive, lowest risk, fastest
- Path B: Structural fix — addresses root cause, higher effort, more robust
- Path C (if applicable): Refactor — redesigns the affected area entirely
Select based on: production urgency + risk + effort. Score each (1-10).

## TESTS
Acceptance criteria for the plan to be considered complete:
- All P0 and P1 findings have at least 2 proposed solutions
- Fix roadmap covers 100% of findings
- No roadmap task lacks an exact location reference
- Plan Review confirms zero unverified findings remain
- Plan explicitly states production readiness risk level (High/Medium/Low)
  before fixes are applied

## SELECTION
Before closing the plan:
- Score overall project health (1-10)
- State top 3 critical risks for production
- Confirm: is the roadmap sufficient to bring project to production-ready state?
- Mandatory double-check: re-read findings vs evidence. Flag any finding
  that cannot be fully verified. Remove or mark as "suspected" if unverifiable.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| architecture_type | string | No | Architecture pattern in use (hexagonal, mvc, microservices, etc.) |
| focus_areas | array<string> | No | Specific areas to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| architecture_overview | object | Inferred stack, structure, key dependencies, and patterns |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |
