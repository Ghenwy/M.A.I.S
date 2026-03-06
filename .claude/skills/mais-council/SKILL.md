---
name: mais-council
description: "Multi-agent council for MAIS+. Use this skill whenever a topic needs debate before implementation, or a complex feature benefits from multi-expert consensus before coding. Trigger on: invoca el concilio, council de agentes, debate antes de implementar, convoca el council, quiero que los agentes debatan, research colectivo, multi-agent debate, agent consensus, debatamos antes de codificar, necesitamos consenso técnico, que los agentes opinen."
---

# mais-council

Orchestrates a multi-agent council: three Masters debate in parallel via structured position papers → mais_cto synthesizes and stress-tests → produces an implementation plan → assigned Diamonds implement with a self-healing test loop. Use when collective intelligence reduces risk — complex features, architecture decisions, technology selection, or design choices that would otherwise rest on a single perspective.

---

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | `topic` — task, feature, or research question |
| **Outputs** | `discussion.md` · `plan.md` · `outputs/` · `summary.md` |
| **Quality Gates** | discussion.md has [CONSENSO]/[DIVERGENCIA]/[DECISION] · plan.md has observable DoD per agent · all tests pass · zero open TODO/FIXME/HACK |
| **Error Codes** | `MCA-NO-TOPIC` · `MCA-DEBATE-INCOMPLETE` · `MCA-PLAN-INVALID` · `MCA-IMPL-BLOCKED` |

**Output path**: `.claude/Framework/commands/mais_council/{council_id}/`

---

## Pre-Flight

Before dispatching agents:

1. Validate `topic` defined — raise `MCA-NO-TOPIC` if absent, request topic from user.
2. Generate `council_id = council-{topic-slug}-{YYYYMMDD-HHMM}`.
3. Create dir: `.claude/Framework/commands/mais_council/{council_id}/`.
4. Scope check: is topic single-domain? If purely frontend or purely backend, skip irrelevant Masters to reduce cost and sharpen focus.

---

## Phase 1 — Position Papers (Parallel)

Dispatch all three Masters simultaneously — parallel avoids anchoring bias where the first agent's framing dominates:

```
Task(mais_front_master, "TOPIC: {topic}.
  Reason step-by-step before writing:
  1. What is the core problem from a frontend/UX perspective?
  2. What component, state, or performance constraints apply?
  3. Proposed approach with key design choices.
  4. Top 3 risks in your domain and mitigations.
  5. Where do you see tension with backend or architecture?
  WRITE ## Frontend Position to {council_id}/discussion.md.")

Task(mais_back_master, "TOPIC: {topic}.
  Reason step-by-step before writing:
  1. What is the core problem from an API/data perspective?
  2. What data model, performance, or contract constraints apply?
  3. Proposed approach with key design choices.
  4. Top 3 risks in your domain and mitigations.
  5. Where do you see tension with frontend or architecture?
  WRITE ## Backend Position to {council_id}/discussion.md.")

Task(mais_tech_excell, "TOPIC: {topic}.
  Reason step-by-step before writing:
  1. What is the core problem from a technical quality perspective?
  2. What architecture patterns or tech debt risks apply?
  3. Proposed approach with key design choices.
  4. Top 3 risks: maintainability, scalability, testability.
  5. Where do you see tension between the other domains?
  WRITE ## Tech Excellence Position to {council_id}/discussion.md.")
```

Wait for all 3. Then synthesize:

```
Task(mais_cto, "READ {council_id}/discussion.md.
  Reason before writing:
  1. Build agreement matrix: every point all 3 share.
  2. Map conflicts: for each divergence, WHY did each agent choose differently?
  3. Evaluate each conflict against MAIS+ principles (clean arch, testability, DX).
  4. Commit: choose path with lowest integration risk + best long-term value.
  APPEND to discussion.md:
    ## [CONSENSO]    — shared facts, constraints, non-negotiables
    ## [DIVERGENCIA] — conflicts with trade-off analysis per option
    ## [DECISION]    — chosen path + explicit rationale + rejected alternatives")
```

Gate: `MCA-DEBATE-INCOMPLETE` if any section missing.

---

## Phase 2 — Challenger Validation + Plan

```
Task(mais_cto, "READ {council_id}/discussion.md.
  Stress-test [DECISION] before committing to a plan:
  1. What fails first if this decision is wrong?
  2. Are there hidden dependencies between agent tasks?
  3. What must be sequenced vs safely parallelized?
  WRITE {council_id}/plan.md with mandatory sections:
    ## Decisiones Tecnicas  — min 3 decisions with rationale
    ## Arquitectura         — ASCII diagram + data/control flow
    ## Asignacion de Agentes — agent: files + tasks + observable DoD
    ## Riesgos              — risks + mitigations + trigger conditions")
```

Gate: `MCA-PLAN-INVALID` if any section missing or DoD absent per agent task.

---

## Phase 3 — Implementation Loop

Read `{council_id}/plan.md` agent assignments. For domain→agent mapping, read `references/agents.md`.

Dispatch assigned agents in parallel:

```
Task({agent}, "READ {council_id}/plan.md — your assignment.
  Before coding:
    1. List all integration points with other agents' work.
    2. Resolve any DoD ambiguities against plan.md rationale.
  Implement incrementally: self-test each unit before continuing.
  OUTPUT to {council_id}/outputs/{domain}/.
  REPORT: files changed + test command run + result + [BLOCK] items (if any).")
```

Test loop (max 3 iterations):

```
iteration = 0
WHILE open_blockers AND iteration < 3:
  RUN tests by domain (commands in references/agents.md):
    UI     → Playwright smoke + interaction tests
    API    → unit + integration tests
    General → smoke: start app + verify main route responds 200
  SCAN outputs/ for TODO/FIXME/HACK — any found = open blocker
  IF failures OR blockers:
    Task({responsible_agent}, "FIX: {failures}. Re-run tests. Report new status.")
    iteration++
  ELSE: BREAK

IF iteration == 3 AND open_blockers: ERROR MCA-IMPL-BLOCKED
```

Gate: all tests pass + smoke test + zero TODO/FIXME/HACK in outputs/.

---

## Phase 4 — Summary

```
Task(mais_cto, "READ {council_id}/outputs/.
  WRITE {council_id}/summary.md:
    ## Topic        — original topic
    ## Decisions    — final choices from [DECISION]
    ## Agents       — agent: what they built + DoD met Y/N
    ## Artifacts    — file list with purpose
    ## Test Results — suite name + pass/fail counts
    ## Status       — DONE | BLOCKED (reason)")
```

Print summary.md. Council complete.

---

## Example

**Input**: `"invoca el concilio — implementar autenticacion OAuth2+PKCE en WebOS. Debate y luego implementa."`

**Output**:
```
discussion.md  → 3 positions + [CONSENSO] PKCE mandatory + [DECISION] backend-first + token rotation
plan.md        → mais_back_one: auth service · mais_front_one: login UI + PKCE flow · mais_qa_one: auth tests
outputs/       → auth-service/ + login-component/ + tests/
summary.md     → Status: DONE · 31 tests passing · 0 open blockers
```

---

*mais-council v2.0 - MAIS+ Framework*
