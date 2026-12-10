---
description: MAIS+ base rules (non-negotiable) for no simulation, contract integrity, context reading (Memory/ files at session start), root garbage prevention (.claude/Framework/temp/), ASCII 7-bit encoding, portable paths, and MCP infrastructure requirements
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
- **Critical memory (session start)**: a digest of stored patterns (P/N-XXXXXX) and knowledge (K-XXXXXX) is injected at session and subagent start. Apply it before acting. Do NOT read the memory JSON files whole: search them with `mais_memory_search` (or `node .claude/core/scripts/context/tfidf-search.js "<query>"`). Update via `/mais-learn` after significant sessions.
- **When asked to "read/review/check"**: actually read the indicated files (complete if specs/rules).
- **Do not recommend changes** that affect logic or contracts without understanding full context.

## 4. Root Garbage Prevention
- **Never create "scratch"** in project root (e.g., `tmp_*`, `debug_*`, `test_fix.py`). Use canonical paths.
- **Never clutter** root with provisional scripts, logs, or loose tests.
- **Applies to subagents too**: agents dispatched via BENCHMARK or any Agent tool invocation must follow this rule. Benchmark output goes to `.claude/Framework/temp/`, never project root.
- **Never run package managers** (`npm install`, `pip install`, etc.) in project root as part of a task unless the task is explicitly about dependency management. Never modify `package.json` / `package-lock.json` as a side effect.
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

## 4. Directory Creation Verification (MANDATORY)
- **ALWAYS verify existing structure** before creating new directories.
- **Search first**: `find . -type d -name "*keyword*"`, then check canonical locations.
- **Canonical**: playBooks/ | docs/ | Framework/docs/ | Framework/plans/ | Framework/temp/ | Framework/reports/
- **Confirm** with user if multiple valid locations exist. Never create blindly.

## 5. Heavy Command Dispatch (Token Limit Protection)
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
playwright: UI testing + Browser automation + Smoke tests
```

## 2. Terminal Operations Priority
```
1. Bash tool (primary execution)
```

## 3. MCP Availability Check
```
IF MCP tool NOT available:
  1. INFORM user: "MCP {name} not connected"
  2. REFER: `.claude/Framework/docs/MCP-SETUP.md`
  3. INSTRUCT: "Run: node .claude/core/scripts/setup/mcp-setup.js --install"
  4. WAIT for user confirmation before proceeding
```

## 4. MAIS MCP Tool Usage
- **Triggering rules**: `.claude/rules/mcp-rules.md` (when to use `mcp__mais__*` vs classic tools)
- **Priority**: MCP tools ALWAYS preferred over equivalent Bash/Read operations when connected.

## 5. Changelog Reference
- **Changelog**: `CHANGELOG.md` (repository root) - hand-written, per version, Keep a Changelog format
- **Activity report** (not versioned): `node .claude/core/scripts/changelog/generate.js`

---

# Extended Rules

See `.claude/rules/README.md` for the full index of domain-specific rule files.

---
*MAIS+ Framework | Base Rules | Verified: 2026-03-05*
