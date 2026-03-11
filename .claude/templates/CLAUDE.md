# TEMPLATES - MAIS+ Framework v10.3.2

Centralized template repository: schemas, executor, pipeline, prompts, shared patterns, error codes.

---

## Claude Cascade

| Component | Path | Content |
|-----------|------|---------|
| **SOT** | `.claude/CLAUDE.md` | Primary reference |
| Agents | `.claude/agents/CLAUDE.md` | 34 agents, F0-F8 |
| Commands | `.claude/commands/CLAUDE.md` | 14 commands |
| Core | `.claude/core/CLAUDE.md` | CleanCode, scripts |
| Framework | `.claude/Framework/CLAUDE.md` | Outputs, inventario |
| Memory | `.claude/Memory/CLAUDE.md` | Three-tier |
| Skills | `.claude/skills/CLAUDE.md` | 37 skills |
| **Templates** | THIS FILE | Schemas, prompts, shared |
| Rules | `.claude/rules/rules.md` | Base rules (CRITICAL) |

---

## Directory Structure

```
.claude/templates/
|-- schemas/        # JSON schemas (specs/, plans/, progress/)
|-- executor/       # Executor templates E10-E14
|-- pipeline/       # Pipeline state + dev_team reference
|-- commands/       # Per-command templates (analyst/, fixer/)
|-- memory/         # Memory system templates (agent/, framework/, mais/)
|-- shared/         # TOON patterns, DoD, contracts, schemas
|-- errors/         # Error codes catalog (ANALYST-*, EXEC-*, etc.)
|-- prompts/        # Generation + Operational prompts (2 domains, 187 prompts)
|-- hardening/      # Framework health schemas
|-- html/           # Analysis tools, usable snippets
|-- scope/          # PoC through Enterprise criteria
`-- plan-mode/      # Phase guards, prompt injection
```

---

## Prompts Library (187 prompts)

Two domains separated by purpose:

| Domain | Path | Prompts | Content |
|--------|------|---------|---------|
| Generation | `prompts/generation/` | 147 | HTML/CSS webpages + UI components |
| Operational | `prompts/operational/` | 40 | MAIS-PROMPTS: audits, security, orchestration, docs |

**Generation tiers**: basic (standalone) / advanced (10 patterns per vertical) / ultra (m1..m10, anti-triviality)

**Operational categories**: quality / architecture / security / ai-agents / documentation / design

**Indexes**: `prompts/README.md` (clickable catalog, 187 prompts) / `prompts/prompts-index.json` (machine-readable)

---

## Key Templates

| Template | Path | Used By |
|----------|------|---------|
| Error codes | `errors/errors.md` | All commands |
| Executor E10-E14 | `executor/` | mais_executor |
| Pipeline context | `pipeline/` | mais_dev_team |
| Shared configs | `shared/` | mais_dev_team |
| Acceptance criteria | `prompts/_standard.md` | Ultra prompts (12 files) |

---

## Migration History

| Date | From | Files |
|------|------|-------|
| 2026-02-25 | `.claude/core/templates/` | 494 |
| 2026-02-26 | `prompts/webpages/` reorganized | 184 prompts into generation/ + operational/ |

Full mapping: `PATH-MAPPINGS.json`

---
*MAIS+ Framework v10.3.2 | Templates Module*
