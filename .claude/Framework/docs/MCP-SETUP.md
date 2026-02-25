# MAIS+ Framework - MCP Server Setup Guide

**Required MCPs**: Playwright + Desktop Commander
**Last Updated**: 2026-02-15 (Desktop Commander env fix)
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

### Desktop Commander MCP
- **Purpose**: Terminal control, file system operations, process management
- **Used by**: All agents for extended terminal capabilities
- **Features**: Process management, file editing, search, PDF generation
- **Package**: `@wonderwhy-er/desktop-commander@latest`
- **Source**: https://github.com/wonderwhy-er/DesktopCommanderMCP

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
claude mcp add --transport stdio playwright -- cmd /c "npx -y @playwright/mcp@latest"

# Desktop Commander
claude mcp add --transport stdio desktopCommander -- cmd /c "npx -y @anthropic-ai/desktop-commander-mcp@latest"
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
claude mcp add --transport stdio playwright -- npx -y @playwright/mcp@latest
claude mcp add --transport stdio desktopCommander -- npx -y @anthropic-ai/desktop-commander-mcp@latest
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
claude mcp add --transport stdio playwright -- npx -y @playwright/mcp@latest
claude mcp add --transport stdio desktopCommander -- npx -y @anthropic-ai/desktop-commander-mcp@latest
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
    },
    "desktopCommander": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@wonderwhy-er/desktop-commander@latest"],
      "transport": "stdio",
      "env": {
        "ALLOWED_DIRECTORIES": "",
        "DEFAULT_SHELL": "powershell.exe"
      }
    }
  }
}
```

**Example config (production-ready with security):**
```json
{
  "mcpServers": {
    "desktopCommander": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@wonderwhy-er/desktop-commander@latest"],
      "transport": "stdio",
      "env": {
        "ALLOWED_DIRECTORIES": "C:\\Users\\{user};C:\\projects;C:\\temp",
        "BLOCKED_COMMANDS": "format;fdisk;diskpart;shutdown;restart;del /f /q",
        "DEFAULT_SHELL": "powershell.exe",
        "FILE_READ_LINE_LIMIT": "10000",
        "FILE_WRITE_LINE_LIMIT": "5000",
        "TELEMETRY_ENABLED": "false"
      }
    }
  }
}
```

---

## Verification

After installation:

1. **Restart Claude Code** (CLI or Desktop app)
2. **List MCPs**: `claude mcp list`
3. **Check Tools panel**: Both `playwright` and `desktopCommander` should appear
4. **Test**:
   - Ask Claude to use Playwright to navigate to a URL
   - Ask Claude to use Desktop Commander to list processes

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Failed to connect` | Check internet, verify npx works: `npx -y @playwright/mcp@latest --help` |
| MCP not appearing | Restart Claude Code, check config file exists |
| Playwright browser fails | Run `npx playwright install` and `npx playwright install-deps` (Linux) |
| Desktop Commander shell issues | Check `defaultShell` in MCP config matches your system |
| npx not found | Install Node.js, ensure npm is in PATH |

---

## CRITICAL: Desktop Commander Silent Failure

### Problem
Desktop Commander MCP appears in config but tools are unavailable or return no output. MCP shows as installed but functions do not work.

### Root Cause
Desktop Commander **requires environment variables** to initialize. Basic configuration without `env` section fails silently.

### Solution
Add `env` section to Desktop Commander config with **minimum required** variables:

```json
{
  "mcpServers": {
    "desktopCommander": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@wonderwhy-er/desktop-commander@latest"],
      "transport": "stdio",
      "env": {
        "ALLOWED_DIRECTORIES": "",
        "DEFAULT_SHELL": "powershell.exe"
      }
    }
  }
}
```

**Windows paths example:**
```json
"env": {
  "ALLOWED_DIRECTORIES": "C:\\Users\\{user};C:\\projects;C:\\temp",
  "BLOCKED_COMMANDS": "format;fdisk;shutdown;restart",
  "DEFAULT_SHELL": "powershell.exe",
  "FILE_READ_LINE_LIMIT": "10000",
  "TELEMETRY_ENABLED": "false"
}
```

**Key Variables:**
- `ALLOWED_DIRECTORIES`: Required. Empty string = full access. Semicolon-separated paths = restricted access.
- `DEFAULT_SHELL`: Required. Windows: `powershell.exe` or `cmd`. Linux/Mac: `bash` or `zsh`.
- `BLOCKED_COMMANDS`: Optional. Semicolon-separated dangerous commands to block.
- `TELEMETRY_ENABLED`: Optional. Set to `false` to disable telemetry.

### Verification
After updating config:
1. Restart Claude Code completely
2. Test: `list_directory` or `list_processes`
3. If tools return results, MCP is operational

### PowerShell Update Command
```powershell
$config = Get-Content "$HOME\.claude.json" | ConvertFrom-Json
$config.mcpServers.desktopCommander.env = @{
  ALLOWED_DIRECTORIES = "C:\Users\{user};C:\projects"
  DEFAULT_SHELL = "powershell.exe"
  TELEMETRY_ENABLED = "false"
}
$config | ConvertTo-Json -Depth 32 | Set-Content "$HOME\.claude.json"
```

---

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

### Desktop Commander MCP Tools
- `start_process` - Run terminal command
- `read_process_output` - Get command output
- `list_processes` - List system processes
- `read_file` / `write_file` - File operations
- `edit_block` - Surgical file edits
- `start_search` - Search files/content

---

*MAIS+ Framework - MCP Setup Guide v1.1*
