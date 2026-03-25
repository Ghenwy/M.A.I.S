# CLAUDE.md -- MaisRag v0.1.0

Node.js 18+ / TypeScript 5.x strict / YAML / Zod agentic RAG system.

---

## Commands

```bash
npm run typecheck      # tsc --noEmit (zero errors required)
npm run build          # tsc (emit to dist/)
npm run lint           # eslint src/ tests/ --ext .ts
npm run test:run       # Vitest single run
npm run test:coverage  # Coverage: lines 40%, branches 25%
```

---

## Architecture

**Pattern**: Hexagonal (ports + adapters, domain isolation).
**PRINCIPIO RECTOR**: Agents own ALL content/comprehension decisions. Scripts do ONLY mechanical I/O.

| Layer | Path | Role |
|-------|------|------|
| domain | `src/domain/` | Schemas (Zod), models, business rules -- zero infra imports |
| ports | `src/ports/` | 5 inbound + 7 outbound interfaces |
| adapters | `src/adapters/` | Concrete implementations (Sprint 3+) |
| services | `src/services/` | Generation, Retrieval, Health (Sprint 3+) |
| scripts | `.claude/skills/*/scripts/` | 11 mechanical .js scripts (Sprint 2) |

---

## YAML Hierarchy (max 3 levels)

| Level | File | Scope |
|-------|------|-------|
| 0 | `MaisRag_*/_index.yaml` | Root -- federates all domains |
| 1 | `<domain>/_index.yaml` | Domain overview |
| 2 | `<domain>/<subdir>/_index.yaml` | Subdir detail |
| 3 | `<domain>/<subdir>/<leaf>/_index.yaml` | File + line + sections |

---

## Agents (Sprint 3)

5 Emerald haiku agents in `.claude/agents/`: mais_rag_analyst, mais_rag_verifier, mais_rag_updater, mais_rag_explorer, mais_rag_validator.

---

## Skills (Sprint 3+)

| Skill | Phases |
|-------|--------|
| mais-rag-gen | F0-F4: Survey -> Analyst -> Build YAML -> Verify -> Register |
| mais-rag-use | F0-F4: Staleness -> Router -> Navigate -> Validate -> Deliver |
| mais-rag-health | L1-L3: Detect -> Heal -> Report |

---

## Path Aliases

`@domain/*` -> `src/domain/*` | `@ports/*` -> `src/ports/*` | `@adapters/*` -> `src/adapters/*` | `@services/*` -> `src/services/*`

---
*MaisRag v0.1.0 | Sprint 1 Foundation | Verified: 2026-03-25*
