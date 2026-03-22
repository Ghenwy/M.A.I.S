# CleanCode Modes

## Modes

| Mode | Use when | Default scope | Default stance |
|------|----------|---------------|----------------|
| `preflight` | Before editing or planning a refactor | changed files or intended target | prefer WARN/ESCALATE over fake PASS |
| `diff` | Before marking implementation complete | changed files only | BLOCK on critical/high |
| `full` | Audit or module cleanup | full target directory | BLOCK on critical/high, WARN on medium/low |
| `approval` | Review / sign-off / reviewer decision | diff or target under review | strictest mode, ESCALATE if mandatory gaps exist |

## Decision Policy

### PASS

- No critical or high violations.
- No coverage gap that invalidates the current decision.

### WARN

- Only medium or low findings remain.
- Or there are non-blocking coverage gaps and the task is still in analysis/planning.

### BLOCK

- Any critical violation exists.
- Any high violation exists in `diff`, `full`, or `approval`.
- The change would be declared done or approved despite explicit high-severity findings.

### ESCALATE

- The selected profile family is not actually supported by the helper.
- The task needs cross-file architecture work, ADR-level decisions, or policy exceptions.
- The report includes mandatory checks that are declared in YAML but not evaluable by the current runtime for an `approval` decision.

## Suggested Command by Mode

```bash
node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js --mode preflight --files <csv>
node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js --mode diff --files <csv>
node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js --mode full --target <dir>
node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js --mode approval --files <csv>
```
