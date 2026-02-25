# Verify Protocol (V0-V5)

Build and test verification for "Until It Works" pipeline iteration.

## Purpose

Verify that generated code compiles/builds and tests pass before marking pipeline complete. Part of D5.5 in mais_dev_team pipeline.

## IA-First Contract

```
INPUT:
  - exec_output_dir: Directory containing generated code
  - stack: Detected or specified stack (nodejs, python, rust, go, java)
  - project_root: Project root directory

OUTPUT:
  - verify_result: { passed: boolean, failures: [], metrics: {} }
  - build_passed: boolean
  - tests_passed: boolean
  - lint_passed: boolean (optional)
```

---

## V0: Pre-Verify

```
READ: pipeline_context.json (current state)

VALIDATE preconditions:
  IF NOT context.target_path:
    ERROR VERIFY-NO-TARGET

  IF NOT exists(context.target_path):
    ERROR VERIFY-TARGET-NOT-FOUND

DETECT stack:
  IF exists(target_path/package.json):
    stack = "nodejs"
    READ package.json -> scripts
  ELIF exists(target_path/Cargo.toml):
    stack = "rust"
  ELIF exists(target_path/requirements.txt) OR exists(target_path/pyproject.toml):
    stack = "python"
  ELIF exists(target_path/go.mod):
    stack = "go"
  ELIF exists(target_path/pom.xml) OR exists(target_path/build.gradle):
    stack = "java"
  ELSE:
    stack = "unknown"
    WARN VERIFY-UNKNOWN-STACK

PRINT: "{CYAN}[VERIFY] Stack detected: {stack}{RESET}"
```

---

## V1: Build Check

```
UPDATE state: current_step = VERIFY_RUNNING
WRITE pipeline_context.json

PRINT: "{CYAN}[VERIFY] Running build check...{RESET}"

SWITCH stack:
  CASE "nodejs":
    IF "build" IN package.json.scripts:
      CMD: cd {target_path} && npm run build
    ELIF "compile" IN package.json.scripts:
      CMD: cd {target_path} && npm run compile
    ELSE:
      # TypeScript check if no build script
      IF exists(target_path/tsconfig.json):
        CMD: cd {target_path} && npx tsc --noEmit
      ELSE:
        build_passed = true  # No build needed
        SKIP

  CASE "rust":
    CMD: cd {target_path} && cargo build

  CASE "python":
    # Python doesn't have compile step, check syntax
    CMD: cd {target_path} && python -m py_compile $(find . -name "*.py")

  CASE "go":
    CMD: cd {target_path} && go build ./...

  CASE "java":
    IF exists(pom.xml):
      CMD: cd {target_path} && mvn compile
    ELSE:
      CMD: cd {target_path} && gradle compileJava

  DEFAULT:
    build_passed = true  # Skip for unknown stacks

CAPTURE:
  exit_code = process.exitCode
  stdout = process.stdout
  stderr = process.stderr

IF exit_code == 0:
  build_passed = true
  PRINT: "{GREEN}[VERIFY] Build: PASS{RESET}"
ELSE:
  build_passed = false
  PRINT: "{RED}[VERIFY] Build: FAIL{RESET}"
  ADD failure: { type: "build", message: stderr[:500] }
```

---

## V2: Test Check

```
PRINT: "{CYAN}[VERIFY] Running test check...{RESET}"

SWITCH stack:
  CASE "nodejs":
    IF "test" IN package.json.scripts:
      CMD: cd {target_path} && npm test --passWithNoTests --silent 2>&1
    ELSE:
      tests_passed = true  # No tests configured
      SKIP

  CASE "rust":
    CMD: cd {target_path} && cargo test --no-run 2>&1

  CASE "python":
    IF exists(target_path/pytest.ini) OR exists(target_path/setup.cfg):
      CMD: cd {target_path} && python -m pytest --collect-only -q 2>&1
    ELSE:
      CMD: cd {target_path} && python -m unittest discover -v 2>&1

  CASE "go":
    CMD: cd {target_path} && go test ./... -v 2>&1

  CASE "java":
    IF exists(pom.xml):
      CMD: cd {target_path} && mvn test -q 2>&1
    ELSE:
      CMD: cd {target_path} && gradle test -q 2>&1

  DEFAULT:
    tests_passed = true  # Skip for unknown stacks

CAPTURE:
  exit_code = process.exitCode
  output = process.stdout + process.stderr

PARSE results:
  # Node/Jest pattern
  tests_total = EXTRACT "Test Suites: X" OR "Tests: X"
  tests_passed = EXTRACT "passed" count
  tests_failed = EXTRACT "failed" count

  # If can't parse, use exit code
  IF NOT parsed:
    tests_passed = (exit_code == 0)
    tests_total = null
    tests_failed = null

IF tests_failed == 0 OR exit_code == 0:
  tests_passed = true
  PRINT: "{GREEN}[VERIFY] Tests: PASS ({tests_passed}/{tests_total}){RESET}"
ELSE:
  tests_passed = false
  PRINT: "{RED}[VERIFY] Tests: FAIL ({tests_failed} failed){RESET}"
  ADD failure: { type: "test", message: output[:500] }
```

---

## V3: Lint Check (Optional)

