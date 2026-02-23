---
name: mais_council
description: "Multi-agent council: debate(3-15 rounds) + consensus + parallel implementation + review loop. Autonomous execution."
argument-hint: "<topic>"
allowed-tools: Task, Read, Write, Edit, Bash
---

# Council: $ARGUMENTS

## CRITICAL RULES

```
FULL_EXECUTION_MANDATORY: C0+C1+C2+C3+C4+C5+C6 complete execution
STOP_CONDITIONS (ONLY):
  - DoD completed with all checkboxes [X]
  - CRITICAL_BLOCKER without workaround after 3 iterations
NO_STOP: Blockers -> AUTO-FIX via review loop -> CONTINUE
ABORT_ONLY: Infinite loop (15 rounds no progress) + user confirms
```

### HARD RULES: Build & Test Verification

```
RULE_1: NO_PROJECT_DELIVERY_WITHOUT_EXECUTION
  - PROJECT MUST: INSTALL dependencies -> BUILD/COMPILE -> RUN -> TEST
  - Commands vary by stack (npm/pip/cargo/go/make/etc) - detect from project
  - IF cannot execute: ERROR COUNCIL-NOT-EXECUTABLE -> DO NOT mark completed

RULE_2: SMOKE_TEST_MANDATORY
  - After C3.3, MUST execute project and verify it starts without errors
  - Evidence REQUIRED: command + cwd + output showing successful startup
  - RUNNABILITY_GAP declaration NOT acceptable for delivery

RULE_3: TEST_VERIFICATION_REQUIRED
  - IF tests exist in project: MUST run and pass
  - IF tests fail: BLOCK delivery until fixed or explicitly waived by user
  - Zero-test projects: document why + risk acceptance
```

### Critical Delivery Gate

```
BEFORE status="completed":
  1. [ ] Project INSTALLED successfully (evidence: lock file or install output)
  2. [ ] Project BUILT successfully (evidence: build output or dist/ folder)
  3. [ ] Project RUNS successfully (evidence: dev server start or main exec)
  4. [ ] Tests PASS or waiver documented (evidence: test output)

IF ANY checkbox unchecked: ERROR COUNCIL-DELIVERY-BLOCKED
```

---

## C0: Pre-Flight & Council Init

### C0.1: Preflight Protocol

```
EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js \
  --command mais_council --memory --agents \
  --templates spec_plan.json,implementation_plan.json --output json

IF errors.length > 0: ERROR COUNCIL-PREFLIGHT-FAILED
```

### C0.2: Council ID & Directories

```
EXECUTE: node .claude/core/scripts/shared/sequence-manager.js --type council --output json
council_id = OUTPUT.council_id
WRITE: .claude/Framework/commands/mais_council/latest.json { council_id, status: "in_progress" }

CREATE: .claude/Framework/commands/mais_council/{council_id}/{snapshots,outputs,reports}
```

### C0.3: State Initialization (ATOMIC)

```
WRITE: council_state.json.tmp
{
  council_id, topic: "$ARGUMENTS", started_at: "NOW", phase: "debate",
  rounds_completed: 0, status: "in_progress",
  convergence_metrics: { pass_count: 0, total_agents: 5, convergence_ratio: 0.0, last_progress_round: 0 },
  checkpoints: []
}
ATOMIC_RENAME: council_state.json.tmp -> council_state.json
```

### C0.4: Resume Detection

```
IF latest.json EXISTS AND (status == "in_progress" OR "blocked"):
  PROMPT "Council {council_id} in progress. Resume? (Y/N)"
  IF Y: LOAD council_state.json; SET resume_mode = true; GOTO resume_phase
  ELSE: CREATE new council_id
```

### C0.5: HTML Snippets Discovery

```
GLOB: .claude/core/templates/html/snippets-utilizables/*.md -> snippets_catalog
REFERENCE: .claude/core/templates/html/analysis/master-index.md
```

---

## C1: Debate Loop (MIN 3 - MAX 15)

**Protocol**: Agents ONE BY ONE per round, EXPLICIT IDs.
**Pass signal**: No new input AND `rounds_completed >= 3` → `[PASS]`
**Exit**: All `[PASS]` OR `rounds_completed == 15` OR stagnation

