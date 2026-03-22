# AGENTS - MAIS+ Framework v10.3.2

Specialist agents with F0-F8 protocol: Precondition | Discovery | Domain | Decision | Fix

---

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | THIS FILE |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Agents (35) -- v2.1.1 Hierarchy

**Breakdown**: 1 Challenger | 7 Masters | 12 Diamonds | 14 Emeralds + 1 Cross-Domain (mais_qa_back_reviewer)

**Index**: `.claude/core/index/agents.json` -- Machine-readable, tier-aware, v3.0.0

**Infrastructure**: `.claude/agents/shared/` | `.claude/agents/tiers/` | `.claude/agents/domains/`

**Escalation**: `.claude/agents/escalation-matrix.json` (56 entries, 8 domains)

### Tier Structure

| Tier | Count | Model | Agents |
|------|-------|-------|--------|
| Challenger | 1 | opus | mais_cto (Vicente) |
| Master | 7 | opus | mais_front_master / mais_back_master / mais_qa_master / mais_security_master / mais_ops_docs_master / mais_styles_master / mais_tech_excell |
| Diamond | 12 | sonnet | mais_front_one/two / mais_back_one/two / mais_qa_one/two / mais_sec_one/two / mais_ops_docs_one / mais_styles_one / mais_tech_one / mais_researcher |
| Emerald | 14 | haiku | mais_front_worker_one/two/three / mais_back_worker_one/two/three / mais_qa_worker_one/two/three / mais_sec_worker_one/two / mais_ops_docs_worker_one / mais_styles_worker_one / mais_tech_worker_one |

### Domain Map (8 domains)

| Domain | Master | Diamonds | Emeralds |
|--------|--------|----------|---------|
| front | mais_front_master | front_one, front_two | front_worker_one/two/three |
| back | mais_back_master | back_one, back_two | back_worker_one/two/three |
| qa | mais_qa_master | qa_one, qa_two | qa_worker_one/two/three |
| security | mais_security_master | sec_one, sec_two | sec_worker_one/two |
| ops_docs | mais_ops_docs_master | ops_docs_one | ops_docs_worker_one |
| styles | mais_styles_master | styles_one | styles_worker_one |
| tech_excell | mais_tech_excell | tech_one | tech_worker_one |
| research | mais_cto (direct) | mais_researcher | (none) |

---

## F0-F8 Protocol

| Phase | Purpose |
|-------|---------|
| F0 | Precondition - Validate inputs |
| F1 | Discovery - Gather context |
| F2-F6 | Domain - Execute work |
| F7 | Decision Gate - Evaluate |
| F8 | Fix Plan - Remediate |

---

## Invocation

Via Agent tool with `subagent_type` parameter. Prefer tier-appropriate model.

---
## Diamond Pair Distinction

- `_one` = Implementation Diamond: features, APIs, complex implementation, Emerald orchestration
- `_two` = Validation Diamond: peer review, contracts, specialized stack supervision
- Escalation bugs fixed (v2.1.1): escalation-matrix qa->security + tech_excell->research routing corrected
- Children ownership: _one owns first Emerald group, _two owns remainder

---
*MAIS+ Framework v10.3.2 | Agents Module | v2.1.1 Hierarchy*
