# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

# Main CLAUDE.md Rules (MANDATORY)

**Source of Truth**: `.claude/CLAUDE.md` (primary reference for MAIS+ Framework operations)

## Critical Rules

**Developments & Implementations**: ALL code implementations MUST follow `.claude/rules/develop_basics.md` (CleanCode gates, architecture patterns, error handling, encoding).

## Claude Cascade - Priority order for reference:
1. `.claude/CLAUDE.md` (Primary SOT)

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` | MUST READ (MANDATORY)
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## MAIS+ Framework

AI-first development system: **Skills** (37), **Agents** (34), **Commands** (12), **Memory** (3-tier).

**Structure**: `.claude/` -> SOT | rules/ | Memory/ | skills/ | agents/ | commands/ | core/ | templates/ | Framework/

---

## Design System
`.claude/core/brandBook/MAIS-brandbook.md`:

---

## Common Commands

```bash
# MCP setup
node .claude/core/scripts/setup/mcp-setup.js --install

# Changelog
node .claude/core/scripts/changelog/generate.js

# TUI Dashboard
node .claude/core/scripts/executor/launch-tui.js
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/launch-tui.js

# Memory Bank
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "<metrics>" "<output_path>" "<notes>"

# Hardening and release gates
node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict

# Telegram notifications (test hook manually)
node .claude/core/scripts/notifications/notification-hook.js subagent-stop
node .claude/core/scripts/notifications/notification-hook.js session-start

# Telegram bot daemon (bidirectional control via Agent SDK)
CLAUDECODE= nohup node .claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &
```

---

## Output Style

Default: `.claude/output-styles/mais-montse.md` (Spanish -> Valenciano -> English, deterministic, evidence-first)

---

*MAIS+ Framework v10.3.2*