### C1.1: Round Start & Agents

```
WHILE rounds_completed < 15:
  PRINT "=== ROUND {rounds_completed+1} | Council: {council_id} | Pass: {pass_count}/5 ==="

  Task(mais_technical_excellence, "READ discussion.md + council_state.json. AGREGA '## Architect - R{N}'. Technical perspective. IF rounds_completed >= 3 AND no new: [PASS].")
  Task(mais_frontend_ui_platform, "READ discussion.md + council_state.json. AGREGA '## Frontend - R{N}'. REFERENCIA snippets_catalog. IF rounds_completed >= 3 AND no new: [PASS].")
  Task(mais_back_api_platform, "READ discussion.md + council_state.json. AGREGA '## Backend - R{N}'. IF rounds_completed >= 3 AND no new: [PASS].")
  Task(mais_quality_assurance, "READ discussion.md + council_state.json. AGREGA '## QA - R{N}'. IF rounds_completed >= 3 AND no new: [PASS].")
  Task(mais_security_specialist, "READ discussion.md + council_state.json. AGREGA '## Security - R{N}'. IF rounds_completed >= 3 AND no new: [PASS].")
```

### C1.2: Convergence & Snapshot

```
  PARSE discussion.md -> COUNT [PASS]; convergence_ratio = pass_count / 5
  IF pass_count INCREASED: last_progress_round = rounds_completed

  ATOMIC_UPDATE council_state.json (file-utils.js): rounds_completed++, convergence_metrics, checkpoints.append({round, timestamp, pass_count, ratio})
  WRITE snapshots/round-{N}.json { round, timestamp, pass_count, convergence_ratio, discussion_hash: SHA256(discussion.md) }
```

### C1.3: Exit Conditions

```
  IF (rounds_completed - last_progress_round) >= 3: BREAK  # Stagnation
  IF convergence_ratio >= 0.80 AND rounds_completed >= 3: BREAK  # Consensus
  IF rounds_completed >= 15: BREAK  # Max rounds
END WHILE
```

---

## C2: Consensus & Plan

### C2.1: Stack Detection

```
PARSE discussion.md -> DETECT keywords:
  "typescript"|"react"|"nextjs" -> stack=typescript
  "python"|"django"|"fastapi" -> stack=python
  "javascript"|"node"|"express" -> stack=javascript
  DEFAULT -> stack=general

CLEANCODE_PATH = .claude/core/cleanCode/{stack}.yaml
```

### C2.2: Plan Generation

```
ATOMIC_UPDATE council_state.json: phase = "consensus"

Task(mais_technical_excellence, "READ discussion.md + CleanCode({CLEANCODE_PATH}). GENERA plan.md with MANDATORY: ## Decisiones Tecnicas, ## Arquitectura (ASCII), ## Riesgos, ## Tareas (Agent|Files|Deps|DoD). WRITE plan.md.")
```

### C2.3: Verification

```
VERIFY plan.md:
  - [ ] 4 sections present
  - [ ] Decisiones >=3 items
  - [ ] Arquitectura has ASCII diagram
  - [ ] Tareas complete for 5 agents
  - [ ] CleanCode referenced

IF NOT verified: ERROR COUNCIL-PLAN-INCOMPLETE
```

---

## C3: Implementation (PARALLEL)

### C3.1: Conflict Detection

```
EXECUTE: node .claude/core/scripts/shared/batch-runner.js \
  --analyze-conflicts --agents frontend,backend,qa,security --scope plan.md

IF conflicts.length > 0: ERROR COUNCIL-SCOPE-OVERLAP {conflicts}
```

### C3.2: Parallel Execution

```
ATOMIC_UPDATE council_state.json: phase = "implementation"

Task(mais_frontend_ui_platform, "READ plan.md. OUTPUT_DIR: outputs/frontend/. REFERENCIA snippets_catalog. REUTILIZA existing snippets. Time: 30min.")
Task(mais_back_api_platform, "READ plan.md. OUTPUT_DIR: outputs/backend/. Time: 30min.")
Task(mais_quality_assurance, "READ plan.md. OUTPUT_DIR: outputs/tests/. WRITE qa-report.md. Time: 30min.")
Task(mais_security_specialist, "READ plan.md. OUTPUT_DIR: outputs/security/. WRITE security-report.md. Time: 30min.")

WAIT: All 4 complete (TIMEOUT: 15min)
```

