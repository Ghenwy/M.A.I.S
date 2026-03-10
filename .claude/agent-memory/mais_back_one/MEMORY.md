# mais_back_one Memory

## rsi-domain.js Architecture Contract (CRITICAL)
ZERO I/O: rsi-domain.js declares "No require('fs'), no child_process, no path.resolve."
Any I/O-touching functions (file reads/writes) MUST live in rsi-loop.js (infrastructure layer).
Pattern store functions for UC-08 belong in rsi-loop.js, NOT rsi-domain.js.

## RSI File Locations
- rsi-domain.js: pure domain logic, no I/O
- rsi-loop.js: 6-phase orchestrator + infrastructure helpers (fs, path, execSync)
- rsi-diagnostician.js: reads eval-benchmark.json, writes rsi-diagnosis.json
- REPORTS_DIR: .claude/Framework/reports/agent-eval/
- PATTERNS_PATH: .claude/Framework/reports/agent-eval/rsi-patterns.json (UC-08)

## Test Group: rsi-scripts
Runs 6 suites (65 tests total). Command: node .claude/core/test/runner.js --group=rsi-scripts --verbose
All tests pure unit/integration -- no external network calls needed.
