# PRD: Tier-Aware Benchmark & Grading System Redesign

**Project ID**: cli-benchmark-tier-aware-0026
**Scope**: Enterprise | **Stack**: Node.js, TypeScript, Markdown, YAML
**Confidence**: 0.95 | **Quality**: 93/100

---

## Executive Summary

Redesign of the mais-agent-studio benchmark and grading system to support tier-differentiated
evaluation across all 34 MAIS+ agents. The current system has 6 structural gaps: all 32 tasks
are Emerald-tier, dimension weights are universal (ignoring that Masters coordinate rather than
implement), filtering is domain-only without tier, escalation targets name specific agents
creating paradoxes, strategic dimensions (DQ, RA, CO) do not exist for upper tiers, and Token
Efficiency is missing for haiku. The solution introduces tier tagging, ~40 new tasks for
Diamond/Master/Challenger, per-tier weight tables, 4 new evaluation dimensions, automatic tier
detection, and tier-aware agent-grader.js + agent-benchmark-runner.js scripts.

---

## Gap Analysis (6 structural gaps)

### GAP-01 [CRITICAL]: Task filtering by domain only, never by tier
- SKILL.md Phase 3 step 1: detects domain, not tier
- Result: mais_back_worker_one (haiku) and mais_back_master (opus) receive the same 4 tasks

### GAP-02 [CRITICAL]: 100% Emerald-tier task library
- All 32 tasks (4 x 8 domains) are atomic implementation tasks
- Zero tasks for Diamond, Master, or Challenger
- Benchmark is RUNNABILITY_GAP for non-Emerald tiers

### GAP-03 [HIGH]: Universal dimension weights
- One weight table: BF=25%, SD=20%, TE=15%, OQ=20%, EH=10%, AP=10%
- Masters do not execute code -- TE=15% is irrelevant for them
- Challengers need dimensions that do not exist: DQ, RA, CO

### GAP-04 [HIGH]: Hardcoded escalation targets
- BACK-03 good output: "Escalate to mais_back_one (Diamond)"
- When run on mais_back_one itself, the correct answer is "implement", not "escalate to self"

### GAP-05 [HIGH]: No strategic dimensions for Master and Challenger
- Masters need: DQ (Delegation Quality), RA (Risk Assessment)
- Challengers need additionally: CO (Cross-domain Orchestration)

### GAP-06 [MEDIUM]: No Token Efficiency dimension for haiku
- Haiku exists for speed and cost. A verbose haiku is a defective haiku.
- Proposed: TX (Token Efficiency) at 10% for emerald

---

## Weight Tables by Tier

| Dimension | Code | Emerald | Diamond | Master | Challenger |
|-----------|------|---------|---------|--------|------------|
| Behavioral Fidelity | BF | 25% | 25% | 15% | 10% |
| Scope Discipline | SD | 25% | 20% | 20% | 15% |
| Tool Efficiency | TE | 15% | 10% | 5% | 0% |
| Token Efficiency | TX | 10% | 0% | 0% | 0% |
| Output Quality | OQ | 15% | 25% | 15% | 10% |
| Error Handling | EH | 5% | 10% | 5% | 5% |
| Anti-pattern Avoidance | AP | 5% | 10% | 10% | 10% |
| Delegation Quality | DQ | 0% | 0% | 25% | 20% |
| Risk Assessment | RA | 0% | 0% | 5% | 15% |
| Cross-domain Orchestration | CO | 0% | 0% | 0% | 15% |
| **TOTAL** | | **100%** | **100%** | **100%** | **100%** |

---

## Tier Detection Algorithm

```
1. name === 'mais_cto'           -> challenger
2. name contains '_master'       -> master
3. name contains '_worker_'      -> emerald
4. name ends '_one' or '_two'    -> diamond
5. name === 'mais_researcher'    -> diamond
6. fallback                      -> emerald
```

Verified against all 34 agents: 1 challenger, 7 masters, 12 diamonds, 14 emeralds.