### C3.3: Verification

```
VERIFY outputs/: [ ] frontend/, [ ] backend/, [ ] tests/qa-report.md, [ ] security/security-report.md

EXECUTE: node .claude/core/scripts/shared/batch-runner.js --verify-cleancode --path outputs/ --stack {stack}
IF violations > threshold: PRINT "WARNING: {violations} CleanCode violations"
```

### C3.4: Build & Test Verification (MANDATORY)

```
# Detect project location and stack from plan.md
PROJECT_DIR = EXTRACT from plan.md (e.g., "pokedex-javier/")
STACK = EXTRACT from plan.md (e.g., "typescript" -> npm, "python" -> pip, "rust" -> cargo)

# Phase 1: Install dependencies
CHDIR: {PROJECT_DIR}
DETECT_INSTALL_CMD:
  package.json -> "npm install"
  requirements.txt -> "pip install -r requirements.txt"
  Cargo.toml -> "cargo build"
  go.mod -> "go mod download"
  pom.xml -> "mvn install"
  build.gradle -> "./gradlew build"
  Makefile -> "make deps" or "make"
EXECUTE: {INSTALL_CMD}
IF exit_code != 0: ERROR COUNCIL-INSTALL-FAILED

# Phase 2: Build/Compile
DETECT_BUILD_CMD:
  package.json -> "npm run build"
  Cargo.toml -> "cargo build --release"
  go.mod -> "go build ./..."
  pom.xml -> "mvn compile"
  Makefile -> "make build"
EXECUTE: {BUILD_CMD}
IF exit_code != 0: ERROR COUNCIL-BUILD-FAILED

# Phase 3: Run/Smoke Test (non-blocking warning if no run command)
DETECT_RUN_CMD:
  package.json -> "npm run dev" (background, kill after 10s if http not responsive)
  Python -> "python main.py" or "uvicorn app:app"
  Rust -> "./target/release/{binary}"
  Go -> "./{binary}"
TRY: {RUN_CMD} with timeout
IF success: PRINT "Smoke test passed"
IF fail: WARN "Could not verify runtime - manual testing required"

# Phase 4: Test Execution
DETECT_TEST_CMD:
  package.json (vitest) -> "npm run test"
  package.json (jest) -> "npm test"
  pytest.ini -> "pytest"
  Cargo.toml -> "cargo test"
  go.mod -> "go test ./..."
  pom.xml -> "mvn test"
IF test_cmd exists:
  EXECUTE: {TEST_CMD}
  IF exit_code != 0: ERROR COUNCIL-TESTS-FAILED
ELSE:
  WARN "No test framework detected - document risk"

# Record evidence
WRITE: outputs/build-evidence.json {
  install: {cmd, exit_code, output_snippet},
  build: {cmd, exit_code, output_snippet},
  run: {cmd, status, notes},
  test: {cmd, exit_code, output_snippet} | "no_tests"
}
```

---

## C4: Legion Review

### C4.1: Explicit Legion Dispatch

```
ATOMIC_UPDATE council_state.json: phase = "legion_review"

Task(mais_z_legion1, "VERIFY types/contracts (outputs/frontend/ + backend/). WRITE reports/legion-contracts.md. Format: ## Findings, ## Severity, ## Files. Time: 10min.")
Task(mais_z_legion2, "AUDIT vs discussion.md vectors + CleanCode({CLEANCODE_PATH}). READ all outputs/. WRITE reports/legion-security.md. Time: 10min.")
Task(mais_z_legion3, "ANALYZE hot paths/memory leaks. READ outputs/. WRITE reports/legion-perf.md. Format: ## Hot Paths, ## Concerns, ## Files. Time: 10min.")

WAIT: All 3 complete (TIMEOUT: 15min)
```

### C4.2: Finding Aggregation

