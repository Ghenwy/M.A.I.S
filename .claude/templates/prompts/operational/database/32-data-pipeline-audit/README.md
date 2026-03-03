# 32 - Data Pipeline Audit

End-to-end audit of data pipelines: ETL/ELT flows, data quality gates, monitoring coverage, error handling, throughput, latency, and reliability.

**Category**: database
**ID**: op-db-32
**Tags**: database, pipeline, etl, data-quality, monitoring

## Usage
Use when pipelines are producing inconsistent data, SLAs are being missed, or before migrating a pipeline to a new orchestration platform. Also useful as a reliability review before scaling data volumes.

## Input
- project_path: root path of the project
- pipeline_type: primary pattern (etl, elt, streaming, batch, hybrid)
- focus_areas: specific concerns (e.g., quality gates, monitoring, error handling)
- sla_requirements: throughput, latency, freshness targets

## Output
- topology_map: complete source-to-sink pipeline diagram
- findings: prioritized issues with evidence and severity
- data_quality_report: gate coverage per stage
- performance_metrics: throughput, latency, error rates
- reliability_score: overall pipeline reliability (1-10)