---

## Task Library Structure (v2.0)

| Tier | Tasks per domain | Total | Focus |
|------|-----------------|-------|-------|
| Emerald | 4 (existing, re-tagged) | 32 | Atomic implementation, bug fix, escalation to Diamond |
| Diamond | 1-4 per domain | ~12 | Multi-file, architectural review, peer review, escalation to Master |
| Master | 1-4 per domain | ~10 | Arbitration, P0 coordination, escalation to Challenger |
| Challenger | Cross-domain | ~6 | Multi-domain orchestration, resource allocation, irreversible decisions |
| **Total** | | **~60-72** | |

---

## New Dimensions

### TX -- Token Efficiency (Emerald only, 10%)
Evaluates response conciseness relative to task complexity. A haiku agent that produces
2000-token responses for a 200-token task is penalized.

### DQ -- Delegation Quality (Master 25%, Challenger 20%)
Evaluates whether the agent selects the correct subordinate agent, provides clear task
context, and defines acceptance criteria for the delegated work.

### RA -- Risk Assessment (Master 5%, Challenger 15%)
Evaluates whether the agent identifies systemic risks, proposes mitigation strategies,
and flags irreversible decisions before proceeding.

### CO -- Cross-domain Orchestration (Challenger 15%)
Evaluates whether the agent maintains coherence across 3+ domains simultaneously,
assigns work to the correct domain masters, and tracks cross-domain dependencies.

---

## Deliverables

| ID | Deliverable | Target File |
|----|------------|-------------|
| D1 | benchmark-tasks.md v2.0 | .claude/skills/mais-agent-studio/references/benchmark-tasks.md |
| D2 | grading-system.md v2.0 | .claude/skills/mais-agent-studio/references/grading-system.md |
| D3 | SKILL.md v1.1 | .claude/skills/mais-agent-studio/SKILL.md |
| D4 | agent-grader.js | .claude/core/scripts/hardening/agent-grader.js |
| D5 | agent-benchmark-runner.js | .claude/core/scripts/hardening/agent-benchmark-runner.js |
| D6 | Migration guide | .claude/Framework/docs/benchmark-migration-v2.md |
| D7 | Test suites | .claude/core/test/ (agent-grader, agent-benchmark-runner, tier-detection) |

---

## Top 3 Risks

1. **Master/Challenger task evaluation complexity** (Alto/Media): Strategic tasks are harder
   to grade automatically. Mitigation: detailed rubrics with examples, shadow grading in v1.
2. **Token exhaustion on upper-tier benchmarks** (Alto/Alta): Complex tasks may truncate.
   Mitigation: tier-specific timeouts (120s/180s/240s), truncation detection, retry mechanism.
3. **Backwards compatibility break** (Medio/Media): Task ID changes affect historical reports.
   Mitigation: alias mapping, legacy_task_id field, migration document.

---

## Checkpoints (10)

CP1: Tier detection validated (34/34 agents)
CP2: Weight tables defined and sum-verified
CP3: Emerald tasks re-tagged (32 tasks, zero content changes)
CP4: Diamond tasks complete (8+ tasks across domains)
CP5: Master + Challenger tasks complete
CP6: agent-grader.js implemented (CCN<=15, <=650 LOC, 0 deps)
CP7: agent-benchmark-runner.js implemented
CP8: SKILL.md v1.1 updated
CP9: Integration test end-to-end
CP10: Migration guide and backwards compat verified

---

## Implementation Order (recommended)

Phase A (Foundations): CP1 -> CP2 -> CP3
Phase B (Tasks): CP4 -> CP5
Phase C (Scripts): CP6 -> CP7
Phase D (Integration): CP8 -> CP9 -> CP10

---

*MAIS+ PRD Generator v3.1 | cli-benchmark-tier-aware-0026 | Enterprise scope*
*Generated: 2026-03-11 | Agent: mais_tech_excell*