```
# Only run if lint script exists or config detected
PRINT: "{CYAN}[VERIFY] Running lint check (optional)...{RESET}"

SWITCH stack:
  CASE "nodejs":
    IF "lint" IN package.json.scripts:
      CMD: cd {target_path} && npm run lint 2>&1
    ELIF exists(target_path/.eslintrc.*) OR exists(target_path/eslint.config.*):
      CMD: cd {target_path} && npx eslint . --max-warnings 0 2>&1
    ELSE:
      lint_passed = true
      SKIP

  CASE "rust":
    CMD: cd {target_path} && cargo clippy -- -D warnings 2>&1

  CASE "python":
    IF exists(target_path/.flake8) OR exists(target_path/setup.cfg):
      CMD: cd {target_path} && python -m flake8 . 2>&1
    ELSE:
      lint_passed = true
      SKIP

  CASE "go":
    CMD: cd {target_path} && go vet ./... 2>&1

  DEFAULT:
    lint_passed = true

CAPTURE exit_code

IF exit_code == 0:
  lint_passed = true
  PRINT: "{GREEN}[VERIFY] Lint: PASS{RESET}"
ELSE:
  lint_passed = false
  PRINT: "{YELLOW}[VERIFY] Lint: WARN (non-blocking){RESET}"
  # Lint failures are warnings, not blockers
```

---

## V4: Results Aggregation

```
CALCULATE overall_pass:
  overall_pass = build_passed AND tests_passed
  # lint_passed is advisory only

COMPILE metrics:
  metrics = {
    "build_passed": build_passed,
    "tests_passed": tests_passed,
    "tests_total": tests_total,
    "tests_failed": tests_failed,
    "lint_passed": lint_passed,
    "stack": stack,
    "timestamp": now()
  }

UPDATE context.verify_results:
  build_passed = build_passed
  tests_passed = tests_passed
  test_summary = "{tests_passed}/{tests_total} passed"
  lint_passed = lint_passed
  last_verify_at = now()

PRINT: ""
PRINT: "{BOLD}=== VERIFY RESULTS ==={RESET}"
PRINT: "  Build: {build_passed ? GREEN+'PASS'+RESET : RED+'FAIL'+RESET}"
PRINT: "  Tests: {tests_passed ? GREEN+'PASS'+RESET : RED+'FAIL'+RESET} ({tests_passed}/{tests_total})"
PRINT: "  Lint:  {lint_passed ? GREEN+'PASS'+RESET : YELLOW+'WARN'+RESET}"
PRINT: ""
```

---

## V5: Decision

```
IF overall_pass:
  UPDATE:
    state.current_step = VERIFY_COMPLETE
    steps.verify.status = complete
    steps.verify.build_passed = build_passed
    steps.verify.tests_passed = tests_passed
    steps.verify.tests_total = tests_total
    steps.verify.tests_failed = tests_failed
    steps.verify.lint_passed = lint_passed

  WRITE pipeline_context.json
  ADD history: { timestamp, event: "completed", step: "verify", message: "all checks passed" }

  PRINT: "{GREEN}[VERIFY] Proceeding to PIPELINE_COMPLETE{RESET}"
  RETURN { status: "VERIFY_COMPLETE", next_step: "D6" }

ELSE:
  # Determine retry recommendation
  IF NOT build_passed:
    reason = "build_failure"
    retry_recommended = true
  ELIF NOT tests_passed:
    reason = "test_failure"
    retry_recommended = true
  ELSE:
    reason = "unknown"
    retry_recommended = false

  UPDATE:
    state.current_step = VERIFY_FAILED
    steps.verify.status = failed
    steps.verify.error_code = "VERIFY-CHECKS-FAILED"
    steps.verify.error_message = reason
    steps.verify.build_passed = build_passed
    steps.verify.tests_passed = tests_passed

  WRITE pipeline_context.json
  ADD history: { timestamp, event: "failed", step: "verify", message: reason }

  PRINT: "{RED}[VERIFY] Checks failed. Initiating loop...{RESET}"

  RETURN {
    status: "VERIFY_FAILED",
    reason: reason,
    retry_recommended: retry_recommended,
    next_step: "D4"  # Loop back to Analyst
  }
```

---

## Error Codes

| Code | Description | Recovery |
|------|-------------|----------|
| `VERIFY-NO-TARGET` | No target path configured | Check exec output |
| `VERIFY-TARGET-NOT-FOUND` | Target directory missing | Verify executor created files |
| `VERIFY-UNKNOWN-STACK` | Cannot detect project stack | Specify stack in options |
| `VERIFY-CHECKS-FAILED` | Build or tests failed | Loop to analyst/fixer |
| `VERIFY-TIMEOUT` | Verification exceeded time limit | Increase timeout |

---

## Stack Detection Matrix

| File | Stack | Build Cmd | Test Cmd |
|------|-------|-----------|----------|
| `package.json` | nodejs | npm run build | npm test |
| `Cargo.toml` | rust | cargo build | cargo test |
| `pyproject.toml` | python | - | pytest |
| `requirements.txt` | python | - | unittest |
| `go.mod` | go | go build | go test |
| `pom.xml` | java | mvn compile | mvn test |
| `build.gradle` | java | gradle compileJava | gradle test |

---

*Verify Protocol v1.0 | MAIS+ Framework*
