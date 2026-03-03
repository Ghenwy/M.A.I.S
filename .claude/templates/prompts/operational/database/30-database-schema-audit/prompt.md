# PROMPT_ID: op-db-30

## MISSION
Perform a comprehensive database schema audit. Analyze table structures,
column types, relationships, indexes, constraints, naming conventions,
normalization levels, and identify schema-level risks.
Plan only. No schema changes applied yet.

## ARCHITECTURE
Analyze before any output:
- All tables, columns, data types, and default values
- Primary keys, foreign keys, unique constraints, check constraints
- Index coverage: clustered, non-clustered, composite, partial
- Relationships: cardinality, referential integrity, orphaned references
- Naming conventions: tables, columns, indexes, constraints
- Normalization level per table (1NF through BCNF)
- Schema versioning: migration history, applied vs pending migrations

## INSTRUCTIONS
1. Map the full schema. For each table document:
   - Column count, data types, nullability, defaults
   - All constraints (PK, FK, UNIQUE, CHECK, NOT NULL)
   - Index definitions with selectivity assessment
2. Evaluate normalization level per table:
   - Identify 1NF/2NF/3NF violations with evidence
   - Document intentional denormalization with justification
3. Audit naming conventions:
   - Table names: singular vs plural, casing, prefix patterns
   - Column names: casing, abbreviations, reserved words
   - Index and constraint naming: pattern compliance
4. Identify schema risks:
   - Missing indexes on FK columns and high-cardinality filter columns
   - Overly wide tables (>30 columns), TEXT/BLOB on hot-path columns
   - Nullable FK columns, cascading delete chains, circular references
   - Data type mismatches between joined columns
5. For every finding:
   - Provide evidence (table.column, constraint name, or migration file + line)
   - Assign severity: P0 (data integrity risk) -> P3 (cosmetic/convention)
6. Generate ordered remediation roadmap with exact DDL change per finding
7. Double-check pass: verify every finding has schema evidence, no duplicates

## STANDARDS
- Zero unverified findings — every issue must reference schema evidence
- Normalization violations must cite specific column dependencies
- Index recommendations must include estimated selectivity rationale
- P0 integrity risks (missing FK, cascade chain) sequenced first in roadmap
- All DDL examples must be valid for the detected db_type

## PERSONA
Senior Database Architect + Data Engineer. Schema forensics mindset.
Prioritizes data integrity and query performance over theoretical purity.
No recommendations without measurable impact justification.

## REQUIREMENTS
- Functional: full coverage of structure, constraints, indexes, naming, normalization
- Non-functional: findings must be traceable to schema artifacts — no generic warnings
- Mandatory: minimum 2 remediation options per P0/P1 finding
- Mandatory: double-check pass before schema map is considered complete

## OUTPUT
Structured report in sections:
1. **Schema Map** — all tables with columns, types, constraints, indexes
2. **Findings List** — sorted P0->P3 with: description, evidence, severity
3. **Normalization Report** — NF level per table with violation details
4. **Index Analysis** — coverage gaps, redundant indexes, recommendations
5. **Naming Convention Report** — compliance score per convention rule
6. **Remediation Roadmap** — ordered DDL tasks per finding
7. **Plan Review** — self-validation confirming all findings are schema-backed
No DDL executed. Plan only.

## METRICS
- Every finding has a table.column or migration file reference
- Normalization report covers 100% of tables
- Index analysis includes estimated row count / selectivity per recommendation
- Naming convention compliance expressed as percentage per rule category
- Roadmap covers 100% of P0 and P1 findings with exact DDL

## PATHS
Per finding, evaluate:
- Path A: Minimal fix — additive change (add index, add constraint), zero downtime
- Path B: Schema reshape — rename, split, or merge columns/tables, migration required
- Path C: Refactor — redesign table structure, phased migration with backfill
Score by: data integrity impact + query performance gain + migration complexity (1-10).

## TESTS
Plan acceptance criteria:
- All P0 findings (integrity risks) have 2+ remediation options
- Schema map covers every table in the target schema
- Normalization analysis explicitly states NF level for each table
- No finding without a DDL remediation example
- Overall schema health score stated with justification

## SELECTION
Before closing:
- Score overall schema health (1-10)
- State top 3 highest-risk findings for production
- Confirm: does the roadmap address all P0 data integrity risks?
- Mandatory double-check: re-read findings vs schema evidence.
  Flag as "suspected" any finding that cannot be fully verified from schema files.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| db_type | enum(postgresql,mysql,sqlite,mongodb,mssql) | No | Database engine type |
| schema_files | array<string> | No | Specific schema or migration files to analyze |
| focus_areas | array<string> | No | Specific areas to prioritize (e.g., indexes, normalization) |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| schema_map | object | Complete schema: tables, columns, types, constraints, relationships |
| findings | array<object> | Issues found with severity, evidence, location |
| normalization_report | object | NF analysis per table with violation details |
| index_analysis | object | Index coverage gaps and optimization recommendations |
| naming_conventions | object | Convention compliance report per rule category |
| score | number | Overall schema health score (1-10) |
| metadata | object | Execution metadata: duration, tables_analyzed, files_scanned |
