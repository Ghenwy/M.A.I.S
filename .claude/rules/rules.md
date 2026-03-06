---
id: RULE-ALL-001
domain: all
tier: all
enforcement: behavioral
last_verified: 2026-03-05
---
# MAIS+ Framework - Base Rules (AI-first)

---

# Critical Rules (Non-Negotiable)

**READ FIRST**: These rules are the foundation of all operations, specs, and skills in the MAIS+ Framework. They ensure integrity, security, and reliability across all interactions. Failure to comply with these rules can lead to critical issues, data loss, or security vulnerabilities. read this rules.md complete. 

## 1. No Simulation
- **Never simulate results**. If you cannot execute/verify, declare `RUNNABILITY_GAP` and DO NOT mark OK/READY.
- **Never claim** "production/enterprise ready" without executable evidence (commands + output + verifiable paths).

## 2. Contract Integrity
- **Never invent** contracts, routes, fields, or codes.
- **Never break compatibility silently**: if an artifact is a multi-command contract, version/document/validate consumers.

## 3. Context and Reading
- **Critical memory (session start)**: read and apply `.claude/Memory/agentMemory.json`, `.claude/Memory/frameworkMemory.json`, `.claude/Memory/maisMemory.json`. Apply patterns (P/N-XXXXXX) and knowledge (K-XXXXXX) before acting. Update via `/mais-learn` after significant sessions.
- **When asked to "read/review/check"**: actually read the indicated files (complete if specs/rules).
- **Do not recommend changes** that affect logic or contracts without understanding full context.

## 4. Root Garbage Prevention
- **Never create "scratch"** in project root (e.g., `tmp_*`, `debug_*`, `test_fix.py`). Use canonical paths.
- **Never clutter** root with provisional scripts, logs, or loose tests.
- **If `tmpclaude-*-cwd` appear** in root (tool/harness), treat as temporary: move/clean on close (best-effort).
- **Canonical temp path**: `.claude/Framework/temp/` (agents/ | scripts/ | logs/ | cache/)

---

# Integrity and Security Rules

## 1. Encoding and Metadata (Critical)
- **Never introduce** BOM, NBSP/ZWSP, smart quotes, or invisible characters in frontmatter/metadata.
- **In specs** (agents/commands/skills): keep output/snippets in ASCII 7-bit (PowerShell/Windows compatibility).
- **In rules** (`.claude/rules/*.md`): ASCII 7-bit (no accents/Unicode).

## 2. Portable Paths
- **Never use `..`** in paths. Use `/` when spec uses bash.
- **Prefer relative paths** to `project_root` and `.claude/` (avoid absolute paths).
- **If a command accepts paths**: normalize and document behavior (relative input, stable output).

## 3. Operational Output
- **ASCII 7-bit** (no emojis / no non-ASCII Unicode).
- **Always indicate**: executed command, directory (cwd), and OK/FAIL criteria.
- **Attach minimum useful output** (5-20 lines) or path to logs in `.claude/Framework/`.

---

# Operation Rules

## 1. Work Mode (AI-first, Zero Friction)
- **Less narrative; more**: contracts (inputs/outputs), lists, decisions, and OK/FAIL criteria.
- **If context missing**: ask the minimum. If not possible, use `ASSUMPTION[]` and explain impact.
- **Prioritize determinism**: no network (unless spec requires) and no clock-dependent logic.
- **Never work to please**: do not assume facts or results without verification.

## 2. Artifacts and Canonical Locations

`Project code`: real paths | `Framework work`: `.claude/Framework/` | `Memory`: `.claude/Memory/` | `Skills`: `.claude/skills/` | `Agents`: `.claude/agents/`

## 3. Changes and Refactors (Avoid Garbage)
- **Never multiply** variants of same module/script (e.g., `*-original`, `*-fixed`, `*-refactored`).
- **If refactor**: single evolution line (the official file) + validation. If needed, use branch/commit, not duplicate files.

## 5. Directory Creation Verification (MANDATORY)
- **ALWAYS verify existing structure** before creating new directories.
- **Search first**: `find . -type d -name "*keyword*"`, then check canonical locations.
- **Canonical**: playBooks/ | docs/ | Framework/docs/ | Framework/plans/ | Framework/temp/ | Framework/reports/
- **Confirm** with user if multiple valid locations exist. Never create blindly.