```
Task(mais_technical_excellence, "READ reports/legion-*.md. WRITE review.md EXACT format:

## [OK] Correcto
- List of compliant elements

## [WARN] Mejoras no bloqueantes
- List of non-blocking suggestions

## [BLOCK] Blockers
- [B1] Responsible: <agent> | <description>
- [B2] Responsible: <agent> | <description>

IF NONE: '## [BLOCK] Blockers _ninguno_'")
```

---

## C5: Blocker Resolution Loop

### C5.1: Loop Configuration

```
MAX_ITERATIONS = 5
STAGNATION_THRESHOLD = 3
iteration = 0
stagnation_count = 0
last_error_signature = null

WHILE review.md contains blockers UNDER [BLOCK]:
  iteration++
  PRINT "=== BLOCKER ITERATION {iteration}/5 ==="

  IF iteration > MAX_ITERATIONS: ERROR COUNCIL-MAX-ITERATIONS
```

### C5.2: Stagnation & Strategy

```
  # Stagnation detection
  error_signature = SHA256(all blockers)
  IF error_signature == last_error_signature: stagnation_count++
  ELSE: stagnation_count = 0; last_error_signature = error_signature
  IF stagnation_count >= STAGNATION_THRESHOLD: ERROR COUNCIL-STAGNATION-DETECTED

  # Strategy selection
  IF iteration == 1: strategy = RETRY
  ELIF iteration == 2: strategy = SIMPLIFY
  ELSE: strategy = ESCALATE
```

### C5.3: Strategy Execution

```
  CASE strategy:
    WHEN RETRY:
      FOR EACH blocker: LAUNCH Task(agent, "RESOLVE [B{N}]: {desc}. READ plan.md.")

    WHEN SIMPLIFY:
      FOR EACH blocker WHERE severity != CRITICAL:
        MARK deferred; ADD to plan.md risks
      IF remaining == 0: BREAK

    WHEN ESCALATE:
      Task(mais_technical_excellence, "DECIDE: MANUAL_INTERVENTION / ACCEPT_DEBT / ALTERNATIVE. WRITE reports/escalation-decision.md")
      READ decision
      IF "MANUAL_INTERVENTION": ERROR COUNCIL-ESCALATE-REQUIRED
      ELSE: APPLY decision

  # Re-review
  GOTO C4.1
END WHILE
```

---

## C6: Finalization & Memory

### C6.1: DoD Verification (Programmatic)

```
EXECUTE: node .claude/core/scripts/script_council/dod-verify.js \
  --council-id {council_id} \
  --state-path council_state.json \
  --plan-path plan.md \
  --review-path review.md

IF passed == false: ERROR COUNCIL-DOD-FAILED {missing}
```

### C6.2: State Finalization

```
ATOMIC_UPDATE council_state.json:
{
  status: "completed", phase: "done", completed_at: "NOW",
  final_metrics: { total_rounds, blockers_resolved, iterations, duration_seconds }
}
```

### C6.3: Memory & Artifacts

```
EXECUTE: node .claude/core/scripts/operativa/memory-bank-writer.js \
  "mais_council" "council/{council_id}" \
  "status:completed,rounds:{rounds},blockers:{count},agents:5+legion,stack:{stack}" \
  ".claude/Framework/commands/mais_council/{council_id}/" \
  "Council completed: {topic}"

WRITE summary.md { topic, duration, rounds, agents, stack, decisions, outputs, blockers_resolved, artifacts }
WRITE artifacts.json { council_id, discussion, plan, summary, outputs: [frontend/,backend/,tests/,security/], reports: [qa-report.md,security-report.md,review.md,legion-*.md], snapshots, state, artifacts }
```

---

## Error Handling Reference

