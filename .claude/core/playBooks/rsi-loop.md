# RSI Loop Playbook

## Status (verified 2026-12-10 on master)
- Phases 1-3 (`--diagnose-only`): operational. Prerequisite: run
  `node .claude/core/scripts/hardening/agent-eval-autopilot.js --output json` first
  (it creates `eval-benchmark.json`; without it the loop exits with RSI-DIAG-001).
- Phases 4-6 (WRITE, VERIFY, LEARN): NOT operational.
  - WRITE fails with RSI-VIGIL-002 unless `.claude/agent-memory/<agent>/` already exists,
    and the patch only copies the gap numbers into MEMORY.md.
  - VERIFY always returns SKIP, and its re-evaluation rewrites `eval-benchmark.json` with a
    single agent: re-run the autopilot after any full cycle.
  - LEARN never stores patterns and never prunes; no revert is implemented.
- The static score reads only `.claude/agents/*.md`. A MEMORY.md patch cannot change it.
- A redesign around a behavioural metric is planned. Until then use diagnose-only.
- The Agent Lab pipeline (`agent-lab/`, POST /api/v2/pipeline/run) is a different system:
  it edits `.claude/agents/<agent>.md` and restores it on regression.

## Trigger Conditions
- Agent eval scores below grade B (C/D/CR eligible)
- Post-release quality check reveals regressions
- Scheduled improvement cycle (weekly recommended)

## Quick Run
```bash
# Diagnose only (phases 1-3, safe)
node .claude/core/scripts/hardening/rsi-loop.js --diagnose-only

# --- Everything below is NOT operational (see Status) ---

# Full cycle for single agent
node .claude/core/scripts/hardening/rsi-loop.js --agent mais_back_worker_one

# Full cycle for all eligible (B/C/D/CR)
node .claude/core/scripts/hardening/rsi-loop.js --all-eligible

# With baseline update
node .claude/core/scripts/hardening/rsi-loop.js --all-eligible --update-baseline

# ITER-5 (matches scenario regex patterns as literal text against the agent .md: scores are not meaningful)
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --iteration 5 --agent mais_X

# Full pipeline (ITER 1-6)
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --full
```

## 6 Phases (design intent; 4-6 not operational)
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
*MAIS+ Framework v10.3.2 | RSI Loop Playbook | DRAFT | Created: 2026-03-10 | Status verified: 2026-12-10*
