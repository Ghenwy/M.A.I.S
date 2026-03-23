---
description: Development basics for CleanCode gates (CCN <=15, function <=125 LOC, module <=650 LOC, nesting <=5), deterministic architecture/method selection (Spec-Driven, TDD, ATDD, Hexagonal, Clean), error handling, and file/path rules
---
# Develop Basics Rules -- MAIS+ v10.3.2

## CleanCode Gates (source: general.yaml)
- CCN per function: <= 15 (cyclomatic complexity).
- Function size: <= 125 LOC (non-blank lines).
- Module size: <= 650 LOC (non-blank lines).
- Nesting depth: <= 5 levels.
- FAIL if any gate breached. Reference: .claude/core/cleanCode/general.yaml

## Code Principles
- Pure functions where possible: same input -> same output, no hidden side effects.
- Composition over inheritance. Interfaces small. Delegation explicit.
- Immutability by default: new instances, readonly/final, no shared mutable state.
- Single responsibility: 1 function = 1 responsibility.
- One Action Per Line (Vertical Code): NEVER pack multiple logical steps, chained method calls, or nested executions into a single line. Assign outputs to explicitly named intermediate variables before passing them to the next function.

## Architecture and Method
- Ports and adapters: domain logic isolated from infrastructure.
- Dependency injection via function params or constructors. No singleton abuse.
- Fail fast: validate config at startup; raise clear errors early (GEN-CONFIG-001).
- Trivial tasks (scripts, configs, single-file edits): no formal architecture pattern required.
- Non-trivial work: Spec-Driven Development first. Define expected behavior and constraints before implementation.
- Architecture selection:
  - Default: Hexagonal Architecture (ports + adapters, domain isolation, testable boundaries).
  - Escalate to Clean Architecture only if ANY ADR-004 trigger applies: 5+ orchestrated use cases, explicit cross-cutting adapter layer needed, 10+ entities with complex rules, or aggregation/composition root.
- Development methodology selection:
  - TDD: logic, deterministic bugfixes, modules, services, business rules.
  - ATDD: features, user flows, acceptance, integration-visible behavior.
  - Mixed work: ATDD outside, TDD inside.
  - User-specified methodology overrides the default selection.
- If the choice is non-obvious, record a one-line decision note or lightweight ADR.

## Error Handling
- Use typed/custom error classes per domain.
- No silent catch: catch(e){} or except: pass are FORBIDDEN (GEN-ERRORS-001).
- Log structured (correlation-id + cause) before re-raise or mapping.

## Observability & Logging
- Console Pollution: `console.log` and `console.error` MUST ONLY be used to output functional JSON payloads for inter-process communication.
- Diagnostic Tracing: For human-readable logs (`[INFO]`, `[OK]`, `[ERROR]`), you MUST import and use `const logger = require('path/to/utils/logger')` so traces are routed to `.claude/logs/mais-execution.log` in NDJSON format. Never pollute `stdout` with plain text.

## File and Path Rules
- Search before create: verify no existing file satisfies the need.
- Single evolution line: no *-original, *-fixed, *-refactored duplicates.
- Portable paths: no .. traversal. Use relative paths from project_root.
- Temp files: .claude/Framework/temp/ only. Never in project root.

## Encoding
- Source files: UTF-8. Operational output and rules: ASCII 7-bit.
- No BOM, no smart quotes, no invisible characters in frontmatter or metadata.

## Agent File Token Budgets (source: decision-matrix.md + agent-eval-lib.js TOKEN_BUDGETS)
- Applies ONLY to agent .md files, NOT to code modules.
- challenger: 1300-1500 tokens | master: 1100-1350 | diamond: 1100-1300 | emerald: 950-1100
- Estimate: estimated_tokens = Math.round(file_content.length / 4)
- Soft warn: +-10% of range. Hard block: outside TOKEN_HARD_BLOCK by tier.
- Gate: agent-eval-autopilot.js penalizes SC if tokens are out of range; blocks on hard-block.
- Verify before commit: node -e "const fs=require('fs'); const t=fs.readFileSync('.claude/agents/<agent>.md','utf8'); console.log(Math.round(t.length/4)+' tokens');"
- The 650 LOC limit above applies ONLY to source-code files (.js/.ts/.py).

---
*MAIS+ Framework v10.3.2 | Develop Basics Rules | Verified: 2026-03-05*
