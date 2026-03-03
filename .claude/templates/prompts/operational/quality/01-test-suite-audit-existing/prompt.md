###  **_Plan Mode: Auditoría de suite existente_**

## MISSION
Audit the existing test suite. Identify and restructure: redundant tests, duplicate coverage, tests that assert nothing meaningful, and over-atomized tests that should be grouped.

## ARCHITECTURE
Analyze the current project structure, test framework, and existing test files before proposing changes. Infer stack, conventions, and test runner from codebase.

## INSTRUCTIONS
1. Map all existing tests to the functionalities they cover
2. Flag tests that:
   - Navigate/interact but make no assertion
   - Test a single sub-behavior of a component in isolation when it could be grouped
   - Duplicate coverage already present in another test
3. Propose a restructured test suite:
   - Group related sub-behaviors into single tests
   - Apply Three Ways per functional boundary: happy path / crappy path / rainy path
   - Each test must validate at least one meaningful assertion beyond page load
4. Output a before/after mapping: original tests → proposed grouped tests

## STANDARDS
- One test per functional boundary, not per UI element
- Three Ways coverage per boundary where applicable
- No test without at least one domain-relevant assertion
- Component tests must cover all its sub-behaviors in a single test block

## PERSONA
Senior QA Architect with expertise in test design, coverage optimization, and anti-pattern detection.

## REQUIREMENTS
- Functional: eliminate redundancy, assert meaningful behavior, group atomic tests
- Non-functional: minimize test count without losing coverage, reduce suite execution time

## OUTPUT
Structured plan:
1. List of detected issues with test name + issue type
2. Proposed new test structure with grouping rationale
3. Tests to delete / merge / rewrite (explicit action per test)
No code yet. Plan only.

## METRICS
- Coverage maintained or improved after restructure
- Test count reduced
- Zero tests without domain assertions
- No two tests covering identical functional paths

## PATHS
Consider:
- Path A: Group by component (calendar, login, filter...)
- Path B: Group by user journey / flow
- Path C: Hybrid — component grouping with cross-component flows
Evaluate which fits the existing project structure best.

## TESTS
Acceptance criteria for the plan:
- Every component has max 3 tests (happy/crappy/rainy) unless justified
- Sub-behaviors of same component covered within same test block
- No orphan assertions unrelated to component contract

## SELECTION
Choose the grouping path with highest coverage/test ratio. Justify choice with confidence score (1-10) and reasoning.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| test_framework | string | No | Test framework in use (jest, pytest, vitest, etc.) |
| focus_areas | array<string> | No | Specific areas to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| coverage_report | object | Coverage analysis: before/after restructure estimates |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |