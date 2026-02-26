# MAIS+ Templates

Centralized template repository for MAIS+ Framework.

## Structure

| Directory | Purpose | Contents |
|-----------|---------|----------|
| `schemas/` | JSON schemas and templates | `specs/`, `plans/`, `progress/` |
| `executor/` | Executor templates (E10-E13) | Error codes, verify, self-healing, predictive |
| `pipeline/` | Pipeline templates | dev_team context, pipeline schemas |
| `commands/` | Per-command templates | `analyst/`, `fixer/` |
| `memory/` | Memory system templates | `agent/`, `framework/`, `mais/` |
| `shared/` | Shared patterns and utilities | TOON patterns, DoD, contracts, schemas |
| `errors/` | Error code definitions | Error codes catalog |
| `prompts/` | Generation + Operational prompts (2 domains) | `generation/` (webpages, components), `operational/` (MAIS-PROMPTS) |
| `hardening/` | Hardening schemas | Framework health schemas |
| `html/` | HTML templates and snippets | Analysis tools, usable snippets |
| `scope/` | Scope criteria templates | PoC through Enterprise |
| `plan-mode/` | Plan mode templates | Phase guards, prompt injection |

## Migration Info

- **Date**: 2026-02-25
- **From**: `.claude/core/templates/` + `.claude/templates/`
- **Files**: 494
- **References Updated**: 400+

## Usage

Templates are referenced by various MAIS+ components:
- Commands use shared patterns from `shared/`
- Executor uses templates from `executor/`
- Memory system uses templates from `memory/`
- Tests validate templates in their respective directories

## Path Migration

Old paths have been updated to new structure:
- `.claude/core/templates/specs/` → `.claude/templates/schemas/specs/`
- `.claude/core/templates/executor/` → `.claude/templates/executor/`
- `.claude/core/templates/shared/` → `.claude/templates/shared/`
- And so on...

See the migration plan for complete details.
