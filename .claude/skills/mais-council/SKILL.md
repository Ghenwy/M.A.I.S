---
name: mais-council
description: "Debate entre tres especialistas (frontend, backend, calidad tecnica) con sintesis y plan hechos en la sesion principal, y opcionalmente implementacion con bucle de tests. Usar para decisiones de arquitectura o features multi-dominio. Solo desde la sesion principal."
---

# mais-council

Runs a council from the main conversation: three specialists (`mais_frontend`, `mais_backend`, `mais_tech_quality`) write position papers in parallel, you synthesize and stress-test them, write an implementation plan, and the assigned specialists implement with a test loop. Use it when several perspectives reduce risk: complex features, architecture decisions, technology selection. There is no orchestrator agent: synthesis, plan and summary are your work, because subagents cannot dispatch other subagents.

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
4. **Codebase snapshot**: scan the codebase for files relevant to the topic. Extract a 10-20 line summary of key findings (existing implementations, related patterns, tech constraints). Pass this snapshot to the three specialists so they ground their positions in actual code, not assumptions.
   ```bash
   grep -r "{topic-keywords}" src/ --include="*.ts" --include="*.svelte" -l | head -20
   ```
5. Scope check: is topic single-domain? If purely frontend or purely backend, skip the specialists that do not apply to reduce cost and sharpen focus.

---

## Phase 1 — Position Papers (Parallel)

Dispatch the three specialists in one message with the Agent tool. Parallel avoids anchoring bias where the first agent's framing dominates. Each one returns its position in its reply and edits nothing; you write the three positions to `{council_id}/discussion.md` (three agents writing the same file at once overwrite each other):

```
Agent(mais_frontend, "TOPIC: {topic}.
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
  RETURN your position under the heading ## Frontend Position. Do not edit any file.")

Agent(mais_backend, "TOPIC: {topic}.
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
  RETURN your position under the heading ## Backend Position. Do not edit any file.")

Agent(mais_tech_quality, "TOPIC: {topic}.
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
  RETURN your position under the heading ## Tech Quality Position. Do not edit any file.")
```

Wait for all 3 and write their positions to `discussion.md`. Then synthesize yourself:

1. Build the agreement matrix: every point the three share.
2. Map conflicts: for each divergence, why did each one choose differently?
3. Evaluate each conflict against the project's rules (`.claude/rules/develop_basics.md`): architecture, testability, cost of change.
4. Commit to the path with the lowest integration risk and the best long-term value.

Append to `discussion.md`:

```
## [CONSENSO]    — shared facts, constraints, non-negotiables
## [DIVERGENCIA] — conflicts with trade-off analysis per option
## [DECISION]    — chosen path + explicit rationale + rejected alternatives
```

Gate: `MCA-DEBATE-INCOMPLETE` if any section missing.

---

## Phase 2 — Stress Test + Plan

Stress-test `[DECISION]` before committing to a plan:

1. What fails first if this decision is wrong?
2. Are there hidden dependencies between the tasks of different agents?
3. What must be sequenced and what can safely run in parallel?

Write `{council_id}/plan.md` with these sections:

```
## Decisiones Tecnicas   — min 3 decisions with rationale
## Arquitectura          — ASCII diagram + data/control flow
## Asignacion de Agentes — agent: files + tasks + observable DoD
## Riesgos               — risks + mitigations + trigger conditions
```

Gate: `MCA-PLAN-INVALID` if any section missing or DoD absent per agent task.

---

## Phase 3 — Implementation Loop

Read `{council_id}/plan.md` agent assignments. For domain→agent mapping, read `references/agents.md`.
<!-- DEPENDENCY: references/agents.md -- domain-to-agent mapping table, required for dispatch. Path: .claude/skills/mais-council/references/agents.md -->

Dispatch assigned agents in parallel:

```
Agent({agent}, "READ {council_id}/plan.md — your assignment.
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
    Agent({responsible_agent}, "FIX: {failures}. Re-run tests. Report new status.")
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

Read `{council_id}/outputs/` and the agents' reports, and write `{council_id}/summary.md`:

```
## Topic        — original topic
## Decisions    — final choices from [DECISION]
## Agents       — agent: what they built + DoD met Y/N
## Artifacts    — file list with purpose
## Test Results — suite name + pass/fail counts
## Status       — DONE | BLOCKED (reason)
```

Print summary.md. Council complete.

---

## Example

**Input**: `"invoca el concilio — implementar autenticacion OAuth2+PKCE en WebOS. Debate y luego implementa."`

**Output**:
```
discussion.md  → 3 positions + [CONSENSO] PKCE mandatory + [DECISION] backend-first + token rotation
plan.md        → mais_backend: auth service · mais_frontend: login UI + PKCE flow · mais_qa: auth tests
outputs/       → auth-service/ + login-component/ + tests/
summary.md     → Status: DONE · 31 tests passing · 0 open blockers
```
