# 30 - Database Schema Audit

Comprehensive database schema audit covering structure, relationships, indexes, constraints, naming conventions, and normalization levels.

**Category**: database
**ID**: op-db-30
**Tags**: database, schema, audit, normalization, indexes

## Usage
Use when inheriting an existing database, before a major migration, or when query performance has degraded unexpectedly. Ideal for identifying data integrity gaps and schema technical debt.

## Input
- project_path: root path of the project
- db_type: target database engine (postgresql, mysql, sqlite, mongodb, mssql)
- schema_files: specific migration or DDL files to focus on
- focus_areas: prioritized topics (e.g., indexes, normalization, naming)

## Output
- schema_map: full table/column/constraint/index inventory
- findings: prioritized issues with evidence and severity
- normalization_report: NF level per table
- index_analysis: coverage gaps and recommendations
- naming_conventions: compliance report per rule
- score: overall schema health (1-10)
