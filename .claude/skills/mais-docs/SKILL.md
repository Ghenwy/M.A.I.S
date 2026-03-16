---
name: mais-docs
description: "Documentation generation skill for MAIS+ projects. Produces up to 4 complementary documents in one codebase scan: context bootstrap (#12), technical docs for developers and AI (#20), public user-facing docs (#21), developer onboarding guide (#25). ALWAYS invoke this skill when the user wants to: document a project or module, generate technical documentation, write an onboarding guide for developers, produce public-facing documentation for users, create an API reference, generate flow diagrams and module wikis, bootstrap AI session context, or produce any combination of those. Trigger on Spanish too: documenta el proyecto / crea la documentacion / hazme la doc publica / quiero un onboarding / documentacion tecnica / guia de onboarding / tenemos que hacer la documentacion / necesito documentar esto. Use proactively whenever someone mentions needing docs of any kind for their codebase -- even casually, even in Spanish, even for a single module. Invoke with --docs: all | public | technical | onboarding | bootstrap | comma-separated IDs (20,21,25,12). Output: docs/mais-docs/{timestamp}/."
---

# MAIS+ Docs v1.1

> Multi-format documentation generator. One discovery pass. Four complementary documents.
> #12 bootstraps shared context. #20 documents the code. #21 documents for users. #25 onboards developers.

---

## IA-First Contract

**Invocation parameters**:
- `--docs`: `all` | `public` | `technical` | `onboarding` | `bootstrap` | comma-separated IDs
- `project_path`: root path of the project (default: current working directory)
- `scope`: `poc` | `mvp` | `mvp+` | `production` | `enterprise` (affects discovery depth)
- `focus_areas`: specific modules, APIs, or features to prioritize
- `exclude_paths`: paths to exclude from analysis
- `doc_format`: `markdown` (default) | `html` | `pdf`

**Parameter aliases**:

| Alias | Execution chain |
|-------|-----------------|
| `bootstrap` | #12 only |
| `technical` | #12 → #20 |
| `public` | #12 → #20 → #21 |
| `onboarding` | #12 → #20 → #25 |
| `all` | #12 → #20 → #21 + #25 (parallel) |
| `20,21` | same as `public` |
| `20,25` | same as `onboarding` |
| `12` | same as `bootstrap` |

**Hard constraints**:
- #12 ALWAYS runs first in any combined execution. Never skip it.
- #21 ALWAYS requires #20 output. If user requests #21 without #20, auto-run #20 first and inform user.
- #25 receives #20 architecture when running together -- do not re-discover what #20 already found.
- Output is ALWAYS Path C (Full) from each source prompt. Partial documentation is not acceptable.
- Playwright is available and must be used for #21 product discovery (UI labels, user flows).
- NEVER create output outside `docs/mais-docs/`. No files in project root or .claude/.
- NEVER modify any project source file during execution. Read-only analysis only.
- All output in doc_format specified (default: markdown). One file per logical section.

**Output structure**:
```
docs/mais-docs/{YYYY-MM-DD-HHmmss}/
  00-context-bootstrap/         (#12 -- always present)
    context-map.md              (full discovery output, all 13 sections)
    context-injection-block.md  (=50 lines, AI session cold-start ready)
  20-technical-docs/            (#20)
    documentation-audit.md
    adrs/                       (one .md per ADR)
    api-reference.md
    flow-diagrams.md            (Mermaid diagrams)
    module-wikis.md
    inline-docs/                (JSDoc/docstring blocks per module)
    quality-report.md
  21-public-docs/               (#21)
    getting-started.md
    feature-guides.md
    api-reference-public.md     (plain-language, no internal jargon)
    troubleshooting.md
    faq.md
    glossary.md
    changelog.md                (if applicable)
    quality-report.md
  25-developer-onboarding/      (#25)
    project-overview.md
    local-setup.md
    architecture.md
    conventions.md
    workflow.md
    critical-knowledge.md       (DO NOT TOUCH / ALWAYS DO / KNOWN GOTCHAS)
    first-day-checklist.md
    quick-reference.md          (single page: key commands, files, contacts)
  _run-summary.md               (always generated: scores, flags, paths)
```

