# .claudeignore Template

Safe exclusion patterns for MAIS+ projects. Only excludes GENERATED content, never source files.

---

## Content

```gitignore
# ===========================================
# MAIS+ Framework - Claude Code Ignore File
# ===========================================
# Only excludes GENERATED content, never source files.
# Created by /mais_token_audit command.

# Dependencies (installed via npm, not source)
node_modules/
.claude/core/node_modules/

# Build outputs (fully regenerable)
dist/
build/
coverage/
webos/dist/
webos/coverage/
*.tsbuildinfo

# Framework generated files (fully regenerable)
.claude/Framework/cache/
.claude/Framework/metrics/
.claude/Framework/logs/
.claude/Framework/temp/
.claude/Framework/preflight/
.claude/Framework/certifications/

# TOON files (auto-generated from JSON, 30-60% token savings)
*.toon

# Lock files (regenerable from package.json)
package-lock.json
yarn.lock
pnpm-lock.yaml

# Logs (transient data)
*.log

# OS files
.DS_Store
Thumbs.db

# IDE files
.vscode/
.idea/
*.swp
*.swo

# ===========================================
# NEVER EXCLUDE (framework source - must stay accessible):
# .claude/agents/
# .claude/commands/
# .claude/skills/
# .claude/core/ (except node_modules, cache)
# .claude/rules/
# .claude/templates/
# .claude/Memory/CLAUDE.md
# CLAUDE.md (all)
# ===========================================
```

---

## Safety Rules

| Pattern | Safe | Reason |
|---------|------|--------|
| `node_modules/` | YES | Installed deps, not source |
| `dist/` | YES | Build output, regenerable |
| `.claude/Framework/cache/` | YES | Generated cache |
| `.claude/agents/` | NO | Source - must load |
| `.claude/commands/` | NO | Source - must load |
| `.claude/skills/` | NO | Source - must load |
| `CLAUDE.md` | NO | Source - must load |
| `.claude/Memory/*.json` | NO | Memory - must load |

---

## Usage

This template is used by `/mais_token_audit` command when creating a new `.claudeignore` file.

The command will:
1. Check if `.claudeignore` exists
2. If not, offer to create it using this template
3. If exists, validate essential patterns are present

---

*MAIS+ Token Audit - .claudeignore Template v1.0*
