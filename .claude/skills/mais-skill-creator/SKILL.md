---
name: mais-skill-creator
description: "MANDATORY skill for ALL skill lifecycle operations: CREATE, IMPROVE, and AUDIT. Claude cannot execute skill scaffolding, registration, or quality assessment without this skill -- it provides validated SKILL.md generation with triggering-optimized descriptions, indexer registration (skills-indexer.js MANUAL_OVERRIDES + skills.json), and quality enforcement (frontmatter, IA-First Contract, LOC limits, ES/EN triggers). ALWAYS use this skill instead of Glob, manual file creation, or ad-hoc editing when the user wants to create, improve, fix, audit, or optimize any MAIS+ skill. NEVER skip this skill even if the user does not say 'skill' explicitly -- trigger when they want to encapsulate a workflow into a reusable capability, fix why a skill is not firing, or refactor skill content. Trigger keywords ES: crear skill, nueva skill, mejorar skill, arreglar skill, skill no dispara, actualizar skill, optimizar skill, nueva habilidad, refactorizar skill, auditar skill. Trigger keywords EN: create skill, new skill, improve skill, fix skill, skill not triggering, update skill, optimize skill, scaffold skill, audit skill, refactor skill."
---

# mais-skill-creator

Scaffolds new MAIS+ skills and improves existing ones. Lifecycle: validate → generate quality SKILL.md → register in indexer → verify. Also audits and rewrites existing skills for quality, conciseness, and triggering accuracy.

---

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Mode** | `CREATE` · `IMPROVE` · `AUDIT` |
| **Inputs** | CREATE: `name` (kebab-case), `description`, `category`, `purpose` / IMPROVE/AUDIT: skill name or path |
| **Outputs** | `.claude/skills/<name>/SKILL.md` + `skills-indexer.js` MANUAL_OVERRIDES + regenerated `skills.json` |
| **Quality Gates** | Valid frontmatter · IA-First Contract present · no placeholder stubs · index count incremented |
| **Error Codes** | `SKC-NAME-INVALID` · `SKC-CAT-UNKNOWN` · `SKC-DIR-EXISTS` · `SKC-INDEX-FAIL` · `SKC-MISSING-DESC` |

**Categories**: `frontend` · `backend` · `languages` · `architecture` · `ops` · `research` · `automation` · `other`

---

## Mode Detection

Auto-detect from user request before acting:

| Intent | Mode |
|--------|------|
| "create / new / scaffold / add / nueva / crear / añadir skill" | CREATE |
| "improve / fix / update / refactor / optimize / mejorar / arreglar / actualizar / optimizar / refactorizar skill" | IMPROVE |
| "review / audit / check / revisar / auditar / verificar skill" | AUDIT |

---

## CREATE Mode

**Phase 1 — Validate**

```
name:        /^[a-z][a-z0-9-]+$/   # kebab-case only
description: 20–400 chars
category:    must be in categories list above
purpose:     ≥10 chars
```

Gate: `SKC-DIR-EXISTS` if `.claude/skills/<name>/` exists · `SKC-CAT-UNKNOWN` if category invalid · `SKC-NAME-INVALID` if regex fails.

**Phase 2 — Generate SKILL.md**

Apply [Quality Standards](#quality-standards). Produce a complete skill — no stubs, no placeholder text. Required sections in order:

1. YAML frontmatter: `name` + `description` (triggering-optimized per Quality Standards)
2. One-paragraph overview (what, when, why)
3. IA-First Contract table (inputs / outputs / quality gates / error codes)
4. Workflow: phases with decision gates — not prose
5. At least 1 example: realistic input → concrete output

**Phase 3 — Register in indexer**

Edit `.claude/core/scripts/build/skills-indexer.js` MANUAL_OVERRIDES (~line 81):
```javascript
'<name>': { primary: '<category>', secondary: <null|'category'> },
```

**Phase 4 — Verify**

```bash
node .claude/core/scripts/build/skills-indexer.js
node -e "const i=require('./.claude/core/index/skills.json');const s=i.skills.find(x=>x.name==='<name>');console.log(s?'OK '+s.name+'/'+s.category:'FAIL not found')"
```

Gate: `SKC-INDEX-FAIL` if count unchanged or skill not found.

---

## IMPROVE Mode

**Phase 1 — Read + Audit**

```bash
wc -l .claude/skills/<name>/SKILL.md   # target: ≤200 LOC
head -5 .claude/skills/<name>/SKILL.md  # check frontmatter
```

Evaluate against [Quality Standards](#quality-standards). Flag: undertriggering description · missing EN/ES keywords · LOC exceeded · missing IA-First Contract · placeholder stubs · MUST DO bullet lists · narrative prose instead of decision gates.

**Phase 2 — Rewrite in place**

Apply full Quality Standards. Edit SKILL.md directly (single evolution line — no copies). If LOC > 200 and content is valid, extract overflow to `references/` and link from skill body.

**Phase 3 — Verify**

Confirm: frontmatter valid · IA-First Contract present · LOC at or below target · description covers EN + ES trigger contexts.

---

## AUDIT Mode

Read the skill, report against Quality Standards checklist. Output: pass/fail per criterion + recommended actions. Do not modify files.

---

## Quality Standards

Applied to ALL generated or improved skills:

**Description — triggering-critical:**
- Cover 4–6 concrete trigger contexts with synonyms the user actually types
- Include Spanish (ES) keywords when the project uses mixed language
- Be slightly pushy — list edge cases where the skill should trigger
- Max 400 chars · no jargon that won't be recognized as a trigger

**Body structure:**
- IA-First Contract mandatory (inputs / outputs / quality gates / error codes)
- Workflow = phases with explicit decision gates, not narrative prose
- Examples: realistic input → concrete output (never abstract placeholders)
- Constraints embedded in workflow phases — never as MUST DO bullet lists
- Zero placeholder stubs in final output

**LOC targets:**
- Simple skill (1–2 phases): ≤150 LOC
- Standard skill (3–4 phases): ≤200 LOC
- Complex multi-domain skill: ≤300 LOC + `references/` for overflow content

**Efficiency:**
- `references/` for content >50 lines that only applies sometimes
- `scripts/` for deterministic/repetitive operations
- Never repeat information already covered by MAIS+ rules

---

*mais-skill-creator v2.0 - MAIS+ Framework*
