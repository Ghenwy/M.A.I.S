---
description: Development basics for CleanCode gates (CCN <=15, function <=125 LOC, module <=650 LOC, nesting <=5), architecture patterns (Hexagonal/ATDD/Clean), error handling (typed errors, no silent catch), and file/path rules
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

## Architecture
- Ports and adapters: domain logic isolated from infrastructure.
- Dependency injection via function params or constructors. No singleton abuse.
- Fail fast: validate config at startup; raise clear errors early (GEN-CONFIG-001).
- MANDATORY patterns for developments and implementations (choose one via chain-of-thought):
  - Hexagonal Architecture: ports + adapters, domain isolation, testable boundaries.
  - ATDD (Acceptance Test-Driven): acceptance criteria first, tests before code, red-green-refactor.
  - Clean Architecture: layers, dependency inversion, use-case driven.
- If user does not specify: evaluate project context via chain-of-thought and select the best fit.
- Trivial tasks (scripts, configs, single-file edits): architecture pattern not required.

## Error Handling
- Use typed/custom error classes per domain.
- No silent catch: catch(e){} or except: pass are FORBIDDEN (GEN-ERRORS-001).
- Log structured (correlation-id + cause) before re-raise or mapping.

## File and Path Rules
- Search before create: verify no existing file satisfies the need.
- Single evolution line: no *-original, *-fixed, *-refactored duplicates.
- Portable paths: no .. traversal. Use relative paths from project_root.
- Temp files: .claude/Framework/temp/ only. Never in project root.

## Encoding
- Source files: UTF-8. Operational output and rules: ASCII 7-bit.
- No BOM, no smart quotes, no invisible characters in frontmatter or metadata.

## Agent File Token Budgets (source: decision-matrix.md + agent-eval-lib.js TOKEN_BUDGETS)
- Aplica SOLO a ficheros .md de agentes, NO a modulos de codigo.
- challenger: 1300-1500 tokens | master: 1100-1350 | diamond: 1100-1300 | emerald: 950-1100
- Estimacion: estimated_tokens = Math.round(file_content.length / 4)
- Soft warn: +-10% del rango. Hard block: fuera de TOKEN_HARD_BLOCK por tier.
- Gate: agent-eval-autopilot.js penaliza SC si tokens fuera de rango; bloquea si hard-block.
- Verificar antes de commit: node -e "const fs=require('fs'); const t=fs.readFileSync('.claude/agents/<agent>.md','utf8'); console.log(Math.round(t.length/4)+' tokens');"
- El limite 650 LOC (arriba) aplica EXCLUSIVAMENTE a ficheros de codigo fuente (.js/.ts/.py).

---
*MAIS+ Framework v10.3.2 | Develop Basics Rules | Verified: 2026-03-05*