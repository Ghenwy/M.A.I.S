# MAIS+ Framework - MCP Server Setup Guide

**Required MCPs**: Playwright + mais
**Last Updated**: 2026-12-22
**Status**: Critical Infrastructure

---

## Quick Start

```bash
# Check MCP status
node .claude/core/scripts/setup/mcp-setup.js --check

# Install MCPs
node .claude/core/scripts/setup/mcp-setup.js --install
```

---

## Why These MCPs Are Critical

### Playwright MCP
- **Purpose**: UI testing, smoke tests, E2E validation
- **Used by**: All agents that validate UI (mais_frontend_ui_platform, mais_quality_assurance, etc.)
- **Without it**: Agents cannot run browser-based validations
- **Package**: `@playwright/mcp@latest`

### mais MCP
- **Purpose**: Framework memory, health, context, state, agents and RAG
- **Installed by**: `register.js` (also run by `mcp-setup.js --install`) as `~/.mais/mcp/server.js`

Desktop Commander is no longer installed. Claude Code already has terminal and file tools, and no
rule, skill or agent uses it. A machine that has it keeps it; to drop it run
`claude mcp remove desktopCommander`.

---

## Platform-Specific Installation

### Windows (Native)

**Prerequisites:**
```powershell
# Check Node.js
node --version
npm --version

# Check Claude CLI
claude --version
```

**Install MCPs:**
```powershell
# Run setup script
node .claude/core/scripts/setup/mcp-setup.js --install

# Or manual installation:
# Playwright
claude mcp add --scope user --transport stdio playwright -- cmd /c "npx -y @playwright/mcp@latest"

```

### Linux (Native)

**Prerequisites:**
```bash
# Check Node.js
node --version
npm --version

# Check Claude CLI
claude --version

# If Playwright needs browser deps:
npx playwright install-deps
```

**Install MCPs:**
```bash
# Run setup script
node .claude/core/scripts/setup/mcp-setup.js --install

# Or manual installation:
claude mcp add --scope user --transport stdio playwright -- npx -y @playwright/mcp@latest
```

### WSL (Ubuntu/Debian)

**Note:** WSL is a separate Linux environment. Windows MCPs do NOT appear in WSL and vice versa.

**Prerequisites in WSL:**
```bash
# Install Node.js if not present
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install Claude CLI
npm i -g @anthropic-ai/claude-code

# Install Playwright browser deps
npx playwright install
npx playwright install-deps
```

**Install MCPs in WSL:**
```bash
# Same as Linux native
node .claude/core/scripts/setup/mcp-setup.js --install
```

### macOS

**Prerequisites:**
```bash
# Check Node.js (install via Homebrew if needed)
brew install node

# Check Claude CLI
claude --version
```

**Install MCPs:**
```bash
# Run setup script
node .claude/core/scripts/setup/mcp-setup.js --install

# Or manual:
claude mcp add --scope user --transport stdio playwright -- npx -y @playwright/mcp@latest
```

---

## Configuration Files

MCP configuration is stored in:

| Platform | Config Path |
|----------|-------------|
| Windows | `C:\Users\{user}\.claude.json` |
| Linux | `$HOME/.claude.json` |
| WSL | `$HOME/.claude.json` (inside WSL) |
| macOS | `~/.claude.json` |

**Example config (minimal functional):**
```json
{
  "mcpServers": {
    "playwright": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@playwright/mcp@latest"],
      "transport": "stdio"
    }
  }
}
```

---

## Verification

After installation:

1. **Restart Claude Code** (CLI or Desktop app)
2. **List MCPs**: `claude mcp list`
3. **Check Tools panel**: Both `playwright` and `mais` should appear
4. **Test**:
   - Ask Claude to use Playwright to navigate to a URL

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Failed to connect` | Check internet, verify npx works: `npx -y @playwright/mcp@latest --help` |
| MCP not appearing | Restart Claude Code, check config file exists |
| Playwright browser fails | Run `npx playwright install` and `npx playwright install-deps` (Linux) |
| npx not found | Install Node.js, ensure npm is in PATH |

---

## Framework Deployment

When copying MAIS+ Framework to a new machine:

1. Copy entire `.claude/` directory
2. Run `node .claude/core/scripts/setup/mcp-setup.js --install`
3. Restart Claude Code
4. Verify with `--check`

**Note:** MCP servers are NOT bundled. They download via npx on first use.

---

## MCP Tool Reference

### Playwright MCP Tools
- `playwright_navigate` - Navigate to URL
- `playwright_screenshot` - Capture screenshot
- `playwright_click` - Click element
- `playwright_fill` - Fill form field
- `playwright_evaluate` - Run JavaScript

---

*MAIS+ Framework - MCP Setup Guide v1.1*
