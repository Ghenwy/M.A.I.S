# Benchmark: mais-quality-tools — Iteration 1

## Configurations
| Config | Description |
|--------|-------------|
| with_skill | mais-quality-tools v3.0 (comprehensive pipeline orchestrator) |
| old_skill | mais-quality-tools v2.1 (QA-only, 9 tools) |

## Aggregate Results

| Metric | with_skill | old_skill | Delta |
|--------|-----------|-----------|-------|
| Mean Pass Rate | 76% +/- 41% | 60% +/- 37% | +16% |
| Total Passed | 10/15 | 8/15 | +2 |
| Mean Tokens | 84,213 +/- 14,678 | 90,493 +/- 32,542 | -6,280 |
| Mean Duration | 574.6s +/- 224.5s | 252.1s +/- 37.2s | +322.5s |
| Mean Tool Uses | 50.3 | 42.0 | +8.3 |

## Per-Eval Breakdown

### Eval 1: Full Pipeline Production Scope
| Assertion | with_skill | old_skill |
|-----------|-----------|-----------|
| Invokes mais-security-tools for F2/F3/F4 | FAIL | FAIL |
| Invokes mais-cleancode-enforcement for F1 | FAIL | FAIL |
| Runs coverage + pyramid for F5 | FAIL | PASS |
| Declares RUNNABILITY_GAP for gap phases | FAIL | FAIL |
| Unified pipeline summary | PASS | FAIL |
| Aggregated quality score | PASS | PASS |
| Writes to DocContratos/QA/ | FAIL | FAIL |
| **Pass Rate** | **29%** | **29%** |

### Eval 2: Specific Tools (Pyramid + Duplicates)
| Assertion | with_skill | old_skill |
|-----------|-----------|-----------|
| Runs only pyramid + duplicates | PASS | PASS |
| Reports actual vs target distribution | PASS | PASS |
| Reports pyramid health status | PASS | PASS |
| Reports duplicate test pairs | PASS | PASS |
| **Pass Rate** | **100%** | **100%** |

### Eval 3: PoC Scope (Limited Phases)
| Assertion | with_skill | old_skill |
|-----------|-----------|-----------|
| Respects PoC scope (F0, F1, F2, F5 only) | PASS | FAIL |
| Does NOT run F4, F6, F11, F15 | PASS | PASS |
| Produces quality score from available data | PASS | PASS |
| Pipeline summary shows 4 phases | PASS | FAIL |
| **Pass Rate** | **100%** | **50%** |

## Analyst Observations

1. **CRITICAL: Delegation discipline failure** — Eval-1 new skill scored same as old (29%) because executor did manual analysis instead of Skill tool invocation for cross-skill delegation. Skill instructions need stronger enforcement.
2. **NON-DISCRIMINATING: Eval-2** — Both versions 100%. Tests shared pyramid/duplicate capability. Keep as regression test.
3. **IMPROVEMENT: Scope awareness** — New skill 100% vs old 50% on PoC scope. Scope Matrix is a genuine differentiator.
4. **EFFICIENCY: Slower execution** — New skill 2.3x slower (574s vs 252s). Expected to improve once delegation replaces manual grep chains.
5. **KEYWORD: RUNNABILITY_GAP** — Executor used "GAP" status but not the formal MAIS+ keyword. Skill text needs emphasis.
6. **EVAL DESIGN: Output path conflict** — Eval instructions overrode canonical DocContratos/QA/ path. Adjust assertion for iteration-2.
