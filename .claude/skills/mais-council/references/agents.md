# mais-council — Agent Domain Mapping

Used by Phase 3 to determine which agent handles each plan domain.

## Domain → Agent Assignment

| Domain | Agent |
|--------|-------|
| Frontend / UI | `mais_frontend` |
| Styles / design tokens | `mais_styles` |
| Backend / APIs / database | `mais_backend` |
| QA / Testing | `mais_qa` |
| Security | `mais_security` |
| Refactor / code quality | `mais_tech_quality` |
| Docs / CI / deployment | `mais_ops_docs` |
| Read-only review of the result | `mais_reviewer` |

## Position Papers (Phase 1)

| Perspective | Agent | Returns |
|-------------|-------|---------|
| Frontend | `mais_frontend` | ## Frontend Position |
| Backend | `mais_backend` | ## Backend Position |
| Technical quality | `mais_tech_quality` | ## Tech Quality Position |

Synthesis, plan and summary are written by the main conversation.

## Test Runner Selection (Phase 3 loop)

| Stack detected | Test command |
|----------------|-------------|
| React / Next.js | `npx playwright test` + `npm test` |
| Node.js API | `npm test` |
| Python | `pytest` |
| General | smoke test: start app + verify main route responds |
