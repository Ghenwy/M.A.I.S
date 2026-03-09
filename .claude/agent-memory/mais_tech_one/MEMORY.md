# MEMORY.md - mais_tech_one (tec_1)

## Project: MAIS+ Framework

### Key Paths
- Shared scripts: `.claude/core/scripts/shared/` (21 scripts, all ACTIVE)
- Test framework: `.claude/core/test/` (37 suites)
- Forensic audit output: `.claude/Framework/reports/forensic-audit/`
- Baseline: `.claude/Framework/reports/forensic-audit/meta/audit-baseline.json`

### Confirmed Patterns (shared/ scripts)
- ALL 21 scripts have `@owner mais_tech_excell` in header
- Only 3/21 have `use strict`: arg-parser.js, pipeline-context-sync.js, settings-loader.js
- NO script in shared/ has HTTP calls or fetch() -- zero timeout violations in this directory
- NO eval() or shell:true confirmed (baseline clean)
- LOC: all under 650 threshold. Highest: phase-checkpoint.js (513 LOC)
- Circular dependency between phase-checkpoint.js and pipeline-context-sync.js -- intentional lazy require, documented in both files

### Known Testing Gap (shared/)
- 15/21 scripts have P1-TEST-001 (no dedicated unit test)
- Only covered: project-root.js (project-root-safety.js), yaml-loader.js (test-cleancode-suite.js), compatibility-bridge.js + preflight-protocol.js + sequence-manager.js (integration tests)
- Biggest coverage gap: state-bridge.js, output-chunker.js, phase-checkpoint.js, state-sync.js

### Key Findings from Batch B-01
- state-sync.js: P1 RACE CONDITION on shared STATE_FILE without locking
- yaml-loader.js: uses process.cwd() instead of getProjectRoot() -- drift risk
- constraint-validator.js: CONFLICT_MATRIX has 8 entries unreachable via DETECTION_RULES
- resolver-base.js: hasOwnProperty() without .call() guard (minor correctness issue)
- output-chunker.js: toonSize calculation bug (Buffer vs string length, both branches identical)

### Score Distribution (B-01)
- Highest: project-root.js (9.4), file-utils.js (9.2), minimum-subphases.js (9.15), settings-loader.js (9.1)
- Lowest: state-sync.js (7.4), progress-indicator.js (7.25)
- Batch average: ~8.15

### Calibration Confirmed
- file-utils.js = 9.2 matches baseline exemplar exactly
