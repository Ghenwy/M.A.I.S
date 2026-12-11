#!/usr/bin/env bash
# MAIS+ TUI Launcher - Unix (Linux/macOS)
# Usage: .claude/core/scripts/executor/launch-tui.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TUI_SCRIPT="$SCRIPT_DIR/tui-dashboard.js"

# Inline mode if env var set
if [ "$MAIS_TUI_INLINE" = "1" ]; then
    node "$TUI_SCRIPT" --inline
else
    # A terminal emulator needs a graphical session: without one it would exit
    # in the background and this launcher would report success with no window.
    HAS_DISPLAY=0
    if [ -n "$DISPLAY" ] || [ -n "$WAYLAND_DISPLAY" ] || command -v osascript &> /dev/null; then
        HAS_DISPLAY=1
    fi
    if [ "$HAS_DISPLAY" = "0" ]; then
        echo "Error: No suitable terminal emulator found (no graphical session)" >&2
        echo "Try: node $TUI_SCRIPT --inline" >&2
        exit 1
    fi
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
        echo "Error: No suitable terminal emulator found" >&2
        echo "Try: node $TUI_SCRIPT --inline" >&2
        exit 1
    fi
fi
