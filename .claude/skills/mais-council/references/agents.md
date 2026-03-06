# mais-council — Agent Domain Mapping

Used by Phase 3 to determine which agent handles each plan domain.

## Domain → Agent Assignment

| Domain | Agent | Tier | Model |
|--------|-------|------|-------|
| Frontend / UI | `mais_front_one` | Diamond | sonnet |
| Backend / APIs | `mais_back_one` | Diamond | sonnet |
| QA / Testing | `mais_qa_one` | Diamond | sonnet |
| Security audit | `mais_sec_one` | Diamond | sonnet |
| Tech architecture | `mais_tech_one` | Diamond | sonnet |
| Final validation | `mais_cto` | Challenger | opus |

## Debate Masters (Phase 1)

| Role | Agent | Writes |
|------|-------|--------|
| Frontend perspective | `mais_front_master` | ## Frontend Position |
| Backend perspective | `mais_back_master` | ## Backend Position |
| Tech excellence | `mais_tech_excell` | ## Tech Excellence Position |
| Synthesis + validation | `mais_cto` | [CONSENSO] / [DIVERGENCIA] / [DECISION] |

## Test Runner Selection (Phase 3 loop)

| Stack detected | Test command |
|----------------|-------------|
| React / Next.js | `npx playwright test` + `npm test` |
| Node.js API | `npm test` |
| Python | `pytest` |
| General | smoke test: start app + verify main route responds |

---

*mais-council v1.0 - references/agents.md*