**Quality gates** (checked before marking done):
- [ ] #12 Context Injection Block is exactly ≤ 50 lines and self-contained
- [ ] #20: 100% of public interfaces documented, zero placeholder values, Mermaid syntax valid
- [ ] #21: zero internal jargon, all UI references verified via Playwright, examples copy-paste ready
- [ ] #25: setup chain completable without external help, Known Gotchas section populated
- [ ] Every "REQUIRES RUNTIME VERIFICATION" and "REQUIRES PRODUCT ACCESS VERIFICATION" item explicitly listed in quality-report.md
- [ ] No TODO, TBD, or placeholder in any output file

**Error codes**:

| Code | Description | Action |
|------|-------------|--------|
| `DOCS-NO-PROJECT` | project_path not found or not a git repo | Verify path, retry |
| `DOCS-PLAYWRIGHT-FAIL` | Playwright discovery failed in #21 | Mark items REQUIRES PRODUCT ACCESS VERIFICATION, continue |
| `DOCS-WRITE-FAIL` | Cannot create docs/mais-docs/ | Check write permissions on docs/ |
| `DOCS-STALE-CONTEXT` | #12 output not available when #20/#21/#25 expected it | Re-run PHASE-12 first |
| `DOCS-INCOMPLETE` | A required section of a prompt could not be completed | Document gap in quality-report.md, do not silently skip |
| `DOCS-TEMPLATE-MISSING` | Required prompt template file not found in .claude/templates/prompts/operational/documentation/ | Verify path exists with ls; if missing, declare RUNNABILITY_GAP and halt that phase |

---

## Execution Graph

```
STEP 0: Parse --docs, resolve execution chain, create output directory
STEP 1: PHASE-12 -- Context Bootstrap (always)
        Save: context-map.md + context-injection-block.md
        Read outputs before continuing -- subsequent phases depend on them.

STEP 2: If #20 in chain -- PHASE-20 (Technical Docs)
        Uses: #12 context-map.md as base
        Save: all sections to 20-technical-docs/

STEP 3a: If #21 in chain -- PHASE-21 (Public Docs)
         Uses: #12 context-map.md + #20 api-reference.md + module-wikis.md
         Save: all sections to 21-public-docs/

STEP 3b: If #25 in chain AND #20 was run -- PHASE-25 (Developer Onboarding)
         Uses: #12 context-map.md + #20 module-wikis.md + flow-diagrams.md
         Save: all sections to 25-developer-onboarding/

Step 3a and 3b run in parallel when both are requested.

STEP 4: Generate _run-summary.md with scores, flags, and file paths.
        Report completion to user.
```

---

## PHASE-12: Context Bootstrap

**Source**: `.claude/templates/prompts/operational/documentation/12-project-onboarding-bootstrap/prompt.md`

**Guard**: If source file is missing, emit DOCS-TEMPLATE-MISSING and halt — do not simulate PHASE-12 output.

Execute all 13 STEPS from the enhanced #12 prompt. No shortcuts. Path B (Full) always.

The 13 steps produce discovery data used by all downstream phases. Execute them in order, since later steps reference earlier findings.

**Critical outputs for downstream phases**:

| Section | Feeds |
|---------|-------|
| STEP 5 (Public Interface Inventory) | PHASE-20 API Reference |
| STEP 6 (Documentation State Audit) | PHASE-20 starting point (fix vs write) |
| STEP 8 (Local Setup Chain) | PHASE-25 local-setup.md |
| STEP 10 (Known Gotchas) | PHASE-25 critical-knowledge.md |
| STEP 11 (Critical Constraints) | PHASE-25 critical-knowledge.md |
| STEP 1 (Product Classification + live server URL) | PHASE-21 Playwright target |
| STEP 2+3 (Structure Map + Core Modules) | PHASE-20 Module Wikis, PHASE-25 architecture.md |
| STEP 4 (Patterns & Conventions) | PHASE-25 conventions.md |
| STEP 9 (CI/CD State) | PHASE-25 workflow.md |

