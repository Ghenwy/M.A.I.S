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
| scripts | `../.claude/skills/mais-rag/scripts/` | Mechanical scripts, plain Node ESM (no build step) |

---

## YAML Hierarchy (max 3 levels)

| Level | File | Scope |
|-------|------|-------|
| 0 | `MaisRag_*/_index.yaml` | Root -- federates all domains |
| 1 | `<domain>/_index.yaml` | Domain overview |
| 2 | `<domain>/<subdir>/_index.yaml` | Subdir detail |
| 3 | `<domain>/<subdir>/<leaf>/_index.yaml` | File + line + sections |

---

## Agent

One agent, `.claude/agents/mais_rag_analyst.md` (haiku): reads the files of a domain and returns the JSON `build.js` takes. Verification, lookup and health are scripts.

---

## Skills (Sprint 3+)

One skill, `.claude/skills/mais-rag/` (`/mais-rag gen|use|health`). Its `scripts/` are what runs:

| Mode | Scripts |
|------|---------|
| gen | `fs-scanner.js` -> analyst agents -> `build.js` (validates, writes YAML, registers) |
| use | `query.cjs` (same adapter as the MCP tool `mais_rag_query`) -> read the cited files |
| health | `health-scanner.js` (ORPHAN, STALE, LINE_DRIFT) -> re-analyse -> `build.js` |

`src/services/*` holds the same pipeline in TypeScript, exercised only by tests with mocked agents
(`ClaudeAgentAdapter` is not implemented). `scripts/schemas.js` mirrors `src/domain/schemas`;
`tests/unit/schemas/runtime-parity.test.ts` fails when they drift.

---

## Path Aliases

`@domain/*` -> `src/domain/*` | `@ports/*` -> `src/ports/*` | `@adapters/*` -> `src/adapters/*` | `@services/*` -> `src/services/*`

---
*MaisRag v0.1.0 | Sprint 1 Foundation | Verified: 2026-03-25*
