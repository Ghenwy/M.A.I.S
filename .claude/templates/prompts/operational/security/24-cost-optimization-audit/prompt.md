# Cost Optimization Audit

> CONTENT NOT FOUND IN ISSUE #13 — Add manually.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| compliance_standards | array<string> | No | Cost governance standards or cloud provider policies |
| focus_areas | array<string> | No | Specific cost categories to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| attack_surface_map | object | Cost exposure map: waste categories, budget gaps, untagged resources |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |
