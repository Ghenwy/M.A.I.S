# RSI Loop Playbook

## Trigger Conditions
- Agent eval scores below grade B (C/D/CR eligible)
- Post-release quality check reveals regressions
- Scheduled improvement cycle (weekly recommended)

## Quick Run
```bash
# Diagnose only (phases 1-3, safe)
node .claude/core/scripts/hardening/rsi-loop.js --diagnose-only

# Full cycle for single agent
node .claude/core/scripts/hardening/rsi-loop.js --agent mais_back_worker_one

# Full cycle for all eligible (B/C/D/CR)
node .claude/core/scripts/hardening/rsi-loop.js --all-eligible

# With baseline update
node .claude/core/scripts/hardening/rsi-loop.js --all-eligible --update-baseline

# Behavioral eval (ITER-5)
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --iteration 5 --agent mais_X

# Full pipeline (ITER 1-6)
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --full
```

## 6 Phases
1. OBSERVE: Read benchmark, identify eligible agents
2. REFLECT: Generate gap analysis per agent
3. JUDGE: Apply QA criteria (AP-RSI-001: independent judge)
4. WRITE: Patch MEMORY.md (VIGIL-guarded, AP-RSI-004)
5. VERIFY: Re-eval, revert if regression (AP-RSI-008)
6. LEARN: Update history, prune low-utility entries

## Reports
- `.claude/Framework/reports/agent-eval/rsi-diagnosis.json`
- `.claude/Framework/reports/agent-eval/rsi-patches.json`
- `.claude/Framework/reports/agent-eval/rsi-history.json`
- `.claude/Framework/reports/agent-eval/rsi-report.md`

## Grade Scale
S+ (95+) | S (90+) | A (85+) | B (80+) | C (75+) | D (70+) | CR (<70)

## Anti-Patterns
- AP-RSI-001: Judge must use QA criteria, not self-eval (ICRH)
- AP-RSI-003: Keep judge criteria simple
- AP-RSI-004: NEVER write to .claude/agents/*.md
- AP-RSI-005: RSI only via CLI, never from hooks
- AP-RSI-008: Always verify, revert on regression

## Tests
```bash
node .claude/core/test/runner.js --group=rsi-scripts --verbose
```

---
*MAIS+ Framework v10.3.2 | RSI Loop Playbook | Created: 2026-03-10*
