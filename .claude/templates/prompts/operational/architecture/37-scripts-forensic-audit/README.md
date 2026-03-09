# 37-scripts-forensic-audit

**MAIS-PROMPTS v1.0** | `op-arch-37` | GEM-8 | operational/architecture

**Atomic forensic audit of ALL scripts in MAIS+ Framework. 12 dimensions. 166+ files. 68K+ LOC. Zero scripts skipped. Evidence-first. Copy-paste fixes.

## Quick Stats

| Metric | Value |
|--------|-------|
| Target Scope | 166 scripts, 68K LOC |
| Dimensions | 12 forensic dimensions |
| Output Artifacts | 12 structured reports |
| Mode | Plan Mode (audit only) |
| Estimated Duration | 2-3 hours |

## 12 Forensic Dimensions

1. CORRECTNESS - Syntax + Logic
2. COMPATIBILITY - Cross-platform (Windows/Linux/macOS)
3. PERFORMANCE - Efficiency and blocking ops
4. SECURITY - Vulnerabilities (injection, traversal, credentials)
5. reliability - Robustness and error recovery
6. maintainability - Code quality (CCN, LOC, nesting)
7. documentation - @owner, JSDoc, CLI help
8. testing - Unit/integration test coverage
9. dependencies - Import analysis, circular deps
10. error_handling - Catch specificity, propagation
11. output_quality - Structured output, exit codes
12. integration - Ecosystem fit, shared utilities usage

## Output Artifacts
1. Script Inventory - Complete enumeration
2. Per-Script Scorecards - 12-dimension scoring
3. Category Summaries - Aggregated reports
4. Cross-Script Analysis - Dependency graph, duplications, orphans
5. Security Findings - Vulnerabilities with CVSS
6. Compatibility Findings - Cross-platform issues
7. Performance Findings - Bottlene and optimization
8. Reliability Findings - Failure modes and recovery
9. Remediation Roadmap - Prioritized fix list
10. Orphan Report - Scripts with no consumers
11. Framework Scorecard - Overall health
12. Executive Summary - TL;DR

