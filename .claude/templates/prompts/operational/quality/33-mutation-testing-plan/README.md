# 33 - Mutation Testing Plan

Design a mutation testing strategy with high-value target identification, language-specific operator matrix, kill rate thresholds, and a phased implementation plan.

**Category**: quality
**ID**: op-qa-33
**Tags**: testing, mutation, quality, coverage, strategy

## Usage
Use when line coverage metrics look good but bugs are still slipping through, or when the team wants to measure the actual assertion quality of the test suite. Best applied after achieving a coverage baseline above 40%.

## Input
- project_path: root path of the project
- language: primary language for operator selection
- test_framework: current test runner (jest, pytest, junit, etc.)
- coverage_baseline: current line coverage percentage
- focus_areas: specific modules to prioritize in Phase 1

## Output
- mutation_targets: modules ranked by mutation value
- operator_matrix: language-specific mutation operators
- threshold_config: kill rate thresholds (minimum/target/stretch)
- implementation_plan: phased rollout with entry/exit criteria
- tool_recommendations: mutation tool config and CI integration
- score: test suite resilience score (1-10)
