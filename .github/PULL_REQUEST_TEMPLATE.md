## Summary

<!-- Describe what this PR does and why -->

## Type of Change

- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature (non-breaking change that adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Refactor (code change that neither fixes a bug nor adds a feature)
- [ ] Documentation update

## Related Issues

<!-- Closes #N or Relates to #N -->

## MAIS+ Quality Checklist

### Code Quality
- [ ] CCN <= 15 per function (cyclomatic complexity)
- [ ] Module LOC within limits (general: 650, per function: 125)
- [ ] No silent catch blocks (GEN-ERRORS-001)
- [ ] Pure functions where possible -- same input, same output

### Security (SEC-*)
- [ ] No hardcoded secrets, tokens, or credentials
- [ ] SEC-TOKEN-001: No token values in logs or output
- [ ] Parameterized queries if DB involved
- [ ] Input validated at system boundaries only

### Testing (QA Gates)
- [ ] Tests added/updated for new behavior
- [ ] No trivial assertions (TST-TRIV-001)
- [ ] No flaky tests (TST-FLK-001)
- [ ] Coverage: min 40% lines, 25% branches

### Documentation
- [ ] Code comments explain WHY, not WHAT
- [ ] CHANGELOG updated if user-facing change
- [ ] API contracts updated if interface changed

## Evidence

<!-- Paste command + cwd + output (5-20 lines) or log path -->
```bash
# Command run to verify:

```

## Notes for Reviewer

<!-- Anything the reviewer should pay attention to -->
