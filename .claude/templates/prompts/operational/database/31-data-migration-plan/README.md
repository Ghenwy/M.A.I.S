# 31 - Data Migration Plan

Generate a comprehensive data migration plan with phases, rollback strategy, validation checkpoints, and zero-downtime approach.

**Category**: database
**ID**: op-db-31
**Tags**: database, migration, plan, rollback, zero-downtime

## Usage
Use before any schema-breaking change in production, when planning a major version upgrade, or when the downtime budget is constrained. Pairs naturally with prompt 30 (schema audit) as a follow-up action.

## Input
- project_path: root path of the project
- source_schema: current schema description or migration file path
- target_schema: desired end-state schema description or DDL path
- data_volume: estimated volume per affected table
- downtime_budget: acceptable outage window (or "zero")
- focus_areas: high-risk areas identified in a prior schema audit

## Output
- migration_phases: ordered phases with steps and duration estimates
- rollback_playbook: revert instructions per phase
- data_validation: verification queries per phase gate
- risk_matrix: risks with probability, impact, and mitigation
- timeline: estimated duration per phase
