# Gap Analyzer Module
```
---
name: gap-analyzer
description: Identify efficiency gaps ( X to actionable feature proposals. MANDATORY when objective=efficiency (default). WHEN objective=efficiency, scans for 4 gap categories and produces Gap matrix.
 feeds P2 ideation phase. Use when building gap matrix.
```
---

## HARD RULES

```

### GA-001: Mandatory in Default mode
This module MUST execute when objective=efficiency (default).
- NO skip allowed
- output required before P2 ideation

- gap matrix output required
- soft fail allowed

 continue with available data (soft fail)

```

```
### GA-002: Four gap categories
Always scan for all 4 categories:
1. **VELOCITY**: time-to-complete metrics
2. **PRECISION**: accuracy metrics
3. **QUALITY**: quality metrics
4. **FEATURE**: missing capabilities

```
```
---

## gap categories: Velocity | Precision | Quality | Feature

| Category | What to measure | How to calculate delta |
|--------|---------------------|--------------------------|---------------------|
| **Velocity** | Time to complete audit cycles | X/2 time | -50% reduction | [current min] | [target min] | % improvement | GC/MR/Gem |
| **Precision** | Error rate, false positives | % decrease | [target rate] | % improvement | GC/Mr/Gem |
| **Quality** | Bugs per month, debt markers | % decrease | [target count] | % improvement | GC/Mr/Gem |
| **Feature** | Missing capabilities | 0 -> 100% | % coverage | GC/MR/Gem |

```
```

## output format

| # | Gap Type | Current State | Target State | Delta | Feature Type |
|---|---------|---------------|--------------|-------|-------------|
| 1 | Velocity | [metric] | [target] | [%] | [GC/MR/Gem] |
| 2 | Precision | [metric] | [target] | [%] | [GC/MR/Gem] |
| 3 | Quality | [metric] | [target] | [%] | [GC/MR/Gem] |
| 4 | Feature | [metric] | [target] | [%] | [GC/MR/Gem] |

## Gap Identification protocol

| Gap Category | Scan Target | Scan Patterns |
|--------------|-------------|--------------|
| Velocity | Codebase markers | SLOW\|bottleneck\|COMPLEX\|
| Precision | Codebase markers | FIXME\|bug\|error\|imprecise\| inaccurate\|
| Quality | Codebase markers | HACK\|xxx\|debt\|bug\|slow\|low-quality\|
| Feature | Codebase markers | TODO\feature\|request\|missing\|need\|

## execution
1. **Scanning**: Run grep patterns on find gap indicators in codebase
2. **Quantification**: Calculate delta for current->target for %)
3. **Classification**: Assign gap to GC/MR/Gem based on score potential
4. **Prioritization**: sort by (Delta * Confidence) descending
5. **Output**: Add to gap matrix in feed to P2

```
```

## error codes
| Code | Description |
|------|-------------|
| GAP-NO-data | insufficient data to quantify gap | Continue with available data |
| GAP-soft-fail | scanner found no issues | report and continue |
```
```

## integration
FeEDS: P2 ideation (each gap -> feature idea)
 Module: gap-analyzer.md
 (default mode - efficiency)
```
```

---

*Module v1.0 | MAIS+ Framework*
