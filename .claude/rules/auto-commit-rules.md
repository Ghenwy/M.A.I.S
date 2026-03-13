---
description: Auto-commit rules for committing after verified changes (multi-file edits, feature completion, bug fixes, refactors), pre-commit gates (validation, evidence), no push by default, no broken state commits
id: RULE-ALL-003
domain: all
tier: all
enforcement: behavioral
last_verified: "2026-03-13"
---
# Auto-Commit Rules -- MAIS+ v10.3.2
## Principle
Commit locally after every verified change set. Never accumulate untracked work.

## Trigger Conditions

A commit MUST be created when ANY of the following occur:

1. **Multi-file edits**: 2+ files modified in a coherent change (e.g., CLAUDE.md updates, rule extractions, config sync)
2. **Feature completion**: new feature, command, skill, or agent fully implemented
3. **Bug fix applied**: fix verified and functional
4. **Refactor completed**: code restructured with validation passing
5. **Documentation batch**: multiple docs/README/CLAUDE.md updated together
6. **Script corrections**: cascade/config/validator fixes applied and validated
7. **Audit/review cycle**: audit findings remediated and verification passed

## Pre-Commit Gate (MANDATORY)

- **VERIFY**: changes are valid (no syntax errors, no broken paths).
- **EVIDENCE**: run relevant validation (tests, linters, validators).
- **CONFIRM**: all modified files functional and quality-checked.
- **IF FAILS**: fix first, re-verify, then commit. Do NOT commit broken state.

## Commit Behavior

- **Default action**: `git commit` only (local). NO push unless explicitly requested.
- **Message format**: follow repository commit style (conventional commits preferred)
- **Scope**: include all related files in one atomic commit. Do not split coherent changes.
- **Granularity**: one logical change per commit. Do not batch unrelated changes.

## What NOT to Commit

- Partial/broken changes without verification
- Files with known errors or failing validation
- Temporary debug artifacts (these belong in `.claude/Framework/temp/`)
- Secrets or credentials (`.env`, `settings.local.json`)

---
*MAIS+ Framework v10.3.2 | Auto-Commit Rules | Verified: 2026-03-05*