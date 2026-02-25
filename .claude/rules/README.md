# RULES - MAIS+ Framework v10.1.0

Base rules (AI-first) for all MAIS+ operations. Non-negotiable constraints.

---

## Purpose

Rules.md defines the foundational constraints that ALL MAIS+ components must follow:
- Agents
- Commands
- Skills
- Scripts

**READ FIRST**: These rules are mandatory. Failure to comply can lead to critical issues, data loss, or security vulnerabilities.

---

## Structure

```
.claude/rules/
|-- rules.md    # This file - Base rules (CRITICAL)
```

---

## Critical Rules (Non-Negotiable)

### 1. No Simulation

- **Never simulate results**. If you cannot execute/verify, declare `RUNNABILITY_GAP` and DO NOT mark OK/READY.
- **Never claim** "production/enterprise ready" without executable evidence (commands + output + verifiable paths).

### 2. Contract Integrity

- **Never invent** contracts, routes, fields, or codes.
- **Never break compatibility silently**: if an artifact is a multi-command contract, version/document/validate consumers.

### 3. Context and Reading

- **Critical memory**: read and apply knowledge from `.claude/Memory/` files at the **same level** as rules.md and CLAUDE.md.
- **When asked to "read/review/check"**: actually read the indicated files (complete if specs/rules).
- **Do not recommend changes** that affect logic or contracts without understanding full context.

### 4. Root Garbage Prevention

- **Never create "scratch"** in project root (e.g., `tmp_*`, `debug_*`, `test_fix.py`). Use canonical paths.
- **Never clutter** root with provisional scripts, logs, or loose tests.
- **Canonical temp path**: `.claude/Framework/temp/` - ALL temporary files go here

---

## Integrity and Security Rules

### 1. Encoding and Metadata

- **Never introduce** BOM, NBSP/ZWSP, smart quotes, or invisible characters in frontmatter/metadata.
- **In specs** (agents/commands/skills): keep output/snippets in ASCII 7-bit (PowerShell/Windows compatibility).
- **In rules**: ASCII 7-bit (no accents/Unicode).

### 2. Portable Paths

- **Never use `..`** in paths. Use `/` when spec uses bash.
- **Prefer relative paths** to `project_root` and `.claude/` (avoid absolute paths).
- **If a command accepts paths**: normalize and document behavior (relative input, stable output).

### 3. Operational Output

- **ASCII 7-bit** (no emojis / no non-ASCII Unicode).
- **Always indicate**: executed command, directory (cwd), and OK/FAIL criteria.
- **Attach minimum useful output** (5-20 lines) or path to logs in `.claude/Framework/`.

---

## Operation Rules

### 1. Work Mode (AI-first, Zero Friction)

- **Less narrative; more**: contracts (inputs/outputs), lists, decisions, and OK/FAIL criteria.
- **If context missing**: ask the minimum. If not possible, use `ASSUMPTION[]` and explain impact.
- **Prioritize determinism**: no network (unless spec requires) and no clock-dependent logic.
- **Never work to please**: do not assume facts or results without verification.

### 2. Minimum Evidence

When claiming "It Works":
- **Always indicate**: executed command, directory (cwd), and OK/FAIL criteria.
- **Attach minimum useful output** (5-20 lines) or path to logs in `.claude/Framework/`.

### 3. Artifacts and Canonical Locations

| Type | Location |
|------|----------|
| Project code | real paths (avoid `tmp_*`, `debug_*`) |
| Framework work | `.claude/Framework/` |
| Historical | `.claude/Memory/` |
| Skills | `.claude/skills/` |
| Agents | `.claude/agents/` |

### 4. Changes and Refactors

- **Never multiply** variants of same module/script (e.g., `*-original`, `*-fixed`, `*-refactored`).
- **If refactor**: single evolution line (the official file) + validation. Use branch/commit, not duplicate files.

---

## Spec Maintenance Rules

### 1. Spec Text (Standard)

- **Language**: technical Spanish, direct, no fluff.
- **AI-first**: prefer contracts (inputs/outputs), lists, decisions, and hard rules.
- **Do not prohibit** "executing commands" as global rule: allowed when spec requires, with safety and evidence.
- **If including commands** in a spec: must be in code fences and reproducible.

### 2. Prioritization and Severity (DevFamily Canonical Trio)

```
priority:  P0 | P1 | P2 | P3      (operational priority)
severity:  CRITICAL | HIGH | MEDIUM | LOW    (impact)
horizon:   NOW | SOON | LATER     (urgency/window)
```

- If a command doesn't need some, can omit.
- **Cannot** rename values or invent variants.

---

## MCP Infrastructure Rules

### 1. Required MCPs

```
desktopCommander: Terminal + File ops + Process management
playwright:        UI testing + Browser automation + Smoke tests
```

### 2. Terminal Operations Priority

```
1. mcp__desktopCommander__* (preferred - extended capabilities)
2. Bash tool (fallback - basic execution)
```

### 3. MCP Availability Check

```
IF MCP tool NOT available:
  1. INFORM user: "MCP {name} not connected"
  2. REFER: `.claude/Framework/docs/MCP-SETUP.md`
  3. INSTRUCT: "Run: node .claude/core/scripts/setup/mcp-setup.js --install"
  4. WAIT for user confirmation before proceeding
```

### 4. Changelog Reference

- **Changelog**: `.claude/CHANGELOG.md` - Framework change history
- **Generate**: `node .claude/core/scripts/changelog/generate.js`

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `agents/` | Agents MUST follow all rules during execution |
| `commands/` | Commands enforce rules in their protocols |
| `skills/` | Skills apply rules to their domain patterns |
| `Memory/` | Rules mandate memory reading at startup |

---

## Key Concepts

| Concept | Description |
|---------|-------------|
| `RUNNABILITY_GAP` | Declare when cannot verify execution |
| `ASCII 7-bit` | No emojis, no Unicode in operational output |
| `Canonical paths` | Use `.claude/Framework/temp/` for all temp files |
| `Evidence Required` | Command + cwd + output for all claims |

---

*MAIS+ Framework v10.1.0 | Rules Module*
