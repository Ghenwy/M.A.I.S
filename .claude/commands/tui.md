---
name: tui
description: "Open TUI Dashboard in new terminal window for real-time executor progress monitoring. Cross-platform (Windows/Linux/macOS/WSL)."
---

# TUI Dashboard Command

Opens the MAIS+ TUI Dashboard in a new terminal window. The dashboard automatically monitors `progress_executor.json` and updates every 500ms.

## Usage

```
/tui
```

## Behavior

**Default**: Opens dashboard in NEW terminal window (detached mode)
- Main terminal stays free for other work
- Dashboard auto-detects and reads progress file
- Press `q` to close dashboard

**Inline mode**: Opens in current terminal (blocks)
```
MAIS_TUI_INLINE=1 /tui
```

## Keybindings (Inside Dashboard)

- `q` - Quit dashboard
- `p` - Pause/resume updates
- `h` - Show help
- `Ctrl+C` - Force quit

## Requirements

- Node.js installed and in PATH
- `progress_executor.json` must exist in `.claude/Framework/commands/mais_executor/`

## Platform Support

**Cross-platform launcher** (launch-tui.js):
- **Windows**: Opens new PowerShell window
- **Linux**: Opens new terminal (xterm/gnome-terminal/konsole)
- **macOS**: Opens new Terminal.app window
- **WSL**: Inherits Windows terminal behavior

## Manual Execution

```bash
# New window (detached) - all platforms
node .claude/core/scripts/executor/launch-tui.js

# Inline mode (current terminal)
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/launch-tui.js

# Direct TUI execution (no launcher)
node .claude/core/scripts/executor/tui-dashboard.js --inline
```

## Examples

```
# Monitor executor progress
/tui

# Force inline mode
MAIS_TUI_INLINE=1 /tui

# Windows PowerShell manual
node .claude\core\scripts\executor\launch-tui.js

# Unix manual
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/launch-tui.js
```

## Related Commands

- `/mais_executor` - Execute implementation plan (when implemented)
- `/mais_plan_creator` - Create implementation plan
- `/mais_prd_gen` - Generate PRD from requirements