| Code | Severity | Description | Action |
|------|----------|-------------|--------|
| COUNCIL-PREFLIGHT-FAILED | CRITICAL | C0 validation failed | STOP, report errors |
| COUNCIL-PLAN-INCOMPLETE | HIGH | Plan missing sections | Retry with enhanced prompt |
| COUNCIL-SCOPE-OVERLAP | HIGH | Agent file conflicts | STOP, re-scope plan |
| COUNCIL-STAGNATION-DETECTED | CRITICAL | 3 iters no progress | ESCALATE or abort |
| COUNCIL-MAX-ITERATIONS | HIGH | 5 blocker iters reached | ESCALATE required |
| COUNCIL-ESCALATE-REQUIRED | CRITICAL | Manual intervention needed | STOP for human input |
| COUNCIL-DOD-FAILED | HIGH | DoD verification failed | Fix missing items |
| COUNCIL-TIMEOUT | MEDIUM | Agent timeout | Retry or continue |
| COUNCIL-INSTALL-FAILED | CRITICAL | Dependencies install failed | Debug + retry or ESCALATE |
| COUNCIL-BUILD-FAILED | CRITICAL | Project build failed | Fix build errors |
| COUNCIL-TESTS-FAILED | HIGH | Tests failing | Fix tests or document waiver |
| COUNCIL-NOT-EXECUTABLE | CRITICAL | Cannot detect/run commands | Manual setup required |
| COUNCIL-DELIVERY-BLOCKED | CRITICAL | Build/Test verification incomplete | Complete C3.4 before delivery |

### Recovery Patterns

**Pattern 1: RETRY** (iteration 1) - Direct fix, no scope changes, full C4 re-run
**Pattern 2: SIMPLIFY** (iteration 2) - Defer non-critical to risks, continue if =0
**Pattern 3: ESCALATE** (iteration 3+) - Technical excellence decides: MANUAL/ACCEPT_DEBT/ALTERNATIVE

### Timeout Configuration

```
AGENT_TIMEOUT: 30min (specialist)
LEGION_TIMEOUT: 10min (legion)
ROUND_TIMEOUT: 15min (total)
COUNCIL_TIMEOUT: 4hr (total)
```

---

## Definition of Done

Council completed ONLY when architect verifies and marks [X] all items.

### Debate
- [ ] Minimum 3 rounds with all agents participation
- [ ] Each agent responded to at least one other agent
- [ ] All risks have response or mitigation

### Plan
- [ ] plan.md contains 4 mandatory sections
- [ ] Each task has: responsible, files, dependencies, DoD
- [ ] CleanCode rules applied and referenced
- [ ] User has seen plan explicitly

### Implementation
- [ ] All files in plan exist and not empty
- [ ] No agent touched files outside scope
- [ ] No unused imports, variables, functions
- [ ] No TODO, FIXME, console.log, commented code
- [ ] Nomenclature consistent with stack

### Quality
- [ ] qa-report.md covers all DoD criteria
- [ ] Tests execute without errors
- [ ] All edge cases have corresponding test

### CRITICAL: Build & Test Verification (BLOCKING)
- [ ] Dependencies INSTALLED: {install_cmd} executed successfully (evidence: lock file or output)
- [ ] Project BUILDS: {build_cmd} exit_code=0 (evidence: build output)
- [ ] Project RUNS: Smoke test passed OR manual waiver documented
- [ ] Tests PASS: {test_cmd} exit_code=0 OR no tests + risk documented
- [ ] build-evidence.json created with all 4 phases documented

**IF ANY unchecked: CANNOT mark status="completed" - ERROR COUNCIL-DELIVERY-BLOCKED**

### Security
- [ ] security-report.md covers identified vectors
- [ ] No HIGH or CRITICAL findings unresolved
- [ ] Inputs sanitized, outputs escaped, secrets out of code

### Review
- [ ] [BLOCK] section contains exactly `_ninguno_`
- [ ] All legion findings evaluated (valid/false positive)
- [ ] If blockers in first iteration: second round completed

### Deliverables Present
- [ ] discussion.md, plan.md, qa-report.md, security-report.md, review.md

---

## Outputs

```
STATE:       council_state.json
DISCUSSION:  discussion.md
PLAN:        plan.md
CODE:        outputs/{frontend/,backend/,tests/,security/}
REPORTS:     reports/{qa-report.md,security-report.md,review.md,legion-*.md}
SNAPSHOTS:   snapshots/round-*.json
SUMMARY:     summary.md
ARTIFACTS:   artifacts.json
```

[DONE] Print summary with all outputs
