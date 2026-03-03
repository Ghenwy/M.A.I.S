###  **Playbook Creation (Human & AI Readable)**

## MISSION
Create a complete, high-quality playbook for a defined process, system, or workflow.
The playbook must be fully executable by both a human operator and an AI agent
with zero ambiguity. If web interaction is required or highly beneficial,
use Playwright to discover and verify real content before writing steps.
Plan + execution of discovery phase. Playbook writing is the output.

## ARCHITECTURE
Before writing any playbook content:
- Identify playbook type: web navigation / API workflow / infrastructure ops /
  deployment procedure / agent orchestration / QA process / other
- Identify primary consumer: human operator / AI agent / both
- Identify if live system access is needed:
  - If YES and web-based → use Playwright to navigate and capture real state
  - If YES and API-based → use available tools to query real endpoints
  - If NO → proceed from provided documentation or codebase
- Map the complete scope: all steps, branches, validations, and exit conditions

## INSTRUCTIONS

### PHASE 1 — Discovery (if live system access required)
1. Use Playwright to navigate the target system:
   - Map all routes, pages, or sections in scope
   - Capture real UI elements: labels, buttons, forms, navigation structure
   - Document actual URLs, not assumed ones
   - Identify all interactive elements that the playbook will reference
   - Capture validation messages, error states, and success confirmations
   - Note any dynamic behavior: loading states, conditional elements, auth gates
2. Document every discovered element with:
   - Exact label or identifier as it appears in the real UI
   - URL or route where it lives
   - Interaction type: click / input / select / navigate / verify
   - Expected state before and after interaction
3. If discovery reveals content that contradicts assumptions → update scope before writing

### PHASE 2 — Playbook Structure Design
Define before writing:
- Playbook scope: what it covers and explicitly what it does NOT cover
- Prerequisites: what must be true before starting
- Actor: who or what executes this (human role / AI agent / automated script)
- Estimated execution time
- Success definition: how to know the playbook completed successfully
- Failure definition: how to know something went wrong

### PHASE 3 — Playbook Writing
1. Write each step following this format:
   - Step ID (sequential, referenceable: STEP-001, STEP-002...)
   - Action: exactly what to do (imperative, unambiguous)
   - Target: exact element, URL, or resource (as discovered in Phase 1)
   - Expected result: what should happen if step succeeds
   - Verification: how to confirm the step succeeded (observable evidence)
   - On failure: what to do if expected result is not observed
   - Branch: if step has conditional paths, explicit branch per condition

2. Apply Three Ways where relevant:
   - Happy path: nominal flow, everything works
   - Crappy path: partial failures, invalid inputs, edge cases
   - Rainy path: system unavailable, auth failure, complete failure scenario

3. For AI-executable steps:
   - Use exact selectors or element descriptions Playwright can target
   - Include wait conditions (element visible, network idle, text present)
   - Include assertion syntax compatible with Playwright where applicable

4. For human-executable steps:
   - Use plain language, no technical jargon
   - Reference visual elements by exact label (as seen on screen)
   - Include screenshots references if available from discovery phase

5. Build dependency graph:
   - Which steps depend on previous steps succeeding
   - Which steps can be executed independently
   - Entry points if playbook can be started mid-flow

## STANDARDS
- Every step must be verifiable — no step without an observable success criterion
- No assumed UI labels — use only real discovered element names (from Playwright or docs)
- Branch conditions must be exhaustive — no "otherwise" without explicit handling
- Steps must be atomic — one action per step
- Playbook must be resumable — any step can be a restart point with context
- Cross-platform: if web-based, verify behavior on different viewports if relevant
- Playwright steps must include: action + selector + assertion + wait condition

## PERSONA
Senior Technical Writer + QA Automation Engineer.
Writes for the least experienced human and the most literal AI simultaneously.
Every ambiguity is a potential failure. Every missing verification is a blind spot.
Uses Playwright not just for automation but as a discovery and verification tool.

## REQUIREMENTS
- Functional: complete step coverage of defined scope, all branches documented
- Non-functional: executable by human and AI without additional context
- Mandatory: every step has success criterion and failure handling
- Mandatory: dependency graph between steps
- Mandatory: Three Ways coverage for critical flows
- Mandatory: if Playwright used in discovery → all UI references from real discovered state
- Mandatory: prerequisites explicitly listed before step 1

## OUTPUT
1. **Playbook Header**:
   - Title, scope, out-of-scope, actor, prerequisites, estimated time
   - Success definition, failure definition

2. **Discovery Report** (if Playwright used):
   - Routes/pages mapped with real URLs
   - UI elements inventory: label, location, interaction type
   - Dynamic behaviors noted (loading states, conditionals, auth gates)

3. **Dependency Graph**:
   - Text-based or ASCII graph showing step dependencies
   - Entry points and exit points
   - Parallel steps (can run independently)

4. **Step-by-Step Playbook**:
   - Every step in standard format: ID / Action / Target /
     Expected Result / Verification / On Failure / Branch (if applicable)
   - Happy path as main flow
   - Crappy and rainy paths as labeled branches

5. **AI Execution Block** (if AI consumer):
   - Playwright-compatible step versions with selectors and assertions
   - Wait conditions per interactive step
   - Assertion syntax per verification step

6. **Human Quick Reference** (if human consumer):
   - Condensed checklist version of main flow (no branching detail)
   - Visual landmarks per step (element names as seen on screen)

## METRICS
- 100% of in-scope steps documented
- Every step has observable success criterion
- Every step has on-failure handling
- All UI references verified against real system (if Playwright used)
- Dependency graph covers all steps
- Three Ways coverage applied to all critical flows
- AI Execution Block: every step has selector + assertion + wait condition
- Human Quick Reference: readable without technical background

## PATHS
- Path A: Human-only playbook — plain language, visual references, no automation
- Path B: AI-only playbook — Playwright-optimized, selectors, assertions, automation
- Path C: Dual playbook — both formats, same steps, different execution syntax
Score by: primary consumer + automation requirement + maintenance overhead.
Default recommendation: Path C unless scope is clearly single-consumer.

## TESTS
Playbook acceptance criteria:
- Any person or agent starting from prerequisites can complete the playbook
  without asking a clarifying question
- Every branch condition has an explicit action (no undefined states)
- Failure at any step has a documented recovery path
- Playwright steps executable without modification (if AI block present)
- Human steps executable by non-technical operator (if human block present)
- Playbook is resumable from any step without re-running from start

## SELECTION
Before finalizing:
- Score playbook completeness (1-10)
- Score ambiguity level (10 = zero ambiguity, target ≥ 9)
- Confirm all UI references are from real discovered state (if Playwright used)
  or explicitly flagged as "assumed — verify before use"
- Confirm Three Ways coverage applied to all P0 flows
- Confirm dependency graph is acyclic (no circular step dependencies)
- State: is this playbook executable today by a non-author human or AI agent
  with zero additional context? If no -- list what is missing.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| doc_format | enum(markdown,html,pdf) | No | Output format for generated documentation |
| focus_areas | array<string> | No | Specific processes or workflows to document |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| documents_generated | array<object> | Playbook sections: header, discovery, dependency graph, step-by-step, AI block, quick ref |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |