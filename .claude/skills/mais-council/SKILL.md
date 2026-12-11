---
name: mais-council
description: "Debate entre tres agentes Master (frontend, backend, arquitectura) con sintesis y plan de mais_cto, y opcionalmente implementacion con bucle de tests. Usar para decisiones de arquitectura o features multi-dominio. Solo desde la sesion principal."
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

Before dispatching any agent:

1. Validate `topic` defined — raise `MCA-NO-TOPIC` if absent, request topic from user.
2. Generate `council_id = council-{topic-slug}-{YYYYMMDD-HHMM}`.
3. **MANDATORY — create output dir NOW, before any agent dispatch:**
   ```bash
   mkdir -p .claude/Framework/commands/mais_council/{council_id}/
   ```
   Gate: verify dir exists (`ls .claude/Framework/commands/mais_council/{council_id}/`). If creation fails, halt and report.
4. **Codebase snapshot**: scan the codebase for files relevant to the topic. Extract a 10-20 line summary of key findings (existing implementations, related patterns, tech constraints). Pass this snapshot to all Masters so they ground their positions in actual code, not assumptions.
   ```bash
   grep -r "{topic-keywords}" src/ --include="*.ts" --include="*.svelte" -l | head -20
   ```
5. Scope check: is topic single-domain? If purely frontend or purely backend, skip irrelevant Masters to reduce cost and sharpen focus.

---

## Phase 1 — Position Papers (Parallel)

Dispatch all three Masters simultaneously — parallel avoids anchoring bias where the first agent's framing dominates:

```
Task(mais_front_master, "TOPIC: {topic}.
  CODEBASE CONTEXT: {codebase_snapshot}

  Before writing your position, scan for additional relevant frontend files:
  grep -r '{topic-keywords}' src/ --include='*.svelte' --include='*.ts' -l | head -10
  Read the top 2-3 results. Ground your analysis in what actually exists.

  Reason step-by-step before writing:
  1. What is the core problem from a frontend/UX perspective? (reference actual files found)
  2. What component, state, or performance constraints apply?
  3. Proposed approach with key design choices.
  4. Top 3 risks in your domain and mitigations.
  5. Where do you see tension with backend or architecture?
  WRITE ## Frontend Position to {council_id}/discussion.md.")

Task(mais_back_master, "TOPIC: {topic}.
  CODEBASE CONTEXT: {codebase_snapshot}

  Before writing your position, scan for additional relevant backend files:
  grep -r '{topic-keywords}' src/ --include='*.ts' --include='*.js' -l | head -10
  Read the top 2-3 results. Ground your analysis in actual contracts and interfaces.

  Reason step-by-step before writing:
  1. What is the core problem from an API/data perspective? (reference actual files found)
  2. What data model, performance, or contract constraints apply?
  3. Proposed approach with key design choices.
  4. Top 3 risks in your domain and mitigations.
  5. Where do you see tension with frontend or architecture?
  WRITE ## Backend Position to {council_id}/discussion.md.")

Task(mais_tech_excell, "TOPIC: {topic}.
  CODEBASE CONTEXT: {codebase_snapshot}

  Before writing your position, scan for architecture patterns and tech debt:
  grep -r '{topic-keywords}' src/ -l | head -10 && wc -l src/**/*.ts | sort -rn | head -5
  Read the largest/most relevant files. Identify complexity hotspots.

  Reason step-by-step before writing:
  1. What is the core problem from a technical quality perspective? (reference actual code found)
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
<!-- DEPENDENCY: references/agents.md -- domain-to-agent mapping table, required for dispatch. Path: .claude/skills/mais-council/references/agents.md -->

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

### Delivery gate (only when Phase 3 produced code)

After the loop and before Phase 4, the orchestrator runs these itself, with the commands of the detected stack (`.claude/templates/shared/stack-commands.md`):

1. Install dependencies.
2. Build or compile.
3. Start the project and confirm it comes up without errors.
4. Run the existing tests.

Record command, cwd and the last lines of output for each step in `summary.md`. If a step fails or cannot be run in this environment, the council ends as `BLOCKED` with `MCA-IMPL-BLOCKED`; a `RUNNABILITY_GAP` is never reported as `DONE`. Failing tests can only be waived by the user, and the waiver goes in `summary.md`. A project with no tests states that in `summary.md` as an accepted risk.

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

*mais-council v2.2 - MAIS+ Framework*
*v2.1 changes: Pre-Flight dir creation is now MANDATORY with explicit bash command + gate. Masters receive codebase_snapshot from orchestrator and scan additional files before reasoning. Fixes council_id dir assertion failure (eval-1 iteration-1).*
