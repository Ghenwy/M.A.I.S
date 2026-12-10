---
description: Documentation rules for language selection, ASCII 7-bit operational output, code comments (WHY not WHAT), ADRs, changelog, API contracts, and evidence requirements
---
# Documentation Rules -- MAIS+ v10.3.2

## Language and Encoding
- Use the dominant language of the target module or artifact. Do not mix languages inside one file unless required by the source material or interface.
- ASCII 7-bit for rules and operational output.
- No emojis, no smart quotes, no BOM in any documentation file.

## Code Comments
- Comments explain WHY, not WHAT (the code shows what).
- Only comment where logic is not self-evident.
- No commented-out code in committed files. Use git history instead.

## Function Documentation
- Docstrings required if params or return value are not self-explanatory.
- Include: purpose, params (type + description), return (type + description), raises.
- No docstrings for trivial getters or one-line functions.

## Architectural Decisions
- Document significant decisions as ADRs (Architecture Decision Records).
- ADR location: .claude/Framework/docs/ or docs/adr/
- Include: context, decision, consequences, alternatives considered.

## Changelog
- CHANGELOG.md (repository root) is hand-written: Keep a Changelog format, one section per version.
- Git activity report (not versioned): node .claude/core/scripts/changelog/generate.js
- Commits follow Conventional Commits: feat/fix/chore/refactor/test/docs.
- Breaking changes: document in CHANGELOG with migration guide.

## API Contracts
- Explicit contracts for all public APIs: OpenAPI, JSON Schema, or typed interfaces.
- Contract changes: version bump + document consumers + migration path.
- Never break contract silently. See rules.md Contract Integrity.

## README Minimum Structure
- Project: purpose, quick start, environment variables, available scripts.
- Link to: CLAUDE.md, CHANGELOG, .claude/rules/rules.md

## Evidence Requirement
- Every claim in docs: attach command + output or verifiable path.
- No unverified statements. Declare ASSUMPTION[] with impact if unverifiable.

---
*MAIS+ Framework v10.3.2 | Documentation Rules | Verified: 2026-03-05*
