# MEMORY.md - mais_qa_one

## Project: MAIS+

### Test Harness Pattern (runner.js compatible)
- Use `[PASS]` / `[FAIL]` prefix in console output -- runner.js parseTestOutput matches these tokens.
- `process.exit(1)` on failure, `process.exit(0)` on success -- runner.js uses exit code.
- Summary block must print `Passed: N` and `Failed: N` and `Total: N` for parseTestOutput to count.

### Module Cache Invalidation for getToken tests
- `delete require.cache[modulePath]` before re-require when testing env-var-sensitive modules.
- Always restore `process.env.GITHUB_TOKEN` and re-delete cache after the test.

### github-actions.js CLI runs from runner.js working directory
- runner.js runs tests with cwd = runner dir, not project root.
- github-actions.js tries to read `.git/config` relative to cwd -- expect harmless warnings in CI.
- These warnings do NOT fail tests; the token command still outputs `[OK]` or `[FAIL]`.

### LOC limits for github modules (verified 2026-03-06)
- github-client.js: 265 non-blank lines (larger due to redirect + pagination logic)
- github-workflows/issues/prs/milestones/branches.js: 200 non-blank lines each
- github-actions.js (slim router): 550 total lines

### Suite #34 registration pattern
- Key: `githubActions`, name: `'GitHub Actions (Phase 1)'`, path: `'github/github-actions.test.js'`
- runner.js TEST_SUITES object -- insert after `maisStart` entry before closing `};`
- Version bump: v2.16 -> v2.17, update `@version`, `Version: X.Y.Z |` line, and suite count comment.

### WebOS E2E Playwright patterns (GitHub panel)
- Use `aria-controls` attribute selectors instead of `hasText` for sub-tabs: `hasText: 'CI'` matches substring "CI" inside "Velocity" causing strict mode violation.
  - Correct: `.sub-tab[aria-controls="gh-panel-ci"]`
  - Wrong: `.sub-tab, { hasText: 'CI' }` -- fails when another tab contains "CI" as substring.
- Memory tab uses `.panel-stack` + `MemoryExplorer` component. No `[role="tabpanel"]` attribute. Assert via `.dashboard-content > *` count.
- All GET /api/github/* return 200 or 200 with `{ok:false}` -- never 503 in practice (server normalizes to 200).
- page.route() mocking works cleanly for GitHub endpoints -- use for no-token state tests.
- BDD AAA pattern enforced: each test has Arrange / Act / Assert comments.