## 6. Heavy Command Dispatch (Token Limit Protection)
- **Commands producing >10K tokens** (mais_prd_gen, mais_plan_creator, mais_executor, mais_dev_team): use **Agent tool** (no output limit) instead of Skill tool (capped by `CLAUDE_CODE_MAX_OUTPUT_TOKENS`).
- **Skill tool**: valid for lightweight invocations (<10K output). If truncation detected, retry via Agent tool with the correct `subagent_type` from the command frontmatter `agent:` field.
- **NEVER increase** `CLAUDE_CODE_MAX_OUTPUT_TOKENS` globally beyond 16K to compensate. Use Agent dispatch.

---

# Spec Maintenance Rules

## 1. Spec Text (Standard)
- **Language**: technical Spanish, direct, no fluff.
- **AI-first**: prefer contracts (inputs/outputs), lists, decisions, and hard rules.
- **Do not prohibit** "executing commands" as global rule: allowed when spec requires, with safety and evidence.
- **If including commands** in a spec: must be in code fences and reproducible.

## 2. Prioritization and Severity (Normalization)
- **DevFamily canonical trio**:
  ```
  priority:  P0 | P1 | P2 | P3      (operational priority)
  severity:  CRITICAL | HIGH | MEDIUM | LOW    (impact)
  horizon:   NOW | SOON | LATER     (urgency/window)
  ```
- **Apply** to all findings, tasks, and issues reported.
- **If a command doesn't need some**, can omit; what it cannot do is rename values or invent variants.

---

# MCP Infrastructure Rules

## 1. Required MCPs
```
desktopCommander: Terminal + File ops + Process management
playwright:        UI testing + Browser automation + Smoke tests
```

## 2. Terminal Operations Priority
```
1. mcp__desktopCommander__* (preferred - extended capabilities)
2. Bash tool (fallback - basic execution)
```

## 3. MCP Availability Check
```
IF MCP tool NOT available:
  1. INFORM user: "MCP {name} not connected"
  2. REFER: `.claude/Framework/docs/MCP-SETUP.md`
  3. INSTRUCT: "Run: node .claude/core/scripts/setup/mcp-setup.js --install"
  4. WAIT for user confirmation before proceeding
```

## 4. Changelog Reference
- **Changelog**: `.claude/CHANGELOG.md` - Framework change history
- **Generate**: `node .claude/core/scripts/changelog/generate.js`

---

# Extended Rules (separate files)

- **GitHub Operations**: `.claude/rules/github-rules.md` (mandatory skill usage, issue sync, playbook)
- **Slash Commands**: `.claude/rules/slash-rules.md` (HR-001 recognition, HR-002 invocation, HR-003 no simulation)
- **Auto-Commit**: `.claude/rules/auto-commit-rules.md` (commit after verified changes, pre-commit gate)
- **File Limits**: `.claude/rules/file-limits.md` (LOC limits for CLAUDE.md and rules/*.md)
- **Behaviour**: `.claude/rules/behaviour.md` (AI-first mode, evidence, response format, prohibitions)
- **Develop Basics**: `.claude/rules/develop_basics.md` (CleanCode gates, architecture, error handling, paths)
- **Security**: `.claude/rules/security.md` (code prohibitions, secrets, HTTP, TypeScript strict)
- **Frontend**: `.claude/rules/frontend.md` (DOM security, components, state, a11y, performance)
- **Backend**: `.claude/rules/backend.md` (external calls, DB, service boundaries, logging)
- **QA Testing**: `.claude/rules/QA_testing.md` (scope matrix gates, pyramid, coverage, mocks)
- **Commands/Skills**: `.claude/rules/commands_skills.md` (contracts, invocation, output routing)
- **Documentation**: `.claude/rules/documentation.md` (language, comments, ADRs, changelog)
- **Playbooks**: `.claude/rules/playbooks.md` (canonical location, structure, maintenance)
- **Actualization**: `.claude/rules/actualization.md` (context sync, health check, release gate)

---
*MAIS+ Framework v10.3.2 | Base Rules | Verified: 2026-03-05*
