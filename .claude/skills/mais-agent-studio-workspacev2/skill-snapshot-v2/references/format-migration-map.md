# Format Migration Map -- mais-agent-studiov2 v2.0.0

Complete mapping from legacy MAIS+ format (=== SECTION === markers) to new template format
(skeleton.md sections). Use during MIGRATE mode.

---

## Primary Section Mapping

| Legacy Section | New Section(s) | Migration notes |
|----------------|---------------|----------------|
| `=== SECTION: ROLE ===` | `Goal` + `Operating Principles` | Identity sentence -> Goal (one line mission). Operational notes and working style -> Operating Principles bullets. |
| `=== SECTION: PREFLIGHT ===` | `Task Flow: 1. Clarify` + `Task Flow: 2. Inspect` | STEP-N items: if they ask/validate -> Clarify. If they read/load -> Inspect. |
| `=== SECTION: HARDRULES ===` | `Must` + `Must Not` | Positive obligations (MUST X) -> Must. Prohibitions (NEVER, NO, FORBIDDEN) -> Must Not. AP codes stay verbatim. |
| `=== SECTION: ROUTES ===` | `Context Discipline` | File scope + read targets -> Context Discipline. "Exact file" references become context scope notes. |
| `=== SECTION: ORCHESTRATION ===` | `Operating Principles` + `Execution Modes` (masters) | Orchestration logic -> Execution Modes if master/challenger. General principles -> Operating Principles. |
| `=== SECTION: EXECUTION ===` | `Task Flow: 4. Implement` | Implementation steps -> Implement section of Task Flow. |
| `=== SECTION: SPECIALIZATION ===` | `Operating Principles` | Domain specialization notes -> Operating Principles bullets. |
| `=== SECTION: GATES ===` | `Definition of Done` | Gate conditions -> DoD checklist items. |
| `=== SECTION: VALIDATION ===` | `Task Flow: 5. Validate` | Validation steps -> Validate section of Task Flow. |
| `=== SECTION: DOD ===` | `Definition of Done` | Merge with GATES content. Deduplicate. |
| `=== SECTION: MEMORY ===` | `Context Discipline` + `Memory Behavior` | Context loading notes -> Context Discipline. Persistence/write notes -> Memory Behavior (masters/challengers). |
| `=== SECTION: ANTIPATTERNS ===` | `Must Not` | AP codes + descriptions -> Must Not items verbatim. |
| `=== SECTION: QUALITY_GATES ===` | `Definition of Done` | Quality gate conditions -> DoD criteria. |
| `=== SECTION: ERROR_CLASS ===` | `Escalation` | Error class definitions and triggers -> Escalation conditions. |
| `=== SECTION: CONTEXT_BUDGET ===` | `Context Discipline` | Context budget rules -> Context Discipline. |
| `=== SECTION: AUDIT_TRAIL ===` | `Operating Principles` | Audit requirements -> Operating Principles if they affect agent behavior. Remove if purely infrastructure. |
| `=== SECTION: VERSION ===` | Remove | Version tracking belongs in git. Do not carry over. |

---

## Sections to ADD (not in legacy format)

These skeleton sections must be added during migration. Build from existing content where
possible. Only add reasonable defaults when no source content exists.

| New Section | Source for content | Minimum default if nothing available |
|-------------|---------------------|--------------------------------------|
| `Priorities` | ROLE purpose + HARDRULES relative emphasis | 5 items: correctness, safety, contract integrity, consistency, speed |
| `Task Flow: 3. Design` | Sometimes in EXECUTION or ORCHESTRATION | "Choose the smallest coherent change that fits current architecture." |
| `Task Flow: 6. Report` | Sometimes in DOD or VALIDATION | "Summarize what changed, validated, and what risks or follow-ups remain." |
| `Escalation` | ERROR_CLASS + HARDRULES escalation mentions | Domain-appropriate escalation triggers (see master/parent agent) |
| `Output Expectations` | Any existing output format notes | "Keep outputs compact and engineering-focused." |
| `Context Discipline` | ROUTES + MEMORY | Target file + relevant reference files only. Avoid broad sweeps. |

---

## Content Preservation Rules (non-negotiable)

1. ALL AP codes (AP-BACK-001, AP-FRONT-001, AP-QA-001, etc.) must survive migration.
   Move verbatim to Must Not. Do NOT summarize or simplify them.

2. ALL domain-specific enforced patterns with specific values must survive.
   Example: "connectionTimeoutMillis: 5000" stays as-is in Must or Must Not.

3. STEP-N numbered items in PREFLIGHT: convert to prose checklist bullets in Clarify/Inspect.
   Preserve the operational logic -- only remove the STEP-N numbering.

4. Codenames (back_w_1, SupervisorB, etc.): include in Goal or Operating Principles
   if they clarify role identity. Remove if redundant with the agent name.

5. References to other agents (mais_back_one, mais_cto, etc.): preserve in Escalation.
   These define the reporting chain -- never remove escalation targets.

6. `F0 phase`, `F1 phase`, etc. references: convert to Task Flow steps with same logic.
   F0 = Clarify, F1 = Inspect, F2-F6 = Design/Implement/Validate as appropriate.

---

## Token Budget After Migration

The new format tends to be more concise for the same content.
After migration, re-estimate tokens (`char_count / 4`) and check against tier budget.

If over budget: trim redundant preamble, repeated rules, verbose step descriptions.
NEVER trim: AP codes, specific numeric thresholds, escalation targets, Must Not prohibitions.

If under budget: enrich Task Flow steps or Operating Principles with more specific guidance.
Target the midpoint of the tier range from `decision-matrix.md`.

---

## Format Detection

Detect legacy format by checking for `=== SECTION:` markers:
```bash
grep -c "=== SECTION:" .claude/agents/<name>.md
```
- Count > 0: legacy format -- migrate.
- Count = 0: check for skeleton sections (Goal, Priorities, Must, Must Not, Task Flow).
- Neither: malformed -- run CORRECT mode A first.

---

## Validation After Migration

Run immediately after writing the migrated file:
```bash
node .claude/core/scripts/hardening/agent-eval-autopilot.js --agent <name> --verbose
```

Expected outcomes:
- Format compliance: new format detected (not legacy).
- Section coverage: all required sections present for tier.
- Token estimate: within tier range.
- Frontmatter: 8 canonical fields, no extras.

If any check fails: fix before committing. Do not leave migrated agents in a broken state.

---

*mais-agent-studiov2 | Format Migration Map v2.0.0*
