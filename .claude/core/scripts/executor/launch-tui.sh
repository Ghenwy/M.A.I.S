#!/usr/bin/env bash
# MAIS+ TUI Launcher - Unix (Linux/macOS)
# Usage: .claude/core/scripts/executor/launch-tui.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TUI_SCRIPT="$SCRIPT_DIR/tui-dashboard.js"

# Inline mode if env var set
if [ "$MAIS_TUI_INLINE" = "1" ]; then
    node "$TUI_SCRIPT" --inline
else
    # Detect available terminal emulators
    if command -v x-terminal-emulator &> /dev/null; then
        x-terminal-emulator -e "node '$TUI_SCRIPT'" &
    elif command -v gnome-terminal &> /dev/null; then
        gnome-terminal -- node "$TUI_SCRIPT" &
    elif command -v xterm &> /dev/null; then
        xterm -e "node '$TUI_SCRIPT'" &
    elif command -v osascript &> /dev/null; then
        # macOS
        osascript -e "tell app \"Terminal\" to do script \"node '$TUI_SCRIPT'\"" &
    else
        echo "Error: No suitable terminal emulator found"
        echo "Try: node $TUI_SCRIPT --inline"
        exit 1
    fi
fi
