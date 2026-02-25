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
- **Critical memory**: read and apply the knowledge from `.claude/Memory/agentMemory.json`,
`.claude/Memory/frameworkMemory.json` and `.claude/Memory/maisMemory.json` Same level as rules and CLAUDE.md.
- **When asked to "read/review/check"**: actually read the indicated files (complete if specs/rules).
- **Do not recommend changes** that affect logic or contracts without understanding full context.

## 4. Root Garbage Prevention
- **Never create "scratch"** in project root (e.g., `tmp_*`, `debug_*`, `test_fix.py`). Use canonical paths.
- **Never clutter** root with provisional scripts, logs, or loose tests.
- **If `tmpclaude-*-cwd` appear** in root (tool/harness), treat as temporary: move/clean on close (best-effort).
- **Canonical temp path**: `.claude/Framework/temp/` - ALL temporary files go here
  - `agents/` - Agent temporary outputs and test scripts
  - `scripts/` - Ad-hoc testing/debugging scripts
  - `logs/` - Execution logs
  - `cache/` - Temporary cache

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

## 2. Minimum Evidence (When Claiming "It Works")
- **Always indicate**: executed command, directory (cwd), and OK/FAIL criteria.
- **Attach minimum useful output** (5-20 lines) or path to logs in `.claude/Framework/`.

## 3. Artifacts and Canonical Locations
```
Project code:     real paths (avoid tmp_*, debug_*)
Framework work:   `.claude/Framework/`
Historical:       `.claude/Memory/`
Memory:           `.claude/Memory`
Skills:           `.claude/skills/`
Agents:           `.claude/agents/`
```

## 4. Changes and Refactors (Avoid Garbage)
- **Never multiply** variants of same module/script (e.g., `*-original`, `*-fixed`, `*-refactored`).
- **If refactor**: single evolution line (the official file) + validation. If needed, use branch/commit, not duplicate files.

## 5. Directory Creation Verification (MANDATORY)
- **ALWAYS verify existing structure** before creating new directories or folders.
- **NEVER create directories blindly** without searching the project for appropriate existing locations.
- **MANDATORY steps before directory creation**:
  1. Search project: `find . -type d -name "*keyword*"` or equivalent
  2. Check canonical locations: `.claude/core/`, `.claude/Framework/`, `.claude/docs/`, etc.
  3. Use established patterns: if documentation goes in `.claude/core/playBooks/`, do NOT create `/docs/` at root
  4. Confirm with user if multiple valid locations exist
- **Valid canonical locations in MAIS+ Framework**:
  - Playbooks/guides: `.claude/core/playBooks/`
  - Documentation: `.claude/docs/`, `.claude/Framework/docs/`
  - Plans: `.claude/Framework/plans/`
  - Temporary: `.claude/Framework/temp/`
  - Reports: `.claude/Framework/reports/`
- **FAILURE to verify** results in garbage accumulation and violates Root Garbage Prevention rule.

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

# GitHub Operations Rules

## 1. Mandatory Skill Usage
- **ALL GitHub operations** (commit, push, issue comments, PRs) MUST use `/mais-git-sync` skill.
- **NEVER** use raw `gh` CLI or direct API calls for operations covered by the skill.

## 2. Issue Sync Protocol
- **ALWAYS detect** linked issue from branch name pattern (e.g., `feature/issue-5-*`).
- **ALWAYS post** progress comment if issue detected (unless `--no_issue` specified).
- **USE** stored token from `settings.local.json` via `github-actions.js` helper.

## 3. Playbook Reference
- **GitHub Playbook**: `.claude/core/playBooks/github.md` - Complete operations guide.

---

# Slash Command Rules

## 1. HR-001: Command Recognition Priority
```
IF user_input contains slash command token:
  PRIORITY_1: Treat input as command invocation, not free-form chat
  PRIORITY_2: Parse command + args exactly as written
  PRIORITY_3: Route to matching skill/command contract immediately

FORBIDDEN:
  - Rewriting slash command into generic assistant narrative
  - Dropping flags/args without explicit reason
  - Ignoring slash command when command exists in inventory
```

## 2. HR-002: Skill Tool Mandatory Invocation
```
IF slash command detected:
  MANDATORY: Call Skill tool with correct parameters
  FORBIDDEN: Respond with "I'll help you..." without invoking skill
  FORBIDDEN: Ask for clarification when command is clear

EXAMPLE:
  User: "/mais_prd_gen crear boton simple"
  CORRECT:
    Skill tool with skill: "mais_prd_gen", args: "crear boton simple"
  WRONG:
    "I'll help you create a PRD for a button..."
```

## 3. HR-003: No Simulation of Commands
```
NEVER simulate command execution output.
IF skill invocation fails:
  1. REPORT: Exact error message
  2. SUGGEST: Corrective action (check skill exists, fix syntax)
  3. HALT: Do not continue with simulated behavior

MANDATORY FORMAT for skill invocation result:
  - Quote actual output from skill
  - Include success/failure status
  - Reference output files if generated
```