**Save to**:
- `docs/mais-docs/{timestamp}/00-context-bootstrap/context-map.md` -- full 13-section output
- `docs/mais-docs/{timestamp}/00-context-bootstrap/context-injection-block.md` -- STEP 13 output only (≤ 50 lines)

Read both files before starting PHASE-20, PHASE-21, or PHASE-25.

---

## PHASE-20: Technical Documentation

**Source**: `.claude/templates/prompts/operational/documentation/20-technical-docs-generation/prompt.md`

**Guard**: If source file is missing, emit DOCS-TEMPLATE-MISSING and halt — do not simulate PHASE-20 output.

**Context from PHASE-12** (do not re-scan what #12 already found):

| #12 Section | Replaces #20 discovery |
|-------------|------------------------|
| Public Interface Inventory | PHASE 1 interface scanning |
| Documentation State Audit | PHASE 1 existing docs review |
| Core Modules + Structure Map | PHASE 5 module identification |
| External Integrations | Dependency mapping |

Start #20 execution at PHASE 1 Code Analysis, but focused on:
- Input/output contracts, error states, non-obvious behaviors, business logic embedded in code
- Cross-reference: does documented behavior in #12 Audit match actual code? Resolve conflicts.

Execute PHASE 2 (ADR Generation), PHASE 3 (API Reference), PHASE 4 (Flow Diagrams),
PHASE 5 (Module Wiki), PHASE 6 (Quality Pass) in full.

**Mermaid diagrams**: generate for every flow with 3+ interacting components. Verify syntax.

**"REQUIRES RUNTIME VERIFICATION"**: flag explicitly in quality-report.md. Never omit silently.

**Save**: one file per logical section as listed in Output Structure above.

---

## PHASE-21: Public Documentation

**Source**: `.claude/templates/prompts/operational/documentation/21-public-docs-generation/prompt.md`

**Guard**: If source file is missing, emit DOCS-TEMPLATE-MISSING and halt — do not simulate PHASE-21 output.

**Context from PHASE-12 + PHASE-20** (do not re-discover):

| Available context | Replaces #21 discovery |
|-------------------|------------------------|
| #12 Product Classification | PHASE 1 audience and product type |
| #12 Public Interface Inventory | Feature list for documentation |
| #20 Module Wikis | Feature behavior (use as internal reference only, not as output) |
| #20 API Reference | Error states, response shapes (translate to user-facing language) |
| #12 Live server URL | Playwright target for PHASE 2 |

**Playwright execution** (PHASE 2 of prompt #21 -- mandatory):
- Target: live server URL from #12 STEP 1
- Navigate all public-facing pages and features
- Capture exact UI labels, button names, menu items, form fields (use these in all docs)
- Execute key user flows end-to-end: onboarding, core features, error states
- If no live server available: mark all UI references as REQUIRES PRODUCT ACCESS VERIFICATION

**Language rules (non-negotiable)**:
- User language throughout -- describe outcomes, not mechanisms
- Real UI labels only -- never paraphrase what Playwright observed
- Forbidden words in output: "simply", "just", "easy", "obviously"
- Zero internal jargon or technical implementation details in user-facing content

**Save**: one file per logical section as listed in Output Structure above.

---

## PHASE-25: Developer Onboarding

**Source**: `.claude/templates/prompts/operational/documentation/25-onboarding-developer-guide/prompt.md`

**Guard**: If source file is missing, emit DOCS-TEMPLATE-MISSING and halt — do not simulate PHASE-25 output.

**Context from PHASE-12 + PHASE-20** (do not re-discover):

| Available context | Replaces #25 discovery |
|-------------------|------------------------|
| #12 Structure Map + Core Modules | PHASE 2 Architecture Orientation (layers 1-2) |
| #20 Flow Diagrams + Module Wikis | PHASE 2 Architecture Orientation (layer 3: connections) |
| #12 Patterns & Conventions | PHASE 3 Conventions & Standards |
| #12 Local Setup Chain | PHASE 1 Setup Verification (base -- verify and expand) |
| #12 Known Gotchas | PHASE 5 KNOWN GOTCHAS section |
| #12 Critical Constraints | PHASE 5 DO NOT TOUCH list |
| #12 CI/CD State | PHASE 4 Development Workflow (CI/CD section) |

Focus PHASE-25 discovery on what #12 and #20 do NOT cover:
- PHASE 1: cross-platform verification of setup commands (test on actual OS if possible)
- PHASE 4: daily workflow specifics (how to pick up work, PR process, deployment steps)
- PHASE 6: First Day Checklist -- concrete completion criteria not inferable from context

**Target**: a developer who arrived this morning is productive by end of day using only this guide.
No "ask the team" as a substitute for documentation. No aspirational smoothness.

**Save**: one file per logical section as listed in Output Structure above.

---

## Quality Pass (All Phases)

Before writing _run-summary.md, for each generated document:

1. Verify zero placeholder values (foo.com, YOUR_API_KEY, example_user, placeholder...)
2. Verify all code blocks are copy-paste ready and tested (or marked REQUIRES VERIFICATION)
3. Verify all Mermaid diagrams are syntactically valid (parse mentally, count braces/arrows)
4. Verify zero TODO or TBD left in any output file
5. Verify all REQUIRES RUNTIME VERIFICATION and REQUIRES PRODUCT ACCESS VERIFICATION items
   are listed in quality-report.md (not silently dropped)
6. Confirm reading level appropriate for defined audience (#21: non-technical / developer / mixed)

---

## Run Summary (_run-summary.md)

Always generate this file last. Format:

```
MAIS-DOCS RUN COMPLETE
======================
Timestamp : {YYYY-MM-DD HH:mm:ss}
Project   : {project_path}
Scope     : {scope or "not specified"}
Docs built: {list of doc types}

RESULTS
-------
#12 Context Bootstrap      | Score: X/10 | 00-context-bootstrap/
#20 Technical Docs         | Score: X/10 | 20-technical-docs/
#21 Public Docs            | Score: X/10 | 21-public-docs/
#25 Developer Onboarding   | Score: X/10 | 25-developer-onboarding/

QUALITY FLAGS
-------------
REQUIRES RUNTIME VERIFICATION         : N items
REQUIRES PRODUCT ACCESS VERIFICATION  : N items
Placeholder values found              : N items (MUST be zero before release)

NEXT STEPS
----------
[List specific actions to address quality flags, or "None -- all gates passed."]
```

---

## Prompt Source References

| Doc | Prompt path |
|-----|-------------|
| #12 | `.claude/templates/prompts/operational/documentation/12-project-onboarding-bootstrap/prompt.md` |
| #20 | `.claude/templates/prompts/operational/documentation/20-technical-docs-generation/prompt.md` |
| #21 | `.claude/templates/prompts/operational/documentation/21-public-docs-generation/prompt.md` |
| #25 | `.claude/templates/prompts/operational/documentation/25-onboarding-developer-guide/prompt.md` |

Read the relevant prompt file at the start of each phase. The prompt is the authoritative instruction
set. This SKILL.md provides orchestration, dependency resolution, and context-sharing logic only.

---

*mais-docs v1.1 | MAIS+ Framework v10.3.2*
*Prompts: #12 (bootstrap) / #20 (technical) / #21 (public) / #25 (onboarding)*
