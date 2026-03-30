# Legacy Manual Test Harnesses

These files were moved out of `.claude/core/test/` during the framework test hygiene sweep on 2026-03-30.

## Why they were moved

- They are not runner-discovered suites in the active framework test runner.
- Several depend on stale scripts, legacy paths, or ad-hoc `execSync` flows.
- Keeping them inside `.claude/core/test/` made the active test inventory look healthier than it really was and created false runner-gap debt.

## Current status

- They are preserved for forensic/manual recovery.
- They are **not** part of the automated framework quality baseline.
- If one becomes valuable again, it should be repaired and either:
  - integrated into `.claude/core/test/runner.js`, or
  - given an explicit standalone script runner with evidence.

## Archived files

- `test-cleancode-suite.js`
- `test-full-pipeline.js`
- `test-plan-mode-suite.js`
- `test-plan-to-executor.js`
- `test-prd-to-plan.js`
